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
  let facts = '';

  /* 비밀번호는 이 탭에만 둬요 */
  $('pw').value = sessionStorage.getItem('starmap-admin-pw') || '';
  $('pw').addEventListener('input', () => sessionStorage.setItem('starmap-admin-pw', $('pw').value));

  /* 주문과 초안은 이 브라우저에만 저장돼요 */
  const fields = ['name', 'gender', 'date', 'cal', 'leap', 'time', 'mbti', 'year', 'worry'];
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
  document.querySelectorAll('.card input, .card select, .card textarea').forEach((n) => n.addEventListener('change', save));
  $('draft').addEventListener('input', save);

  $('btn-clear').addEventListener('click', () => {
    if (!confirm('이 브라우저에 저장된 주문 정보와 초안을 지울까요?')) return;
    localStorage.removeItem(STORE);
    fields.forEach((k) => { const n = $(`f-${k}`); if (n.type === 'checkbox') n.checked = false; else n.value = ''; });
    $('f-gender').value = '여성'; $('f-cal').value = '양력'; $('f-year').value = defaultYear;
    $('draft').value = ''; saju = null; facts = '';
    $('chart-card').hidden = true; $('draft-card').hidden = true; syncLeap();
  });

  /* ---------- 원국 자료 만들기 ---------- */
  const PILLAR_KO = { year: '년주', month: '월주', day: '일주', hour: '시주' };
  const gzText = (gz) => { const p = S.pillarOf(gz); return `${p.hanja}(${p.ko})`; };
  const godsOf = (dm, gz) => `${S.tenGod(dm, gz[0])}/${S.tenGod(dm, S.ZHI_MAIN[gz[1]])}`;

  const buildFacts = (s, f) => {
    const dm = s.pillars.day.gan.hanja;
    const gods = S.tenGodsOf(s);
    const lines = [];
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
      saju = S.compute({ date: f.date, calendar: f.cal, leap: f.cal === '음력' && f.leap, time: f.time || null, gender: f.gender });
    } catch (err) {
      saju = null;
      $('calc-error').textContent = err.message;
      return;
    }
    facts = buildFacts(saju, f);
    $('chart-view').innerHTML = chartTable(saju) + saju.notes.map((n) => `<p class="hint">${esc(n)}</p>`).join('');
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
        body: JSON.stringify({ customer: { name: f.name, gender: f.gender, mbti: f.mbti.toUpperCase(), worry: f.worry }, chart: facts }),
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
      if (/^#{1,3}\s+/.test(line)) { flushPara(); flushList(); out.push(`<h2>${inline(line.replace(/^#{1,3}\s+/, ''))}</h2>`); }
      else if (/^[-*]\s+/.test(line)) { flushPara(); (list = list || []).push(line.replace(/^[-*]\s+/, '')); }
      else if (!line.trim()) { flushPara(); flushList(); }
      else { flushList(); para.push(line); }
    });
    flushPara(); flushList();
    return out.join('\n');
  };

  $('btn-print').addEventListener('click', () => {
    if (!saju) return;
    const f = readForm();
    const body = $('draft').value.trim();
    if (!body) { $('draft-status').textContent = '초안이 비어 있어요.'; return; }
    const name = f.name || '손님';
    const basis = f.cal === '음력' ? `음력 ${f.leap ? '윤달 ' : ''}${f.date}` : `양력 ${f.date}`;
    $('paper').innerHTML = `
      <section class="cover">
        <img src="assets/seowol.jpg" alt="">
        <p class="brand">별의지도 STAR MAP</p>
        <h1>서월의 인생 지도 리포트</h1>
        <p class="for">${esc(name)} 님을 위한 지도</p>
        <p class="meta">${esc(basis)}${f.time ? ` ${esc(f.time)}` : ' · 태어난 시간 모름'} · ${esc(f.gender)}${f.mbti ? ` · ${esc(f.mbti.toUpperCase())}` : ''}</p>
      </section>
      <section class="sheet">
        <h2>이렇게 계산했어요</h2>
        ${chartTable(saju)}
        <p class="small">년주·월주는 절기가 바뀌는 시각, 일주·시주는 서울의 실제 해 시간(자시는 밤 11시 30분부터)으로 계산했어요. 옛 서머타임 기간도 반영했어요.</p>
        ${saju.notes.map((n) => `<p class="small">${esc(n)}</p>`).join('')}
        ${f.worry ? `<p class="worry">적어 주신 고민: “${esc(f.worry)}”</p>` : ''}
      </section>
      <section class="sheet body">${markdown(body)}</section>
      <p class="foot">이 리포트는 사주 명리의 해석을 바탕으로 한 참고 자료예요. 삶의 선택은 언제나 ${esc(name)} 님의 몫이에요.</p>`;
    const title = document.title;
    document.title = `서월의 인생 지도 리포트 - ${name}`;
    window.addEventListener('afterprint', () => { document.title = title; }, { once: true });
    window.print();
  });
})();
