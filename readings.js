/* 풀이 목록 페이지 */

/* 예전 상품 주소(#sig-charm 등)로 오면 가장 가까운 새 상품 카드로 옮겨요 (config.js 의 oldProducts) */
(function oldCards() {
  const id = decodeURIComponent(location.hash.slice(1));
  const old = ((window.STARMAP_CONFIG || {}).oldProducts) || {};
  const m = /^sig-([a-z]+)$/.exec(id);
  if (m && !document.getElementById(id) && old[m[1]]) location.replace(`#sig-${old[m[1]]}`);
})();
/* ---------- 상품 카드: 목차 보기 ----------
   각 카드 아래에 리포트 목차(장 제목)를 접어서 붙여요. 목차는 toc.js (server/prompts.js 에서 만든 것)에서 와요. */
(function addTocs() {
  const toc = window.STARMAP_TOC || {};
  document.querySelectorAll('.sig-card[data-product]').forEach((card) => {
    const list = toc[card.dataset.product];
    const foot = card.querySelector('.sig-foot');
    if (!list || !foot) return;
    const box = document.createElement('details');
    box.className = 'sig-toc';
    const summary = document.createElement('summary');
    summary.textContent = `목차 보기 · ${list.length}개 장, 장마다 새 쪽에서 시작`;
    const ol = document.createElement('ol');
    list.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ol.appendChild(li); });
    box.append(summary, ol);
    card.insertBefore(box, foot);
  });
})();

/* 신청서가 아직 닫혀 있으면 인생 지도 카드의 안내 문구도 바꿔요 (버튼 글자는 site-common.js 가 바꿔요) */
(function buyNote() {
  const site = window.StarmapSite;
  const note = document.querySelector('#buy-note');
  if (site && note && !site.acceptsOrders()) note.textContent = '곧 신청을 받아요. 지금은 무료 풀이를 먼저 받아 보세요.';
})();
