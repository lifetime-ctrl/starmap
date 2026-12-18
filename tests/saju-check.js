/* 사주원국 계산 확인: node tests/saju-check.js
   기대값은 lunar-javascript를 쓰지 않는 별도 계산(PyEphem 태양 황경 + IANA 시간대 + 율리우스일)으로 만든 값이에요.
   음력 기대값은 한국천문연구원 음력 기준이에요. */
const path = require('path');
const lib = require(path.join(__dirname, '..', 'vendor', 'lunar.js'));
const S = require(path.join(__dirname, '..', 'saju.js'));

const p2 = (n) => String(n).padStart(2, '0');
const solarCases = [
  [[2000, 1, 1, 12, 0], '己卯 丙子 戊午 戊午'],
  [[1984, 2, 4, 23, 0], '癸亥 乙丑 戊辰 癸亥'], // 입춘(2/5 00:18) 직전
  [[1984, 2, 5, 0, 30], '甲子 丙寅 己巳 甲子'], // 입춘 직후
  [[2024, 2, 4, 17, 26], '癸卯 乙丑 戊戌 庚申'], // 입춘 17:27 직전
  [[2024, 2, 4, 17, 28], '甲辰 丙寅 戊戌 庚申'], // 입춘 직후
  [[1990, 5, 15, 23, 29], '庚午 辛巳 庚辰 丁亥'], // 자시 직전
  [[1990, 5, 15, 23, 30], '庚午 辛巳 辛巳 戊子'], // 자시 시작, 다음 날
  [[1957, 7, 1, 12, 0], '丁酉 丙午 甲戌 庚午'], // 서머타임 + UTC+8:30 시기
  [[1988, 6, 1, 0, 10], '戊辰 丁巳 丙戌 己亥'], // 1988 서머타임
  [[2002, 1, 1, 1, 29], '辛巳 庚子 己巳 甲子'],
  [[2002, 1, 1, 1, 30], '辛巳 庚子 己巳 乙丑'],
  [[1975, 12, 8, 9, 45], '乙卯 戊子 戊子 丁巳'],
];
const lunarCases = [
  [[2020, 4, 1, true], '2020-05-23'], // 윤4월
  [[2017, 5, 1, true], '2017-06-24'], // 한국 윤5월 (중국은 윤6월)
  [[2012, 3, 1, true], '2012-04-21'], // 한국 윤3월 (중국은 윤4월)
  [[1990, 4, 21, false], '1990-05-15'],
];

let fail = 0;
for (const [[y, m, d, h, mi], want] of solarCases) {
  const r = S.compute({ date: `${y}-${p2(m)}-${p2(d)}`, calendar: '양력', time: `${p2(h)}:${p2(mi)}` }, lib);
  const got = ['year', 'month', 'day', 'hour'].map((k) => r.pillars[k].hanja).join(' ');
  if (got !== want) { fail += 1; console.log('다름', y, m, d, h, mi, got, '기대', want); }
}
for (const [[y, m, d, leap], want] of lunarCases) {
  const s = S.krLunarToSolar(y, m, d, leap);
  const got = `${s.year}-${p2(s.month)}-${p2(s.day)}`;
  if (got !== want) { fail += 1; console.log('음력 다름', y, m, d, leap, got, '기대', want); }
}
try { S.compute({ date: '2021-04-01', calendar: '음력', leap: true, time: null }, lib); fail += 1; console.log('없는 윤달을 막지 못함'); } catch (e) { /* 기대대로 */ }

/* 대운: 기대값은 같은 별도 계산(절입 시각을 PyEphem으로 구해 3일=1년으로 환산)이에요 */
const luckCases = [
  [[1972, 3, 13, 20, 3, '여성'], false, 2.661, '壬寅 辛丑 庚子'],
  [[1999, 2, 12, 18, 3, '여성'], true, 7.221, '丁卯 戊辰 己巳'],
  [[1935, 2, 14, 13, 4, '여성'], true, 6.779, '己卯 庚辰 辛巳'],
  [[1942, 9, 14, 1, 52, '여성'], false, 1.802, '戊申 丁未 丙午'],
];
let luckN = 0;
for (const [[y, m, d, h, mi, g], fwd, years, gz] of luckCases) {
  luckN += 1;
  const r = S.compute({ date: `${y}-${p2(m)}-${p2(d)}`, calendar: '양력', time: `${p2(h)}:${p2(mi)}`, gender: g }, lib);
  const got = r.luck.list.slice(0, 3).map((x) => x.ganzhi.hanja).join(' ');
  if (r.luck.forward !== fwd || got !== gz || Math.abs(r.luck.startYears - years) > 0.01) {
    fail += 1; console.log('대운 다름', y, m, d, h, mi, g, r.luck.forward, r.luck.startYears.toFixed(3), got);
  }
}
const godCases = [['甲', '庚', '편관'], ['甲', '丁', '상관'], ['丙', '壬', '편관'], ['丙', '癸', '정관'], ['辛', '戊', '정인'], ['壬', '壬', '비견'], ['乙', '甲', '겁재']];
for (const [a, b, want] of godCases) {
  luckN += 1;
  if (S.tenGod(a, b) !== want) { fail += 1; console.log('십신 다름', a, b, S.tenGod(a, b), '기대', want); }
}
luckN += 1;
if (S.yearGanzhi(2027) !== '丁未' || S.monthsOfYear(2027)[0].gz !== '壬寅') { fail += 1; console.log('세운·월운 다름'); }

console.log(fail ? `실패 ${fail}건` : `모두 통과 (${solarCases.length + lunarCases.length + 1 + luckN}건)`);
process.exit(fail ? 1 : 0);
