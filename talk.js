/* ==========================================================
   서월이 풀이해 주는 화면 (화면 전용)
   서월 그림을 화면 가득 세워 두고, 아래 캡션에 서월의 말을 한 마디씩 띄워요.
   무료 풀이(reading.html)와 결제 후 리포트(report.html)가 같은 화면을 써요.

   장면: { pose, title, lines: [말, ...], visual?, visualAt?, tease?, locked?, actions? }
   - 말(line): 이미 이스케이프된 HTML 문자열이거나 { nodes: [Node, ...] } 예요.
   - visual: HTML 문자열이나 Node 배열. visualAt 번째 말부터 캡션 위에 함께 보여요.
   - tease / locked: 장면의 마지막 말에서, 이어지는 한 줄과 흐리게 가린 글을 보여요.
   - actions: 마지막 말에서 보여 줄 버튼 HTML이에요.
   ========================================================== */
(function (root) {
  'use strict';

  const LOCKED = '이 부분은 리포트에서 이어서 읽을 수 있어요. 서월이 원국과 대운을 함께 살펴 한 문장씩 정성껏 풀어 드려요. 지금은 앞부분만 살짝 열어 두었어요. 별의 기록은 천천히 읽을수록 더 선명해져요.';

  const put = (box, v) => {
    box.replaceChildren();
    if (!v) return;
    if (typeof v === 'string') box.innerHTML = v; // 이 파일을 부르는 쪽에서 이스케이프한 HTML이에요
    else v.forEach((n) => box.appendChild(n.cloneNode(true)));
  };

  function play(host, scenes, { brand = '별의지도 · STAR MAP', homeHref = 'index.html', onEnd } = {}) {
    if (!host || !scenes.length) return null;
    host.classList.add('talk-screen');
    host.innerHTML = `
      <div class="talk-stage" aria-hidden="true"></div>
      <header class="talk-top">
        <a class="talk-brand" href="${homeHref}">${brand}</a>
        <span class="talk-dots" aria-hidden="true">${scenes.map(() => '<i></i>').join('')}</span>
      </header>
      <div class="talk-bottom">
        <div class="talk-visual"></div>
        <section class="talk-caption" aria-live="polite">
          <div class="talk-body">
            <p class="talk-title"></p>
            <div class="talk-line"></div>
            <div class="talk-after"></div>
          </div>
        </section>
        <nav class="talk-nav">
          <button class="talk-btn talk-prev" type="button">‹ 이전</button>
          <span class="talk-count"></span>
          <button class="talk-btn talk-next" type="button">다음 ›</button>
        </nav>
      </div>`;
    const stage = root.StarmapStage ? root.StarmapStage.mount(host.querySelector('.talk-stage'), { pose: scenes[0].pose }) : null;
    if (root.StarmapStage) root.StarmapStage.preload(scenes.map((s) => s.pose));
    const $ = (sel) => host.querySelector(sel);
    const visual = $('.talk-visual');
    const caption = $('.talk-caption');
    const lineBox = $('.talk-line');
    const after = $('.talk-after');
    const prev = $('.talk-prev');
    const next = $('.talk-next');
    const dots = [...host.querySelectorAll('.talk-dots i')];
    let si = 0;
    let li = 0;

    const render = () => {
      const sc = scenes[si];
      const last = li === sc.lines.length - 1;
      if (stage) stage.pose(sc.pose);
      $('.talk-title').textContent = sc.title || '';
      const line = sc.lines[li];
      if (line && line.nodes) put(lineBox, line.nodes); else put(lineBox, line || '');
      const showVisual = sc.visual && li >= (sc.visualAt || 0);
      put(visual, showVisual ? sc.visual : '');
      visual.hidden = !showVisual;
      let tail = '';
      if (last && sc.tease) tail += `<p class="talk-tease">${sc.tease}</p>`;
      if (last && (sc.locked || sc.tease)) tail += `<p class="talk-locked" aria-hidden="true">${LOCKED}</p>`;
      if (last && sc.actions) tail += `<div class="talk-actions">${sc.actions}</div>`;
      after.innerHTML = tail;
      caption.classList.remove('is-in');
      void caption.offsetWidth; // 말이 바뀔 때마다 부드럽게 다시 떠올라요
      caption.classList.add('is-in');
      $('.talk-body').scrollTop = 0;
      dots.forEach((d, k) => d.classList.toggle('is-on', k === si));
      $('.talk-count').textContent = `${si + 1} / ${scenes.length}`;
      prev.disabled = si === 0 && li === 0;
      const end = si === scenes.length - 1 && last;
      next.disabled = end;
      next.textContent = last && !end ? '다음 이야기 ›' : '다음 ›';
      if (end && onEnd) onEnd(host);
    };
    const forward = () => {
      if (li < scenes[si].lines.length - 1) li += 1;
      else if (si < scenes.length - 1) { si += 1; li = 0; } else return;
      render();
    };
    const back = () => {
      if (li > 0) li -= 1;
      else if (si > 0) { si -= 1; li = scenes[si].lines.length - 1; } else return;
      render();
    };
    next.addEventListener('click', forward);
    prev.addEventListener('click', back);
    /* 서월이나 캡션을 눌러도 다음 말로 넘어가요 */
    host.querySelector('.talk-stage').addEventListener('click', forward);
    caption.addEventListener('click', (e) => { if (!e.target.closest('a, button')) forward(); });
    document.addEventListener('keydown', (e) => {
      if (!host.isConnected || host.hidden || e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); forward(); }
      if (e.key === 'ArrowLeft') back();
    });
    let x0 = null;
    host.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    host.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 60) (dx < 0 ? forward : back)();
    }, { passive: true });
    render();
    return { forward, back, goScene: (i) => { si = Math.max(0, Math.min(scenes.length - 1, i)); li = 0; render(); } };
  }

  root.StarmapTalk = { play, LOCKED };
})(typeof window !== 'undefined' ? window : globalThis);
