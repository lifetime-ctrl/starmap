/* 모든 페이지 공통: 가격, 사업자 정보, 약관 빈칸을 config.js 값으로 채워요 */
(function () {
  const C = window.STARMAP_CONFIG || {};
  const PRODUCTS = Array.isArray(C.products) ? C.products : [];
  const P = PRODUCTS[0] || {};
  const B = C.business || {};
  const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`;
  const BLANK = '등록 후 기재';
  const SOON = '가격 준비 중';
  const pricing = (p) => (window.StarmapPricing ? window.StarmapPricing.pricing(p) : { price: p && p.price, was: null, next: null, sale: null });
  const priceOf = (p) => pricing(p).price;
  const priceText = (p) => (p && p.price ? won(priceOf(p)) : SOON);
  const md = (day) => { const [, m, d] = String(day).split('-').map(Number); return `${m}월 ${d}일`; };
  /* 할인 중이면 <s>지금 판매가</s> 이벤트가, 그 아래 곧 바뀔 정가를 작게 보여요 (숫자만 넣어서 안전해요) */
  const priceHtml = (p) => {
    if (!p || !p.price) return SOON;
    const x = pricing(p);
    let html = '';
    if (x.was) html += `<s class="price-was">${won(x.was)}</s> `;
    html += `<span class="price-now">${won(x.price)}</span>`;
    if (x.sale) html += `<em class="price-tag">${x.sale.name || '할인'} ~${md(x.sale.until)}</em>`;
    if (x.next) html += `<small class="price-next">${md(x.nextFrom)}부터 정가 ${won(x.next)}</small>`;
    return html;
  };
  const findProduct = (id) => PRODUCTS.find((p) => p.id === id) || null;

  const values = {
    price: priceText(P),
    deliveryDays: C.deliveryDays ? String(C.deliveryDays) : '',
    pages: P.pages || '',
    productName: P.name || '',
    tradeName: B.tradeName || BLANK,
    owner: B.owner || BLANK,
    regNo: B.regNo || BLANK,
    mailOrderNo: B.mailOrderNo || BLANK,
    address: B.address || '',
    email: B.email || BLANK,
    phone: B.phone || '',
    privacyOfficer: B.privacyOfficer || BLANK,
    policyDate: C.policyDate || BLANK,
  };

  /* 상품별 가격: data-product-price="charm" 처럼 상품 id를 적어요 */
  document.querySelectorAll('[data-product-price]').forEach((el) => {
    const p = findProduct(el.dataset.productPrice);
    el.innerHTML = priceHtml(p);
    el.classList.toggle('is-blank', !(p && p.price));
    el.classList.toggle('is-sale', Boolean(p && p.price && pricing(p).was));
  });

  /* 문의: 메일 주소를 적지 않았으면 '문의하기' 버튼(문의 페이지)으로 보여요. 메일 주소는 화면과 코드에 나오지 않아요 */
  const contactPage = !B.email && C.web3formsKey;
  if (contactPage) {
    document.querySelectorAll('[data-config="email"]').forEach((el) => {
      const a = document.createElement('a');
      a.href = 'contact.html';
      a.className = 'contact-link';
      a.textContent = '문의하기';
      el.replaceChildren(a);
      el.removeAttribute('data-config');
    });
  }

  document.querySelectorAll('[data-config]').forEach((el) => {
    const v = values[el.dataset.config];
    if (v === undefined) return;
    el.textContent = v;
    if (v === BLANK) el.classList.add('is-blank-value');
  });

  /* 전화번호·주소가 비어 있으면 그 줄을 숨겨요 */
  document.querySelectorAll('[data-hide-if-empty]').forEach((el) => {
    if (!values[el.dataset.hideIfEmpty]) el.hidden = true;
  });

  const year = document.querySelector('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());

  const https = (u) => (/^https:\/\//.test(u || '') ? u : '');
  window.StarmapSite = {
    values, won, products: PRODUCTS, findProduct, priceText, priceHtml, priceOf, pricing,
    acceptsOrders: () => Boolean(C.web3formsKey),
    /* 할인 중이면 할인 결제 링크, 아니면 상품 링크 → 손님이 낼 금액의 링크 → 공통 링크 */
    payUrl: (p) => {
      if (!p || !p.price) return '';
      const x = pricing(p);
      if (x.sale) return https(x.sale.payappUrl) || https((C.payappLinks || {})[x.price]);
      return (x.price === p.price && https(p.payappUrl)) || https((C.payappLinks || {})[x.price]) || https(C.payappUrl);
    },
  };
})();
