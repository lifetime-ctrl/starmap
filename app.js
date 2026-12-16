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
     각 항목의 앞부분만 보여 주고, 뒷부분은 흐리게 가려요.
     아직 만세력 계산이 연결되지 않아, 지금은 예시 손님(갑목, INFJ) 기준 문장이에요.
     가려진 부분(LOCKED)은 일부러 의미 없는 채움 문장이에요. 실제 풀이 내용을 화면에 넣어 두면
     개발자 도구로 누구나 읽을 수 있으니, 진짜 내용은 결제 후 리포트에만 담아 주세요. */
  const LOCKED = '이 부분은 리포트에서 이어서 읽을 수 있어요. 서월이 원국과 대운을 함께 살펴 한 문장씩 정성껏 풀어 드려요. 지금은 앞부분만 살짝 열어 두었어요. 별의 기록은 천천히 읽을수록 더 선명해져요.';
  const escapeText = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const sections = () => [
    { title: '인생 전반의 흐름', open: '당신의 중심에는 <b>갑목</b>, 곧게 뻗는 큰 나무가 있어요. 초년에는 뿌리를 내리느라 더디게 느껴지지만, 서른 무렵부터 가지가 넓게 뻗는 흐름이에요.' },
    { title: '타고난 성향', open: '지도를 보니 <b>불의 기운</b>이 많고 <b>물의 기운</b>은 적어요. 생각을 바로 행동으로 옮기는 힘이 강한 사람이에요.' },
    { title: '성격과 MBTI', open: answers.mbti ? `그리고 <b>${escapeText(answers.mbti)}</b>. 겉으로 쓰는 방식과 타고난 기질이 같은 곳을 가리키는 좌표가 하나 있어요.` : '타고난 기질로 보면 겉으로는 차분하지만, 속으로는 이미 큰 그림을 그리고 있는 사람이에요.' },
    { title: '앞으로의 연애운', open: '당신은 마음을 늦게 여는 대신, 한번 연 마음은 오래 지키는 편이에요. 다가오는 2027년에는 관계의 기운이' },
    { title: '재물운', open: '돈은 한 번에 크게 들어오기보다 꾸준히 쌓이는 흐름이에요. 다만 지출이 커지기 쉬운 달이 정해져 있어서' },
    { title: '잘 잡아야 할 시기', open: '가장 크게 열리는 기회의 시기는 <b>2027년 하반기</b>예요. 특히 이때 시작하는 일은' },
    { title: '놓치면 안 되는 시기', open: '반대로 한 번쯤 멈춰서 점검해야 하는 때도 있어요. 그 시기를 미리 알고 준비하면' },
  ];

  const renderReading = () => {
    const card = el('div', 'reading-card');
    const worry = answers.worry
      ? `<section class="reading-sec reading-worry"><h4>적어 주신 고민</h4><p class="worry-quote">“${escapeText(answers.worry)}”</p><p>이 고민에 대해 서월이 지도에서 찾은 실마리는 하나예요. 지금 당신에게 필요한 건</p><p class="locked" aria-hidden="true">${LOCKED}</p></section>`
      : '';
    card.innerHTML = `
      <span class="reading-flag">예시 풀이 · 실제 계산은 곧 연결돼요</span>
      <h3>당신의 인생 지도를 펼쳤어요</h3>
      ${worry}
      ${sections().map((sec) => `
        <section class="reading-sec">
          <h4>${sec.title}</h4>
          <p>${sec.open}</p>
          <p class="locked" aria-hidden="true">${LOCKED}</p>
        </section>`).join('')}
      <div class="unlock">
        <p>가려진 내용은 <b>서월의 인생 지도 리포트</b>에서 이어서 볼 수 있어요.</p>
        <div class="reading-actions">
          <a class="button button-gold" href="#product-card">리포트로 이어서 보기</a>
          <button class="button button-ghost" type="button" data-restart>처음부터 다시</button>
        </div>
      </div>`;
    chatLog.appendChild(card);
    card.querySelector('[data-restart]').addEventListener('click', start);
    scrollDown();
  };

  const askWorry = () => new Promise((resolve) => {
    const r = row();
    const input = el('textarea', 'field field-area');
    input.rows = 3;
    input.maxLength = 200;
    input.placeholder = '예: 이직을 해야 할지 고민이에요. 올해 연애운이 궁금해요.';
    input.setAttribute('aria-label', '요즘의 고민');
    const send = el('button', 'pill pill-send', '고민 전하기');
    send.type = 'button';
    const skip = el('button', 'pill', '다음에 할게요');
    skip.type = 'button';
    const hint = el('p', 'input-hint');
    send.addEventListener('click', () => {
      const text = input.value.trim();
      if (!text) { hint.textContent = '고민을 적거나 "다음에 할게요"를 눌러 주세요.'; r.appendChild(hint); return; }
      answers.worry = text;
      answer(text);
      resolve();
    });
    skip.addEventListener('click', () => { answers.worry = ''; answer('고민은 다음에 말할게요'); resolve(); });
    r.append(input, send, skip);
    input.focus({ preventScroll: true });
  });

  let running = false;
  async function start() {
    if (running) return;
    running = true;
    Object.keys(answers).forEach((k) => delete answers[k]);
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
    await say('요즘 마음에 걸리는 고민이 있다면 적어 주세요. 리포트는 그 고민을 중심으로 풀어 드려요.');
    await askWorry();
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

/* ---------- 첫 화면 서월: 살아 있는 초상 ----------
   숨 쉬듯 떠오르는 움직임, 달빛이 스치는 빛, 떠다니는 별가루, 마우스를 따라 기우는 액자,
   그리고 서월의 인사 말풍선. assets/seowol-loop.mp4 가 있으면 영상으로 바뀌어요. */
const portrait = document.querySelector('#hero-portrait');
const loop = document.querySelector('#portrait-loop');
const bubble = document.querySelector('#hero-bubble');

if (loop && !reduceMotion) {
  loop.addEventListener('loadeddata', () => {
    loop.play().then(() => portrait.classList.add('has-loop')).catch(() => {});
  }, { once: true });
  loop.load();
}

if (portrait && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    portrait.style.setProperty('--tx', `${(x * 8).toFixed(2)}deg`);
    portrait.style.setProperty('--ty', `${(-y * 6).toFixed(2)}deg`);
  });
  hero.addEventListener('pointerleave', () => {
    portrait.style.setProperty('--tx', '0deg');
    portrait.style.setProperty('--ty', '0deg');
  });
}

const motes = document.querySelector('#portrait-motes');
if (motes && !reduceMotion) {
  const ctx = motes.getContext('2d');
  let w = 0; let h = 0; let dots = [];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    w = motes.clientWidth; h = motes.clientHeight;
    motes.width = w * dpr; motes.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots = Array.from({ length: 46 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.6 + 0.4,
      vy: -(Math.random() * 0.25 + 0.08), vx: (Math.random() - 0.5) * 0.15,
      p: Math.random() * Math.PI * 2,
      gold: Math.random() < 0.45,
    }));
  };
  const moteObserver = new ResizeObserver(resize);
  moteObserver.observe(motes);
  let visible = true;
  const visObserver = new IntersectionObserver((en) => { visible = en[0].isIntersecting; });
  visObserver.observe(motes);
  const draw = () => {
    if (visible && w) {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.x += d.vx; d.y += d.vy; d.p += 0.03;
        if (d.y < -4) { d.y = h + 4; d.x = Math.random() * w; }
        const a = 0.35 + 0.45 * Math.sin(d.p);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = d.gold ? `rgba(241,226,184,${a})` : `rgba(201,215,255,${a})`;
        ctx.shadowColor = d.gold ? 'rgba(241,226,184,.9)' : 'rgba(147,180,255,.9)';
        ctx.shadowBlur = 6;
        ctx.fill();
      }
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

if (bubble) {
  const lines = [
    '어서 오세요. 당신의 별을 읽어 드릴게요.',
    '태어난 날의 별은 오늘도 같은 자리에 있어요.',
    '요즘 마음에 걸리는 고민이 있으신가요?',
    '당신만의 지도를 함께 펼쳐 봐요.',
  ];
  let i = 0;
  const typeLine = async (text) => {
    bubble.classList.add('is-typing');
    bubble.textContent = '';
    for (const ch of text) {
      bubble.textContent += ch;
      await new Promise((r) => setTimeout(r, 55));
    }
    bubble.classList.remove('is-typing');
  };
  if (!reduceMotion) {
    setTimeout(function cycle() {
      i = (i + 1) % lines.length;
      typeLine(lines[i]).then(() => setTimeout(cycle, 4200));
    }, 4200);
  }
}
