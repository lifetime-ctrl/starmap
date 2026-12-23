// 오픈 이벤트와 1월 5일 정가 변경 확인.  node tests/pricing-check.mjs
import assert from 'node:assert/strict';
import '../config.js';
import '../pricing.js';

const C = globalThis.STARMAP_CONFIG;
const { pricing } = globalThis.StarmapPricing;
const p = (id) => C.products.find((x) => x.id === id);
const at = (s) => `${s}+09:00`;

assert.deepEqual([pricing(p('life'), at('2026-12-22T23:59:00')).price, pricing(p('life'), at('2026-12-22T23:59:00')).was], [14900, null]);
assert.equal(pricing(p('life'), at('2026-12-23T00:00:00')).price, 9900);
assert.equal(pricing(p('life'), at('2026-12-23T00:00:00')).was, 14900);
assert.equal(pricing(p('mbti'), at('2026-12-30T12:00:00')).was, 12900);
assert.equal(pricing(p('charm'), at('2027-01-04T23:59:00')).price, 9900);
assert.equal(pricing(p('charm'), at('2027-01-04T23:59:00')).next, 14900);
assert.equal(pricing(p('charm'), at('2027-01-05T00:00:00')).price, 14900);
assert.equal(pricing(p('charm'), at('2027-01-05T00:00:00')).was, null);
for (const x of C.products) {
  const after = pricing(x, at('2027-01-05T09:00:00')).price;
  assert.ok(C.payappLinks[after], `${x.id}: 1월 5일 가격 ${after}원 결제 링크가 있어요`);
  assert.equal(pricing(x, at('2026-12-25T09:00:00')).price, C.sale.price);
}
assert.ok(/^https:\/\//.test(C.sale.payappUrl));
console.log('가격 확인 통과: 12/23~1/4 전 상품 9,900원, 1/5부터 새 정가, 모든 새 가격에 결제 링크 있음');
