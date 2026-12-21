/*
 * 테스트 결제 처리 (Cloudflare Pages Function)
 * POST /api/test-pay  — 작업실(admin.html)의 "자동 발송 테스트"에서만 불러요. Authorization: Bearer <ADMIN_PASSWORD>
 *
 * DELIVERY_MODE 가 'live' 가 아닐 때만 동작해요. 실제 돈을 내지 않고, 결제가 확인된 것처럼 이후 흐름(쓰기 → 검사 → 메일)을 시험해요.
 * 테스트 모드에서는 손님 메일 대신 OPERATOR_EMAIL 로만 메일이 가요.
 */
import { getOrder } from '../../server/store.js';
import { markPaid } from '../../server/orders.js';
import { isLive } from '../../server/mail.js';
import { json, sameSecret, siteUrl } from '../../server/html.js';

export async function onRequestPost({ request, env, waitUntil }) {
  if (isLive(env)) return json({ error: '실제 발송 모드에서는 테스트 결제를 쓸 수 없어요.' }, 403);
  const auth = request.headers.get('authorization') || '';
  if (!env.ADMIN_PASSWORD || !(await sameSecret(auth.replace(/^Bearer /, ''), env.ADMIN_PASSWORD))) return json({ error: '관리자 비밀번호가 맞지 않아요.' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: '요청 형식이 올바르지 않아요.' }, 400); }
  const order = await getOrder(env, String(body.orderNo || '').trim().toUpperCase());
  if (!order) return json({ error: '그 주문번호를 찾지 못했어요. 결제 전 주문은 3일 뒤 지워져요.' }, 404);
  if (!order.test) return json({ error: '실제 발송 모드에서 받은 주문이라 테스트 결제로 처리할 수 없어요.' }, 403);
  const r = await markPaid(env, order, { price: order.price, mulNo: 'TEST' }, siteUrl(env, request), (p) => waitUntil(p));
  return json({ result: r, status: r === 'paid' ? '결제 확인으로 처리했어요. 서월이 쓰기 시작했어요.' : '이미 처리된 주문이에요.' });
}
