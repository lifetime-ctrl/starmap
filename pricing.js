/* 가격 계산 (홈페이지와 서버가 같이 써요). 값은 config.js 의 products[].price / nextPrice, sale, newPriceFrom 에서 바꿔요.
 * 날짜는 모두 한국 시간 기준이에요.
 *   - 할인 기간(sale.from ~ sale.until)에는 모든 상품이 sale.price 원이고, '정가 ○원 (○월 ○일부터)'을 작게 같이 보여요. 줄 긋는 가격은 없어요.
 *   - newPriceFrom 날부터는 nextPrice 가 있는 상품의 정가가 nextPrice 로 바뀌어요.
 */
(function (root) {
  const kstDay = (now) => new Date((now ? new Date(now) : new Date()).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const conf = () => root.STARMAP_CONFIG || {};

  /* p: 상품, now: 시각(시험용)
   * → { price: 손님이 내는 금액, regular: 할인 중일 때 함께 보일 정가, regularFrom: 그 정가가 시작되는 날, sale }
   * 줄 긋는 '이전 가격'은 만들지 않아요. 실제로 그 가격에 판 적이 없어서, 할인 전 가격처럼 보이면 안 되기 때문이에요. */
  function pricing(p, now) {
    if (!p || !p.price) return { price: null, regular: null, regularFrom: null, sale: null };
    const C = conf();
    const day = kstDay(now);
    const from = C.newPriceFrom || '';
    const changed = Boolean(from && p.nextPrice && day >= from);
    const list = changed ? p.nextPrice : p.price;
    const regular = p.nextPrice || p.price; // 이벤트가 끝난 뒤의 정가
    const s = C.sale;
    const saleOn = Boolean(s && s.price && day >= s.from && day <= s.until && regular > s.price);
    return {
      price: saleOn ? s.price : list,
      regular: saleOn ? regular : null,
      regularFrom: saleOn && !changed && p.nextPrice && from ? from : null,
      sale: saleOn ? s : null,
    };
  }
  const api = { pricing, kstDay };
  root.StarmapPricing = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
