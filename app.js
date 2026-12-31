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
  if (!q) {
    const room = document.querySelector('#reading-room');
    if (room) room.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    return;
  }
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
      const heroTitle = document.querySelector('#report-title');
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
    /* 페이지가 막 열렸을 때는 입력칸으로 끌어내리지 않아요 */
    const box = input.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) input.focus({ preventScroll: true });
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
    /* 풀이는 서월이 따로 풀어 주는 화면(reading.html)에서 이어져요. 기록실에는 다시 보기 버튼만 남겨요 */
    saveForOrder();
    pose('bow');
    card.innerHTML = '<p class="reading-go">지도를 다 펼쳤어요. 풀이 화면에서 제가 하나씩 들려 드릴게요.</p><div class="reading-actions"><a class="button button-gold" href="reading.html">서월의 풀이 보기</a><button class="button button-ghost" type="button" data-restart>처음부터 다시</button></div>';
    chatLog.appendChild(card);
    card.querySelector('[data-restart]').addEventListener('click', () => start());
    scrollDown();
    window.location.href = 'reading.html';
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
    room.classList.remove('has-result', 'has-talk');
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

