/*
 * 서월 리포트 AI 초안 만들기 (Cloudflare Pages Function), 상품 다섯 가지
 * POST /api/draft  — 관리자 화면(admin.html)에서만 불러요.
 *
 * 필요한 비밀값 (Cloudflare Pages 설정 > Variables and Secrets 에 "Secret"으로 직접 넣어요):
 *   ANTHROPIC_API_KEY  Anthropic 콘솔에서 만든 API 키
 *   ADMIN_PASSWORD     관리자 화면에서 쓸 비밀번호 (직접 정해요)
 * 이 파일과 저장소에는 키를 절대 적지 않아요.
 */
import Anthropic from '@anthropic-ai/sdk';
import { PRODUCTS, systemFor, userMessage } from '../../server/prompts.js';

const MODEL = 'claude-opus-5-5';

const MAX = { name: 30, gender: 4, mbti: 4, worry: 1000, chart: 8000 };
const TARGETS = ['나', '상대방'];

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

/* 비밀번호를 길이와 상관없이 같은 시간에 비교해요 */
async function samePassword(given, expected) {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(given))),
    crypto.subtle.digest('SHA-256', enc.encode(String(expected))),
  ]);
  const x = new Uint8Array(a); const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i += 1) diff |= x[i] ^ y[i];
  return diff === 0;
}

const clip = (v, n) => String(v ?? '').slice(0, n).trim();

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY || !env.ADMIN_PASSWORD) {
    return json({ error: '서버에 API 키나 관리자 비밀번호가 아직 설정되지 않았어요.' }, 500);
  }
  const auth = request.headers.get('authorization') || '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!given || !(await samePassword(given, env.ADMIN_PASSWORD))) {
    return json({ error: '관리자 비밀번호가 맞지 않아요.' }, 401);
  }

  let body;
  try { body = await request.json(); } catch { return json({ error: '요청 형식이 올바르지 않아요.' }, 400); }
  const c = body.customer || {};
  const customer = {
    name: clip(c.name, MAX.name) || '손님',
    gender: clip(c.gender, MAX.gender),
    mbti: clip(c.mbti, MAX.mbti),
    worry: clip(c.worry, MAX.worry),
  };
  const chart = clip(body.chart, MAX.chart);
  if (!chart) return json({ error: '원국 자료가 비어 있어요. 먼저 원국을 계산해 주세요.' }, 400);
  const productId = Object.hasOwn(PRODUCTS, body.product) ? body.product : 'life';
  const product = PRODUCTS[productId];
  const partnerMode = Boolean(product.twoCharts) || body.target === '상대방';
  const partner = partnerMode ? (clip(c.partner, MAX.name) || '상대방') : '';
  if (productId === 'realme' && !/^[EI][NS][TF][JP]$/.test(customer.mbti)) {
    return json({ error: '진짜 나 리포트는 손님이 알고 있는 MBTI가 꼭 필요해요.' }, 400);
  }
  if (!TARGETS.includes(body.target ?? '나')) return json({ error: '풀이 대상이 올바르지 않아요.' }, 400);

  const user = userMessage({ productId, product, customer, partnerMode, partner, chart });

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const enc = new TextEncoder();
  const send = (controller, obj) => controller.enqueue(enc.encode(`${JSON.stringify(obj)}\n`));

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const s = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 64000, // 장 14~15개를 자세히 쓰면 글이 길어서 넉넉하게 둬요
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          thinking: { type: 'adaptive' },
          output_config: { effort: 'high' },
          system: systemFor(product),
          messages: [{ role: 'user', content: user }],
        });
        for await (const event of s) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            send(controller, { t: 'text', v: event.delta.text });
          } else if (event.type === 'content_block_start' && event.content_block.type === 'thinking') {
            send(controller, { t: 'thinking' });
          }
        }
        const msg = await s.finalMessage();
        send(controller, {
          t: 'done',
          product: productId,
          stop: msg.stop_reason,
          model: msg.model,
          usage: { input: msg.usage.input_tokens, output: msg.usage.output_tokens },
        });
      } catch (err) {
        let message = '초안을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.';
        if (err instanceof Anthropic.AuthenticationError) message = 'API 키가 맞지 않아요. Cloudflare에 넣은 키를 확인해 주세요.';
        else if (err instanceof Anthropic.PermissionDeniedError) message = 'API 키에 권한이 없어요. Anthropic 콘솔의 결제·권한을 확인해 주세요.';
        else if (err instanceof Anthropic.RateLimitError) message = '요청이 많아 잠시 막혔어요. 1분쯤 뒤 다시 시도해 주세요.';
        else if (err instanceof Anthropic.BadRequestError) message = `요청이 거절됐어요: ${err.message}`;
        else if (err instanceof Anthropic.APIError) message = `Anthropic 서버 오류(${err.status})예요. 잠시 뒤 다시 시도해 주세요.`;
        send(controller, { t: 'error', v: message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export function onRequestGet() {
  return json({ error: 'POST로만 쓸 수 있어요.' }, 405);
}
