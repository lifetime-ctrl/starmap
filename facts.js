/* ==========================================================
   AI에게 넘길 "원국 자료" 글 만들기
   작업실(admin.js)과 자동 발송 서버(functions/)가 같은 글을 쓰도록 한곳에 둬요.
   ========================================================== */
(function (root) {
  'use strict';

  const PILLAR_KO = { year: '년주', month: '월주', day: '일주', hour: '시주' };
  /* 도화: 년지·일지의 삼합으로 정해지는 글자 (인오술→묘, 신자진→유, 사유축→오, 해묘미→자) */
  const DOHWA = { 寅: '卯', 午: '卯', 戌: '卯', 申: '酉', 子: '酉', 辰: '酉', 巳: '午', 酉: '午', 丑: '午', 亥: '子', 卯: '子', 未: '子' };
  const ZHI_KO = { 子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사', 午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해' };

  const gzText = (S, gz) => { const p = S.pillarOf(gz); return `${p.hanja}(${p.ko})`; };
  const godsOf = (S, dm, gz) => `${S.tenGod(dm, gz[0])}/${S.tenGod(dm, S.ZHI_MAIN[gz[1]])}`;

  const dohwaLines = (S, s, f) => {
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

  /* 한 달 리포트: 신청한 날부터 30일 동안 걸치는 절기 달(월운)과 그해 세운 */
  const periodLines = (S, dm, from) => {
    const start = new Date(`${from}T00:00:00Z`);
    const end = new Date(start.getTime() + 30 * 86400000);
    const ymd = (d) => d.toISOString().slice(0, 10);
    const y = start.getUTCFullYear();
    const months = [];
    [y - 1, y, y + 1].forEach((yy) => S.monthsOfYear(yy).forEach((m) => {
      const mm = /(\d{4})년 (\d{1,2})월 (\d{1,2})일/.exec(m.span);
      if (mm) months.push({ gz: m.gz, at: new Date(Date.UTC(+mm[1], +mm[2] - 1, +mm[3])), span: m.span });
    }));
    months.sort((a, b) => a.at - b.at);
    const out = [`풀이 기간 (한 달 리포트): ${ymd(start)} ~ ${ymd(end)}`];
    months.forEach((m, i) => {
      const next = months[i + 1];
      if (!next || next.at <= start || m.at > end) return;
      out.push(`- 이 기간의 월운: ${m.span} ~ ${ymd(new Date(next.at.getTime() - 86400000))} 무렵까지 ${gzText(S, m.gz)} ${godsOf(S, dm, m.gz)}`);
    });
    /* 세운은 입춘(2월 4일 무렵)에 바뀌어요 */
    const sy = (d) => (d.getUTCMonth() === 0 || (d.getUTCMonth() === 1 && d.getUTCDate() < 4) ? d.getUTCFullYear() - 1 : d.getUTCFullYear());
    [...new Set([sy(start), sy(end)])].forEach((yy) => out.push(`- 이 기간의 세운: ${yy}년 ${gzText(S, S.yearGanzhi(yy))} ${godsOf(S, dm, S.yearGanzhi(yy))} (입춘 무렵 바뀜)`));
    return out;
  };

  /* 한 달 리포트의 풀이 기준 해: 입춘 전이면 지난해 */
  const monthlyYear = (from) => { const [yy, mm, dd] = from.split('-').map(Number); return mm === 1 || (mm === 2 && dd < 4) ? yy - 1 : yy; };

  /**
   * @param S  StarmapSaju
   * @param s  S.compute() 결과
   * @param f  { product, target, partner, cal, leap, date, time, year, periodFrom? }
   * @param productName 리포트 이름
   * @param owner 이 원국의 주인 (짝사랑처럼 두 사람일 때)
   */
  const buildFacts = (S, s, f, productName, owner) => {
    const dm = s.pillars.day.gan.hanja;
    const gods = S.tenGodsOf(s);
    const lines = [];
    const partner = f.target === '상대방';
    lines.push(`리포트: ${productName}`);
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
        lines.push(`- ${d.index}대운 ${d.ganzhi.hanja}(${d.ganzhi.ko}) ${godsOf(S, dm, d.ganzhi.hanja)}: ${d.startYear}년 ${d.startMonth}월 무렵부터 (만 ${d.startAge}세)${here}`);
      });
    }
    lines.push('');
    lines.push('세운 (해의 글자, 입춘부터 바뀜):');
    for (let y = f.year; y < f.year + 5; y += 1) {
      const gz = S.yearGanzhi(y);
      lines.push(`- ${y}년 ${gzText(S, gz)} ${godsOf(S, dm, gz)}`);
    }
    lines.push('');
    lines.push(`${f.year}년 월운 (절기 달, 날짜는 대략):`);
    S.monthsOfYear(f.year).forEach((m) => lines.push(`- ${m.span}: ${gzText(S, m.gz)} ${godsOf(S, dm, m.gz)}`));
    if (f.periodFrom) {
      lines.push('');
      periodLines(S, dm, f.periodFrom).forEach((l) => lines.push(l));
    }
    lines.push('');
    lines.push('도화 (년지·일지 기준 삼합으로 정하는 글자, 이 계산 결과만 근거로 써요):');
    dohwaLines(S, s, f).forEach((l) => lines.push(l));
    if (s.notes.length) {
      lines.push('');
      lines.push('참고:');
      s.notes.forEach((n) => lines.push(`- ${n}`));
    }
    return lines.join('\n');
  };

  /* 풀이 기준 해: 11월부터는 다음 해를 기준으로 봐요 (작업실과 같은 규칙) */
  const defaultYear = (now) => (now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear());

  const api = { buildFacts, dohwaLines, defaultYear, periodLines, monthlyYear };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.StarmapFacts = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
