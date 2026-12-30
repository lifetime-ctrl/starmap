/* ==========================================================
   움직이는 서월 (화면 전용)
   무료 풀이 대화, 신청서, 결제 후 리포트 화면에서 서월이 자세를 바꾸며 말을 걸어요.
   영상은 assets/seowol/<자세>.mp4 이고, 없거나 재생이 막히면 첫 장면 그림(assets/seowol/poster.jpg)이 그대로 보여요.
   PDF(인쇄)에는 나오지 않아요.
   ========================================================== */
(function (root) {
  'use strict';

  const POSES = ['idle', 'think', 'hair', 'point', 'map'];
  const reduceMotion = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const src = (pose) => `assets/seowol/${pose}.mp4`;

  /* 영상 두 장을 겹쳐 두고, 다음 자세가 재생되기 시작하면 부드럽게 바꿔요 */
  function mount(host, { poster = 'assets/seowol/poster.jpg', pose = 'idle' } = {}) {
    if (!host) return null;
    host.classList.add('seowol-stage');
    const still = document.createElement('img');
    still.className = 'stage-still';
    still.src = poster;
    still.alt = '';
    host.appendChild(still);
    if (reduceMotion) return { pose: () => {}, host };

    const make = () => {
      const v = document.createElement('video');
      v.className = 'stage-video';
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('aria-hidden', 'true');
      v.preload = 'auto';
      host.appendChild(v);
      return v;
    };
    const layers = [make(), make()];
    let front = 0;
    let current = '';
    let token = 0;

    const show = (name) => {
      if (!POSES.includes(name) || name === current) return;
      current = name;
      const t = ++token;
      const next = layers[1 - front];
      next.src = src(name);
      next.currentTime = 0;
      const go = () => {
        if (t !== token) return;
        next.play().then(() => {
          if (t !== token) return;
          next.classList.add('is-on');
          layers[front].classList.remove('is-on');
          const old = layers[front];
          setTimeout(() => { if (!old.classList.contains('is-on')) old.pause(); }, 700);
          front = 1 - front;
          host.classList.add('has-video');
        }).catch(() => { /* 자동 재생이 막히면 그림으로 둬요 */ });
      };
      if (next.readyState >= 2) go();
      else next.addEventListener('loadeddata', go, { once: true });
      next.load();
    };
    show(pose);
    return { pose: show, host };
  }

  /* 신청서: 손님이 적고 있는 칸에 맞춰 서월이 자세와 말을 바꿔요 */
  const GUIDE = [
    ['00', 'point', '어서 오세요. 마음이 가는 풀이를 골라 주세요.'],
    ['01', 'hair', '리포트를 받으실 분의 이름과 메일을 알려 주세요. 완성되면 이 메일로 보내 드려요.'],
    ['02-2', 'think', '그 사람이 태어난 날도 알려 주세요. 시간은 몰라도 괜찮아요.'],
    ['02', 'think', '당신의 별이 처음 뜬 날을 알려 주세요. 시간은 몰라도 괜찮아요.'],
    ['03', 'idle', '마음에 걸리는 고민을 적어 주시면, 그 답을 지도에서 찾아 드릴게요.'],
    ['04', 'map', '마지막으로 확인해 주세요. 제가 정성껏 지도를 펼쳐 드릴게요.'],
  ];
  function initOrderGuide() {
    const guide = document.getElementById('order-guide');
    const form = document.getElementById('order-form');
    const line = document.getElementById('guide-line');
    if (!guide || !form || !line) return;
    if (form.hidden) { guide.hidden = true; return; }
    const stage = mount(document.getElementById('guide-face'), { pose: 'point' });
    let last = '';
    const onField = (target) => {
      const fs = target && target.closest && target.closest('fieldset');
      const legend = fs && fs.querySelector('legend');
      if (!legend) return;
      const text = legend.textContent.trim();
      const hit = GUIDE.find(([key]) => text.startsWith(key));
      if (!hit || hit[0] === last) return;
      last = hit[0];
      line.textContent = hit[2];
      if (stage) stage.pose(hit[1]);
    };
    form.addEventListener('focusin', (e) => onField(e.target));
    form.addEventListener('click', (e) => onField(e.target));
    const done = document.getElementById('order-done');
    if (done && 'MutationObserver' in root) {
      new MutationObserver(() => {
        if (!done.hidden) { line.textContent = '신청서가 잘 도착했어요. 결제가 확인되면 바로 쓰기 시작할게요.'; if (stage) stage.pose('hair'); }
      }).observe(done, { attributes: true, attributeFilter: ['hidden'] });
    }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initOrderGuide);
    else initOrderGuide();
  }

  root.StarmapStage = { mount, POSES };
})(typeof window !== 'undefined' ? window : globalThis);
