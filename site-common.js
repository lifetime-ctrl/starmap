/* 모든 페이지 공통: 가격, 사업자 정보, 약관 빈칸을 config.js 값으로 채워요 */
(function () {
  const C = window.STARMAP_CONFIG || {};
  const P = C.product || {};
  const B = C.business || {};
  const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`;
  const BLANK = '등록 후 기재';

  const values = {
    price: P.price ? won(P.price) : '',
    deliveryDays: P.deliveryDays ? String(P.deliveryDays) : '',
    pages: P.pages || '',
    productName: P.name || '',
    tradeName: B.tradeName || BLANK,
    owner: B.owner || BLANK,
    regNo: B.regNo || BLANK,
    mailOrderNo: B.mailOrderNo || BLANK,
    address: B.address || BLANK,
    email: B.email || BLANK,
    phone: B.phone || '',
    privacyOfficer: B.privacyOfficer || BLANK,
    policyDate: C.policyDate || BLANK,
  };

  document.querySelectorAll('[data-config]').forEach((el) => {
    const v = values[el.dataset.config];
    if (v === undefined) return;
    el.textContent = v;
    if (v === BLANK) el.classList.add('is-blank-value');
  });

  /* 전화번호가 비어 있으면 그 줄을 숨겨요 */
  document.querySelectorAll('[data-hide-if-empty]').forEach((el) => {
    if (!values[el.dataset.hideIfEmpty]) el.hidden = true;
  });

  const year = document.querySelector('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());

  window.StarmapSite = {
    values, won,
    acceptsOrders: () => Boolean(C.web3formsKey),
    payUrl: () => (/^https:\/\//.test(C.payappUrl || '') ? C.payappUrl : ''),
  };
})();
