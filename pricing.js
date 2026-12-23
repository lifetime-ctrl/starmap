/* 가격 계산 (홈페이지와 서버가 같이 써요). 값은 config.js 의 products[].price / nextPrice, sale, newPriceFrom 에서 바꿔요.
 * 날짜는 모두 한국 시간 기준이에요.
 *   - 할인 기간(sale.from ~ sale.until)에는 모든 상품이 sale.price 원이고, 지금 실제 판매가에 줄을 그어 보여요.
 *   - newPriceFrom 날부터는 nextPrice 가 있는 상품의 정가가 nextPrice 로 바뀌어요.
 */
(function (root) {
  const kstDay = (now) => new Date((now ? new Date(now) : new Date()).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const conf = () => root.STARMAP_CONFIG || {};

  /* p: 상품, now: 시각(시험용) → { price: 손님이 내는 금액, was: 줄 그을 금액, next: 곧 바뀔 정가, nextFrom, sale } */
  function pricing(p, now) {
    if (!p || !p.price) return { price: null, was: null, next: null, nextFrom: null, sale: null };
    const C = conf();
    const day = kstDay(now);
    const from = C.newPriceFrom || '';
    const changed = Boolean(from && p.nextPrice && day >= from);
    const list = changed ? p.nextPrice : p.price;
    const s = C.sale;
    const saleOn = Boolean(s && s.price && day >= s.from && day <= s.until && list > s.price);
    return {
      price: saleOn ? s.price : list,
      was: saleOn ? list : null,
      next: !changed && from && p.nextPrice && p.nextPrice !== p.price ? p.nextPrice : null,
      nextFrom: !changed && from ? from : null,
      sale: saleOn ? s : null,
    };
  }
  const api = { pricing, kstDay };
  root.StarmapPricing = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
