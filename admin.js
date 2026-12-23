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

  /* ---------- 원국 자료 만들기 (facts.js) ---------- */
  const F = window.StarmapFacts;
  const buildFacts = (s, f, owner) => F.buildFacts(S, s, f, productOf(f.product).name, owner);

  const P = window.StarmapPaper;
  const chartTable = (s) => P.chartTable(S, s);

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

  /* ---------- PDF 미리보기 (paper.js) ---------- */
  const buildPaper = (f, body) => P.buildPaper({ S, product: productOf(f.product), f, body, saju, saju2 });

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

  /* ---------- 이벤트 코드 (/api/coupons) ---------- */
  const cpDefault = new Date(Date.now() + 25 * 24 * 60 * 60 * 1000);
  $('cp-expires').value = cpDefault.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  const cpCall = async (body) => {
    const pw = $('pw').value;
    if (!pw) throw new Error('맨 위에 관리자 비밀번호를 넣어 주세요.');
    const res = await fetch('/api/coupons', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${pw}` }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `실패했어요 (${res.status})`);
    return data;
  };
  const kst = (iso) => (iso ? new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
  const cpList = async () => {
    $('cp-status').textContent = '불러오는 중이에요…';
    try {
      const { coupons } = await cpCall({ action: 'list' });
      const used = coupons.filter((c) => c.s === 'used').length;
      $('cp-status').textContent = `전체 ${coupons.length}개 · 사용 ${used}개 · 남은 코드 ${coupons.length - used}개`;
      const rows = coupons.map((c) => `<tr class="${c.s === 'used' ? 'is-used' : ''}"><td><code>${esc(c.code)}</code></td><td>${c.k === 'free' ? '당첨' : '할인'}</td><td>${esc(c.l || '')}</td><td>${c.s === 'used' ? `사용 ${esc(kst(c.u))}<br><small>${esc(c.p)} · ${esc(c.o)}</small>` : '안 씀'}</td><td>${esc(kst(c.e))}까지</td></tr>`).join('');
      $('cp-list').innerHTML = coupons.length ? `<table class="cp-table"><thead><tr><th>코드</th><th>종류</th><th>메모</th><th>상태</th><th>기한</th></tr></thead><tbody>${rows}</tbody></table>` : '';
    } catch (err) {
      $('cp-status').textContent = err.message;
    }
  };
  $('btn-cp-list').addEventListener('click', cpList);
  $('btn-cp-make').addEventListener('click', async () => {
    const count = Number($('cp-count').value);
    const kind = $('cp-kind').value;
    if (!(count >= 1 && count <= 200)) { $('cp-status').textContent = '개수는 1에서 200 사이로 넣어 주세요.'; return; }
    if (!confirm(`${kind === 'free' ? '당첨(무료)' : '할인(9,900원)'} 코드 ${count}개를 만들까요?`)) return;
    $('btn-cp-make').disabled = true;
    $('cp-status').textContent = '만드는 중이에요…';
    try {
      const d = await cpCall({ action: 'create', count, kind, label: $('cp-label').value.trim(), expires: $('cp-expires').value });
      $('cp-new').textContent = d.codes.join('\n');
      $('cp-new').hidden = false;
      $('btn-cp-copy').hidden = false;
      await cpList();
      $('cp-status').textContent = `새 코드 ${d.codes.length}개를 만들었어요. ${$('cp-status').textContent}`;
    } catch (err) {
      $('cp-status').textContent = err.message;
    } finally {
      $('btn-cp-make').disabled = false;
    }
  });
  $('btn-cp-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('cp-new').textContent); $('cp-status').textContent = '새 코드를 복사했어요.'; } catch { $('cp-status').textContent = '복사하지 못했어요. 위 목록을 직접 골라 복사해 주세요.'; }
  });

  /* ---------- 자동 발송 테스트 ---------- */
  $('btn-test-pay').addEventListener('click', async () => {
    const pw = $('pw').value;
    const no = $('test-order').value.trim().toUpperCase();
    if (!pw || !no) { $('test-pay-status').textContent = '관리자 비밀번호와 주문번호를 넣어 주세요.'; return; }
    $('test-pay-status').textContent = '처리하는 중이에요…';
    try {
      const res = await fetch('/api/test-pay', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${pw}` }, body: JSON.stringify({ orderNo: no }) });
      const data = await res.json().catch(() => ({}));
      $('test-pay-status').textContent = data.status || data.error || `실패했어요 (${res.status})`;
    } catch {
      $('test-pay-status').textContent = '연결하지 못했어요.';
    }
  });
})();
