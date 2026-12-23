// 이벤트 코드 확인: 가짜 KV로 만들기 → 확인 → 사용 → 다시 사용 막기 → 되돌리기를 시험해요.  node tests/coupon-check.mjs
import assert from 'node:assert/strict';
import { onRequestPost as coupon } from '../functions/api/coupon.js';
import { onRequestPost as admin } from '../functions/api/coupons.js';

const store = new Map();
const ORDERS = {
  async get(k) { return store.has(k) ? store.get(k).v : null; },
  async put(k, v, o = {}) { store.set(k, { v, m: o.metadata }); },
  async delete(k) { store.delete(k); },
  async list({ prefix }) { return { keys: [...store].filter(([k]) => k.startsWith(prefix)).map(([name, x]) => ({ name, metadata: x.m })), list_complete: true }; },
};
const env = { ORDERS, ADMIN_PASSWORD: 'pw', COUPON_PAYAPP_URL: 'https://www.payapp.kr/L/TEST99' };
const call = async (fn, body, headers = {}) => {
  const res = await fn({ request: new Request('https://x/api', { method: 'POST', headers, body: JSON.stringify(body) }), env });
  return { status: res.status, body: await res.json() };
};
const auth = { authorization: 'Bearer pw' };
let n = 0; const ok = (m) => { n += 1; console.log(`✓ ${m}`); };

let r = await call(admin, { action: 'create', count: 3, kind: 'discount', expires: '2099-01-17' }, { authorization: 'Bearer no' });
assert.equal(r.status, 401); ok('틀린 비밀번호는 막아요');
r = await call(admin, { action: 'create', count: 3, kind: 'discount', label: '테스트', expires: '2099-01-17' }, auth);
assert.equal(r.body.codes.length, 3); assert.match(r.body.codes[0], /^SW-[A-Z2-9]{4}-[A-Z2-9]{4}$/); ok('할인 코드 3개를 만들어요');
const [c1, c2] = r.body.codes;

r = await call(coupon, { action: 'check', code: c1.toLowerCase().replace(/-/g, ' ') });
assert.equal(r.body.ok, true); assert.equal(r.body.price, 9900); assert.equal(r.body.payUrl, undefined); ok('확인만 할 때는 결제 링크를 안 보여요 (소문자·띄어쓰기도 돼요)');
r = await call(coupon, { action: 'check', code: 'SW-AAAA-BBBB' });
assert.equal(r.body.ok, false); ok('없는 코드는 막아요');

r = await call(coupon, { action: 'redeem', code: c1, product: 'life', orderNo: 'SM261223-AB12' });
assert.equal(r.body.ok, true); assert.equal(r.body.payUrl, env.COUPON_PAYAPP_URL); ok('사용하면 9,900원 결제 링크를 줘요');
r = await call(coupon, { action: 'redeem', code: c1, product: 'charm', orderNo: 'SM261223-ZZ99' });
assert.equal(r.status, 409); assert.match(r.body.error, /이미 사용/); ok('같은 코드는 두 번 못 써요');
r = await call(coupon, { action: 'release', code: c1, orderNo: 'SM261223-ZZ99' });
assert.equal(r.body.ok, false); ok('다른 주문번호로는 되돌릴 수 없어요');
r = await call(coupon, { action: 'release', code: c1, orderNo: 'SM261223-AB12' });
assert.equal(r.body.ok, true);
r = await call(coupon, { action: 'check', code: c1 });
assert.equal(r.body.ok, true); ok('신청서가 안 갔을 때는 같은 주문번호로 되돌려요');

r = await call(coupon, { action: 'redeem', code: c2, product: 'nothing', orderNo: 'SM261223-AB12' });
assert.equal(r.status, 400); ok('없는 상품은 막아요');

r = await call(admin, { action: 'create', count: 1, kind: 'free', expires: '2099-01-17' }, auth);
r = await call(coupon, { action: 'redeem', code: r.body.codes[0], product: 'match', orderNo: 'SM261223-FR01' });
assert.equal(r.body.kind, 'free'); assert.equal(r.body.price, 0); assert.equal(r.body.payUrl, ''); ok('당첨 코드는 결제 링크 없이 0원이에요');

const noUrl = { ...env, COUPON_PAYAPP_URL: '' };
r = await coupon({ request: new Request('https://x', { method: 'POST', body: JSON.stringify({ action: 'redeem', code: c2, product: 'life', orderNo: 'SM261223-AB13' }) }), env: noUrl });
assert.equal(r.status, 503);
r = await call(coupon, { action: 'check', code: c2 });
assert.equal(r.body.ok, true); ok('결제 링크 설정이 없으면 코드를 쓰지 않고 멈춰요');

// 기한 지난 코드
const k = [...store.keys()].find((x) => x.endsWith(c2.replace(/^SW-|-/g, '')));
const old = JSON.parse(store.get(k).v); old.expiresAt = '2020-01-01T00:00:00Z'; store.set(k, { v: JSON.stringify(old) });
r = await call(coupon, { action: 'check', code: c2 });
assert.match(r.body.error, /기한/); ok('기한 지난 코드는 막아요');

r = await call(admin, { action: 'list' }, auth);
assert.equal(r.body.coupons.length, 4); assert.equal(r.body.coupons.filter((c) => c.s === 'used').length, 1); ok('목록에서 사용 여부를 봐요');

console.log(`이벤트 코드 확인 ${n}개 통과`);
