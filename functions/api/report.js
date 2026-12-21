/*
 * 손님 리포트 보기 (Cloudflare Pages Function)
 * GET /api/report?t=<토큰>  — report.html 이 불러요. 토큰을 아는 사람만 볼 수 있어요.
 *
 * 리포트가 아직 쓰는 중이면, 이때 다 썼는지 확인하고(다 썼으면 검사 후 완성) 지금 상태를 알려 줘요.
 */
import { orderNoForToken, getOrder, getReport } from '../../server/store.js';
import { advance } from '../../server/pipeline.js';
import { json, siteUrl } from '../../server/html.js';
import { productById } from '../../server/intake.js';

const NO_INDEX = { 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' };

export async function onRequestGet({ request, env }) {
  if (!env.ORDERS) return json({ state: 'unavailable' }, 503, NO_INDEX);
  const token = new URL(request.url).searchParams.get('t');
  const no = await orderNoForToken(env, token);
  if (!no) return json({ state: 'gone' }, 404, NO_INDEX);
  let order = await getOrder(env, no);
  if (!order) return json({ state: 'gone' }, 404, NO_INDEX);

  if (['paid', 'writing', 'reviewing'].includes(order.status)) {
    try { order = (await advance(env, no, siteUrl(env, request))) || order; } catch (err) { console.error(`advance ${no}: ${err.message}`); }
  }
  const product = productById(order.product);
  const base = { state: order.status, orderNo: order.no, product: product ? product.name : '' };
  if (order.status === 'ready') {
    const report = await getReport(env, token);
    if (!report) return json({ ...base, state: 'expired' }, 410, NO_INDEX);
    return json({ ...base, html: report.html, title: report.title, readyAt: report.readyAt, days: report.days }, 200, NO_INDEX);
  }
  return json(base, 200, NO_INDEX);
}
