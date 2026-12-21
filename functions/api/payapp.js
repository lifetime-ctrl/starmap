/*
 * 페이앱 결제 통보 받기 (Cloudflare Pages Function)
 * POST /api/payapp  — 결제창의 feedbackurl. 페이앱 서버가 결제 상태가 바뀔 때마다 불러요.
 *
 * 연동 KEY·VALUE(와 결제 KEY)가 맞을 때만 믿어요. 응답 본문은 반드시 SUCCESS 여야 페이앱이 다시 보내지 않아요.
 */
import { verifyNotice, formToObject, PAY_STATE } from '../../server/payapp.js';
import { getOrder } from '../../server/store.js';
import { markPaid, markCancelled } from '../../server/orders.js';
import { siteUrl } from '../../server/html.js';

const text = (s, status = 200) => new Response(s, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export async function onRequestPost({ request, env, waitUntil }) {
  let n;
  try { n = await formToObject(request); } catch { return text('FAIL', 400); }
  const check = await verifyNotice(env, n);
  if (!check.ok) {
    console.warn(`payapp notice rejected: ${check.why}`);
    return text('FAIL', 403);
  }
  const order = await getOrder(env, n.var1);
  if (!order) {
    // 자동 발송 주문이 아니에요(예전 결제 링크 등). 페이앱이 계속 다시 보내지 않게 SUCCESS로 답해요.
    console.log(`payapp notice for unknown order: mul_no=${n.mul_no || ''}`);
    return text('SUCCESS');
  }
  const state = String(n.pay_state || '');
  if (state === PAY_STATE.PAID) {
    const r = await markPaid(env, order, { price: n.price, mulNo: n.mul_no }, siteUrl(env, request), (p) => waitUntil(p));
    console.log(`payapp paid ${order.no}: ${r}`);
  } else if ([...PAY_STATE.CANCELED, ...PAY_STATE.PARTIAL_CANCEL].includes(state)) {
    const r = await markCancelled(env, order, state);
    console.log(`payapp cancel ${order.no}: ${r}`);
  }
  return text('SUCCESS');
}

export const onRequestGet = () => text('POST only', 405);
