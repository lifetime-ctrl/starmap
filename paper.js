/* ==========================================================
   리포트 종이(표지 · 프롤로그 · 챕터 · 편지 · 뒤표지) HTML 만들기
   작업실(admin.js)의 PDF와 손님 리포트 페이지(report.html)가 같은 모양을 쓰도록 한곳에 둬요.
   모든 글은 esc()로 감싸서 HTML로 해석되지 않아요.
   ========================================================== */
(function (root) {
  'use strict';

  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KICKER = { life: 'LIFE MAP REPORT', hidden: 'HIDDEN ME', love: 'LOVE READING', lead: 'LEAD IN LOVE', realme: 'REAL ME', now: 'THIS MONTH', crush: 'CRUSH READING' };
  const EL_CLASS = { 목: 'el-wood', 화: 'el-fire', 토: 'el-earth', 금: 'el-metal', 수: 'el-water' };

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

  const chartTable = (S, s) => {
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
    /* 오행 막대: 여덟 글자 중 몇 자리인지 막대 길이로 보여 줘요 (불투명한 색만 써요) */
    const total = S.ELEMENTS.reduce((n, e) => n + (c[e] || 0), 0) || 1;
    const bars = S.ELEMENTS.map((e) => `<div class="el-bar ${EL_CLASS[e]}"><span class="el-name">${e}</span><span class="el-track"><i style="width:${Math.round(((c[e] || 0) / total) * 100)}%"></i></span><span class="el-count">${c[e] || 0}</span></div>`).join('');
    return `<table class="chart"><thead><tr>${head}</tr></thead><tbody><tr>${row('gan')}</tr><tr>${row('zhi')}</tr></tbody></table>
      <p class="els">${els}</p>
      <div class="el-bars" aria-hidden="true">${bars}</div>`;
  };

  const STARS = '<span class="stars" aria-hidden="true"></span>';
  /* 뒤표지의 초승달과 별: 선과 불투명한 면으로만 그려서 어떤 인쇄에서도 그대로 나와요 */
  const MOON = '<svg class="moon" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="#8f7a4c" stroke-width="0.8"/>'
    + '<path d="M58 22a30 30 0 1 0 0 56a24 24 0 1 1 0-56z" fill="#d8bf8a"/>'
    + '<path d="M74 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f1e2b8"/><circle cx="80" cy="62" r="1.6" fill="#f1e2b8"/><circle cx="68" cy="74" r="1.1" fill="#c9d1de"/></svg>';
  const num = (i) => String(i + 1).padStart(2, '0');

  /**
   * @param o.S       StarmapSaju
   * @param o.product { id, name }
   * @param o.f       { product, target, name, partner, gender, mbti, cal, leap, date, time, worry, pgender, pcal, pdate, ptime }
   * @param o.body    마크다운 본문
   * @param o.saju    본인(또는 풀이 대상) 원국
   * @param o.saju2   짝사랑처럼 두 사람을 볼 때 상대방 원국 (없으면 null)
   */
  const buildPaper = ({ S, product, f, body, saju, saju2 }) => {
    const p = product;
    const partner = f.target === '상대방' && !saju2;
    const match = Boolean(saju2);
    const name = f.name || '손님';
    const subject = match ? `${name} 님과 ${f.partner || '상대방'}` : (partner ? (f.partner || '상대방') : name);
    const basis = f.cal === '음력' ? `음력 ${f.leap ? '윤달 ' : ''}${f.date}` : `양력 ${f.date}`;
    const chs = chapters(body);
    const chapterHtml = chs.map((c, i) => {
      const letter = /편지/.test(c.title);
      return `<section class="chapter${letter ? ' letter' : ''}">
        <header class="ch-head">${STARS}
          ${letter ? '' : `<p class="ch-big" aria-hidden="true">${num(i)}</p>`}
          <p class="ch-no">${letter ? 'A LETTER FROM SEOWOL' : `CHAPTER ${num(i)}`}</p>
          <h2>${inline(c.title)}</h2>
          <p class="ornament" aria-hidden="true"><span></span>✦<span></span></p>
        </header>
        <div class="ch-body">${markdown(c.lines.join('\n'))}</div>
        ${letter ? '' : '<p class="ch-end" aria-hidden="true">✦ ✧ ✦</p>'}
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
          <div class="meta-box">
            ${partner ? `<p class="meta">풀이한 사주: ${esc(subject)} 님</p>` : ''}
            <p class="meta">${esc(basis)}${f.time ? ` ${esc(f.time)}` : ' · 태어난 시간 모름'} · ${esc(f.gender)}${f.mbti ? ` · ${esc(String(f.mbti).toUpperCase())}` : ''}</p>
            ${match ? `<p class="meta">함께 본 사주: ${esc(f.partner || '상대방')} 님 · ${esc(f.pcal)} ${esc(f.pdate)}${f.ptime ? ` ${esc(f.ptime)}` : ' · 시간 모름'} · ${esc(f.pgender)}</p>` : ''}
          </div>
          <p class="cover-foot">서월이 별빛 아래에서 읽은 ${esc(subject)} 님의 지도</p>
        </div>
      </section>
      <section class="chapter prologue${match ? ' two' : ''}">
        <header class="ch-head">${STARS}
          <p class="ch-no">PROLOGUE</p>
          <h2>이렇게 계산했어요</h2>
          <p class="ornament" aria-hidden="true"><span></span>✦<span></span></p>
        </header>
        <div class="ch-body">
          ${match ? `<p class="chart-who">${esc(name)} 님</p>` : ''}
          ${chartTable(S, saju)}
          ${match ? `<p class="chart-who">${esc(f.partner || '상대방')} 님</p>${chartTable(S, saju2)}` : ''}
          <p class="small">년주·월주는 절기가 바뀌는 시각, 일주·시주는 서울의 실제 해 시간(자시는 밤 11시 30분부터)으로 계산했어요. 옛 서머타임 기간도 반영했어요.</p>
          ${saju.notes.map((n) => `<p class="small">${esc(n)}</p>`).join('')}
          ${f.worry ? `<blockquote class="worry"><span>적어 주신 이야기</span>“${esc(f.worry)}”</blockquote>` : ''}
          <div class="toc"><p class="toc-title">이 리포트에 담긴 이야기</p><ol>${toc}</ol></div>
          ${p.healthNote ? '<p class="notice">이 리포트의 건강과 컨디션 이야기는 사주 명리로 본 생활 참고 자료이며 의학적 진단이 아니에요. 몸이 불편하거나 건강이 걱정되면 꼭 전문의와 상담해 주세요.</p>' : ''}
          ${f.periodFrom ? `<p class="small">풀이 기간: ${esc(f.periodFrom)}부터 한 달</p>` : ''}
        </div>
      </section>
      ${chapterHtml}
      <section class="back">${STARS}
        <div class="cover-frame">
          <p class="brand">별의지도 · STAR MAP</p>
          ${MOON}
          <p class="back-line">별과 오행의 흐름을 기록하고,<br>당신만의 인생 지도를 함께 살펴봅니다.</p>
          <div class="back-note">
            ${p.healthNote ? '<p class="back-fine">건강과 컨디션 이야기는 의학적 진단이 아니에요. 건강 문제는 전문의와 상담해 주세요.</p>' : ''}
            <p class="back-fine">이 리포트는 사주 명리의 해석을 바탕으로 한 참고 자료예요. 미래나 특정 결과를 보장하지 않으며, 삶의 선택은 언제나 ${esc(name)} 님의 몫이에요.</p>
          </div>
        </div>
      </section>`;
  };

  const api = { esc, inline, markdown, chapters, chartTable, buildPaper, KICKER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.StarmapPaper = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
