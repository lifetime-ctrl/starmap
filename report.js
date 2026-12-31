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

  /* 화면에서만: 서월이 한 장면씩 넘기며 리포트를 풀이해 줘요.
     서버가 만든 리포트 종이(#paper)를 그대로 두고, 그 글을 장면으로 나눠 옮겨 담아요(cloneNode).
     장면 화면은 screen-only 라서 PDF(인쇄)에는 원래 종이 모양 그대로 나와요. */
  const POSE_RULES = [
    [/편지/, ['bow', 'comfort']],
    [/짝사랑|연애|사랑|궁합|썸|그 사람|매력|바람|도화/, ['wink', 'smile']],
    [/주도권|갑이/, ['wink', 'caution']],
    [/재물|돈|금전|일과|직업/, ['orb', 'whisper']],
    [/조심|주의|놓치|멈춰|점검|건강|컨디션/, ['caution', 'comfort']],
    [/시기|흐름|대운|한 달|올해|\d{4}년|기회/, ['scroll', 'surprise']],
    [/성향|성격|MBTI|진짜 나|숨은|기질|나라는|분위기/, ['think', 'smile']],
    [/관계|사람들|인간/, ['whisper', 'greet']],
  ];
  const posesFor = (title) => (POSE_RULES.find(([re]) => re.test(title)) || [null, ['wait', 'think']])[1];
  const textOf = (node) => (node ? node.textContent.trim() : '');
  const LIMIT = 330; // 한 장면에 담는 글자 수 (넘으면 다음 장면으로)

  function buildScenes(paper) {
    const scenes = [];
    const add = (pose, title, line, nodes = [], extraClass = '', lineHtml = '') => scenes.push({ pose, title, line, nodes, extraClass, lineHtml });
    const cover = paper.querySelector('.cover');
    if (cover) {
      const meta = [...cover.querySelectorAll('.meta')].map((m) => m.cloneNode(true));
      add('greet', textOf(cover.querySelector('.kicker')) || 'STAR MAP REPORT', `${textOf(cover.querySelector('.for')).replace(/을 위한 기록$/, '')}, 어서 오세요. 오늘은 제가 ‘${textOf(cover.querySelector('h1'))}’ 이야기를 한 장씩 넘기며 읽어 드릴게요.`, meta);
    }
    const prologue = paper.querySelector('.chapter.prologue');
    if (prologue) {
      const body = prologue.querySelector('.ch-body');
      const keep = [...body.children].filter((n) => n.matches('table.chart, .els, .el-bars, .chart-who, .small'));
      add('scroll', '이렇게 계산했어요', '태어난 순간의 하늘을 여덟 글자로 옮겨 봤어요. 이 원국이 오늘 풀이의 지도예요.', keep.map((n) => n.cloneNode(true)), 'is-chart');
      const worry = body.querySelector('.worry');
      if (worry) add('comfort', '적어 주신 이야기', '적어 주신 마음, 끝까지 기억하며 읽었어요.', [worry.cloneNode(true)]);
      const toc = body.querySelector('.toc');
      const notice = body.querySelector('.notice');
      if (toc) add('stand-scroll', '이 리포트에 담긴 이야기', '이런 순서로 이야기를 들려 드릴게요.', [toc.cloneNode(true), ...(notice ? [notice.cloneNode(true)] : [])]);
    }
    paper.querySelectorAll('.chapter:not(.prologue)').forEach((ch) => {
      const title = textOf(ch.querySelector('.ch-head h2'));
      const no = textOf(ch.querySelector('.ch-no'));
      const [main, alt] = posesFor(title);
      const blocks = [...ch.querySelectorAll('.ch-body > *')];
      const first = blocks[0] && blocks[0].matches('p') ? blocks.shift() : null;
      add(main, `${no} · ${title}`, '', [], 'is-open', first ? first.innerHTML : ''); // 서버가 이스케이프한 같은 HTML이에요
      let page = [];
      let size = 0;
      let n = 0;
      const flush = () => {
        if (!page.length) return;
        add(n % 2 ? main : alt, title, '', page.map((x) => x.cloneNode(true)));
        n += 1; page = []; size = 0;
      };
      blocks.forEach((node) => {
        const len = node.textContent.length;
        if (node.matches('h3') || (size && size + len > LIMIT)) flush();
        page.push(node);
        size += len;
      });
      flush();
      const sign = ch.querySelector('.sign');
      if (sign && scenes.length) scenes[scenes.length - 1].nodes.push(sign.cloneNode(true));
    });
    const back = paper.querySelector('.back');
    if (back) add('bow', '끝까지 함께해 주셔서 고마워요', textOf(back.querySelector('.back-line')), [...back.querySelectorAll('.back-fine')].map((n) => n.cloneNode(true)), 'is-end');
    return scenes;
  }

  function showScenes() {
    const paper = $('paper');
    const scenes = buildScenes(paper);
    if (!scenes.length || !window.StarmapStage) return;
    const view = document.createElement('section');
    view.className = 'scenes-view screen-only';
    view.setAttribute('aria-label', '서월이 읽어 주는 리포트');
    view.innerHTML = `
      <div class="scenes-stage" aria-hidden="true"></div>
      <div class="scenes-card" aria-live="polite"><p class="scenes-title"></p><div class="scenes-body paper"></div></div>
      <nav class="scenes-nav">
        <button class="scenes-btn" type="button" data-go="-1">‹ 이전</button>
        <span class="scenes-count"></span>
        <button class="scenes-btn is-next" type="button" data-go="1">다음 ›</button>
      </nav>
      <p class="scenes-more"><button class="scenes-link" type="button" data-all>한 번에 이어서 읽기</button></p>`;
    paper.before(view);
    document.body.classList.add('is-scenes');
    const stage = window.StarmapStage.mount(view.querySelector('.scenes-stage'), { pose: scenes[0].pose });
    window.StarmapStage.preload(scenes.map((x) => x.pose));
    const titleEl = view.querySelector('.scenes-title');
    const body = view.querySelector('.scenes-body');
    const count = view.querySelector('.scenes-count');
    const [prev, next] = view.querySelectorAll('.scenes-btn');
    let at = -1;
    const go = (i) => {
      if (i < 0 || i >= scenes.length || i === at) return;
      at = i;
      const sc = scenes[i];
      stage.pose(sc.pose);
      titleEl.textContent = sc.title;
      body.replaceChildren();
      body.className = `scenes-body paper ${sc.extraClass}`;
      if (sc.line || sc.lineHtml) {
        const line = document.createElement('p');
        line.className = 'scenes-line';
        if (sc.lineHtml) line.innerHTML = sc.lineHtml; // 서버가 이스케이프해서 만든 리포트 글이에요
        else line.textContent = sc.line;
        body.appendChild(line);
      }
      sc.nodes.forEach((nd) => body.appendChild(nd));
      count.textContent = `${i + 1} / ${scenes.length}`;
      prev.disabled = i === 0;
      next.textContent = i === scenes.length - 1 ? '처음으로' : '다음 ›';
      view.querySelector('.scenes-card').scrollTop = 0;
      if (view.getBoundingClientRect().top < 0) view.scrollIntoView({ block: 'start' });
    };
    view.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
      const step = Number(b.dataset.go);
      go(step > 0 && at === scenes.length - 1 ? 0 : at + step);
    }));
    document.addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('is-scenes')) return;
      if (e.key === 'ArrowRight') go(at + 1);
      if (e.key === 'ArrowLeft') go(at - 1);
    });
    let x0 = null;
    view.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    view.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 60) go(at + (dx < 0 ? 1 : -1));
    }, { passive: true });
    const all = $('btn-scenes');
    const setMode = (scenesOn) => {
      document.body.classList.toggle('is-scenes', scenesOn);
      if (all) { all.hidden = scenesOn; }
      window.scrollTo(0, 0);
    };
    view.querySelector('[data-all]').addEventListener('click', () => setMode(false));
    if (all) all.addEventListener('click', () => setMode(true));
    go(0);
  }

  /* 예시 화면: report.html?sample=1 — 실제 손님 리포트가 아니라, 장면 화면이 어떻게 보이는지 보여 주는 예시예요 */
  const loadScript = (src) => new Promise((ok, fail) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = fail; document.head.appendChild(t); });
  async function showSample() {
    try { for (const src of ['vendor/lunar.js', 'saju.js', 'paper.js']) await loadScript(src); } catch { show(...STATES.gone); return; }
    const S = window.StarmapSaju;
    const P = window.StarmapPaper;
    if (!S || !P) { show(...STATES.gone); return; }
    const f = { product: 'life', name: '예시 손님', gender: '여성', mbti: 'ENFP', cal: '양력', leap: false, date: '1998-03-14', time: '', worry: '요즘 일을 계속해야 할지 고민이에요.' };
    const saju = S.compute({ date: f.date, calendar: '양력', leap: false, time: null, gender: '여성' });
    const body = [
      '## 당신이라는 사람',
      '예시 문장이에요. 실제 리포트에서는 이 자리에 서월이 손님의 원국을 보고 쓴 첫인상이 들어가요.',
      '### 타고난 기질',
      '예시 문장이에요. 일간과 계절, 오행의 균형을 바탕으로 성향을 풀어 드려요. 한 장면에 너무 많은 글이 담기지 않게 나누어 보여 드려요.',
      '- 예시 메모 하나',
      '- 예시 메모 둘',
      '## 앞으로의 연애운',
      '예시 문장이에요. 마음을 여는 속도와 관계를 지키는 방식을 풀어 드려요.',
      '### 잘 맞는 사람',
      '예시 문장이에요. 실제 리포트에서는 손님의 사주에 맞춰 구체적으로 써요.',
      '## 재물과 일',
      '예시 문장이에요. 돈이 들어오는 길과 새어 나가는 길을 함께 살펴요.',
      '## 잘 잡아야 할 시기',
      '예시 문장이에요. 대운과 올해의 흐름을 함께 보고 시기를 짚어 드려요.',
      '## 서월의 편지',
      '예시 편지예요. 실제 리포트의 마지막에는 서월이 손님께 쓰는 짧은 편지가 들어가요.',
    ].join('\n');
    $('status').hidden = true;
    $('paper').innerHTML = P.buildPaper({ S, product: { id: 'life', name: '인생 전반 리포트' }, f, body, saju, saju2: null }); // paper.js가 모든 글을 이스케이프해요
    const note = document.createElement('p');
    note.className = 'sample-note screen-only';
    note.textContent = '예시 화면이에요. 실제 리포트는 손님의 사주로 서월이 새로 써요.';
    $('paper').before(note);
    showScenes();
    $('btn-save').hidden = false;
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
      showScenes();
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
  if (new URLSearchParams(location.search).get('sample') === '1') { showSample(); return; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('paper').innerHTML === '') { started = Date.now(); load(); } });
  load();
})();
