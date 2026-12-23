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
  /* 숨은 나 리포트: 가격이 비어 있거나 신청서가 닫혀 있으면 "준비 중" */
  document.querySelectorAll('.sig-card [data-buy]').forEach((a) => {
    const id = new URL(a.href, location.href).searchParams.get('product');
    const p = site.findProduct(id);
    if (!open || !p || !p.price) a.textContent = '오픈 준비 중';
  });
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

  const sections = (saju) => {
    const dm = DAY_MASTER[saju.dayMaster.ko];
    const { counts, strongest, weakest } = saju.elements;
    const empty = weakest.filter((e) => counts[e] === 0);
    const lowText = empty.length
      ? `${joinEls(empty)} 기운은 비어 있어요`
      : `${joinEls(weakest)} 기운은 적은 편이에요`;
    return [
      { title: '인생 전반의 흐름', open: `당신의 중심에는 <b>${dm[0]}</b>, 곧 ${dm[1]}${iGa(dm[1])} 있어요. ${dm[2]}` },
      { title: '타고난 성향', open: `지도를 보니 ${joinEls(strongest)} 기운이 가장 많고, ${lowText}. ${EL_POWER[strongest[0]]} 힘이 강한 사람이에요.` },
      { title: '성격과 MBTI', open: answers.mbti ? `그리고 <b>${escapeText(answers.mbti)}</b>. 겉으로 쓰는 방식과 타고난 ${dm[0]}의 기질이 같은 곳을 가리키는 좌표가 하나 있어요.` : `${dm[0]}의 기질로 보면, 겉으로 보이는 모습과 속마음 사이에 당신만의 거리가 있어요.` },
      { title: '앞으로의 연애운', open: '마음을 여는 속도와 지키는 방식에 당신만의 결이 있어요. 다가오는 2027년, 관계의 기운은' },
      { title: '재물운', open: '돈이 들어오는 길과 새어 나가는 길이 지도에 함께 그려져 있어요. 특히 조심할 달은' },
      { title: '잘 잡아야 할 시기', open: '당신의 지도에서 가장 크게 열리는 기회의 시기는' },
      { title: '놓치면 안 되는 시기', open: '반대로 한 번쯤 멈춰서 점검해야 하는 때도 있어요. 그 시기를 미리 알고 준비하면' },
    ];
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
      return window.StarmapSaju.compute({ date: answers.birth.date, calendar: answers.birth.calendar, leap: answers.birth.leap, time: answers.time });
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
    const worry = answers.worry
      ? `<section class="reading-sec reading-worry"><h4>적어 주신 고민</h4><p class="worry-quote">“${escapeText(answers.worry)}”</p><p>이 고민에 대해 서월이 지도에서 찾은 실마리는 하나예요. 지금 당신에게 필요한 건</p><p class="locked" aria-hidden="true">${LOCKED}</p></section>`
      : '';
    card.innerHTML = `
      <span class="reading-flag">무료 미리보기</span>
      <h3>당신의 인생 지도를 펼쳤어요</h3>
      ${chartHtml(saju)}
      ${worry}
      ${sections(saju).map((sec) => `
        <section class="reading-sec">
          <h4>${sec.title}</h4>
          <p>${sec.open}</p>
          <p class="locked" aria-hidden="true">${LOCKED}</p>
        </section>`).join('')}
      <div class="unlock">
        <p>가려진 내용은 <b>서월의 인생 지도 리포트</b>에서 이어서 볼 수 있어요.</p>
        <div class="reading-actions">
          <a class="button button-gold" href="order.html?product=life&amp;from=reading">적어 주신 정보로 리포트 신청하기</a>
          <a class="button button-ghost" href="#product-card">리포트에 담기는 것 보기</a>
          <button class="button button-ghost" type="button" data-restart>처음부터 다시</button>
        </div>
      </div>`;
    chatLog.appendChild(card);
    card.querySelector('[data-restart]').addEventListener('click', () => start());
    saveForOrder();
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
  let started = false;
  let runId = 0;
  const timeText = (t) => { const [h, mi] = t.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}시 ${mi}분`; };
  async function start(prefill) {
    if (running && !prefill) return;
    running = true;
    started = true;
    const id = ++runId;
    Object.keys(answers).forEach((k) => delete answers[k]);
    chatLog.replaceChildren();
    chatInput.replaceChildren();
    if (prefill && prefill.birth) {
      /* 첫 화면에서 받은 생년월일로 바로 이어가요 */
      Object.assign(answers, { birth: prefill.birth, time: prefill.time, gender: prefill.gender });
      const [y, m, d] = prefill.birth.date.split('-');
      await say('기다리고 있었어요. 알려 주신 날로 지도를 펼쳐 볼게요.');
      if (id !== runId) return;
      answer(`${prefill.birth.calendar} ${Number(y)}년 ${prefill.birth.leap ? '윤' : ''}${Number(m)}월 ${Number(d)}일 · ${prefill.time ? timeText(prefill.time) : '시간 모름'} · ${prefill.gender}`);
    } else {
      await say('어서 오세요. 별의지도 기록실이에요.');
      await say('저는 이곳에서 별의 흐름을 읽는 서월이라고 해요.');
      await say('당신의 별이 처음 뜬 날을 알려 주시겠어요?');
      await askDate();
      await say('몇 시쯤이었는지도 기억하세요? 모르셔도 괜찮아요.');
      await askTime();
      await say('기록을 위해 성별도 알려 주세요.');
      answers.gender = await askChoice(['여성', '남성']);
    }
    if (id !== runId) return;
    await say('그리고 요즘의 당신을 MBTI 네 글자로 알려 주세요.');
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
  window.addEventListener('starmap:quickstart', (e) => {
    running = false;
    start(e.detail);
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); if (!started) start(); }
    }, { threshold: 0.35 });
    io.observe(room);
  } else {
    start();
  }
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
    summary.textContent = `목차 보기 · ${list.length}개 장, 한 장에 한 쪽`;
    const ol = document.createElement('ol');
    list.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ol.appendChild(li); });
    box.append(summary, ol);
    card.insertBefore(box, foot);
  });
})();

/* ---------- 주제별 풀이: 처음엔 3개만, 나머지는 "더 보기" ----------
   위쪽 고민 칩이나 메뉴로 숨은 카드를 부르면 저절로 펼쳐요. */
(function collapseDeeper() {
  const grid = document.querySelector('#deeper-grid');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('.sig-card')];
  const SHOW = 3;
  if (cards.length <= SHOW) return;
  const extra = cards.slice(SHOW);
  extra.forEach((c) => c.classList.add('is-more'));
  grid.classList.add('is-collapsed');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'button button-ghost deeper-more';
  btn.setAttribute('aria-expanded', 'false');
  btn.textContent = `주제별 풀이 ${extra.length}개 더 보기`;
  const open = () => { grid.classList.remove('is-collapsed'); btn.remove(); };
  btn.addEventListener('click', () => { open(); extra[0].querySelector('h3').setAttribute('tabindex', '-1'); extra[0].querySelector('h3').focus({ preventScroll: true }); });
  grid.after(btn);
  const reveal = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && document.getElementById(id);
    if (target && extra.includes(target)) { open(); target.scrollIntoView({ block: 'start' }); }
  };
  window.addEventListener('hashchange', reveal);
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a[href^="#sig-"]')) window.setTimeout(reveal, 0); });
  reveal();
})();
