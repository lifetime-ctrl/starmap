/* 일회용 할인·당첨 코드 (Cloudflare KV, 바인딩 이름 ORDERS 를 같이 써요)
 *
 * 키  c:<코드 8자리>  → { code, kind, price, label, createdAt, expiresAt, usedAt, product, orderNo }
 *     kind: 'discount' = 모든 상품 price(기본 9,900원) / 'free' = 당첨(무료, 결제 없음)
 * 코드는 저장소(GitHub)에 적지 않고 이 저장소(KV)에만 있어요.
 * 9,900원 결제 링크도 Cloudflare 설정 COUPON_PAYAPP_URL 에만 넣어요(공개 코드에 적지 않아요).
 */
import { requireKv } from './store.js';

const DAY = 24 * 60 * 60;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0·O·1·I 빼고
export const DISCOUNT_PRICE = 9900;
const RELEASE_MINUTES = 30;

/* 손님이 적은 코드를 정리해요: 대문자, 공백·하이픈 빼기, 접두어 SW 빼기 */
export function normalize(raw) {
  let s = String(raw || '').toUpperCase().replace(/[\s-]/g, '');
  if (s.startsWith('SW') && s.length === 10) s = s.slice(2);
  return /^[A-Z2-9]{8}$/.test(s) ? s : '';
}
export const pretty = (c) => `SW-${c.slice(0, 4)}-${c.slice(4)}`;
const key = (c) => `c:${c}`;

export function newCode() {
  const r = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(r, (b) => ABC[b % ABC.length]).join('');
}

const meta = (c) => ({ s: c.usedAt ? 'used' : 'new', k: c.kind, l: c.label, e: c.expiresAt, u: c.usedAt || '', p: c.product || '', o: c.orderNo || '' });

async function save(env, c) {
  const end = Date.parse(c.expiresAt);
  // 기한이 지나고 30일 더 두었다가 저절로 지워져요 (사용 기록 확인용)
  const ttl = Math.max(60, Math.round((end - Date.now()) / 1000) + 30 * DAY);
  await requireKv(env).put(key(c.code), JSON.stringify(c), { expirationTtl: ttl, metadata: meta(c) });
  return c;
}

export async function getCoupon(env, raw) {
  const code = normalize(raw);
  if (!code) return null;
  const v = await requireKv(env).get(key(code));
  return v ? JSON.parse(v) : null;
}

/* 손님 화면용 상태: ok 이면 쓸 수 있어요 */
export function stateOf(c, now = Date.now()) {
  if (!c) return { ok: false, error: '없는 코드예요. 받은 코드를 다시 확인해 주세요.' };
  if (c.usedAt) return { ok: false, error: '이미 사용한 코드예요. 코드는 한 번만 쓸 수 있어요.' };
  if (Date.parse(c.expiresAt) < now) return { ok: false, error: '사용 기한이 지난 코드예요.' };
  return { ok: true, kind: c.kind, price: c.price, expiresAt: c.expiresAt };
}

export async function createCoupons(env, { count, kind, label, expiresAt }) {
  const n = Math.min(Math.max(Number(count) || 0, 1), 200);
  const k = kind === 'free' ? 'free' : 'discount';
  const made = [];
  for (let i = 0; i < n; i += 1) {
    let code = newCode();
    // 같은 코드가 이미 있으면 다시 뽑아요 (거의 일어나지 않아요)
    // eslint-disable-next-line no-await-in-loop
    while (await requireKv(env).get(key(code))) code = newCode();
    const c = {
      code, kind: k, price: k === 'free' ? 0 : DISCOUNT_PRICE,
      label: String(label || '').slice(0, 40), createdAt: new Date().toISOString(),
      expiresAt, usedAt: null, product: null, orderNo: null,
    };
    // eslint-disable-next-line no-await-in-loop
    await save(env, c);
    made.push(c);
  }
  return made;
}

/* 신청서를 보낼 때 코드를 '사용함'으로 바꿔요 */
export async function redeem(env, raw, { product, orderNo }) {
  const c = await getCoupon(env, raw);
  const st = stateOf(c);
  if (!st.ok) return st;
  c.usedAt = new Date().toISOString();
  c.product = String(product || '').slice(0, 20);
  c.orderNo = String(orderNo || '').slice(0, 20);
  await save(env, c);
  return { ok: true, coupon: c };
}

/* 신청서가 끝내 안 갔을 때만, 같은 주문번호로 30분 안에 되돌려요 */
export async function release(env, raw, { orderNo }) {
  const c = await getCoupon(env, raw);
  if (!c || !c.usedAt || c.orderNo !== String(orderNo || '')) return false;
  if (Date.now() - Date.parse(c.usedAt) > RELEASE_MINUTES * 60 * 1000) return false;
  c.usedAt = null; c.product = null; c.orderNo = null;
  await save(env, c);
  return true;
}

export async function listCoupons(env) {
  const out = [];
  let cursor;
  do {
    // eslint-disable-next-line no-await-in-loop
    const page = await requireKv(env).list({ prefix: 'c:', cursor, limit: 1000 });
    page.keys.forEach((k) => out.push({ code: k.name.slice(2), ...(k.metadata || {}) }));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && out.length < 3000);
  return out;
}
