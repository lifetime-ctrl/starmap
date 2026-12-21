/* 서월 리포트 작업실: 원국 계산 → AI 초안(/api/draft) → 고치기 → PDF 저장 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const S = window.StarmapSaju;
  const STORE = 'starmap-admin-order';
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = new Date();
  const defaultYear = now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();

  let saju = null;
  let saju2 = null;
  let facts = '';

  /* 상품: 이름과 가격은 config.js, 표지 영문 문구는 여기서 정해요 */
  const KICKER = { life: 'LIFE MAP REPORT', charm: 'HIDDEN CHARM', image: 'HIDDEN IMAGE', flirt: 'HIDDEN DESIRE', mbti: 'REAL MBTI', love: 'LOVE READING', match: 'MATCH READING', money: 'MONEY READING', people: 'RELATIONSHIP READING', dohwa: 'DOHWA READING', career: 'CAREER READING', health: 'BALANCE READING' };
  const PRODUCTS = ((window.STARMAP_CONFIG || {}).products || [{ id: 'life', name: '서월의 인생 지도 리포트' }]);
  PRODUCTS.forEach((p) => {
    const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; $('f-product').appendChild(o);
  });
  const productOf = (id) => PRODUCTS.find((p) => p.id === id) || PRODUCTS[0];

  /* 비밀번호는 이 탭에만 둬요 */
  $('pw').value = sessionStorage.getItem('starmap-admin-pw') || '';
  $('pw').addEventListener('input', () => sessionStorage.setItem('starmap-admin-pw', $('pw').value));

  /* 주문과 초안은 이 브라우저에만 저장돼요 */
  const fields = ['product', 'target', 'partner', 'name', 'gender', 'date', 'cal', 'leap', 'time', 'mbti', 'year', 'worry', 'pgender', 'pdate', 'pcal', 'pleap', 'ptime'];
  const readForm = () => Object.fromEntries(fields.map((k) => {
    const node = $(`f-${k}`);
    return [k, node.type === 'checkbox' ? node.checked : node.value.trim()];
  }));
  const save = () => localStorage.setItem(STORE, JSON.stringify({ form: readForm(), draft: $('draft').value }));
  const load = () => {
    try {
      const data = JSON.parse(localStorage.getItem(STORE) || '{}');
      fields.forEach((k) => {
        if (!data.form || data.form[k] === undefined) return;
        const node = $(`f-${k}`);
        if (node.type === 'checkbox') node.checked = data.form[k]; else node.value = data.form[k];
      });
      if (data.draft) $('draft').value = data.draft;
    } catch { /* 저장된 게 없으면 넘어가요 */ }
    if (!$('f-year').value) $('f-year').value = defaultYear;
  };
  load();
  const syncLeap = () => { $('leap-wrap').hidden = $('f-cal').value !== '음력'; };
  syncLeap();
  $('f-cal').addEventListener('change', syncLeap);
  const isMatch = () => $('f-product').value === 'match';
  const partnerMode = () => ($('f-product').value === 'flirt' && $('f-target').value === '상대방') || isMatch();
  const syncPLeap = () => { $('pleap-wrap').hidden = $('f-pcal').value !== '음력'; };
  syncPLeap();
  $('f-pcal').addEventListener('change', syncPLeap);
  const syncProduct = () => {
    const flirt = $('f-product').value === 'flirt';
    $('target-wrap').hidden = !flirt;
    $('partner-wrap').hidden = !partnerMode();
    $('target-hint').hidden = !(partnerMode() && !isMatch());
    $('match-wrap').hidden = !isMatch();
    $('mbti-label').textContent = $('f-product').value === 'mbti' ? '손님이 알고 있는 MBTI (꼭 넣기)' : 'MBTI (모르면 비워 두기)';
  };
  if (!PRODUCTS.some((p) => p.id === $('f-product').value)) $('f-product').value = PRODUCTS[0].id;
  if (!$('f-target').value) $('f-target').value = '나';
  syncProduct();
  $('f-product').addEventListener('change', syncProduct);
  $('f-target').addEventListener('change', syncProduct);
  document.querySelectorAll('.card input, .card select, .card textarea').forEach((n) => n.addEventListener('change', save));
  $('draft').addEventListener('input', save);

  $('btn-clear').addEventListener('click', () => {
    if (!confirm('이 브라우저에 저장된 주문 정보와 초안을 지울까요?')) return;
    localStorage.removeItem(STORE);
    fields.forEach((k) => { const n = $(`f-${k}`); if (n.type === 'checkbox') n.checked = false; else n.value = ''; });
    $('f-gender').value = '여성'; $('f-cal').value = '양력'; $('f-year').value = defaultYear;
    $('f-product').value = PRODUCTS[0].id; $('f-target').value = '나'; syncProduct();
    $('draft').value = ''; saju = null; saju2 = null; facts = '';
    $('chart-card').hidden = true; $('draft-card').hidden = true; syncLeap();
  });

  /* ---------- 원국 자료 만들기 ---------- */
  const PILLAR_KO = { year: '년주', month: '월주', day: '일주', hour: '시주' };
  const gzText = (gz) => { const p = S.pillarOf(gz); return `${p.hanja}(${p.ko})`; };
  const godsOf = (dm, gz) => `${S.tenGod(dm, gz[0])}/${S.tenGod(dm, S.ZHI_MAIN[gz[1]])}`;

  /* 도화: 년지·일지의 삼합으로 정해지는 글자 (인오술→묘, 신자진→유, 사유축→오, 해묘미→자) */
  const DOHWA = { 寅: '卯', 午: '卯', 戌: '卯', 申: '酉', 子: '酉', 辰: '酉', 巳: '午', 酉: '午', 丑: '午', 亥: '子', 卯: '子', 未: '子' };
  const ZHI_KO = { 子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사', 午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해' };
  const dohwaLines = (s, f) => {
    const out = [];
    const where = { year: '년지', month: '월지', day: '일지', hour: '시지' };
    [['year', '년지'], ['day', '일지']].forEach(([k, label]) => {
      const base = s.pillars[k].zhi.hanja;
      const z = DOHWA[base];
      const inChart = Object.keys(where).filter((w) => s.pillars[w] && s.pillars[w].zhi.hanja === z).map((w) => where[w]);
      const inLuck = s.luck ? s.luck.list.filter((d) => d.ganzhi.hanja[1] === z).map((d) => `${d.index}대운(${d.startYear}년 무렵부터)`) : [];
      const inYears = [];
      for (let y = f.year; y < f.year + 10; y += 1) if (S.yearGanzhi(y)[1] === z) inYears.push(`${y}년`);
      const inMonths = S.monthsOfYear(f.year).filter((m) => m.gz[1] === z).map((m) => m.span);
      out.push(`- ${label} ${base}(${ZHI_KO[base]}) 기준 도화는 ${z}(${ZHI_KO[z]}): 원국${inChart.length ? ` ${inChart.join('·')}에 있음` : '에는 없음'} / 대운 ${inLuck.join(', ') || '없음'} / 세운 ${inYears.join(', ') || '10년 안에 없음'} / ${f.year}년 월운 ${inMonths.join(', ') || '없음'}`);
    });
    return out;
  };

  const buildFacts = (s, f, owner) => {
    const dm = s.pillars.day.gan.hanja;
    const gods = S.tenGodsOf(s);
    const lines = [];
    const partner = f.product === 'flirt' && f.target === '상대방';
    lines.push(`리포트: ${productOf(f.product).name}`);
    lines.push(`이 원국의 주인: ${owner || (partner ? `상대방 (${f.partner || '상대방'})` : '손님 본인')}`);
    const basis = f.cal === '음력' ? `음력 ${f.leap ? '윤달 ' : ''}${f.date} → 양력 ${s.solar.text}` : `양력 ${s.solar.text}`;
    lines.push(`계산 기준: ${basis}, ${s.timeKnown ? `태어난 시각 ${f.time} (서울)` : '태어난 시간 모름 (시주 없음)'}`);
    lines.push('계산 방식: 년주·월주는 절입 시각 기준, 일주·시주는 서울 경도(자시 23:30 시작) 기준, 옛 서머타임 반영');
    lines.push('');
    lines.push('원국 (천간 / 지지, 십신은 일간 기준, 지지는 본기로 봄):');
    ['year', 'month', 'day', 'hour'].forEach((k) => {
      const p = s.pillars[k];
      if (!p) { lines.push(`- ${PILLAR_KO[k]}: 시간을 몰라 비워 둠`); return; }
      lines.push(`- ${PILLAR_KO[k]} ${p.hanja}(${p.ko}): 천간 ${p.gan.ko}${p.gan.element}(${p.gan.yang ? '양' : '음'}) ${gods[k].gan}, 지지 ${p.zhi.ko}${p.zhi.element}(${p.zhi.animal}) ${gods[k].zhi}`);
    });
    lines.push(`일간: ${s.dayMaster.ko}${s.dayMaster.element} (${s.dayMaster.yang ? '양' : '음'})`);
    const c = s.elements.counts;
    lines.push(`오행 개수 (천간+지지 본기, 모두 ${s.elements.total}글자): 목 ${c.목}, 화 ${c.화}, 토 ${c.토}, 금 ${c.금}, 수 ${c.수}`);
    lines.push(`많은 오행: ${s.elements.strongest.join(', ')} / 적은 오행: ${s.elements.weakest.join(', ')}`);
    lines.push(`띠: ${s.zodiac}띠`);
    if (s.luck) {
      lines.push('');
      lines.push(`대운 (${s.luck.forward ? '순행' : '역행'}, 만 ${s.luck.startYears.toFixed(1)}세 무렵 시작):`);
      s.luck.list.forEach((d) => {
        const here = f.year >= d.startYear && f.year < d.startYear + 10 ? ' ← 풀이 기준 해가 속한 대운' : '';
        lines.push(`- ${d.index}대운 ${d.ganzhi.hanja}(${d.ganzhi.ko}) ${godsOf(dm, d.ganzhi.hanja)}: ${d.startYear}년 ${d.startMonth}월 무렵부터 (만 ${d.startAge}세)${here}`);
      });
    }
    lines.push('');
    lines.push('세운 (해의 글자, 입춘부터 바뀜):');
    for (let y = f.year; y < f.year + 5; y += 1) {
      const gz = S.yearGanzhi(y);
      lines.push(`- ${y}년 ${gzText(gz)} ${godsOf(dm, gz)}`);
    }
    lines.push('');
    lines.push(`${f.year}년 월운 (절기 달, 날짜는 대략):`);
    S.monthsOfYear(f.year).forEach((m) => lines.push(`- ${m.span}: ${gzText(m.gz)} ${godsOf(dm, m.gz)}`));
    lines.push('');
    lines.push('도화 (년지·일지 기준 삼합으로 정하는 글자, 이 계산 결과만 근거로 써요):');
    dohwaLines(s, f).forEach((l) => lines.push(l));
    if (s.notes.length) {
      lines.push('');
      lines.push('참고:');
      s.notes.forEach((n) => lines.push(`- ${n}`));
    }
    return lines.join('\n');
  };

  const EL_CLASS = { 목: 'el-wood', 화: 'el-fire', 토: 'el-earth', 금: 'el-metal', 수: 'el-water' };
  const chartTable = (s) => {
    const order = [['hour', '시주'], ['day', '일주'], ['month', '월주'], ['year', '년주']];
    const gods = S.tenGodsOf(s);
    const cell = (part, god) => `<td class="${EL_CLASS[part.element]}"><b>${part.hanja}</b><small>${part.ko} · ${part.element}</small><em>${esc(god)}</em></td>`;
    const head = order.map(([, l]) => `<th>${l}</th>`).join('');
    const row = (which) => order.map(([k]) => {
      const p = s.pillars[k];
      if (!p) return '<td class="empty"><b>?</b><small>시간 모름</small></td>';
      return cell(p[which], gods[k][which]);
    }).join('');
    const c = s.elements.counts;
    const els = S.ELEMENTS.map((e) => `<span class="${EL_CLASS[e]}">${e} ${c[e]}</span>`).join('');
    return `<table class="chart"><thead><tr>${head}</tr></thead><tbody><tr>${row('gan')}</tr><tr>${row('zhi')}</tr></tbody></table>
      <p class="els">${els}</p>`;
  };

  $('btn-calc').addEventListener('click', () => {
    const f = readForm();
    f.year = Number(f.year) || defaultYear;
    $('calc-error').textContent = '';
    try {
      if (!f.date) throw new Error('생년월일을 넣어 주세요.');
      if (f.mbti && !/^[EI][NS][TF][JP]$/i.test(f.mbti)) throw new Error('MBTI는 INFJ처럼 네 글자로 넣어 주세요.');
      if (f.product === 'mbti' && !f.mbti) throw new Error('진짜 MBTI 리포트는 손님이 알고 있는 MBTI를 꼭 넣어야 해요.');
      saju = S.compute({ date: f.date, calendar: f.cal, leap: f.cal === '음력' && f.leap, time: f.time || null, gender: f.gender });
    } catch (err) {
      saju = null;
      $('calc-error').textContent = err.message;
      return;
    }
    saju2 = null;
    if (f.product === 'match') {
      try {
        if (!f.partner) throw new Error('궁합 사주는 상대방 이름을 넣어 주세요.');
        if (!f.pdate) throw new Error('궁합 사주는 상대방 생년월일을 넣어 주세요.');
        saju2 = S.compute({ date: f.pdate, calendar: f.pcal, leap: f.pcal === '음력' && f.pleap, time: f.ptime || null, gender: f.pgender });
      } catch (err) {
        saju = null;
        $('calc-error').textContent = err.message;
        return;
      }
    }
    facts = saju2
      ? `${buildFacts(saju, f, `손님 본인 (${f.name || '손님'})`)}\n\n==========\n\n${buildFacts(saju2, { ...f, cal: f.pcal, leap: f.pleap, date: f.pdate, time: f.ptime }, `상대방 (${f.partner})`)}`
      : buildFacts(saju, f);
    $('chart-view').innerHTML = (saju2 ? `<p class="hint">${esc(f.name || '손님')} 님</p>` : '') + chartTable(saju) + saju.notes.map((n) => `<p class="hint">${esc(n)}</p>`).join('')
      + (saju2 ? `<p class="hint">${esc(f.partner)} 님</p>${chartTable(saju2)}${saju2.notes.map((n) => `<p class="hint">${esc(n)}</p>`).join('')}` : '');
    $('facts').textContent = facts;
    $('chart-card').hidden = false;
    $('draft-card').hidden = false;
    save();
  });

  /* ---------- AI 초안 ---------- */
  const KRW_PER_USD = 1450; // 대략 환율
  $('btn-draft').addEventListener('click', async () => {
    if (!saju) { $('draft-status').textContent = '먼저 원국을 계산해 주세요.'; return; }
    const pw = $('pw').value;
    if (!pw) { $('draft-status').textContent = '관리자 비밀번호를 넣어 주세요.'; return; }
    if ($('draft').value.trim() && !confirm('지금 초안을 지우고 새로 만들까요? 요금이 다시 나가요.')) return;
    const f = readForm();
    const btn = $('btn-draft');
    btn.disabled = true;
    $('draft').value = '';
    $('draft-status').textContent = '서월이 원국을 읽는 중이에요…';
    try {
      const res = await fetch('/api/draft', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${pw}` },
        body: JSON.stringify({
          product: f.product,
          target: f.product === 'flirt' ? f.target : (f.product === 'match' ? '상대방' : '나'),
          customer: { name: f.name, partner: f.partner, gender: f.gender, mbti: f.mbti.toUpperCase(), worry: f.worry },
          chart: facts,
        }),
      });
      if (!res.ok || !res.body) {
        let msg = `요청이 실패했어요 (${res.status}).`;
        try { msg = (await res.json()).error || msg; } catch { /* 본문 없음 */ }
        throw new Error(msg);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let done = null;
      for (;;) {
        const { value, done: end } = await reader.read();
        if (end) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.t === 'text') { $('draft').value += ev.v; $('draft-status').textContent = '쓰는 중이에요…'; }
          else if (ev.t === 'thinking') $('draft-status').textContent = '서월이 생각을 정리하는 중이에요…';
          else if (ev.t === 'error') throw new Error(ev.v);
          else if (ev.t === 'done') done = ev;
        }
      }
      save();
      if (!done) throw new Error('연결이 중간에 끊겼어요. 나온 부분까지만 남겨 뒀어요.');
      if (done.stop === 'refusal') throw new Error('AI가 이 요청을 거절했어요. 고민 내용을 확인하고 다시 시도해 주세요.');
      const usd = (done.usage.input * 4 + done.usage.output * 20) / 1e6;
      const cut = done.stop === 'max_tokens' ? ' 길이 한도에 걸려 끝이 잘렸어요.' : '';
      $('draft-status').textContent = `다 썼어요. 이번 요금 약 ${Math.round(usd * KRW_PER_USD).toLocaleString('ko-KR')}원 (입력 ${done.usage.input.toLocaleString()} · 출력 ${done.usage.output.toLocaleString()} 토큰).${cut}`;
    } catch (err) {
      $('draft-status').textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- PDF 미리보기 ---------- */
  const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const markdown = (md) => {
    const out = [];
    let list = null; let para = [];
    const flushPara = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
    const flushList = () => { if (list) { out.push(`<ul>${list.map((li) => `<li>${inline(li)}</li>`).join('')}</ul>`); list = null; } };
    md.replace(/\r/g, '').split('\n').forEach((raw) => {
      const line = raw.trimEnd();
      if (/^#{3,}\s+/.test(line)) { flushPara(); flushList(); out.push(`<h3>${inline(line.replace(/^#{3,}\s+/, ''))}</h3>`); }
      else if (/^[-*]\s+/.test(line)) { flushPara(); (list = list || []).push(line.replace(/^[-*]\s+/, '')); }
      else if (!line.trim()) { flushPara(); flushList(); }
      else { flushList(); para.push(line); }
    });
    flushPara(); flushList();
    return out.join('\n');
  };
  /* '## 제목' 하나가 한 쪽(챕터)이 돼요 */
  const chapters = (md) => {
    const list = [];
    let cur = null;
    md.replace(/\r/g, '').split('\n').forEach((line) => {
      const m = /^#{1,2}\s+(.+)$/.exec(line.trim());
      if (m) { cur = { title: m[1].trim(), lines: [] }; list.push(cur); return; }
      if (!cur) { if (!line.trim()) return; cur = { title: '', lines: [] }; list.push(cur); }
      cur.lines.push(line);
    });
    return list.filter((c) => c.title || c.lines.join('').trim());
  };
  const STARS = '<span class="stars" aria-hidden="true"></span>';
  const num = (i) => String(i + 1).padStart(2, '0');

  const buildPaper = (f, body) => {
    const p = productOf(f.product);
    const partner = f.product === 'flirt' && f.target === '상대방';
    const match = f.product === 'match' && saju2;
    const name = f.name || '손님';
    const subject = match ? `${name} 님과 ${f.partner || '상대방'}` : (partner ? (f.partner || '상대방') : name);
    const basis = f.cal === '음력' ? `음력 ${f.leap ? '윤달 ' : ''}${f.date}` : `양력 ${f.date}`;
    const chs = chapters(body);
    const chapterHtml = chs.map((c, i) => {
      const letter = /편지/.test(c.title);
      return `<section class="chapter${letter ? ' letter' : ''}">
        <header class="ch-head">${STARS}
          <p class="ch-no">${letter ? 'A LETTER FROM SEOWOL' : `CHAPTER ${num(i)}`}</p>
          <h2>${inline(c.title)}</h2>
          <p class="ornament" aria-hidden="true"><span></span>✦<span></span></p>
        </header>
        <div class="ch-body">${markdown(c.lines.join('\n'))}</div>
        ${letter ? '<p class="sign"><img src="assets/seowol.jpg" alt="">별빛 아래에서, 서월</p>' : ''}
      </section>`;
    }).join('');
    const toc = chs.map((c, i) => `<li><span>${/편지/.test(c.title) ? '✦' : num(i)}</span>${inline(c.title)}</li>`).join('');
    return `
      <section class="cover">${STARS}
        <div class="cover-frame">
          <p class="brand">별의지도 · STAR MAP</p>
          <div class="halo"><img src="assets/seowol.jpg" alt=""></div>
          <p class="kicker">${esc(KICKER[p.id] || 'STAR MAP REPORT')}</p>
          <h1>${esc(p.name)}</h1>
          <p class="ornament" aria-hidden="true"><span></span>✦<span></span></p>
          <p class="for">${esc(name)} 님을 위한 기록</p>
          ${partner ? `<p class="meta">풀이한 사주: ${esc(subject)} 님</p>` : ''}
          <p class="meta">${esc(basis)}${f.time ? ` ${esc(f.time)}` : ' · 태어난 시간 모름'} · ${esc(f.gender)}${f.mbti ? ` · ${esc(f.mbti.toUpperCase())}` : ''}</p>
          ${match ? `<p class="meta">함께 본 사주: ${esc(f.partner || '상대방')} 님 · ${esc(f.pcal)} ${esc(f.pdate)}${f.ptime ? ` ${esc(f.ptime)}` : ' · 시간 모름'} · ${esc(f.pgender)}</p>` : ''}
          <p class="cover-foot">서월이 별빛 아래에서 읽은 ${esc(subject)} 님의 지도</p>
        </div>
      </section>
      <section class="chapter prologue">
        <header class="ch-head">${STARS}
          <p class="ch-no">PROLOGUE</p>
          <h2>이렇게 계산했어요</h2>
          <p class="ornament" aria-hidden="true"><span></span>✦<span></span></p>
        </header>
        <div class="ch-body">
          ${match ? `<p class="chart-who">${esc(name)} 님</p>` : ''}
          ${chartTable(saju)}
          ${match ? `<p class="chart-who">${esc(f.partner || '상대방')} 님</p>${chartTable(saju2)}` : ''}
          <p class="small">년주·월주는 절기가 바뀌는 시각, 일주·시주는 서울의 실제 해 시간(자시는 밤 11시 30분부터)으로 계산했어요. 옛 서머타임 기간도 반영했어요.</p>
          ${saju.notes.map((n) => `<p class="small">${esc(n)}</p>`).join('')}
          ${f.worry ? `<blockquote class="worry"><span>적어 주신 이야기</span>“${esc(f.worry)}”</blockquote>` : ''}
          <div class="toc"><p class="toc-title">이 리포트에 담긴 이야기</p><ol>${toc}</ol></div>
          ${p.id === 'health' ? '<p class="notice">이 리포트는 사주 명리로 본 생활 참고 자료이며 의학적 진단이 아니에요. 몸이 불편하거나 건강이 걱정되면 꼭 전문의와 상담해 주세요.</p>' : ''}
        </div>
      </section>
      ${chapterHtml}
      <section class="back">${STARS}
        <div class="cover-frame">
          <p class="brand">별의지도 · STAR MAP</p>
          <p class="back-line">별과 오행의 흐름을 기록하고,<br>당신만의 인생 지도를 함께 살펴봅니다.</p>
          ${p.id === 'health' ? '<p class="back-fine">건강 사주는 의학적 진단이 아니에요. 건강 문제는 전문의와 상담해 주세요.</p>' : ''}
          <p class="back-fine">이 리포트는 사주 명리의 해석을 바탕으로 한 참고 자료예요. 미래나 특정 결과를 보장하지 않으며, 삶의 선택은 언제나 ${esc(name)} 님의 몫이에요.</p>
        </div>
      </section>`;
  };

  $('btn-print').addEventListener('click', () => {
    if (!saju) return;
    const f = readForm();
    const body = $('draft').value.trim();
    if (!body) { $('draft-status').textContent = '초안이 비어 있어요.'; return; }
    $('paper').innerHTML = buildPaper(f, body);
    const title = document.title;
    document.title = `${productOf(f.product).name} - ${f.name || '손님'}`;
    window.addEventListener('afterprint', () => { document.title = title; }, { once: true });
    window.print();
  });
})();
