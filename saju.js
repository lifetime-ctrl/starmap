/* ==========================================================
   별의지도 사주원국(만세력) 계산
   - 날짜·절기·간지 계산은 lunar-javascript(MIT, vendor/lunar.js)를 씁니다.
   - 이 파일은 한국 기준에 맞게 시간을 바꿔서 넣어 주는 역할을 해요.

   계산 기준
   1) 년주·월주: 절기가 바뀌는 "실제 순간"으로 나눠요.
      lunar-javascript의 절기 시각은 중국 표준시(UTC+8)라서,
      한국 시각을 세계시로 바꾼 뒤 UTC+8 시각으로 넣어요.
   2) 일주·시주: 한국 표준시(동경 135도)와 서울 경도(약 127도)의 차이
      약 30분을 반영해요. 그래서 자시는 23:30~01:30, 축시는 01:30~03:30 …
      날짜는 자시가 시작되는 23:30에 바뀌어요(야자시 따로 나누지 않음).
   3) 옛날 시각 보정: 1948~1951, 1955~1960, 1987~1988 서머타임과
      1954~1961 표준시(UTC+8:30)를 자동으로 반영해요. (IANA 시간대 자료 Asia/Seoul)
   4) 태어난 시간을 모르면 시주는 비워 두고, 일주는 그 날짜로 정해요.
   5) 음력은 lunar-javascript의 음력표(중국 기준)로 양력으로 바꿔요.
      한국 음력과 하루 차이 나는 해가 드물게 있어요.
   ========================================================== */
(function (root) {
  'use strict';

  const GAN_KO = { 甲: '갑', 乙: '을', 丙: '병', 丁: '정', 戊: '무', 己: '기', 庚: '경', 辛: '신', 壬: '임', 癸: '계' };
  const ZHI_KO = { 子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사', 午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해' };
  const GAN_EL = { 甲: '목', 乙: '목', 丙: '화', 丁: '화', 戊: '토', 己: '토', 庚: '금', 辛: '금', 壬: '수', 癸: '수' };
  const ZHI_EL = { 子: '수', 丑: '토', 寅: '목', 卯: '목', 辰: '토', 巳: '화', 午: '화', 未: '토', 申: '금', 酉: '금', 戌: '토', 亥: '수' };
  const GAN_YANG = { 甲: true, 乙: false, 丙: true, 丁: false, 戊: true, 己: false, 庚: true, 辛: false, 壬: true, 癸: false };
  const ZHI_ANIMAL = { 子: '쥐', 丑: '소', 寅: '호랑이', 卯: '토끼', 辰: '용', 巳: '뱀', 午: '말', 未: '양', 申: '원숭이', 酉: '닭', 戌: '개', 亥: '돼지' };
  const ELEMENTS = ['목', '화', '토', '금', '수'];
  const EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };


  /* 십신: 일간 기준으로 다른 글자의 관계 (지지는 본기 천간으로 봐요) */
  const GAN_ORDER = '甲乙丙丁戊己庚辛壬癸';
  const ZHI_ORDER = '子丑寅卯辰巳午未申酉戌亥';
  const ZHI_MAIN = { 子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙', 午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬' };
  const TEN_GODS = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']];
  const tenGod = (dayGan, otherGan) => {
    const d = ELEMENTS.indexOf(GAN_EL[dayGan]);
    const o = ELEMENTS.indexOf(GAN_EL[otherGan]);
    const step = (o - d + 5) % 5; // 0 같음, 1 내가 생함, 2 내가 극함, 3 나를 극함, 4 나를 생함
    return TEN_GODS[step][GAN_YANG[dayGan] === GAN_YANG[otherGan] ? 0 : 1];
  };
  const jiazi = (i) => GAN_ORDER[((i % 10) + 10) % 10] + ZHI_ORDER[((i % 12) + 12) % 12];
  const jiaziIndex = (gz) => {
    for (let i = 0; i < 60; i += 1) if (jiazi(i) === gz) return i;
    return -1;
  };
  const yearGanzhi = (y) => jiazi(((y - 4) % 60 + 60) % 60);
  /* 그해 절기 달(입춘~다음 입춘)의 월주 12개. 시작 날짜는 대략이에요 */
  const MONTH_STARTS = [[2, 4], [3, 6], [4, 5], [5, 6], [6, 6], [7, 7], [8, 8], [9, 8], [10, 8], [11, 7], [12, 7], [1, 6]];
  const monthsOfYear = (y) => {
    const yGan = GAN_ORDER.indexOf(yearGanzhi(y)[0]);
    return MONTH_STARTS.map(([m, d], i) => ({
      gz: GAN_ORDER[(yGan * 2 + 2 + i) % 10] + ZHI_ORDER[(i + 2) % 12],
      span: `${i === 11 ? y + 1 : y}년 ${m}월 ${d}일 무렵부터`,
    }));
  };

  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;

  /* 서울의 세계시 기준 시차 바뀐 때 (분). 이 목록 밖(1912~)은 UTC+9.
     [세계시 시작 시각, 시차(분)] */
  const SEOUL_OFFSETS = [
    ['1908-03-31T16:00Z', 510], ['1911-12-31T15:30Z', 540],
    ['1948-05-31T15:00Z', 600], ['1948-09-12T14:00Z', 540],
    ['1949-04-02T15:00Z', 600], ['1949-09-10T14:00Z', 540],
    ['1950-03-31T15:00Z', 600], ['1950-09-09T14:00Z', 540],
    ['1951-05-05T15:00Z', 600], ['1951-09-08T14:00Z', 540],
    ['1954-03-20T15:00Z', 510],
    ['1955-05-04T15:30Z', 570], ['1955-09-08T14:30Z', 510],
    ['1956-05-19T15:30Z', 570], ['1956-09-29T14:30Z', 510],
    ['1957-05-04T15:30Z', 570], ['1957-09-21T14:30Z', 510],
    ['1958-05-03T15:30Z', 570], ['1958-09-20T14:30Z', 510],
    ['1959-05-02T15:30Z', 570], ['1959-09-19T14:30Z', 510],
    ['1960-04-30T15:30Z', 570], ['1960-09-17T14:30Z', 510],
    ['1961-08-09T15:30Z', 540],
    ['1987-05-09T17:00Z', 600], ['1987-10-10T17:00Z', 540],
    ['1988-05-07T17:00Z', 600], ['1988-10-08T17:00Z', 540],
  ].map(([iso, off]) => [Date.parse(iso), off]);

  /* 한국 음력표 1930~2030 (한국천문연구원 음력 자료 기준, korean_lunar_calendar 패키지로 생성)
     한 해에 한 칸: 설날 양력 날짜(8자리) + 윤달(2자리, 없으면 00) + 달 길이(1=30일, 0=29일, 윤달은 그 달 바로 뒤) */
  const KR_LUNAR_FIRST = 1930;
  const KR_LUNAR = [
    '19300130060110010010110', '1931021700111001001010', '1932020600111010100101', '19330126050110110101001',
    '1934021400010110110101', '1935020400001010110110', '19360124031001010101110', '1937021100100100101110',
    '19380131071100100101101', '1939021900110010010101', '1940020800110101001010', '19410127061101101001010',
    '1942021500101101101001', '1943020500010101101101', '19440126040010101011011', '1945021300001001011101',
    '1946020200100100101101', '19470122021100100101011', '1948021000101010010101', '19490129071101010010101',
    '1950021700101101001010', '1951020600101101010101', '19520127050101011010101', '1953021400010011011011',
    '1954020400001001011011', '19550124031001001010111', '1956021200010100101011', '19570131081010100101011',
    '1958021900011010010101', '1959020800011010101010', '19600128061010110101010', '1961021500101010110101',
    '1962020500010010110110', '19630125041010010101110', '1964021300101001010111', '1965020200010100100111',
    '19660122030110100100110', '1967020900110110010101', '19680130070110101010101', '1969021700010101101010',
    '1970020600100110101101', '19710127050100101011101', '1972021500010010101110', '1973020300101001001110',
    '19740123041101001001101', '1975021100110100100101', '19760131081101010101001', '1977021800101101010100',
    '1978020700110101101010', '19790128061001011011010', '1980021600100101011011', '1981020500010010011011',
    '19820125041010010011011', '1983021300101001001011', '19840202101011001001011', '1985022000011010100101',
    '1986020900011011010100', '19870129061011010110101', '1988021800001010110110', '1989020600100101011011',
    '19900127050100100110111', '1991021500010010010111', '1992020400011001001011', '19930123030110101001010',
    '1994021000111010100101', '19950131080110110101001', '1996021900010110101101', '1997020800001010110110',
    '19980128051001001101110', '1999021600100100101110', '2000020500110010010110', '20010124041110010010101',
    '2002021200110101001010', '2003020100110110100101', '20040122020101101010101', '2005020900010101101100',
    '20060129071010101011011', '2007021800001001011101', '2008020700100100101101', '20090126051100100101011',
    '2010021400101010010101', '2011020300101101001010', '20120123031011101001010', '2013021000101101010101',
    '20140131090101010110101', '2015021900010010111010', '2016020800101001011011', '20170128050101001010111',
    '2018021600010100101011', '2019020500101010010101', '20200125041011010010101', '2021021200011010101010',
    '2022020100101011010101', '20230122020101010110101', '2024021000010010110110', '20250129061010010101110',
    '2026021700101001010111', '2027020700010100100111', '20280127050110100100110', '2029021300110110010011',
    '2030020300010110101010',
  ];

  /* 한국 음력 → 양력 {year, month, day}. 범위 밖이면 null */
  const krLunarToSolar = (ly, lm, ld, leap) => {
    const row = KR_LUNAR[ly - KR_LUNAR_FIRST];
    if (!row) return null;
    const newYear = Date.UTC(Number(row.slice(0, 4)), Number(row.slice(4, 6)) - 1, Number(row.slice(6, 8)));
    const leapMonth = Number(row.slice(8, 10));
    const bits = row.slice(10);
    if (leap && leapMonth !== lm) throw new Error('그해에는 그 달의 윤달이 없어요. 날짜를 다시 확인해 주세요.');
    let days = 0;
    let i = 0;
    for (let m = 1; m <= 12; m += 1) {
      const len = bits[i] === '1' ? 30 : 29;
      if (m === lm && !leap) { if (ld > len) throw new Error(`그해 음력 ${lm}월은 ${len}일까지 있어요.`); break; }
      days += len; i += 1;
      if (m === leapMonth) {
        const leapLen = bits[i] === '1' ? 30 : 29;
        if (m === lm && leap) { if (ld > leapLen) throw new Error(`그해 음력 윤${lm}월은 ${leapLen}일까지 있어요.`); break; }
        days += leapLen; i += 1;
      }
    }
    const t = new Date(newYear + (days + ld - 1) * 24 * HOUR);
    return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
  };

  const offsetAtUtc = (utcMs) => {
    let off = 540;
    for (const [start, o] of SEOUL_OFFSETS) {
      if (utcMs >= start) off = o; else break;
    }
    return off;
  };

  /* 서울 벽시계 시각 → 세계시(ms) */
  const seoulToUtc = (y, m, d, h, mi) => {
    const wall = Date.UTC(y, m - 1, d, h, mi);
    let utc = wall - 540 * MIN;
    for (let i = 0; i < 3; i += 1) utc = wall - offsetAtUtc(utc) * MIN;
    return utc;
  };

  /* 세계시(ms) + 시차 → lunar-javascript Solar */
  const solarAt = (lib, utcMs, offsetMinutes) => {
    const t = new Date(utcMs + offsetMinutes * MIN);
    return lib.Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), 0);
  };

  const pillar = (gz) => {
    const gan = gz.charAt(0);
    const zhi = gz.charAt(1);
    return {
      hanja: gz,
      ko: GAN_KO[gan] + ZHI_KO[zhi],
      gan: { hanja: gan, ko: GAN_KO[gan], element: GAN_EL[gan], yang: GAN_YANG[gan] },
      zhi: { hanja: zhi, ko: ZHI_KO[zhi], element: ZHI_EL[zhi], animal: ZHI_ANIMAL[zhi] },
    };
  };

  const pad = (n) => String(n).padStart(2, '0');

  /**
   * 사주원국 계산
   * @param {object} input
   *   date: 'YYYY-MM-DD' (입력한 달력 기준)
   *   calendar: '양력' | '음력'
   *   leap: 음력 윤달이면 true
   *   time: 'HH:MM' (서울 벽시계 기준) 또는 null(모름)
   */
  function compute(input, libOverride) {
    const lib = libOverride || root;
    if (!lib || !lib.Solar || !lib.Lunar) throw new Error('만세력 라이브러리를 불러오지 못했어요.');

    const [iy, im, id] = String(input.date).split('-').map(Number);
    if (!iy || !im || !id) throw new Error('생년월일을 다시 확인해 주세요.');

    /* 1) 양력 날짜 정하기 */
    let y = iy; let m = im; let d = id;
    if (input.calendar === '음력') {
      if (im < 1 || im > 12 || id < 1 || id > 30) throw new Error('음력 날짜를 다시 확인해 주세요.');
      const s = krLunarToSolar(iy, im, id, !!input.leap);
      if (!s) throw new Error('음력은 1930년부터 2030년까지 계산할 수 있어요.');
      y = s.year; m = s.month; d = s.day;
    } else {
      const check = new Date(Date.UTC(iy, im - 1, id));
      if (check.getUTCMonth() !== im - 1 || check.getUTCDate() !== id) throw new Error('생년월일을 다시 확인해 주세요.');
    }

    const timeKnown = typeof input.time === 'string' && /^\d{1,2}:\d{2}$/.test(input.time);
    const [hh, mm] = timeKnown ? input.time.split(':').map(Number) : [12, 0];
    const utc = seoulToUtc(y, m, d, hh, mm);
    const notes = [];

    /* 2) 년주·월주: 실제 순간 기준 (UTC+8로 넣기) */
    const ecExact = solarAt(lib, utc, 480).getLunar().getEightChar();
    const yearGz = ecExact.getYear();
    const monthGz = ecExact.getMonth();

    /* 시간을 모르면, 그날 절기가 바뀌는지 확인해요 */
    if (!timeKnown) {
      const dayStart = seoulToUtc(y, m, d, 0, 0);
      const dayEnd = seoulToUtc(y, m, d, 23, 59);
      const a = solarAt(lib, dayStart, 480).getLunar().getEightChar();
      const b = solarAt(lib, dayEnd, 480).getLunar().getEightChar();
      if (a.getYear() !== b.getYear()) notes.push('태어난 날이 입춘이라, 태어난 시간에 따라 년주와 월주가 달라질 수 있어요.');
      else if (a.getMonth() !== b.getMonth()) notes.push('태어난 날에 절기가 바뀌어서, 태어난 시간에 따라 월주가 달라질 수 있어요.');
    }

    /* 3) 일주·시주 */
    let dayGz; let hourGz = null;
    if (timeKnown) {
      const local = solarAt(lib, utc, 510); // 서울 경도 기준 (UTC+8:30)
      const ec = local.getLunar().getEightChar();
      ec.setSect(1); // 23:00(=서울 벽시계 23:30)부터 다음 날
      dayGz = ec.getDay();
      hourGz = ec.getTime();
    } else {
      dayGz = lib.Solar.fromYmd(y, m, d).getLunar().getDayInGanZhi();
    }

    const pillars = {
      year: pillar(yearGz),
      month: pillar(monthGz),
      day: pillar(dayGz),
      hour: hourGz ? pillar(hourGz) : null,
    };


    /* 5) 대운: 성별이 있을 때만. 양년생 남자·음년생 여자는 순행, 반대는 역행.
          출생 순간부터 다음(순행) 또는 이전(역행) 절입까지의 시간을 3일 = 1년으로 바꿔요 */
    let luck = null;
    if (input.gender === '여성' || input.gender === '남성') {
      const lunarExact = solarAt(lib, utc, 480).getLunar();
      const male = input.gender === '남성';
      const forward = GAN_YANG[yearGz[0]] === male;
      const cur = lunarExact.getSolar();
      const minutes = forward
        ? lunarExact.getNextJie().getSolar().subtractMinute(cur)
        : cur.subtractMinute(lunarExact.getPrevJie().getSolar());
      const startYears = minutes / 4320;
      const YEAR_MS = 365.2425 * 24 * HOUR;
      const monthIdx = jiaziIndex(monthGz);
      const list = [];
      for (let i = 1; i <= 9; i += 1) {
        const at = utc + (startYears + (i - 1) * 10) * YEAR_MS;
        const wall = new Date(at + offsetAtUtc(at) * MIN);
        const gz = jiazi(monthIdx + (forward ? i : -i));
        list.push({
          index: i,
          ganzhi: pillar(gz),
          startYear: wall.getUTCFullYear(),
          startMonth: wall.getUTCMonth() + 1,
          startAge: Math.floor(startYears + (i - 1) * 10), // 만 나이
        });
      }
      luck = { forward, startYears, list };
      if (!timeKnown) notes.push('태어난 시간을 몰라 정오로 놓고 대운 시작 나이를 계산했어요. 몇 달 어긋날 수 있어요.');
    }

    /* 4) 오행 개수 (천간 + 지지 본기) */
    const counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    Object.values(pillars).forEach((p) => {
      if (!p) return;
      counts[p.gan.element] += 1;
      counts[p.zhi.element] += 1;
    });
    const max = Math.max(...ELEMENTS.map((e) => counts[e]));
    const min = Math.min(...ELEMENTS.map((e) => counts[e]));
    const strongest = ELEMENTS.filter((e) => counts[e] === max);
    const weakest = ELEMENTS.filter((e) => counts[e] === min);

    return {
      input: { ...input },
      solar: { year: y, month: m, day: d, text: `${y}-${pad(m)}-${pad(d)}` },
      timeKnown,
      pillars,
      dayMaster: pillars.day.gan,
      elements: { counts, strongest, weakest, total: timeKnown ? 8 : 6 },
      zodiac: pillars.year.zhi.animal,
      luck,
      notes,
    };
  }

  /* 일간 기준 십신 붙이기 (원국 네 기둥) */
  const tenGodsOf = (saju) => {
    const dm = saju.pillars.day.gan.hanja;
    const out = {};
    ['year', 'month', 'day', 'hour'].forEach((k) => {
      const p = saju.pillars[k];
      if (!p) { out[k] = null; return; }
      out[k] = { gan: k === 'day' ? '일간(나)' : tenGod(dm, p.gan.hanja), zhi: tenGod(dm, ZHI_MAIN[p.zhi.hanja]) };
    });
    return out;
  };

  const api = {
    compute, krLunarToSolar, ELEMENTS, EL_HANJA, seoulToUtc, offsetAtUtc,
    tenGod, tenGodsOf, yearGanzhi, monthsOfYear, pillarOf: (gz) => pillar(gz), ZHI_MAIN,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.StarmapSaju = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
