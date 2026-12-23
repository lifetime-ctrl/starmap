/* ==========================================================
   상품 원판: 무료 풀이 옆(휴대폰에서는 아래)에서 상품 카드가 원판처럼 돌아가요.
   - 양옆 화살표, 아래 점, 키보드 ←/→, 휴대폰에서는 손가락으로 옆으로 밀어서 돌려요.
   - 옆에 보이는 카드를 누르면 그 카드가 가운데로 와요.
   - 자바스크립트가 꺼져 있으면 카드가 그냥 옆으로 넘기는 목록으로 보여요.
   ========================================================== */
(function productWheel() {
  const wheel = document.querySelector('#product-wheel');
  const stage = document.querySelector('#wheel-stage');
  const track = document.querySelector('#wheel-track');
  if (!wheel || !stage || !track) return;
  const cards = [...track.querySelectorAll('.wheel-card')];
  const n = cards.length;
  if (n < 2) return;
  const prev = document.querySelector('#wheel-prev');
  const next = document.querySelector('#wheel-next');
  const dial = document.querySelector('#wheel-dial');
  const count = document.querySelector('#wheel-count');
  const dotsBox = document.querySelector('#wheel-dots');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const STEP = 15;          // 카드 사이 각도(도)
  let index = 0;            // 가운데 카드
  let drag = 0;             // 끌고 있는 만큼(카드 단위, 소수)
  let radius = 600;         // 원판 반지름(px), 화면 너비에 맞춰 바꿔요

  wheel.classList.add('is-wheel');
  [prev, next].forEach((b) => { if (b) b.hidden = false; });

  /* 점: 카드마다 하나 */
  const dots = cards.map((card, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wheel-dot';
    b.setAttribute('aria-label', `${i + 1}번째 풀이: ${card.querySelector('h3').textContent}`);
    b.addEventListener('click', () => go(i));
    dotsBox.appendChild(b);
    return b;
  });
  dotsBox.hidden = false;

  const wrap = (d) => { let x = ((d % n) + n) % n; if (x > n / 2) x -= n; return x; };

  const render = () => {
    /* #wheel-love 같은 주소로 오면 브라우저가 원판 상자를 옆으로 밀어 둘 수 있어서 되돌려요 */
    if (wheel.scrollLeft) wheel.scrollLeft = 0;
    if (stage.scrollLeft) stage.scrollLeft = 0;
    const pos = index - drag;
    cards.forEach((card, i) => {
      const d = wrap(i - pos);
      const a = d * STEP * (Math.PI / 180);
      const far = Math.abs(d);
      const x = Math.sin(a) * radius;
      const y = (1 - Math.cos(a)) * radius;
      const s = Math.max(0.7, 1 - far * 0.09);
      card.style.transform = `translate(-50%, 0) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(d * STEP).toFixed(2)}deg) scale(${s.toFixed(3)})`;
      card.style.opacity = far > 2.4 ? '0' : String(Math.max(0, 1 - far * 0.38).toFixed(3));
      card.style.zIndex = String(100 - Math.round(far * 10));
      const center = Math.round(far * 100) === 0;
      card.classList.toggle('is-center', center);
      card.classList.toggle('is-side', !center && far <= 2.4);
      card.setAttribute('aria-hidden', String(!center));
      card.querySelectorAll('a, button').forEach((el) => { el.tabIndex = center ? 0 : -1; });
    });
    if (dial) dial.style.transform = `rotate(${(-pos * (360 / n)).toFixed(2)}deg)`;
    const cur = ((Math.round(pos) % n) + n) % n;
    dots.forEach((b, i) => b.setAttribute('aria-current', String(i === cur)));
    if (count && !drag) {
      const c = cards[cur];
      count.textContent = `${cur + 1} / ${n} · ${c.dataset.short || ''}`;
    }
  };

  const go = (i) => { index = i; drag = 0; render(); };
  const step = (k) => go(index + k);
  if (prev) prev.addEventListener('click', () => step(-1));
  if (next) next.addEventListener('click', () => step(1));

  /* 키보드: 원판 안에 초점이 있을 때 ←/→ */
  wheel.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  /* 옆 카드를 누르면 가운데로 */
  cards.forEach((card, i) => {
    card.addEventListener('click', (e) => {
      if (card.classList.contains('is-center')) return;
      e.preventDefault();
      const d = Math.round(wrap(i - index));
      step(d);
    });
  });

  /* 손가락·마우스로 옆으로 밀기 */
  let startX = 0; let startY = 0; let pointer = null; let moved = false; let horizontal = null;
  const cardWidth = () => (cards[0].offsetWidth || 300) * 0.75;
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointer = e.pointerId; startX = e.clientX; startY = e.clientY; moved = false; horizontal = null;
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const dx = e.clientX - startX; const dy = e.clientY - startY;
    if (horizontal === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      horizontal = Math.abs(dx) > Math.abs(dy);
      if (horizontal) { wheel.classList.add('is-dragging'); try { stage.setPointerCapture(e.pointerId); } catch { /* 괜찮아요 */ } }
    }
    if (!horizontal) return;
    moved = true;
    drag = Math.max(-1.5, Math.min(1.5, dx / cardWidth()));
    render();
  });
  const end = (e) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    wheel.classList.remove('is-dragging');
    if (!moved) return;
    const k = Math.abs(drag) > 0.25 ? -Math.sign(drag) * Math.max(1, Math.round(Math.abs(drag))) : 0;
    drag = 0;
    step(k);
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  /* 밀고 난 뒤의 클릭은 버튼으로 치지 않아요 */
  stage.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

  /* 화면 크기에 맞춰 원판 크기와 높이 */
  const layout = () => {
    const w = stage.clientWidth || 400;
    radius = Math.max(420, Math.min(760, w * 1.35));
    wheel.style.setProperty('--wheel-step', `${STEP}deg`);
    let h = 0;
    cards.forEach((c) => { h = Math.max(h, c.offsetHeight); });
    const drop = (1 - Math.cos(STEP * Math.PI / 180)) * radius;
    stage.style.height = `${Math.ceil(h + drop + 24)}px`;
    render();
  };
  if (reduce) wheel.classList.add('is-still');

  /* 다른 페이지에서 index.html#wheel-love 처럼 오면 그 카드부터 */
  const fromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const i = cards.findIndex((c) => c.id === id);
    if (i >= 0) { go(i); wheel.scrollIntoView({ block: 'center' }); }
  };

  layout();
  fromHash();
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('resize', () => window.requestAnimationFrame(layout));
  /* 글꼴이 늦게 오면 카드 높이가 달라져요 */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  window.addEventListener('load', layout);
})();
