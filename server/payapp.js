/* 페이앱 결제 통보(feedbackurl) 확인
 * 공식 문서: https://docs.payapp.kr/dev_center01.html (결제통보)
 *
 * 필요한 값 (Cloudflare Pages > Settings > Variables and Secrets, 모두 Secret)
 *   PAYAPP_USERID      페이앱 판매자 아이디
 *   PAYAPP_LINKKEY     판매자 관리 사이트 > 설정 > 연동 정보의 "연동 KEY"
 *   PAYAPP_LINKVAL     같은 곳의 "연동 VALUE"
 *   PAYAPP_REQUESTKEY  (있으면 넣어요) 설정의 "결제 KEY". 넣으면 통보의 hash 까지 확인해요.
 */
import { sameSecret, sha256Hex } from './html.js';

export const PAY_STATE = { REQUESTED: '1', PAID: '4', REQ_CANCEL: ['8', '32'], CANCELED: ['9', '64'], WAITING: '10', PARTIAL_CANCEL: ['70', '71'] };

export const payappReady = (env) => Boolean(env.PAYAPP_USERID && env.PAYAPP_LINKKEY && env.PAYAPP_LINKVAL);

/** 통보가 진짜 페이앱에서 온 내 가게 통보인지 확인해요. */
export async function verifyNotice(env, n) {
  if (!payappReady(env)) return { ok: false, why: 'not-configured' };
  const checks = await Promise.all([
    sameSecret(n.userid, env.PAYAPP_USERID),
    sameSecret(n.linkkey, env.PAYAPP_LINKKEY),
    sameSecret(n.linkval, env.PAYAPP_LINKVAL),
  ]);
  if (checks.includes(false)) return { ok: false, why: 'link-mismatch' };
  if (env.PAYAPP_REQUESTKEY && n.hash) {
    const expect = await sha256Hex(`${n.userid}${n.responsedate || ''}${env.PAYAPP_REQUESTKEY}`);
    if (!(await sameSecret(String(n.hash).toLowerCase(), expect))) return { ok: false, why: 'hash-mismatch' };
  }
  return { ok: true };
}

export const formToObject = async (request) => {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) return request.json();
  const form = await request.formData();
  return Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
};
