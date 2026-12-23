// 오픈 특가와 1월 5일 정가 변경 확인.  node tests/pricing-check.mjs
import assert from 'node:assert/strict';
import '../config.js';
import '../pricing.js';

const C = globalThis.STARMAP_CONFIG;
const { pricing } = globalThis.StarmapPricing;
const p = (id) => C.products.find((x) => x.id === id);
const at = (s) => `${s}+09:00`;

assert.equal(C.products.length, 7);
assert.deepEqual(C.products.map((y) => [y.id, y.nextPrice]), [['life', 19900], ['hidden', 14900], ['love', 14900], ['lead', 14900], ['realme', 14900], ['now', 14900], ['crush', 19900]]);
assert.equal(pricing(p('life'), at('2026-12-22T23:59:00')).price, 19900);
assert.equal(pricing(p('life'), at('2026-12-22T23:59:00')).sale, null);
let x = pricing(p('life'), at('2026-12-23T00:00:00'));
assert.deepEqual([x.price, x.regular, x.regularFrom], [9900, 19900, '2027-01-05']);
assert.equal(pricing(p('crush'), at('2026-12-30T12:00:00')).regular, 19900);
x = pricing(p('hidden'), at('2027-01-04T23:59:00'));
assert.deepEqual([x.price, x.regular], [9900, 14900]);
x = pricing(p('hidden'), at('2027-01-05T00:00:00'));
assert.deepEqual([x.price, x.regular, x.sale], [14900, null, null]);
for (const y of C.products) {
  const r = pricing(y, at('2026-12-25T09:00:00'));
  assert.equal(r.price, C.sale.price);
  assert.ok(!('was' in r), '줄 긋는 이전 가격은 없어요');
  const after = pricing(y, at('2027-01-05T09:00:00')).price;
  assert.equal(after, r.regular, `${y.id}: 이벤트 중 보인 정가가 1월 5일 실제 가격과 같아요`);
  assert.ok(C.payappLinks[after], `${y.id}: 1월 5일 가격 ${after}원 결제 링크가 있어요`);
}
assert.ok(/^https:\/\//.test(C.sale.payappUrl));
console.log('가격 확인 통과: 12/23~1/4 전 상품 9,900원(정가는 1/5 실제 가격), 1/5부터 새 정가, 모든 새 가격에 결제 링크 있음');
