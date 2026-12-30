/* 손님 리포트 페이지: /report.html?t=<토큰>
   리포트가 완성됐으면 보여 주고, 아직이면 상태를 보여 주며 잠시 뒤 다시 확인해요. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const token = new URLSearchParams(location.search).get('t') || '';
  let timer = null;
  let started = Date.now();

  const show = (title, text, small = '') => {
    $('status').hidden = false;
    $('status-title').textContent = title;
    $('status-text').textContent = text;
    $('status-small').textContent = small;
  };
  const again = (ms) => { clearTimeout(timer); timer = setTimeout(load, ms); };

  const STATES = {
    awaiting_payment: ['결제 확인을 기다리고 있어요', '결제를 마쳤다면 곧 확인돼요. 이 화면은 저절로 새로 고쳐져요.'],
    paid: ['서월이 리포트를 쓰기 시작했어요', '보통 한 시간 안에 완성돼요. 이 창을 닫아도 괜찮아요. 완성되면 메일로 알려 드려요.'],
    writing: ['서월이 별빛 아래에서 리포트를 쓰고 있어요', '보통 한 시간 안에 완성돼요. 이 창을 닫아도 괜찮아요. 완성되면 메일로 알려 드려요.'],
    reviewing: ['거의 다 됐어요', '보내 드리기 전에 마지막으로 꼼꼼히 살펴보고 있어요.'],
    held: ['리포트를 한 번 더 살펴보고 있어요', '보내 드리기 전에 사람이 한 번 더 확인하고 있어요. 영업일 기준 하루 안에 메일로 알려 드릴게요.'],
    cancelled: ['취소된 주문이에요', '결제가 취소되어 리포트와 정보를 지웠어요.'],
    expired: ['리포트 보관 기간이 지났어요', '리포트는 완성 뒤 정해진 기간이 지나면 서버에서 지워져요. 문의가 있으면 별의지도로 연락해 주세요.'],
    gone: ['리포트를 찾지 못했어요', '링크가 정확한지 확인해 주세요. 결제 전 신청서는 3일 뒤 지워져요.'],
  };

  /* 화면에서만: 표지의 서월이 움직이고, 장마다 배경 그림 · 서월 말풍선 · 별루의 메모가 나와요.
     더한 것은 모두 screen-only 라서 PDF(인쇄)는 원래 모양 그대로예요. */
  function decorate() {
    const paper = $('paper');
    const S = window.StarmapStage;
    const frame = paper.querySelector('.cover .cover-frame');
    const halo = frame && frame.querySelector('.halo');
    if (halo && S) {
      const box = document.createElement('div');
      box.className = 'cover-stage screen-only';
      halo.after(box);
      halo.classList.add('print-only');
      S.mount(box, { pose: 'hair' });
    }
    let n = 0;
    paper.querySelectorAll('.chapter:not(.prologue)').forEach((ch) => {
      if (ch.classList.contains('letter')) return;
      const head = ch.querySelector('.ch-head');
      if (head) {
        const scene = document.createElement('div');
        scene.className = 'ch-scene screen-only';
        const img = document.createElement('img');
        img.src = `assets/scenes/scene-${(n % 4) + 1}.jpg`;
        img.alt = '';
        img.loading = 'lazy';
        scene.appendChild(img);
        head.prepend(scene);
        n += 1;
      }
      const first = ch.querySelector('.ch-body > p:first-child');
      if (first) {
        const talk = document.createElement('div');
        talk.className = 'talk screen-only';
        talk.innerHTML = '<span class="talk-face"><video src="assets/seowol/face.mp4" poster="assets/seowol/face.jpg" autoplay muted loop playsinline aria-hidden="true"></video></span><div class="talk-bubble"><span class="talk-name">서월</span><p></p></div>';
        talk.querySelector('p').innerHTML = first.innerHTML; // 같은 서버 HTML을 옮겨 담아요
        first.before(talk);
        first.classList.add('print-only');
      }
      const list = ch.querySelector('.ch-body ul');
      if (list) {
        const tag = document.createElement('p');
        tag.className = 'byeolru-tag screen-only';
        tag.innerHTML = '<img src="assets/byeolru-cutout.png" alt="">별루의 메모';
        list.before(tag);
        list.classList.add('with-byeolru');
      }
    });
  }

  async function load() {
    if (!/^[A-Za-z0-9_-]{32,64}$/.test(token)) { show(...STATES.gone); return; }
    let data;
    try {
      const res = await fetch(`/api/report?t=${encodeURIComponent(token)}`, { cache: 'no-store' });
      data = await res.json();
    } catch {
      show('연결이 잠시 끊겼어요', '잠시 뒤 다시 확인할게요.');
      again(30000);
      return;
    }
    const s = data.state;
    if (s === 'ready' && data.html) {
      clearTimeout(timer);
      $('status').hidden = true;
      $('paper').innerHTML = data.html; // 서버가 모든 글을 이스케이프해서 만든 HTML이에요
      decorate();
      $('btn-save').hidden = false;
      $('save-hint').hidden = false;
      document.title = `${data.title || '내 리포트'} · 별의지도`;
      return;
    }
    const [title, text] = STATES[s] || ['잠시 확인이 필요해요', '잠시 뒤 다시 확인할게요.'];
    show(title, text, data.orderNo ? `주문번호 ${data.orderNo}${data.product ? ` · ${data.product}` : ''}` : '');
    if (s === 'awaiting_payment') again(Date.now() - started < 10 * 60 * 1000 ? 8000 : 60000);
    else if (['paid', 'writing', 'reviewing'].includes(s)) again(60000);
  }

  $('btn-save').addEventListener('click', () => window.print());
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('paper').innerHTML === '') { started = Date.now(); load(); } });
  load();
})();
