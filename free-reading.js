/* ==========================================================
   무료 풀이 이야기 (서월의 말)
   reading.html(서월이 풀이해 주는 화면)이 씁니다. 모든 말은 손님 브라우저에서 saju.js로 계산한 원국 값으로만 만들어요.
   ========================================================== */
(function (root) {
  'use strict';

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

  const sections = (saju, answers) => {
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


  /* 장면 목록: [{ pose, title, lines[], visual?, visualAt?, tease?, end? }] */
  function buildScenes(saju, answers) {
    /* 결과: 서월이 크게 앉은 채로, 장면마다 자세를 바꾸며 한 마디씩 대화하듯 풀어 줘요.
       말은 모두 위에서 계산한 원국 값으로만 만들어요. 가려 둔 부분은 흐리게 보여요. */
    const POSE_OF = { '서월의 첫인상': 'smile', '타고난 기운의 균형': 'scroll', '성격과 MBTI': 'think', '지금 지나는 10년': 'orb', '다가오는 2027년': 'surprise', '앞으로의 연애운': 'wink', '재물운': 'whisper', '잘 잡아야 할 시기': 'greet', '놓치면 안 되는 시기': 'caution' };
    const OPENER = {
      '서월의 첫인상': ['먼저 제가 받은 첫인상부터 말씀드릴게요.'],
      '타고난 기운의 균형': ['이번엔 다섯 가지 기운이 어떻게 나뉘어 있는지 볼게요.'],
      '성격과 MBTI': ['아, 알려 주신 MBTI도 같이 놓고 봤어요. 이게 꽤 재미있어요.'],
      '지금 지나는 10년': ['사람의 흐름은 10년마다 한 번씩 크게 바뀌어요.', '당신의 10년 칸들을 한 줄로 펼쳐 볼게요.'],
      '다가오는 2027년': ['그리고 곧 다가올 2027년 이야기예요.'],
      '앞으로의 연애운': ['자, 이제 다들 제일 궁금해하는 연애 이야기예요.'],
      '재물운': ['돈 이야기도 빼놓을 수 없죠.'],
      '잘 잡아야 할 시기': ['이건 꼭 짚어 드리고 싶었어요.'],
      '놓치면 안 되는 시기': ['마지막으로, 조금 조심스러운 이야기예요.'],
    };
    const { counts, strongest, weakest } = saju.elements;
    const empty = weakest.filter((e) => counts[e] === 0);
    const lowSay = empty.length ? `${joinEls(empty)} 기운은 한 자리도 없어요` : `${joinEls(weakest)} 기운이 가장 적어요`;
    const miniChart = () => {
      const cols = [['시', saju.pillars.hour], ['일', saju.pillars.day], ['월', saju.pillars.month], ['년', saju.pillars.year]];
      const ch = (part) => `<b class="${EL_CLASS[part.element]}" lang="zh-Hant">${part.hanja}</b>`;
      return `<div class="mini-chart" aria-label="사주원국">${cols.map(([l, p]) => `<span class="mc-col${l === '일' ? ' is-day' : ''}"><small>${l}주</small>${p ? ch(p.gan) + ch(p.zhi) : '<b>?</b><b>?</b>'}</span>`).join('')}</div>`;
    };
    const scenes = [{
      pose: 'scroll', title: '당신의 인생 지도',
      lines: ['자, 지도를 다 펼쳤어요.', '태어난 순간의 하늘을 여덟 글자로 옮기면 이런 모양이에요.', `${joinEls(strongest)} 기운이 가장 많고, ${lowSay}.`, '이 글자들이 무슨 이야기를 하는지, 이제 하나씩 들려 드릴게요.'],
      visual: miniChart(), visualAt: 1,
    }];
    if (answers.worry) {
      scenes.push({ pose: 'comfort', title: '적어 주신 고민', lines: ['그 전에, 적어 주신 고민부터 짚고 갈게요.', `“${escapeText(answers.worry)}”`, '이 고민에 대해 지도에서 찾은 실마리는 하나예요.'], tease: '지금 당신에게 필요한 건', locked: true });
    }
    sections(saju, answers).forEach((sec) => {
      const more = [];
      (sec.more ? sec.more.split('<br>').map((t) => t.trim()).filter(Boolean) : []).forEach((t) => {
        /* '✦' 로 시작하는 장점 목록은 한 말풍선에 함께 보여 줘요 */
        if (t.startsWith('✦') && more.length && more[more.length - 1].startsWith('✦')) more[more.length - 1] += `<br>${t}`;
        else more.push(t);
      });
      const sc = { pose: POSE_OF[sec.title] || 'wait', title: sec.title, lines: [...(OPENER[sec.title] || []), sec.open, ...more], tease: sec.tease, locked: true };
      if (sec.title === '지금 지나는 10년') { sc.visual = luckHtml(saju); sc.visualAt = 1; }
      scenes.push(sc);
    });
    scenes.push({
      pose: 'full', title: '오늘의 무료 풀이',
      lines: ['오늘은 여기까지 살짝 열어 드렸어요.', '가려 둔 이야기는 인생 전반 리포트에서 끝까지 이어서 읽어 드릴게요. 결제하시면 이 화면에서 제가 이어서 풀어 드려요.'],
      actions: `<a class="talk-btn is-gold" href="order.html?product=life&amp;from=reading">적어 주신 정보로 리포트 신청하기</a>
        <a class="talk-btn" href="readings.html#sig-life">리포트에 담기는 것 보기</a>
        <a class="talk-btn" href="index.html#report">처음부터 다시</a>`,
    });

    return scenes;
  }

  root.StarmapFree = { buildScenes, LOCKED };
})(typeof window !== 'undefined' ? window : globalThis);
