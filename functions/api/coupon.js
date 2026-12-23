/*
 * 일회용 코드 확인·사용 (Cloudflare Pages Function)
 * POST /api/coupon  — 신청서(order.js)가 불러요.
 *   { action: 'check',   code }                     코드가 쓸 수 있는지만 봐요 (쓰지 않아요)
 *   { action: 'redeem',  code, product, orderNo }   신청서를 보낼 때 코드를 '사용함'으로 바꾸고 결제 링크를 돌려줘요
 *   { action: 'release', code, orderNo }            신청서가 안 갔을 때 30분 안에 되돌려요
 *
 * 필요한 설정 (Cloudflare Pages > Settings):
 *   KV 바인딩 ORDERS            (자동 발송과 같은 저장소)
 *   COUPON_PAYAPP_URL (Secret) 9,900원 페이앱 결제 링크. 코드가 맞을 때만 손님에게 보여요.
 */
import '../../config.js';
import { json } from '../../server/html.js';
import { getCoupon, stateOf, redeem, release, pretty } from '../../server/coupons.js';

const ORDER_NO = /^SM\d{6}-[A-Z0-9]{4,6}$/;
const products = () => ((globalThis.STARMAP_CONFIG || {}).products || []);
const payUrl = (env) => (/^https:\/\/(www\.)?payapp\.kr\//.test(env.COUPON_PAYAPP_URL || '') ? env.COUPON_PAYAPP_URL : '');

export async function onRequestPost({ request, env }) {
  if (!env.ORDERS) return json({ ok: false, error: '할인 코드 확인이 아직 준비되지 않았어요. 잠시 뒤 다시 시도해 주세요.' }, 503);
  const raw = await request.text();
  if (raw.length > 1000) return json({ ok: false, error: '요청이 너무 길어요.' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ ok: false, error: '요청 형식이 올바르지 않아요.' }, 400); }
  const action = String(body.action || '');

  if (action === 'check') {
    const c = await getCoupon(env, body.code);
    const st = stateOf(c);
    if (st.ok && st.kind === 'discount' && !payUrl(env)) return json({ ok: false, error: '할인 결제가 아직 준비되지 않았어요. 잠시 뒤 다시 시도해 주세요.' }, 503);
    return json(st.ok ? { ...st, code: pretty(c.code) } : st);
  }

  const orderNo = String(body.orderNo || '').toUpperCase();
  if (!ORDER_NO.test(orderNo)) return json({ ok: false, error: '주문번호가 올바르지 않아요.' }, 400);

  if (action === 'redeem') {
    const product = products().find((p) => p.id === body.product && p.price);
    if (!product) return json({ ok: false, error: '상품을 다시 골라 주세요.' }, 400);
    const c = await getCoupon(env, body.code);
    const st = stateOf(c);
    if (!st.ok) return json(st, 409);
    if (c.kind === 'discount' && !payUrl(env)) return json({ ok: false, error: '할인 결제가 아직 준비되지 않았어요. 잠시 뒤 다시 시도해 주세요.' }, 503);
    const r = await redeem(env, body.code, { product: product.id, orderNo });
    if (!r.ok) return json(r, 409);
    return json({
      ok: true,
      kind: r.coupon.kind,
      price: r.coupon.price,
      code: pretty(r.coupon.code),
      payUrl: r.coupon.kind === 'discount' ? payUrl(env) : '',
    });
  }

  if (action === 'release') {
    const done = await release(env, body.code, { orderNo });
    return json({ ok: done });
  }

  return json({ ok: false, error: '알 수 없는 요청이에요.' }, 400);
}

export const onRequestGet = () => json({ error: 'POST로만 쓸 수 있어요.' }, 405);
