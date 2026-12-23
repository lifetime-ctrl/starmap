/*
 * 자동 발송용 신청서 접수 (Cloudflare Pages Function)
 * POST /api/order  — order.html 이 보내요.
 *
 * 신청서를 확인하고 원국을 계산해서, 결제 전 주문으로 저장해요(3일 뒤 저절로 지워져요).
 * 손님 정보는 은채 님 메일로 가지 않고 이 저장소에만 있어요.
 */
import { readIntake, IntakeError, priceNow } from '../../server/intake.js';
import { putOrder, putToken, newOrderNo, newToken } from '../../server/store.js';
import { isLive } from '../../server/mail.js';
import { json, siteUrl, sameSecret } from '../../server/html.js';
import { reportLink } from '../../server/pipeline.js';
import { getCoupon, stateOf, redeem } from '../../server/coupons.js';

const ready = (env) => Boolean(env.ORDERS && env.ANTHROPIC_API_KEY && env.RESEND_API_KEY && env.PAYAPP_USERID && env.PAYAPP_LINKKEY && env.PAYAPP_LINKVAL && env.DELIVERY_MODE);

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ error: '자동 접수가 아직 준비되지 않았어요. 잠시 뒤 다시 시도해 주세요.' }, 503);
  const raw = await request.text();
  if (raw.length > 8000) return json({ error: '신청서 내용이 너무 길어요.' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: '요청 형식이 올바르지 않아요.' }, 400); }
  if (body.botcheck) return json({ error: '신청서를 보내지 못했어요.' }, 400);
  // 테스트 모드에서는 은채 님(관리자 비밀번호를 아는 사람)의 테스트 주문만 받아요
  if (!isLive(env) && !(await sameSecret(body.testKey, env.ADMIN_PASSWORD))) {
    return json({ error: '지금은 자동 접수를 시험하는 중이라 관리자 비밀번호가 필요해요.' }, 403);
  }

  let intake;
  try {
    intake = readIntake(body);
  } catch (err) {
    if (err instanceof IntakeError) return json({ error: err.message }, 400);
    console.error(err);
    return json({ error: '신청서를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 500);
  }

  const no = newOrderNo();
  const token = newToken();

  /* 이벤트 코드: 할인 코드만 자동 접수에서 써요 (당첨 코드는 결제가 없어서 운영자가 직접 받아요) */
  let price = priceNow(intake.product);
  let couponCode = null;
  if (body.coupon) {
    const st = stateOf(await getCoupon(env, body.coupon));
    if (!st.ok) return json({ error: st.error }, 409);
    if (st.kind !== 'discount') return json({ error: '당첨 코드는 지금 자동 접수에서 쓸 수 없어요. 문의하기로 알려 주세요.' }, 400);
    const r = await redeem(env, body.coupon, { product: intake.product.id, orderNo: no });
    if (!r.ok) return json({ error: r.error }, 409);
    price = r.coupon.price;
    couponCode = r.coupon.code;
  }
  const order = {
    v: 1,
    no,
    token,
    status: 'awaiting_payment',
    product: intake.product.id,
    price,
    coupon: couponCode,
    email: intake.email,
    customer: intake.customer,
    partnerMode: intake.partnerMode,
    partner: intake.partner,
    chart: intake.chart,
    f: intake.f,
    test: !isLive(env),
    createdAt: new Date().toISOString(),
  };
  await putOrder(env, order, 3);
  await putToken(env, token, no, 3);

  return json({
    orderNo: no,
    token,
    price: order.price,
    goodname: `${intake.product.name} (${no})`,
    reportUrl: reportLink(siteUrl(env, request), token),
    feedbackUrl: `${siteUrl(env, request)}/api/payapp`,
    test: order.test,
  });
}

export const onRequestGet = () => json({ error: 'POST로만 쓸 수 있어요.' }, 405);
