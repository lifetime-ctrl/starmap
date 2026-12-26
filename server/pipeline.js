/* 결제 확인 뒤의 자동 흐름
 *
 *   결제 확인(paid)
 *     → 서월 리포트 쓰기 요청 (Anthropic Message Batches: 표준 요금의 절반, 보통 1시간 안에 끝나요)  status: writing
 *     → 다 쓰면: 규칙 검사 + AI 검토
 *         통과 → 리포트 종이(HTML)로 만들어 저장, 손님에게 "완성" 메일, 손님 개인정보 지우기   status: ready
 *         걸림 → 지적한 문장을 알려 주며 한 번 다시 쓰기 (최대 2번)
 *         또 걸림 → 보류, 손님에게 "한 번 더 살펴보는 중" 메일, 은채 님께 주문번호만 알림      status: held
 *
 * 다 썼는지 확인하는 때: 손님이 리포트 링크를 열 때, 그리고 정기 확인(/api/tick)이 돌 때.
 */
import Anthropic from '@anthropic-ai/sdk';
import { PRODUCTS, systemFor, userMessage } from './prompts.js';
import { computeChart, productById, CONFIG, S } from './intake.js';
import Paper from '../paper.js';
import { ruleCheck, aiReview } from './safety.js';
import { getOrder, putOrder, putReport, enqueue, dequeue, minimal } from './store.js';
import { sendMail, customerAddress, paidMail, readyMail, delayMail, operatorMail } from './mail.js';
import { sha256Hex } from './html.js';

export const WRITER_MODEL = 'claude-opus-5-5';
const FALLBACK_MODEL = 'claude-opus-4-8';   // 쓰기 요청이 거절(refusal)되면 한 번 이 모델로 다시 써요
const MAX_ATTEMPTS = 3;                       // 처음 쓰기 + 다시 쓰기 2번
const REVIEW_LOCK_MS = 4 * 60 * 1000;
const PAID_GRACE_MS = 3 * 60 * 1000;

export const reportDays = () => Number(CONFIG.reportDays) || 30;
export const reportLink = (site, token) => `${site}/report?t=${encodeURIComponent(token)}`;

export const anthropic = (env, opts = {}) => {
  if (env.__anthropicClient) return env.__anthropicClient; // 테스트(tests/auto-delivery-check.mjs)에서만 써요
  if (!env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY가 없어요.');
  return new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, ...opts });
};

const log = (order, msg, extra) => console.log(JSON.stringify({ order: order.no, status: order.status, msg, ...(extra || {}) }));

/* 손님 개인정보가 담긴 메일은 실패해도 흐름을 멈추지 않아요(로그만 남겨요) */
async function safeMail(env, mail) {
  if (!mail.to) return false;
  try { await sendMail(env, mail); return true; } catch (err) { console.error(`mail: ${err.message}`); return false; }
}

export async function notifyOperator(env, order, event, detail) {
  if (!env.OPERATOR_EMAIL) return;
  const p = productById(order.product);
  await safeMail(env, { to: env.OPERATOR_EMAIL, key: `op-${order.no}-${(await sha256Hex(event)).slice(0, 12)}`, ...operatorMail({ orderNo: order.no, productName: p ? p.name : order.product, price: order.price, event: `${order.test ? '[테스트] ' : ''}${event}`, detail }) });
}

function requestParams(order) {
  const product = PRODUCTS[order.product];
  const fix = order.fixNotes && order.fixNotes.length
    ? `\n\n[다시 쓰기] 앞서 쓴 리포트에서 아래 문장들이 규칙에 맞지 않았어요. 같은 뜻으로 반복하지 말고, 규칙에 맞게 처음부터 다시 써요.\n${order.fixNotes.map((p) => `- "${p.quote}" → ${p.why}`).join('\n')}`
    : '';
  return {
    model: order.useFallback ? FALLBACK_MODEL : WRITER_MODEL,
    max_tokens: 64000, // 장 14~15개를 자세히 쓰면 글이 길어서 넉넉하게 둬요
    thinking: { type: 'adaptive' },
    output_config: { effort: 'high' },
    system: systemFor(product, 'auto') + fix,
    messages: [{ role: 'user', content: userMessage({ productId: order.product, product, customer: order.customer, partnerMode: order.partnerMode, partner: order.partner, chart: order.chart }) }],
  };
}

/* 1) 쓰기 요청 */
export async function startWriting(env, order, client = anthropic(env)) {
  order.attempts = (order.attempts || 0) + 1;
  const batch = await client.messages.batches.create({
    requests: [{ custom_id: `${order.no}-${order.attempts}`, params: requestParams(order) }],
  });
  order.batchId = batch.id;
  order.status = 'writing';
  order.writingAt = new Date().toISOString();
  await putOrder(env, order);
  log(order, 'batch created', { batch: batch.id, attempt: order.attempts });
  return order;
}

/* 결제 확인 직후: 쓰기 요청 + 손님에게 결제 확인 메일 + 은채 님 알림 */
export async function onPaid(env, order, site) {
  await enqueue(env, order.no);
  try { await startWriting(env, order); } catch (err) { console.error(`batch create failed ${order.no}: ${err.message}`); }
  const p = productById(order.product);
  await safeMail(env, { to: customerAddress(env, order.email), key: `paid-${order.no}`, ...paidMail({ name: order.customer.name, productName: p.name, orderNo: order.no, link: reportLink(site, order.token), days: reportDays() }) });
  await notifyOperator(env, order, '결제 확인, 리포트 작성 시작');
}

async function batchOutcome(client, order) {
  const batch = await client.messages.batches.retrieve(order.batchId);
  if (batch.processing_status !== 'ended') return { done: false };
  for await (const r of await client.messages.batches.results(order.batchId)) {
    if (r.custom_id !== `${order.no}-${order.attempts}`) continue;
    if (r.result.type !== 'succeeded') return { done: true, error: r.result.type };
    const msg = r.result.message;
    const body = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    return { done: true, stop: msg.stop_reason, body, usage: msg.usage, model: msg.model };
  }
  return { done: true, error: 'missing' };
}

async function hold(env, order, site, reason, detail) {
  order.status = 'held';
  order.heldReason = reason;
  await putOrder(env, order, 30); // 보류 주문은 30일 뒤 저절로 지워져요
  await dequeue(env, order.no);
  await safeMail(env, { to: customerAddress(env, order.email), key: `held-${order.no}`, ...delayMail({ name: order.customer.name, orderNo: order.no, link: reportLink(site, order.token) }) });
  await notifyOperator(env, order, '자동 발송 보류', `${reason}${detail ? ` / ${detail}` : ''}. 작업실에서 직접 쓰거나 환불해 주세요.`);
  log(order, 'held', { reason });
  return order;
}

async function retry(env, order, site, client, notes, why) {
  if (order.attempts >= MAX_ATTEMPTS) return hold(env, order, site, why, notes.slice(0, 3).map((n) => n.why).join(' / '));
  order.fixNotes = notes.slice(0, 12);
  log(order, 'rewrite', { why, notes: notes.length });
  return startWriting(env, order, client);
}

/**
 * 2) 다 썼는지 확인하고, 다 썼으면 검사해서 보내요. 여러 번 불려도 안전해요.
 * @returns 최신 주문
 */
export async function advance(env, no, site, client = null) {
  let order = await getOrder(env, no);
  if (!order) return null;
  if (order.status === 'paid') {
    // 결제 직후에는 결제 통보 쪽에서 쓰기를 시작하고 있어요. 3분이 지나도 시작이 안 됐을 때만 여기서 시작해요.
    if (Date.now() - Date.parse(order.paidAt) < PAID_GRACE_MS) return order;
    client = client || anthropic(env);
    return startWriting(env, order, client);
  }
  if (order.status === 'reviewing' && Date.now() - Date.parse(order.reviewingAt) > REVIEW_LOCK_MS) order.status = 'writing';
  if (order.status !== 'writing' || !order.batchId) return order;

  client = client || anthropic(env);
  const out = await batchOutcome(client, order);
  if (!out.done) return order;

  if (out.error) {
    // 서버 오류나 만료: 같은 글을 다시 요청해요
    return retry(env, order, site, client, order.fixNotes || [], `쓰기 요청 ${out.error}`);
  }
  if (out.stop === 'refusal') {
    if (!order.useFallback) { order.useFallback = true; return retry(env, order, site, client, [], '쓰기 거절'); }
    return hold(env, order, site, '쓰기 요청이 두 모델에서 모두 거절됐어요');
  }

  // 검사하는 동안 다른 확인이 겹치지 않게 잠가요
  order.status = 'reviewing';
  order.reviewingAt = new Date().toISOString();
  order = await putOrder(env, order);

  const notes = [];
  if (out.stop === 'max_tokens') notes.push({ quote: '(전체)', why: '글이 길이 한도에 걸려 끝이 잘렸어요. 제목마다 정해진 길이를 지켜 써요.' });
  const rules = ruleCheck(order.product, out.body);
  notes.push(...rules.problems);
  if (!notes.length) {
    let review;
    try {
      review = await aiReview(client, { productId: order.product, systemRules: systemFor(PRODUCTS[order.product], 'auto'), body: out.body, watch: rules.watch });
    } catch (err) {
      // 검토를 못 하면 보내지 않고 다음 확인 때 다시 해요
      console.error(`review failed ${order.no}: ${err.message}`);
      order.status = 'writing';
      await putOrder(env, order);
      return order;
    }
    notes.push(...review.problems.map((p) => ({ quote: String(p.quote).slice(0, 200), why: String(p.why).slice(0, 300) })));
    if (!review.pass && !review.problems.length) notes.push({ quote: '(전체)', why: '검수에서 통과하지 못했어요.' });
  }
  if (notes.length) {
    order.status = 'writing';
    return retry(env, order, site, client, notes, '검사에서 걸림');
  }
  return deliver(env, order, site, out.body);
}

/* 3) 리포트 종이로 만들어 저장하고, 완성 메일을 보낸 뒤 손님 정보를 지워요 */
export async function deliver(env, order, site, body) {
  const product = productById(order.product);
  const { saju, saju2 } = computeChart(product, order.f);
  const html = Paper.buildPaper({ S, product, f: order.f, body, saju, saju2 });
  const days = reportDays();
  await putReport(env, order.token, { html, title: `${product.name} - ${order.customer.name}`, product: product.id, readyAt: new Date().toISOString(), days }, days);
  await safeMail(env, { to: customerAddress(env, order.email), key: `ready-${order.no}`, ...readyMail({ name: order.customer.name, productName: product.name, orderNo: order.no, link: reportLink(site, order.token), days }) });
  const done = minimal({ ...order, status: 'ready' }, { readyAt: new Date().toISOString(), attempts: order.attempts });
  await putOrder(env, done, 400);
  await dequeue(env, order.no);
  await notifyOperator(env, done, '리포트 발송 완료');
  log(done, 'delivered');
  return done;
}
