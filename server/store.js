/* 주문 저장소 (Cloudflare KV, 바인딩 이름 ORDERS)
 *
 * 키
 *   o:<주문번호>  주문 한 건. 결제 전에는 3일 뒤 저절로 지워져요.
 *                 리포트가 완성되면 이름·이메일·생년월일·고민을 지우고 주문번호·상품·금액·날짜만 남겨요.
 *   t:<토큰>      손님 리포트 링크의 토큰 → 주문번호
 *   r:<토큰>      완성된 리포트(HTML). reportDays 일 뒤 저절로 지워져요.
 *   q:<주문번호>  아직 끝나지 않은 주문 목록 (정기 확인용)
 */

const DAY = 24 * 60 * 60;

export const keys = {
  order: (no) => `o:${no}`,
  token: (t) => `t:${t}`,
  report: (t) => `r:${t}`,
  queue: (no) => `q:${no}`,
};

export const requireKv = (env) => {
  if (!env.ORDERS) throw new Error('KV 저장소(ORDERS)가 연결되지 않았어요.');
  return env.ORDERS;
};

export async function getOrder(env, no) {
  if (!/^SM\d{6}-[A-Z0-9]{6}$/.test(String(no || ''))) return null;
  const raw = await requireKv(env).get(keys.order(no));
  return raw ? JSON.parse(raw) : null;
}

export async function putOrder(env, order, ttlDays) {
  order.updatedAt = new Date().toISOString();
  const opts = ttlDays ? { expirationTtl: Math.round(ttlDays * DAY) } : {};
  await requireKv(env).put(keys.order(order.no), JSON.stringify(order), opts);
  return order;
}

export async function orderNoForToken(env, token) {
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(String(token || ''))) return null;
  return requireKv(env).get(keys.token(token));
}

export const putToken = (env, token, no, days) => requireKv(env).put(keys.token(token), no, { expirationTtl: Math.round(days * DAY) });
export const putReport = (env, token, report, days) => requireKv(env).put(keys.report(token), JSON.stringify(report), { expirationTtl: Math.round(days * DAY) });
export async function getReport(env, token) {
  const raw = await requireKv(env).get(keys.report(token));
  return raw ? JSON.parse(raw) : null;
}
export const deleteReport = (env, token) => requireKv(env).delete(keys.report(token));

export const enqueue = (env, no) => requireKv(env).put(keys.queue(no), '1', { expirationTtl: 14 * DAY });
export const dequeue = (env, no) => requireKv(env).delete(keys.queue(no));
export async function queued(env, limit = 20) {
  const list = await requireKv(env).list({ prefix: 'q:', limit });
  return list.keys.map((k) => k.name.slice(2));
}

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const newToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)));

export const newOrderNo = (now = new Date()) => {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint8Array(6));
  const tail = Array.from(r, (b) => ABC[b % ABC.length]).join('');
  return `SM${String(kst.getUTCFullYear()).slice(2)}${p(kst.getUTCMonth() + 1)}${p(kst.getUTCDate())}-${tail}`;
};

/* 리포트가 완성되거나 취소되면 손님 개인정보를 지운 기록만 남겨요 */
export const minimal = (order, extra = {}) => ({
  v: order.v,
  no: order.no,
  token: order.token, // 환불 때 리포트를 지우려고 남겨요 (개인정보 아님)
  product: order.product,
  price: order.price,
  status: order.status,
  createdAt: order.createdAt,
  paidAt: order.paidAt || null,
  mulNo: order.mulNo || null,
  coupon: order.coupon || null,
  test: Boolean(order.test),
  ...extra,
});
