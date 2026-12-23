/* 신청서 확인과 원국 계산 (서버)
 * 신청서(order.js)가 보낸 값을 다시 확인하고, 작업실과 같은 방법으로 원국 자료를 만들어요.
 */
import '../config.js';
import '../pricing.js';
import lunar from '../vendor/lunar.js';
import S from '../saju.js';
import Facts from '../facts.js';

export const CONFIG = globalThis.STARMAP_CONFIG || {};
/* 지금 손님이 낼 금액 (오픈 이벤트·정가 변경 반영) */
export const priceNow = (p, now) => globalThis.StarmapPricing.pricing(p, now).price;
export const productById = (id) => (CONFIG.products || []).find((p) => p.id === id) || null;

const MBTI = /^[EI][NS][TF][JP]$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[^\s@<>()"',;:]{2,}$/;

/* 손님이 쓴 글에서 꺾쇠를 빼서, AI에게 주는 글의 <고민> 같은 칸을 넘지 못하게 해요 */
const text = (v, n) => String(v ?? '').replace(/[<>]/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, n).trim();
const one = (v, list) => (list.includes(v) ? v : '');

export class IntakeError extends Error {}

/**
 * @param body 신청서가 보낸 JSON
 * @param now  풀이 기준 해를 정할 때 쓰는 지금 시각
 * @returns {{ product, f, customer, partnerMode, partner, chart }}
 */
export function readIntake(body, now = new Date()) {
  const fail = (m) => { throw new IntakeError(m); };
  const product = productById(body.product);
  if (!product) fail('상품을 다시 골라 주세요.');
  if (!product.price) fail(`${product.name}는 아직 신청을 받지 않아요.`);

  const target = product.target ? (one(body.target, ['나', '상대방']) || '나') : '나';
  const flirtPartner = product.target && target === '상대방';
  const match = Boolean(product.needsPartner);

  const name = text(body.name, 30);
  if (!name) fail('이름 또는 닉네임을 적어 주세요.');
  const email = String(body.email ?? '').trim().slice(0, 120);
  if (!EMAIL.test(email)) fail('이메일 주소를 다시 확인해 주세요.');
  const cal = one(body.calendar, ['양력', '음력']) || fail('양력과 음력 중 하나를 골라 주세요.');
  const date = DATE.test(String(body.birth_date || '')) ? body.birth_date : fail('생년월일을 입력해 주세요.');
  const timeKnown = !body.time_unknown;
  const time = timeKnown ? (TIME.test(String(body.birth_time || '')) ? body.birth_time : fail('태어난 시간을 입력하거나 "시간을 몰라요"를 선택해 주세요.')) : '';
  const gender = one(body.gender, ['여성', '남성']) || fail('성별을 선택해 주세요.');
  const mbtiRaw = String(body.mbti || '').toUpperCase();
  const mbti = MBTI.test(mbtiRaw) ? mbtiRaw : '';
  if (product.needsMbti && !mbti) fail('지금 알고 있는 MBTI를 골라 주세요.');
  const worry = text(body.worry, 1000);
  if (product.needsWorry && worry.length < 5) fail('고민을 조금 더 자세히 적어 주세요.');
  const a = body.agree || {};
  if (!a.privacy || !a.custom || !a.terms) fail('필수 확인 항목에 모두 체크해 주세요.');
  if ((flirtPartner || match) && !a.partner) fail('상대방 정보에 관한 확인 항목에 체크해 주세요.');

  let partner = '';
  if (flirtPartner) partner = text(body.partner_name, 30) || fail('상대방 이름 또는 닉네임을 적어 주세요.');

  const f = {
    product: product.id, target, partner, name, gender, date, cal, leap: cal === '음력' && Boolean(body.leap),
    time, mbti, worry, year: Facts.defaultYear(new Date(now.getTime() + 9 * 3600 * 1000)),
    pgender: '', pdate: '', pcal: '', pleap: false, ptime: '',
  };
  /* 한 달 리포트(지금의 나는?): 신청한 날(한국 날짜)부터 한 달을 풀어요 */
  if (product.monthly) {
    f.periodFrom = new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    f.year = Facts.monthlyYear(f.periodFrom);
  }

  if (match) {
    f.partner = text(body.p_name, 30) || fail('상대방 이름 또는 닉네임을 적어 주세요.');
    f.pcal = one(body.p_calendar, ['양력', '음력']) || fail('상대방 생년월일의 양력·음력을 골라 주세요.');
    f.pdate = DATE.test(String(body.p_birth_date || '')) ? body.p_birth_date : fail('상대방 생년월일을 입력해 주세요.');
    f.pleap = f.pcal === '음력' && Boolean(body.p_leap);
    f.ptime = body.p_time_unknown ? '' : (TIME.test(String(body.p_birth_time || '')) ? body.p_birth_time : fail('상대방이 태어난 시간을 입력하거나 "시간을 몰라요"를 선택해 주세요.'));
    f.pgender = one(body.p_gender, ['여성', '남성']) || fail('상대방 성별을 선택해 주세요.');
  }

  const { saju, saju2, chart } = computeChart(product, f);
  const partnerMode = flirtPartner || match;
  return {
    product,
    email,
    f,
    customer: { name, gender, mbti, worry },
    partnerMode,
    partner: partnerMode ? (f.partner || '상대방') : '',
    chart,
    saju,
    saju2,
  };
}

/* 원국 계산: 작업실과 같은 규칙 (짝사랑처럼 상대방 생년월일을 받는 상품이면 두 사람) */
export function computeChart(product, f) {
  const calc = (date, cal, leap, time, gender) => {
    try {
      return S.compute({ date, calendar: cal, leap: cal === '음력' && leap, time: time || null, gender }, lunar);
    } catch (err) {
      throw new IntakeError(err.message || '생년월일을 다시 확인해 주세요.');
    }
  };
  const saju = calc(f.date, f.cal, f.leap, f.time, f.gender);
  let saju2 = null;
  let chart;
  if (product.needsPartner) {
    saju2 = calc(f.pdate, f.pcal, f.pleap, f.ptime, f.pgender);
    chart = `${Facts.buildFacts(S, saju, f, product.name, `손님 본인 (${f.name || '손님'})`)}\n\n==========\n\n${Facts.buildFacts(S, saju2, { ...f, cal: f.pcal, leap: f.pleap, date: f.pdate, time: f.ptime }, product.name, `상대방 (${f.partner})`)}`;
  } else {
    chart = Facts.buildFacts(S, saju, f, product.name);
  }
  return { saju, saju2, chart };
}

export { S };
