/* ==========================================================
   서월 무대 (화면 전용)
   무료 풀이 대화, 신청서, 결제 후 리포트 화면에서 서월이 장면마다 자세를 바꾸며 풀이해 줘요.
   자세 그림은 서월 캐릭터 시트에서 떼어 낸 assets/seowol/pose/<자세>.webp 예요.
   PDF(인쇄)에는 나오지 않아요.
   ========================================================== */
(function (root) {
  'use strict';

  /* 서월 캐릭터 시트에서 떼어 낸 자세 그림 24장 (assets/seowol/pose/<이름>.webp) */
  const POSES = ['full', 'wait', 'greet', 'scroll', 'think', 'surprise', 'smile', 'comfort', 'caution', 'whisper', 'orb', 'wink', 'bow',
    'stand', 'stand-greet', 'stand-scroll', 'stand-orb', 'stand-comfort', 'stand-bow', 'walk', 'walk-side', 'sky', 'lookback', 'point', 'back'];
  /* 예전 영상 자세 이름도 그대로 받아요 */
  const ALIAS = { idle: 'wait', hair: 'smile', map: 'scroll' };
  const reduceMotion = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const src = (pose) => `assets/seowol/pose/${pose}.webp?v=2`;
  const seen = new Set();
  const preload = (names) => names.forEach((n) => { const k = ALIAS[n] || n; if (!POSES.includes(k) || seen.has(k)) return; seen.add(k); const i = new Image(); i.src = src(k); });

  /* 그림 두 장을 겹쳐 두고, 다음 자세 그림이 다 불러와지면 부드럽게 바꿔요 */
  function mount(host, { pose = 'wait' } = {}) {
    if (!host) return null;
    host.classList.add('seowol-stage', 'is-still');
    const make = () => {
      const img = document.createElement('img');
      img.className = 'stage-pose';
      img.alt = '';
      img.decoding = 'async';
      host.appendChild(img);
      return img;
    };
    const layers = [make(), make()];
    let front = 0;
    let current = '';
    let token = 0;
    const show = (name) => {
      const key = ALIAS[name] || name;
      if (!POSES.includes(key) || key === current) return;
      current = key;
      const t = ++token;
      const next = layers[1 - front];
      const swap = () => {
        if (t !== token) return;
        next.classList.add('is-on');
        layers[front].classList.remove('is-on');
        front = 1 - front;
        host.dataset.pose = key;
      };
      next.onload = swap;
      next.src = src(key);
      if (next.complete && next.naturalWidth) swap();
    };
    show(pose);
    return { pose: show, host, preload };
  }

  /* 신청서: 손님이 적고 있는 칸에 맞춰 서월이 자세와 말을 바꿔요 */
  const GUIDE = [
    ['00', 'greet', '어서 오세요. 마음이 가는 풀이를 골라 주세요.'],
    ['01', 'smile', '리포트를 받으실 분의 이름과 메일을 알려 주세요. 완성되면 이 메일로 보내 드려요.'],
    ['02-2', 'think', '그 사람이 태어난 날도 알려 주세요. 시간은 몰라도 괜찮아요.'],
    ['02', 'orb', '당신의 별이 처음 뜬 날을 알려 주세요. 시간은 몰라도 괜찮아요.'],
    ['03', 'comfort', '마음에 걸리는 고민을 적어 주시면, 그 답을 지도에서 찾아 드릴게요.'],
    ['04', 'scroll', '마지막으로 확인해 주세요. 제가 정성껏 지도를 펼쳐 드릴게요.'],
  ];
  function initOrderGuide() {
    const guide = document.getElementById('order-guide');
    const form = document.getElementById('order-form');
    const line = document.getElementById('guide-line');
    if (!guide || !form || !line) return;
    if (form.hidden) { guide.hidden = true; return; }
    const stage = mount(document.getElementById('guide-face'), { pose: 'greet' });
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
        if (!done.hidden) { line.textContent = '신청서가 잘 도착했어요. 결제가 확인되면 바로 쓰기 시작할게요.'; if (stage) stage.pose('bow'); }
      }).observe(done, { attributes: true, attributeFilter: ['hidden'] });
    }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initOrderGuide);
    else initOrderGuide();
  }

  root.StarmapStage = { mount, POSES, preload };
})(typeof window !== 'undefined' ? window : globalThis);
