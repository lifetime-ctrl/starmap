/* ==========================================================
   별의지도 STAR MAP
   ========================================================== */

/* ---------- 메뉴 ---------- */
const menuToggle = document.querySelector('.menu-toggle');
const primaryNav = document.querySelector('#primary-nav');

menuToggle.addEventListener('click', () => {
  const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isExpanded));
  menuToggle.setAttribute('aria-label', isExpanded ? '메뉴 열기' : '메뉴 닫기');
  primaryNav.classList.toggle('is-open', !isExpanded);
});

primaryNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', '메뉴 열기');
    primaryNav.classList.remove('is-open');
  }
});

document.querySelector('#current-year').textContent = String(new Date().getFullYear());

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 오프닝 영상 (기존 동작 그대로) ---------- */
const cinematicIntro = document.querySelector('#cinematic-intro');
const introSkip = document.querySelector('#intro-skip');
const introVideo = document.querySelector('#intro-video');

if (cinematicIntro && introSkip && introVideo) {
  let introTimer;
  const finishIntro = () => {
    if (cinematicIntro.hidden || cinematicIntro.classList.contains('is-exiting')) return;
    window.clearTimeout(introTimer);
    introVideo.pause();
    cinematicIntro.classList.add('is-exiting');
    document.removeEventListener('keydown', handleIntroKeydown);
    window.setTimeout(() => {
      cinematicIntro.hidden = true;
      const heroTitle = document.querySelector('#hero-title');
      if (heroTitle && (document.activeElement === introSkip || document.activeElement === document.body)) {
        heroTitle.setAttribute('tabindex', '-1');
        heroTitle.focus({ preventScroll: true });
      }
    }, 850);
  };
  const handleIntroKeydown = (event) => {
    if (event.key === 'Escape') finishIntro();
  };
  const startIntroVideo = () => {
    if (cinematicIntro.hidden || cinematicIntro.classList.contains('is-exiting')) return;
    introVideo.play().then(() => {
      cinematicIntro.classList.add('has-video');
      window.clearTimeout(introTimer);
      const duration = Number.isFinite(introVideo.duration) ? introVideo.duration * 1000 : 9000;
      introTimer = window.setTimeout(finishIntro, duration + 1200);
    }).catch((error) => {
      console.warn('오프닝 동영상을 재생하지 못해 대체 오프닝을 표시합니다.', error);
    });
  };

  if (reduceMotion) {
    cinematicIntro.hidden = true;
  } else {
    introSkip.addEventListener('click', finishIntro);
    document.addEventListener('keydown', handleIntroKeydown);
    introTimer = window.setTimeout(finishIntro, 7000);
    introVideo.addEventListener('ended', finishIntro);
    introVideo.addEventListener('error', () => {
      console.error('별의지도 오프닝 영상을 불러오지 못했습니다.', introVideo.error);
    }, { once: true });
    introSkip.focus();
    startIntroVideo();
  }
}

/* ---------- 리포트 구매 버튼 ----------
   index.html의 #buy-report 에 페이앱 링크(https://...)를 넣으면 버튼이 열려요.
   #report-price 의 "가격 확정 전"을 실제 가격으로 바꾸면 가격이 표시돼요. */
const buyButton = document.querySelector('#buy-report');
const buyNote = document.querySelector('#buy-note');
const priceEl = document.querySelector('#report-price');

if (priceEl && priceEl.textContent.trim() === '가격 확정 전') priceEl.classList.add('is-blank');

if (buyButton) {
  const link = (buyButton.getAttribute('href') || '').trim();
  if (/^https:\/\//.test(link)) {
    buyButton.setAttribute('target', '_blank');
    buyButton.setAttribute('rel', 'noopener');
    if (buyNote) buyButton.addEventListener('click', () => { buyNote.textContent = '결제 창이 새 탭에서 열려요.'; });
    if (buyNote) buyNote.textContent = '';
  } else {
    buyButton.removeAttribute('href');
    buyButton.setAttribute('aria-disabled', 'true');
    buyButton.setAttribute('role', 'link');
    buyButton.textContent = '리포트 신청 준비 중';
  }
}

/* ---------- 서월과의 대화 (무료 풀이 입력) ---------- */
const chatLog = document.querySelector('#chat-log');
const chatInput = document.querySelector('#chat-input');

if (chatLog && chatInput) {
  const answers = {};
  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, reduceMotion ? 0 : ms));
  const scrollDown = () => { chatLog.scrollTop = chatLog.scrollHeight; };
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const say = async (text) => {
    const bubble = el('p', 'bubble bubble-seowol');
    chatLog.appendChild(bubble);
    if (reduceMotion) { bubble.textContent = text; scrollDown(); return; }
    const caret = el('span', 'caret');
    bubble.appendChild(caret);
    for (const ch of text) {
      caret.insertAdjacentText('beforebegin', ch);
      scrollDown();
      await wait(ch === '.' || ch === ',' || ch === '?' ? 160 : 34);
    }
    caret.remove();
    await wait(350);
  };

  const answer = (text) => {
    chatLog.appendChild(el('p', 'bubble bubble-user', text));
    chatInput.replaceChildren();
    scrollDown();
  };

  const row = () => { const r = el('div', 'input-row'); chatInput.replaceChildren(r); return r; };

  const askDate = () => new Promise((resolve) => {
    const r = row();
    let calendar = '양력';
    const seg = el('div', 'seg');
    ['양력', '음력'].forEach((label) => {
      const b = el('button', '', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(label === calendar));
      b.addEventListener('click', () => {
        calendar = label;
        seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
      seg.appendChild(b);
    });
    const input = el('input', 'field');
    input.type = 'date';
    input.min = '1930-01-01';
    input.max = new Date().toISOString().slice(0, 10);
    input.setAttribute('aria-label', '생년월일');
    const send = el('button', 'pill pill-send', '알려 주기');
    send.type = 'button';
    const hint = el('p', 'input-hint');
    const submit = () => {
      if (!input.value) { hint.textContent = '생년월일을 골라 주세요.'; r.appendChild(hint); return; }
      const [y, m, d] = input.value.split('-');
      answers.birth = { date: input.value, calendar };
      answer(`${calendar} ${Number(y)}년 ${Number(m)}월 ${Number(d)}일`);
      resolve();
    };
    send.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    r.append(seg, input, send);
    input.focus({ preventScroll: true });
  });

  const askTime = () => new Promise((resolve) => {
    const r = row();
    const input = el('input', 'field');
    input.type = 'time';
    input.setAttribute('aria-label', '태어난 시간');
    const send = el('button', 'pill pill-send', '알려 주기');
    send.type = 'button';
    const unknown = el('button', 'pill', '모르겠어요');
    unknown.type = 'button';
    const hint = el('p', 'input-hint');
    send.addEventListener('click', () => {
      if (!input.value) { hint.textContent = '시간을 고르거나 "모르겠어요"를 눌러 주세요.'; r.appendChild(hint); return; }
      const [h, mi] = input.value.split(':').map(Number);
      answers.time = input.value;
      answer(`${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}시 ${mi}분`);
      resolve();
    });
    unknown.addEventListener('click', () => { answers.time = null; answer('시간은 잘 모르겠어요'); resolve(); });
    r.append(input, send, unknown);
  });

  const askChoice = (options) => new Promise((resolve) => {
    const r = row();
    options.forEach((label) => {
      const b = el('button', 'pill', label);
      b.type = 'button';
      b.addEventListener('click', () => { answer(label); resolve(label); });
      r.appendChild(b);
    });
  });

  const askMbti = () => new Promise((resolve) => {
    const r = row();
    const grid = el('div', 'mbti-grid');
    const types = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];
    types.forEach((t) => {
      const b = el('button', 'pill', t);
      b.type = 'button';
      b.addEventListener('click', () => { answers.mbti = t; answer(t); resolve(); });
      grid.appendChild(b);
    });
    const unknown = el('button', 'pill', 'MBTI는 몰라요');
    unknown.type = 'button';
    unknown.addEventListener('click', () => { answers.mbti = null; answer('MBTI는 잘 몰라요'); resolve(); });
    r.append(grid, unknown);
  });

  const spinner = () => {
    const box = el('div', 'chart-spin');
    box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="rgba(216,191,138,.4)"/><circle cx="50" cy="50" r="34" fill="none" stroke="rgba(201,209,222,.25)" stroke-dasharray="2 4"/><path d="M50 8 53 47 92 50 53 53 50 92 47 53 8 50 47 47Z" fill="#d8bf8a"/><circle cx="50" cy="50" r="3" fill="#070c1a"/></svg>';
    chatLog.appendChild(box);
    scrollDown();
    return box;
  };

  /* 무료 풀이 결과
     아직 만세력 계산이 연결되지 않아, 지금은 예시 손님(갑목, INFJ) 기준 화면을 보여 줘요.
     계산이 연결되면 renderReading 안의 문장을 계산 결과에 맞춰 바꾸면 돼요. */
  const renderReading = () => {
    const card = el('div', 'reading-card');
    card.innerHTML = `
      <span class="reading-flag">예시 화면 · 실제 계산은 곧 연결돼요</span>
      <h3>당신의 중심에는 <b>갑목</b>, 곧게 뻗는 큰 나무가 있어요</h3>
      <p>한번 정한 방향은 쉽게 꺾지 않고, 주변 사람이 기대어 쉴 그늘을 만들어 주는 사람이에요. 대신 스스로는 쉬는 법을 늦게 배우는 편이에요.</p>
      <p>지도를 보니 <b>불의 기운</b>이 많고 <b>물의 기운</b>은 적어요. 생각을 바로 행동으로 옮기는 힘은 강하지만, 마음을 식히고 채우는 시간은 부족하기 쉬워요.</p>
      <p>그리고 INFJ. 겉으로는 조용하지만 속으로는 이미 큰 그림을 그리고 있는 사람이죠.</p>
      <p class="teaser">당신의 사주와 MBTI가 같은 곳을 가리키는 좌표가 하나, 서로 다른 말을 하는 좌표가 하나 있어요. 그 두 좌표와 2027년의 흐름은 리포트에서 자세히 펼쳐 드릴게요.</p>
      <div class="reading-actions">
        <a class="button button-gold" href="#product-card">별의 좌표 리포트 보기</a>
        <button class="button button-ghost" type="button" data-restart>처음부터 다시</button>
      </div>`;
    chatLog.appendChild(card);
    card.querySelector('[data-restart]').addEventListener('click', start);
    scrollDown();
  };

  let running = false;
  async function start() {
    if (running) return;
    running = true;
    chatLog.replaceChildren();
    chatInput.replaceChildren();
    await say('어서 오세요. 별의지도 기록실이에요.');
    await say('저는 이곳에서 별의 흐름을 읽는 서월이라고 해요.');
    await say('당신의 별이 처음 뜬 날을 알려 주시겠어요?');
    await askDate();
    await say('몇 시쯤이었는지도 기억하세요? 모르셔도 괜찮아요.');
    await askTime();
    await say('기록을 위해 성별도 알려 주세요.');
    answers.gender = await askChoice(['여성', '남성']);
    await say('마지막으로, 요즘의 당신을 네 글자로 알려 주세요.');
    await askMbti();
    await say('좋아요. 잠시만요, 지도를 펼쳐 볼게요.');
    const box = spinner();
    await wait(2600);
    box.remove();
    renderReading();
    running = false;
  }

  /* 화면에 기록실이 보일 때 대화를 시작해요 */
  const room = document.querySelector('#reading-room');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
    }, { threshold: 0.35 });
    io.observe(room);
  } else {
    start();
  }
}
