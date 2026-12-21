/* 메일 보내기 (Resend, https://resend.com)
 *
 * 필요한 값 (Cloudflare Pages > Settings > Variables and Secrets)
 *   RESEND_API_KEY   Resend에서 만든 API 키 (Secret)
 *   MAIL_FROM        보내는 사람. 도메인을 인증하기 전에는 비워 두면 "별의지도 <onboarding@resend.dev>"로 가요.
 *                    이 주소로는 Resend에 가입한 본인 메일로만 보낼 수 있어서, 테스트에만 써요.
 *   OPERATOR_EMAIL   은채 님 메일. 손님 개인정보 없이 주문번호와 상태만 알려 드려요.
 *   DELIVERY_MODE    'live' 일 때만 손님 메일로 보내요. 그 밖에는(test) 손님 메일 대신 OPERATOR_EMAIL로 보내요.
 */
import { esc } from './html.js';

const DEFAULT_FROM = '별의지도 <onboarding@resend.dev>';

export const isLive = (env) => env.DELIVERY_MODE === 'live';

export async function sendMail(env, { to, subject, html, text, key }) {
  if (!env.RESEND_API_KEY) throw new Error('RESEND_API_KEY가 없어요.');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      'content-type': 'application/json',
      ...(key ? { 'idempotency-key': key } : {}),
    },
    body: JSON.stringify({ from: env.MAIL_FROM || DEFAULT_FROM, to: [to], subject, html, text }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`메일을 보내지 못했어요 (${res.status}) ${detail.slice(0, 200)}`);
  }
  return res.json().catch(() => ({}));
}

/* 손님에게 갈 메일: 테스트 모드면 은채 님 메일로 돌려요 */
export function customerAddress(env, email) {
  if (isLive(env)) return email;
  return env.OPERATOR_EMAIL || null;
}

const shell = (title, inner) => `<!doctype html><html lang="ko"><body style="margin:0;background:#0a1124;padding:24px 12px;font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:520px;background:#111a33;border:1px solid #2a3454;border-radius:16px;" cellspacing="0" cellpadding="0"><tr><td style="padding:28px 26px;color:#d6dbe5;font-size:15px;line-height:1.75;">
<p style="margin:0 0 4px;color:#d8bf8a;font-size:12px;letter-spacing:.3em;">별의지도 · STAR MAP</p>
<h1 style="margin:0 0 18px;color:#fff8e6;font-size:20px;line-height:1.4;font-weight:700;">${esc(title)}</h1>
${inner}
<p style="margin:26px 0 0;color:#98a3b8;font-size:12px;line-height:1.7;">이 메일은 별의지도 리포트를 신청하신 분께 자동으로 보내 드려요. 링크는 본인만 볼 수 있도록 길고 복잡한 주소로 만들었어요. 다른 사람에게 전달하지 말아 주세요.</p>
</td></tr></table></td></tr></table></body></html>`;

const button = (href, label) => `<p style="margin:22px 0;"><a href="${esc(href)}" style="display:inline-block;background:#d8bf8a;color:#1a1406;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:999px;">${esc(label)}</a></p>`;

export function paidMail({ name, productName, orderNo, link, days }) {
  const title = '결제가 확인됐어요. 서월이 리포트를 쓰기 시작했어요';
  const html = shell(title, `
<p style="margin:0 0 12px;">${esc(name)} 님, ${esc(productName)}를 신청해 주셔서 고마워요.</p>
<p style="margin:0 0 12px;">보통 한 시간 안에 완성되고, 완성되면 메일로 한 번 더 알려 드릴게요. 아래 링크에서도 언제든 확인할 수 있어요.</p>
${button(link, '내 리포트 보러 가기')}
<p style="margin:0;color:#98a3b8;font-size:13px;">주문번호 ${esc(orderNo)} · 링크는 완성 뒤 ${days}일 동안 열려 있어요.</p>`);
  const text = `${name} 님, ${productName}를 신청해 주셔서 고마워요.\n보통 한 시간 안에 완성되고, 완성되면 메일로 한 번 더 알려 드릴게요.\n내 리포트: ${link}\n주문번호 ${orderNo}`;
  return { subject: `[별의지도] 결제 확인 · 리포트를 쓰고 있어요 (${orderNo})`, html, text };
}

export function readyMail({ name, productName, orderNo, link, days }) {
  const title = `${name} 님의 리포트가 완성됐어요`;
  const html = shell(title, `
<p style="margin:0 0 12px;">서월이 별빛 아래에서 ${esc(name)} 님의 ${esc(productName)}를 다 썼어요.</p>
<p style="margin:0 0 12px;">링크를 열면 바로 읽을 수 있고, 화면 위의 "PDF로 저장" 버튼으로 내 기기에 간직할 수 있어요.</p>
${button(link, '리포트 열기')}
<p style="margin:0;color:#98a3b8;font-size:13px;">주문번호 ${esc(orderNo)} · 링크는 ${days}일 동안 열려 있고, 그 뒤에는 서버에서 지워져요. 꼭 PDF로 저장해 두세요.</p>`);
  const text = `서월이 ${name} 님의 ${productName}를 다 썼어요.\n리포트 열기: ${link}\n링크는 ${days}일 동안 열려 있어요. PDF로 저장해 두세요.\n주문번호 ${orderNo}`;
  return { subject: `[별의지도] 리포트가 완성됐어요 (${orderNo})`, html, text };
}

export function delayMail({ name, orderNo, link }) {
  const title = '리포트를 한 번 더 살펴보고 있어요';
  const html = shell(title, `
<p style="margin:0 0 12px;">${esc(name)} 님, 서월이 쓴 리포트를 보내 드리기 전에 한 번 더 살펴보고 있어요.</p>
<p style="margin:0 0 12px;">영업일 기준 하루 안에 다시 알려 드릴게요. 기다리게 해서 미안해요.</p>
${button(link, '진행 상황 보기')}
<p style="margin:0;color:#98a3b8;font-size:13px;">주문번호 ${esc(orderNo)}</p>`);
  const text = `${name} 님, 리포트를 보내 드리기 전에 한 번 더 살펴보고 있어요. 영업일 기준 하루 안에 다시 알려 드릴게요.\n진행 상황: ${link}\n주문번호 ${orderNo}`;
  return { subject: `[별의지도] 리포트를 한 번 더 살펴보고 있어요 (${orderNo})`, html, text };
}

/* 은채 님께 가는 알림: 손님 이름·이메일·생년월일·고민은 넣지 않아요 */
export function operatorMail({ orderNo, productName, price, event, detail }) {
  const lines = [`주문번호: ${orderNo}`, `상품: ${productName}`, price ? `금액: ${Number(price).toLocaleString('ko-KR')}원` : '', `상태: ${event}`, detail ? `참고: ${detail}` : ''].filter(Boolean);
  const html = shell(`주문 알림 · ${event}`, lines.map((l) => `<p style="margin:0 0 6px;">${esc(l)}</p>`).join(''));
  return { subject: `[별의지도 알림] ${event} · ${orderNo}`, html, text: lines.join('\n') };
}
