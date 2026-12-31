/* ==========================================================
   별의지도 STAR MAP
   ========================================================== */

/* ---------- 예전 주소 이어 주기 ----------
   홈에 있던 섹션들이 메뉴 페이지로 옮겨 갔어요. 예전에 공유된 링크(#signature, #faq 등)로 오면 새 페이지로 보내요. */
(function oldAnchors() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const map = { signature: 'readings.html', deeper: 'readings.html', 'product-card': 'readings.html#sig-life',
    story: 'story.html', services: 'story.html#services', analyst: 'story.html#analyst',
    process: 'contact.html#process', faq: 'contact.html#faq', contact: 'contact.html' };
  const to = map[id] || (/^sig-[a-z]+$/.test(id) ? `readings.html#${id}` : '');
  if (to) location.replace(to);
})();

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 소리: 영상 속 소리 그대로 → 끝날 무렵 배경음악이 이어지고, 사이트에서도 계속 흘러요 ----------
   기본은 "켜짐". 브라우저는 손님이 화면을 처음 누르기 전에는 소리를 막아서, 막히면 첫 터치·클릭·키 입력 때 바로 켜요.
   끄기를 누르면 꺼지고 그 선택을 기억해요. 배경음악(assets/ambient.mp3)은 160초가 끊김 없이 반복돼요. */
const starmapSound = (() => {
  const music = document.querySelector('#intro-audio');
  const video = document.querySelector('#intro-video');
  const intro = document.querySelector('#cinematic-intro');
  const siteBtn = document.querySelector('#site-sound');
  const buttons = [...document.querySelectorAll('#intro-sound, #site-sound')];
  const INTRO_VOL = 0.75;
  const SITE_VOL = 0.45; /* 사이트를 둘러볼 때는 조금 작게 */
  let wanted = true;
  try { wanted = localStorage.getItem('starmap-sound') !== 'off'; } catch { /* 넘어가요 */ }
  let musicDue = false;
  let allowed = false;
  let target = INTRO_VOL;
  let fadeTimer;
  let resumeOnShow = false;
  /* 아이폰처럼 음량을 바꿀 수 없는 기기인지 */
  const volumeLocked = (() => {
    if (!music) return true;
    try { const v = music.volume; music.volume = 0.5; const locked = Math.abs(music.volume - 0.5) > 0.01; music.volume = v; return locked; } catch { return true; }
  })();
  const setVol = (v) => { try { music.volume = Math.min(1, Math.max(0, v)); } catch { /* 음량 조절이 안 되는 기기 */ } };
  const fadeTo = (vol, ms) => {
    window.clearInterval(fadeTimer);
    const steps = Math.max(1, Math.round(ms / 80));
    const from = music.volume;
    let i = 0;
    fadeTimer = window.setInterval(() => { i += 1; setVol(from + (vol - from) * (i / steps)); if (i >= steps) window.clearInterval(fadeTimer); }, 80);
  };
  const setUi = () => buttons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(wanted));
    btn.classList.toggle('is-on', wanted);
    const label = btn.querySelector('.sound-label');
    if (label) label.textContent = wanted ? '소리 끄기' : '소리 켜기';
  });
  const introOn = () => intro && !intro.hidden && !intro.classList.contains('is-exiting');
  const videoPlaying = () => video && introOn() && !video.paused && !video.ended;
  const unlockEvents = ['pointerdown', 'touchend', 'keydown'];
  function onFirstTouch(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (target && target.closest('#intro-sound, #site-sound')) return; /* 소리 버튼은 스스로 켜고 꺼요 */
    enable(true);
  }
  const arm = () => unlockEvents.forEach((type) => document.addEventListener(type, onFirstTouch, true));
  const disarm = () => unlockEvents.forEach((type) => document.removeEventListener(type, onFirstTouch, true));
  const playMusic = () => {
    setVol(0);
    return music.play().then(() => { fadeTo(target, 1800); });
  };
  /* 소리를 낼 수 있으면 영상 소리를 켜고, 배경음악은 차례가 되면 틀어요 */
  function enable(inTouch) {
    if (!wanted || !music) return;
    /* 손님이 누른 바로 그 순간에 영상 소리를 켜야 아이폰에서도 영상이 멈추지 않아요 */
    if (inTouch && videoPlaying()) video.muted = false;
    if (volumeLocked && !inTouch && !allowed) { arm(); return; }
    let attempt;
    if (musicDue) {
      attempt = playMusic();
    } else {
      /* 아직 영상 중이면 소리 없이 한 번 틀었다 멈춰서, 나중에 음악을 틀 수 있게 해 둬요 */
      if (volumeLocked) music.muted = true;
      setVol(0);
      attempt = music.play().then(() => { music.pause(); music.muted = false; });
    }
    attempt.then(() => {
      allowed = true;
      disarm();
      if (video) { if (videoPlaying()) { video.muted = false; try { video.volume = 1; } catch { /* 넘어가요 */ } } }
    }).catch(() => { music.muted = false; arm(); });
  }
  /* 영상 끝 무렵부터 음악 차례 */
  function due() {
    if (musicDue) return;
    musicDue = true;
    if (!wanted || !music) return;
    if (allowed) playMusic().catch(arm); else enable(false);
  }
  /* 오프닝이 끝나면 음악은 계속, 조금 작게. 사이트용 소리 버튼이 나타나요 */
  function introDone() {
    if (video) video.muted = true;
    target = SITE_VOL;
    if (siteBtn) siteBtn.hidden = false;
    if (music && !music.paused) fadeTo(SITE_VOL, 1500);
    due();
  }
  buttons.forEach((btn) => btn.addEventListener('click', () => {
    wanted = !wanted;
    try { localStorage.setItem('starmap-sound', wanted ? 'on' : 'off'); } catch { /* 저장 못 해도 괜찮아요 */ }
    setUi();
    if (wanted) { enable(true); return; }
    window.clearInterval(fadeTimer);
    disarm();
    if (music) music.pause();
    if (video) video.muted = true;
  }));
  /* 다른 탭으로 가면 잠시 멈췄다가 돌아오면 이어서 */
  document.addEventListener('visibilitychange', () => {
    if (!music) return;
    if (document.hidden) { if (!music.paused) { music.pause(); resumeOnShow = true; } return; }
    if (resumeOnShow && wanted) { resumeOnShow = false; music.play().catch(arm); }
  });
  /* 영상이 늦게 시작돼도, 소리가 허락된 상태면 영상 소리를 켜요 */
  if (video) video.addEventListener('playing', () => { if (wanted && allowed && introOn()) video.muted = false; });
  setUi();
  return { enable, due, introDone };
})();

/* ---------- 오프닝 영상 → 서월의 짧은 이야기 → 바로 입력 ---------- */
const cinematicIntro = document.querySelector('#cinematic-intro');
const introSkip = document.querySelector('#intro-skip');
const introVideo = document.querySelector('#intro-video');
const introStory = document.querySelector('#intro-story');
const focusQuickStart = () => {
  const q = document.querySelector('#quick-date');
  if (!q) return;
  q.closest('form').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  q.focus({ preventScroll: true });
};

if (cinematicIntro && introSkip && introVideo) {
  let introTimer;
  let storyStarted = false;
  let toQuickStart = false;
  const finishIntro = () => {
    if (cinematicIntro.hidden || cinematicIntro.classList.contains('is-exiting')) return;
    try { localStorage.setItem('starmap-intro-seen', '1'); } catch { /* 저장 못 해도 괜찮아요 */ }
    window.clearTimeout(introTimer);
    introVideo.pause();
    starmapSound.introDone();
    cinematicIntro.classList.add('is-exiting');
    document.removeEventListener('keydown', handleIntroKeydown);
    window.setTimeout(() => {
      cinematicIntro.hidden = true;
      const heroTitle = document.querySelector('#hero-title');
      if (toQuickStart) { focusQuickStart(); return; }
      if (heroTitle && (document.activeElement === introSkip || document.activeElement === document.body)) {
        heroTitle.setAttribute('tabindex', '-1');
        heroTitle.focus({ preventScroll: true });
      }
    }, 850);
  };
  const handleIntroKeydown = (event) => {
    if (event.key === 'Escape') finishIntro();
  };
  /* 영상이 끝나면 마지막 장면 위로 서월의 이야기가 한 줄씩 떠올라요 */
  const playStory = () => {
    if (!introStory || storyStarted || cinematicIntro.classList.contains('is-exiting')) { if (!introStory) finishIntro(); return; }
    storyStarted = true;
    starmapSound.due();
    window.clearTimeout(introTimer);
    introVideo.pause();
    introStory.hidden = false;
    cinematicIntro.classList.add('is-story');
    const lines = [...introStory.querySelectorAll('.story-line')];
    const cta = introStory.querySelector('#story-cta');
    lines.forEach((line, i) => window.setTimeout(() => line.classList.add('is-on'), 300 + i * 2300));
    window.setTimeout(() => {
      introStory.classList.add('is-done');
      cta.focus({ preventScroll: true });
    }, 300 + lines.length * 2300);
    cta.addEventListener('click', () => { toQuickStart = true; finishIntro(); }, { once: true });
  };
  const startIntroVideo = () => {
    if (cinematicIntro.hidden || cinematicIntro.classList.contains('is-exiting')) return;
    introVideo.play().then(() => {
      cinematicIntro.classList.add('has-video');
      window.clearTimeout(introTimer);
      const duration = Number.isFinite(introVideo.duration) ? introVideo.duration * 1000 : 9000;
      introTimer = window.setTimeout(playStory, duration + 600);
    }).catch((error) => {
      console.warn('오프닝 동영상을 재생하지 못해 대체 오프닝을 표시합니다.', error);
    });
  };

  if (document.documentElement.classList.contains('intro-seen')) {
    /* 다시 온 손님: 오프닝 없이 바로 본문, 소리는 첫 터치 때부터 */
    cinematicIntro.hidden = true;
    starmapSound.introDone();
    starmapSound.enable(false);
  } else if (reduceMotion) {
    cinematicIntro.hidden = true;
    starmapSound.introDone();
    starmapSound.enable(false);
  } else {
    introSkip.addEventListener('click', finishIntro);
    document.addEventListener('keydown', handleIntroKeydown);
    introTimer = window.setTimeout(playStory, 8800);
    introVideo.addEventListener('ended', playStory);
    introVideo.addEventListener('error', () => {
      console.error('별의지도 오프닝 영상을 불러오지 못했습니다.', introVideo.error);
    }, { once: true });
    introSkip.focus();
    startIntroVideo();
    /* 영상 끝 무렵(4초)부터 배경음악이 영상 소리 뒤를 이어요 */
    introVideo.addEventListener('timeupdate', () => { if (introVideo.currentTime >= 4) starmapSound.due(); });
    introVideo.addEventListener('ended', () => starmapSound.due());
    starmapSound.enable(false);
  }
}

/* ---------- 리포트 신청 버튼 ----------
   버튼은 신청서(order.html)로 가요. 가격·결제 링크·신청서 키는 config.js 에서 바꿔요.
   신청서 키(web3formsKey)가 비어 있으면 "오픈 준비 중"으로 보여요. */
const buyButton = document.querySelector('#buy-report');
const buyNote = document.querySelector('#buy-note');

if (window.StarmapSite) {
  const site = window.StarmapSite;
  const open = site.acceptsOrders();
  if (buyButton && !open) {
    buyButton.textContent = '리포트 신청 오픈 준비 중';
    if (buyNote) buyNote.textContent = '곧 신청을 받아요. 지금은 무료 풀이를 먼저 받아 보세요.';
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

  /* 대화를 시작하면 기록실이 화면 가득 펼쳐지고, 서월이 자세를 바꾸며 말을 걸어요 (stage.js) */
  const room = document.querySelector('#reading-room');
  const stageHost = el('div', 'room-stage');
  stageHost.setAttribute('aria-hidden', 'true');
  room.prepend(stageHost);
  const stageClose = el('button', 'stage-close', '닫기');
  stageClose.type = 'button';
  stageClose.setAttribute('aria-label', '크게 보기 닫기');
  room.prepend(stageClose);
  let stage = null;
  const roomHome = document.createComment('기록실 자리');
  const openStage = () => {
    if (!stage && window.StarmapStage) stage = window.StarmapStage.mount(stageHost, { pose: 'wait' });
    /* 다른 칸(풀이 원판 등)이 위로 겹치지 않게, 크게 볼 때만 기록실을 문서 맨 끝으로 옮겨요 */
    if (!roomHome.parentNode) { room.before(roomHome); document.body.append(room); }
    room.classList.remove('is-inline');
    room.classList.add('is-stage');
    document.documentElement.classList.add('stage-open');
  };
  const closeStage = () => {
    room.classList.remove('is-stage');
    document.documentElement.classList.remove('stage-open');
    if (roomHome.parentNode) { roomHome.replaceWith(room); }
    room.classList.add('is-inline');
  };
  stageClose.addEventListener('click', closeStage);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && room.classList.contains('is-stage')) closeStage(); });
  const pose = (name) => { if (stage) stage.pose(name); };
  const SEASON = ['겨울', '겨울', '봄', '봄', '봄', '여름', '여름', '여름', '가을', '가을', '가을', '겨울'];

  const say = async (text, withPose) => {
    if (withPose) pose(withPose);
    chatLog.querySelectorAll('.bubble-seowol.is-now').forEach((b) => b.classList.remove('is-now'));
    const bubble = el('p', 'bubble bubble-seowol is-now');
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
    const leapWrap = el('label', 'leap-toggle');
    const leapBox = el('input');
    leapBox.type = 'checkbox';
    leapWrap.append(leapBox, document.createTextNode(' 윤달이에요'));
    leapWrap.hidden = true;
    const seg = el('div', 'seg');
    ['양력', '음력'].forEach((label) => {
      const b = el('button', '', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(label === calendar));
      b.addEventListener('click', () => {
        calendar = label;
        leapWrap.hidden = label !== '음력';
        if (leapWrap.hidden) leapBox.checked = false;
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
      const leap = calendar === '음력' && leapBox.checked;
      if (window.StarmapSaju) {
        try {
          window.StarmapSaju.compute({ date: input.value, calendar, leap, time: null });
        } catch (err) {
          hint.textContent = err.message;
          r.appendChild(hint);
          return;
        }
      }
      answers.birth = { date: input.value, calendar, leap };
      answer(`${calendar} ${Number(y)}년 ${leap ? '윤' : ''}${Number(m)}월 ${Number(d)}일`);
      resolve();
    };
    send.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    r.append(seg, leapWrap, input, send);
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
     사주원국(년주·월주·일주·시주)과 오행 개수는 saju.js가 실제로 계산해요. (계산은 모두 손님 브라우저 안에서 해요.)
     각 항목은 앞부분만 보여 주고, 뒷부분은 흐리게 가려요.
     가려진 부분(LOCKED)은 일부러 의미 없는 채움 문장이에요. 실제 풀이 내용을 화면에 넣어 두면
     개발자 도구로 누구나 읽을 수 있으니, 진짜 내용은 결제 후 리포트에만 담아 주세요. */
  const LOCKED = '이 부분은 리포트에서 이어서 읽을 수 있어요. 서월이 원국과 대운을 함께 살펴 한 문장씩 정성껏 풀어 드려요. 지금은 앞부분만 살짝 열어 두었어요. 별의 기록은 천천히 읽을수록 더 선명해져요.';
  const escapeText = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 일간(태어난 날의 천간) 한 줄 */
  const DAY_MASTER = {
    갑: ['갑목', '곧게 뻗는 큰 나무', '한번 정한 방향으로 꾸준히 자라는 사람이에요.'],
    을: ['을목', '덩굴과 들꽃', '부드럽게 휘어지면서도 어디서든 자리를 찾아내는 사람이에요.'],
    병: ['병화', '한낮의 태양', '있는 곳을 환하게 밝히고 사람을 모으는 사람이에요.'],
    정: ['정화', '밤을 밝히는 촛불', '가까운 사람을 오래 따뜻하게 비추는 사람이에요.'],
    무: ['무토', '넓고 묵직한 산', '흔들림 없이 버티며 사람들을 품어 주는 사람이에요.'],
    기: ['기토', '기름진 밭', '무엇이든 정성껏 길러 내는 섬세한 사람이에요.'],
    경: ['경금', '단단한 쇠', '결단이 빠르고 한번 맺은 의리를 지키는 사람이에요.'],
    신: ['신금', '빛나는 보석', '기준이 분명하고 스스로를 섬세하게 다듬는 사람이에요.'],
    임: ['임수', '큰 강과 바다', '넓게 흐르며 많은 것을 받아들이는 사람이에요.'],
    계: ['계수', '이슬과 비', '조용히 스며들어 주변을 적셔 주는 사람이에요.'],
  };
  const EL_POWER = { 목: '새로 시작하고 자라나는', 화: '마음을 표현하고 드러내는', 토: '버티고 사이를 이어 주는', 금: '정리하고 결단하는', 수: '깊이 생각하고 흘러가는' };
  const EL_CLASS = { 목: 'el-wood', 화: 'el-fire', 토: 'el-earth', 금: 'el-metal', 수: 'el-water' };
  /* 받침 있으면 '이', 없으면 '가' */
  const iGa = (word) => { const c = word.charCodeAt(word.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? '이' : '가'; };
  const joinEls = (list) => list.map((e) => `<b>${e}</b>`).join('·');

  /* 무료 풀이에 더 담는 이야기들. 모두 원국에서 실제로 계산한 값으로만 써요 */
  const DM_MORE = {
    갑: ['목표를 정하면 끝까지 밀고 가요', '주변 사람들이 기대는 든든함이 있어요'],
    을: ['어떤 환경에서도 적응이 빨라요', '부드럽게 사람과 사람을 이어 줘요'],
    병: ['처음 만난 자리도 금방 환하게 만들어요', '마음을 숨기지 않고 솔직하게 말해요'],
    정: ['한 사람을 깊고 오래 챙겨요', '말하지 않은 마음까지 섬세하게 읽어요'],
    무: ['웬만한 일에는 쉽게 흔들리지 않아요', '맡은 일을 묵묵히 끝까지 해내요'],
    기: ['작은 것까지 정성껏 챙겨요', '사람과 일을 차근차근 길러 내는 힘이 있어요'],
    경: ['결정이 빠르고 행동이 시원해요', '한번 맺은 의리는 끝까지 지켜요'],
    신: ['자기 기준이 분명하고 흐트러짐이 적어요', '다듬고 완성하는 감각이 뛰어나요'],
    임: ['생각의 폭이 넓고 큰 흐름을 읽어요', '여러 사람을 넉넉하게 받아들여요'],
    계: ['사람의 마음에 조용히 스며들어요', '분위기를 빨리 알아차리는 섬세함이 있어요'],
  };
  const EL_STRONG = {
    목: '계획을 세우고 새로 뻗어 나가는 데 강해요. 무언가를 시작할 때 눈빛이 달라지는 사람이에요.',
    화: '마음을 바로 드러내고 분위기를 밝히는 데 강해요. 당신이 웃으면 주변 온도가 올라가요.',
    토: '사람 사이에서 중심을 잡고 버티는 데 강해요. 모두가 흔들릴 때 기대는 자리가 되어 줘요.',
    금: '정리하고 끝맺는 데 강해요. 기준이 분명해서 결정이 깔끔해요.',
    수: '상황을 깊이 읽고 오래 품는 데 강해요. 겉으로 말하지 않아도 속으로 많은 것을 헤아려요.',
  };
  const EL_LACK = {
    목: '새 출발 앞에서 망설이는 시간이 길어질 때가 있어요.',
    화: '좋아하는 마음을 표현하는 데 시간이 걸릴 때가 있어요.',
    토: '한곳에 뿌리내리기가 유난히 어렵게 느껴질 때가 있어요.',
    금: '끊고 정리해야 할 일을 오래 붙잡고 있을 때가 있어요.',
    수: '쉬지 않고 달리다가 한꺼번에 지칠 때가 있어요.',
  };
  const TEN_GOD_PLAIN = {
    비견: '내 힘으로 밀고 나가는', 겁재: '경쟁 속에서 함께 달리는', 식신: '하고 싶은 일을 펼치고 즐기는', 상관: '표현이 커지고 변화를 만드는',
    편재: '넓게 움직이며 기회를 잡는', 정재: '차곡차곡 쌓아 가는', 편관: '압박 속에서 단단해지는', 정관: '책임과 자리가 생기는',
    편인: '혼자 배우고 깊어지는', 정인: '도움과 배움이 들어오는',
  };
  const SEASON_OF = { 寅: '봄', 卯: '봄', 辰: '봄', 巳: '여름', 午: '여름', 未: '여름', 申: '가을', 酉: '가을', 戌: '가을', 亥: '겨울', 子: '겨울', 丑: '겨울' };
  const gzName = (p) => `${p.gan.ko}${p.zhi.ko}`;

  const sections = (saju) => {
    const dm = DAY_MASTER[saju.dayMaster.ko];
    const more = DM_MORE[saju.dayMaster.ko];
    const { counts, strongest, weakest } = saju.elements;
    const empty = weakest.filter((e) => counts[e] === 0);
    const lowText = empty.length
      ? `${joinEls(empty)} 기운은 비어 있어요`
      : `${joinEls(weakest)} 기운은 적은 편이에요`;
    const season = SEASON_OF[saju.pillars.month.zhi.hanja];
    const list = [
      { title: '서월의 첫인상', open: `당신의 중심에는 <b>${dm[0]}</b>, 곧 ${dm[1]}${iGa(dm[1])} 있어요. ${dm[2]}`,
        more: `${season}에 태어난 ${dm[1]}, 그리고 ${saju.zodiac}띠. 이 셋을 겹치면 당신은 이런 사람이에요.<br>✦ ${more[0]}<br>✦ ${more[1]}`,
        tease: '그런데 이 장점이 오히려 당신을 지치게 만드는 순간이 있어요. 그때가 언제인지는' },
      { title: '타고난 기운의 균형', open: `지도를 보니 ${joinEls(strongest)} 기운이 가장 많고, ${lowText}.`,
        more: `${EL_STRONG[strongest[0]]} 반대로 ${joinEls(weakest)} 기운이 적어서 ${EL_LACK[weakest[0]]}`,
        tease: `부족한 ${weakest[0]} 기운을 채우는 방법, 곧 당신에게 맞는 색과 장소와 사람은` },
    ];
    /* MBTI: 바깥으로 향하는 기운(목·화)과 안으로 향하는 기운(금·수)을 견줘 E/I 한 글자만 맞춰 봐요 */
    const out = counts.목 + counts.화;
    const inn = counts.금 + counts.수;
    const lean = out > inn ? 'E' : inn > out ? 'I' : '';
    const mbti = answers.mbti ? escapeText(answers.mbti) : '';
    let mbtiMore;
    if (!mbti) mbtiMore = lean ? `지도의 기운은 <b>${lean}</b>, 곧 ${lean === 'E' ? '바깥으로 향하는' : '안으로 향하는'} 쪽에 더 가까워요.` : '지도의 기운은 바깥과 안쪽이 고르게 섞여 있어요.';
    else if (!lean) mbtiMore = `지도의 기운은 바깥과 안쪽이 고르게 섞여 있어요. 그래서 ${mbti}의 첫 글자는 상황에 따라 바뀌기 쉬워요.`;
    else if (mbti[0] === lean) mbtiMore = `알고 있는 <b>${mbti}</b>의 첫 글자와 지도의 기운이 같은 <b>${lean}</b> 쪽을 가리켜요. 겉으로 쓰는 나와 타고난 나가 적어도 이 한 글자에서는 같아요.`;
    else mbtiMore = `알고 있는 <b>${mbti}</b>는 ${mbti[0]}로 시작하지만, 지도의 기운은 <b>${lean}</b> 쪽에 더 가까워요. 겉으로 쓰는 나와 타고난 나 사이에 거리가 있다는 뜻이에요.`;
    list.push({ title: '성격과 MBTI', open: `${dm[0]}의 기질과 지금의 MBTI를 나란히 놓아 봤어요.`, more: mbtiMore,
      tease: '나머지 세 글자는 리포트에서 사주로 한 글자씩 다시 맞춰 봐요. 당신의 진짜 네 글자는' });
    /* 지금 지나는 10년(대운) */
    if (saju.luck && saju.luck.list.length) {
      const now = new Date().getFullYear();
      const cur = [...saju.luck.list].reverse().find((l) => l.startYear <= now);
      const next = cur ? saju.luck.list.find((l) => l.index === cur.index + 1) : saju.luck.list[0];
      if (cur) {
        const god = window.StarmapSaju.tenGod(saju.dayMaster.hanja, cur.ganzhi.gan.hanja);
        list.push({ title: '지금 지나는 10년', open: `지금 당신은 만 ${cur.startAge}세에 시작된 <b>${gzName(cur.ganzhi)} 대운</b>을 지나고 있어요.`,
          more: `이 10년은 당신에게 ${TEN_GOD_PLAIN[god]} 기운(${god})이 들어오는 시기예요.${next ? ` 그리고 ${next.startYear}년 무렵 흐름이 한 번 크게 바뀌어요.` : ''}`,
          tease: '그 전에 꼭 마무리해 둘 일과, 바뀐 뒤에 새로 잡아야 할 것은' });
      }
    }
    /* 2027년 */
    const y = window.StarmapSaju.pillarOf(window.StarmapSaju.yearGanzhi(2027));
    const yGod = window.StarmapSaju.tenGod(saju.dayMaster.hanja, y.gan.hanja);
    list.push({ title: '다가오는 2027년', open: `2027년은 <b>${gzName(y)}년</b>이에요. ${dm[0]}인 당신에게는 ${TEN_GOD_PLAIN[yGod]} 해(${yGod})로 들어와요.`,
      more: '한 해의 기운이 당신의 원국과 어떻게 맞물리는지에 따라, 같은 해라도 사람마다 열리는 문이 달라요.',
      tease: '당신에게 2027년 가장 크게 열리는 문은' });
    list.push(
      { title: '앞으로의 연애운', open: '마음을 여는 속도와 지키는 방식에 당신만의 결이 있어요. 다가오는 2027년, 관계의 기운은' },
      { title: '재물운', open: '돈이 들어오는 길과 새어 나가는 길이 지도에 함께 그려져 있어요. 특히 조심할 달은' },
      { title: '잘 잡아야 할 시기', open: '당신의 지도에서 가장 크게 열리는 기회의 시기는' },
      { title: '놓치면 안 되는 시기', open: '반대로 한 번쯤 멈춰서 점검해야 하는 때도 있어요. 그 시기를 미리 알고 준비하면' },
    );
    return list;
  };

  /* 10년 흐름 띠: 대운을 한 줄로 보여 주고 지금 칸을 표시해요 */
  const luckHtml = (saju) => {
    if (!saju.luck || !saju.luck.list.length) return '';
    const now = new Date().getFullYear();
    const cur = [...saju.luck.list].reverse().find((l) => l.startYear <= now);
    const cells = saju.luck.list.slice(0, 8).map((l) => `
      <li class="${EL_CLASS[l.ganzhi.gan.element]}${cur && l.index === cur.index ? ' is-now' : ''}">
        <b lang="zh-Hant">${l.ganzhi.gan.hanja}${l.ganzhi.zhi.hanja}</b><span>${l.startAge}세~</span>${cur && l.index === cur.index ? '<em>지금</em>' : ''}
      </li>`).join('');
    return `<section class="luck-line" aria-label="10년마다 바뀌는 흐름"><h4>10년마다 바뀌는 당신의 흐름</h4><ol>${cells}</ol></section>`;
  };

  /* 사주원국 표: 오른쪽부터 년주·월주·일주·시주 (전통 배치) */
  const chartHtml = (saju) => {
    const cols = [['시주', saju.pillars.hour], ['일주', saju.pillars.day], ['월주', saju.pillars.month], ['년주', saju.pillars.year]];
    const cell = (part) => `<span class="gz ${EL_CLASS[part.element]}"><b lang="zh-Hant">${part.hanja}</b><small>${part.ko} · ${part.element}</small></span>`;
    const colHtml = ([label, p]) => (p
      ? `<div class="pillar${label === '일주' ? ' is-day' : ''}"><span class="pillar-label">${label}</span>${cell(p.gan)}${cell(p.zhi)}</div>`
      : `<div class="pillar is-empty"><span class="pillar-label">${label}</span><span class="gz"><b>?</b><small>시간 모름</small></span><span class="gz"><b>?</b><small>&nbsp;</small></span></div>`);
    const total = saju.elements.total;
    const bars = window.StarmapSaju.ELEMENTS.map((e) => {
      const n = saju.elements.counts[e];
      return `<li class="${EL_CLASS[e]}"><span>${e}</span><i style="--w:${Math.round((n / total) * 100)}%"></i><em>${n}</em></li>`;
    }).join('');
    const b = answers.birth;
    const basis = b.calendar === '음력' ? `음력 ${b.leap ? '윤달 ' : ''}${b.date} → 양력 ${saju.solar.text}` : `양력 ${saju.solar.text}`;
    const notes = saju.notes.map((n) => `<p class="chart-note">${escapeText(n)}</p>`).join('');
    return `
      <section class="saju-chart" aria-label="사주원국">
        <h4>서월이 펼친 당신의 사주원국</h4>
        <div class="pillars">${cols.map(colHtml).join('')}</div>
        <ul class="el-bars" aria-label="오행 개수">${bars}</ul>
        <p class="chart-basis">${basis} 기준 · 띠: ${saju.zodiac}띠${saju.timeKnown ? '' : ' · 시간을 몰라 시주는 비워 두었어요'}</p>
        ${notes}
      </section>`;
  };

  const computeSaju = () => {
    try {
      return window.StarmapSaju.compute({ date: answers.birth.date, calendar: answers.birth.calendar, leap: answers.birth.leap, time: answers.time, gender: answers.gender || '' });
    } catch (err) {
      console.error('사주원국 계산 실패', err);
      return null;
    }
  };

  /* 무료 풀이에서 받은 정보를 이 탭 안에만 잠시 담아 두었다가, 신청서에 미리 채워요.
     sessionStorage 라서 창을 닫으면 지워지고, 서버로는 보내지 않아요. */
  const saveForOrder = () => {
    try {
      sessionStorage.setItem('starmap-reading', JSON.stringify({
        birth: answers.birth, time: answers.time || null, gender: answers.gender || '',
        mbti: answers.mbti || null, worry: answers.worry || '',
      }));
    } catch { /* 저장이 막힌 브라우저면 신청서에서 다시 적어요 */ }
  };

  const renderReading = () => {
    const saju = window.StarmapSaju ? computeSaju() : null;
    answers.saju = saju;
    const card = el('div', 'reading-card');
    if (!saju) {
      card.innerHTML = '<h3>지도를 펼치지 못했어요</h3><p>잠시 후 다시 시도해 주세요. 계속 안 되면 문의해 주세요.</p><div class="reading-actions"><button class="button button-ghost" type="button" data-restart>처음부터 다시</button></div>';
      chatLog.appendChild(card);
      card.querySelector('[data-restart]').addEventListener('click', () => start());
      scrollDown();
      return;
    }
    /* 결과는 서월이 한 장면씩 넘기며 풀이해 줘요. 장면마다 서월의 자세가 바뀌어요 */
    const POSE_OF = { '서월의 첫인상': 'smile', '타고난 기운의 균형': 'scroll', '성격과 MBTI': 'think', '지금 지나는 10년': 'orb', '다가오는 2027년': 'surprise', '앞으로의 연애운': 'wink', '재물운': 'whisper', '잘 잡아야 할 시기': 'greet', '놓치면 안 되는 시기': 'caution' };
    const locked = `<p class="locked" aria-hidden="true">${LOCKED}</p>`;
    const scenes = [{ pose: 'scroll', title: '당신의 인생 지도를 펼쳤어요', line: '태어난 순간의 하늘을 여덟 글자로 옮겨 봤어요. 이제 한 장씩 같이 넘겨 볼게요.', extra: chartHtml(saju) }];
    if (answers.worry) {
      scenes.push({ pose: 'comfort', title: '적어 주신 고민', line: `“${escapeText(answers.worry)}”`, more: '이 고민에 대해 지도에서 찾은 실마리는 하나예요. 지금 당신에게 필요한 건', extra: locked });
    }
    sections(saju).forEach((sec) => {
      scenes.push({
        pose: POSE_OF[sec.title] || 'wait', title: sec.title, line: sec.open, more: sec.more, tease: sec.tease,
        extra: (sec.title === '지금 지나는 10년' ? luckHtml(saju) : '') + locked,
      });
    });
    scenes.push({
      pose: 'bow', title: '여기까지가 무료 풀이예요', line: '가려 둔 이야기는 인생 전반 리포트에서 끝까지 이어서 읽어 드릴게요.',
      extra: `<div class="reading-actions">
          <a class="button button-gold" href="order.html?product=life&amp;from=reading">적어 주신 정보로 리포트 신청하기</a>
          <a class="button button-ghost" href="readings.html#sig-life">리포트에 담기는 것 보기</a>
          <button class="button button-ghost" type="button" data-restart>처음부터 다시</button>
        </div>`,
    });
    if (window.StarmapStage) window.StarmapStage.preload(scenes.map((x) => x.pose));
    card.className = 'reading-card scene-reader';
    card.innerHTML = `
      <p class="scene-top"><span class="reading-flag">무료 미리보기</span><span class="scene-count" aria-live="polite"></span></p>
      <div class="scene-body"></div>
      <div class="scene-nav">
        <button class="pill scene-prev" type="button">‹ 이전</button>
        <span class="scene-dots" aria-hidden="true">${scenes.map(() => '<i></i>').join('')}</span>
        <button class="pill pill-send scene-next" type="button">다음 ›</button>
      </div>`;
    const body = card.querySelector('.scene-body');
    const prev = card.querySelector('.scene-prev');
    const next = card.querySelector('.scene-next');
    const dots = [...card.querySelectorAll('.scene-dots i')];
    let at = -1;
    const go = (i) => {
      if (i < 0 || i >= scenes.length || i === at) return;
      at = i;
      const sc = scenes[i];
      pose(sc.pose);
      body.innerHTML = `<section class="scene">
          <h4 class="scene-title">${sc.title}</h4>
          <p class="scene-line">${sc.line}</p>
          ${sc.more ? `<p class="scene-more">${sc.more}</p>` : ''}
          ${sc.tease ? `<p class="scene-tease tease">${sc.tease}</p>` : ''}
          ${sc.extra || ''}
        </section>`;
      const again = body.querySelector('[data-restart]');
      if (again) again.addEventListener('click', () => start());
      card.querySelector('.scene-count').textContent = `${i + 1} / ${scenes.length}`;
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
      prev.disabled = i === 0;
      next.hidden = i === scenes.length - 1;
      body.scrollTop = 0;
      chatLog.scrollTop = 0;
    };
    prev.addEventListener('click', () => go(at - 1));
    next.addEventListener('click', () => go(at + 1));
    card.addEventListener('keydown', (e) => {
      if (e.target.closest('a, input, textarea')) return;
      if (e.key === 'ArrowRight') go(at + 1);
      if (e.key === 'ArrowLeft') go(at - 1);
    });
    let x0 = null;
    body.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    body.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 60) go(at + (dx < 0 ? 1 : -1));
    }, { passive: true });
    chatLog.replaceChildren(card);
    saveForOrder();
    room.classList.add('has-result');
    go(0);
    if (room.matches('.is-stage, .is-inline')) { chatLog.scrollTop = 0; room.scrollTop = 0; }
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
  let started = false;
  let runId = 0;
  const timeText = (t) => { const [h, mi] = t.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}시 ${mi}분`; };
  async function start(prefill) {
    if (running && !prefill) return;
    running = true;
    started = true;
    const id = ++runId;
    Object.keys(answers).forEach((k) => delete answers[k]);
    room.classList.remove('has-result');
    chatLog.replaceChildren();
    chatInput.replaceChildren();
    if (prefill && prefill.birth) {
      /* 첫 화면에서 받은 생년월일로 바로 이어가요 */
      Object.assign(answers, { birth: prefill.birth, time: prefill.time, gender: prefill.gender });
      const [y, m, d] = prefill.birth.date.split('-');
      await say('기다리고 있었어요. 알려 주신 날로 지도를 펼쳐 볼게요.', 'greet');
      if (id !== runId) return;
      answer(`${prefill.birth.calendar} ${Number(y)}년 ${prefill.birth.leap ? '윤' : ''}${Number(m)}월 ${Number(d)}일 · ${prefill.time ? timeText(prefill.time) : '시간 모름'} · ${prefill.gender}`);
    } else {
      await say('어서 오세요. 별의지도 기록실이에요.', 'greet');
      await say('저는 이곳에서 별의 흐름을 읽는 서월이라고 해요.', 'smile');
      await say('당신의 별이 처음 뜬 날을 알려 주시겠어요?', 'orb');
      await askDate();
      if (id !== runId) return;
      await say(`${SEASON[Number(answers.birth.date.split('-')[1]) - 1]}에 태어나셨군요. 그 계절의 별을 기억해 둘게요.`, 'smile');
      await say('몇 시쯤이었는지도 기억하세요? 모르셔도 괜찮아요.', 'think');
      await askTime();
      await say('기록을 위해 성별도 알려 주세요.', 'wait');
      answers.gender = await askChoice(['여성', '남성']);
    }
    if (id !== runId) return;
    await say('그리고 요즘의 당신을 MBTI 네 글자로 알려 주세요.', 'wink');
    await askMbti();
    await say('요즘 마음에 걸리는 고민이 있다면 적어 주세요. 없으면 "다음에 할게요"를 눌러도 괜찮아요.', 'comfort');
    await askWorry();
    await say('좋아요. 잠시만요, 지도를 펼쳐 볼게요.', 'scroll');
    const box = spinner();
    await wait(2600);
    box.remove();
    renderReading();
    running = false;
  }

  window.addEventListener('starmap:quickstart', (e) => {
    running = false;
    openStage();
    start(e.detail);
  });
  /* 기록실 안에 움직이는 서월이 처음부터 앉아 있고, 기록실이 보이면 버튼 없이 대화를 시작해요.
     오프닝 영상이 나오는 동안에는 기다렸다가, 오프닝이 끝나면 시작해요. */
  if (window.StarmapStage) {
    stage = window.StarmapStage.mount(stageHost, { pose: 'wait' });
    room.classList.add('is-inline');
  }
  const intro = document.querySelector('#cinematic-intro');
  const introGone = () => !intro || intro.hidden || intro.classList.contains('is-exiting');
  let roomSeen = !('IntersectionObserver' in window);
  const tryStart = () => { if (!started && roomSeen && introGone()) start(); };
  if (!roomSeen) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { roomSeen = true; io.disconnect(); tryStart(); }
    }, { threshold: 0.35 });
    io.observe(room);
  }
  if (intro && !introGone()) new MutationObserver(tryStart).observe(intro, { attributes: true, attributeFilter: ['hidden', 'class'] });
  tryStart();
}

/* ---------- 첫 화면 바로 입력 ---------- */
const quick = document.querySelector('#quick-start');
if (quick) {
  const qf = (n) => quick.elements[n];
  qf('date').max = new Date().toISOString().slice(0, 10);
  qf('calendar').addEventListener('change', () => { document.querySelector('#quick-leap').hidden = qf('calendar').value !== '음력'; });
  qf('time_unknown').addEventListener('change', () => { qf('time').disabled = qf('time_unknown').checked; if (qf('time_unknown').checked) qf('time').value = ''; });
  quick.addEventListener('submit', (e) => {
    e.preventDefault();
    const err = document.querySelector('#quick-error');
    const date = qf('date').value;
    const calendar = qf('calendar').value;
    const leap = calendar === '음력' && qf('leap').checked;
    const time = qf('time_unknown').checked ? null : (qf('time').value || null);
    const gender = qf('gender').value;
    err.textContent = '';
    if (!date) { err.textContent = '생년월일을 골라 주세요.'; return; }
    if (!time && !qf('time_unknown').checked) { err.textContent = '태어난 시간을 넣거나 "시간을 몰라요"를 골라 주세요.'; return; }
    if (!gender) { err.textContent = '성별을 골라 주세요.'; return; }
    if (window.StarmapSaju) {
      try { window.StarmapSaju.compute({ date, calendar, leap, time }); } catch (x) { err.textContent = x.message; return; }
    }
    window.dispatchEvent(new CustomEvent('starmap:quickstart', { detail: { birth: { date, calendar, leap }, time, gender } }));
    const room = document.querySelector('#reading-room');
    if (room) room.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });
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

