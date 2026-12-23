/*
 * 코드 만들기·목록 (Cloudflare Pages Function) — 작업실(admin.html)에서만 불러요.
 * POST /api/coupons  Authorization: Bearer <ADMIN_PASSWORD>
 *   { action: 'create', count, kind: 'discount'|'free', label, expires: 'YYYY-MM-DD' }
 *   { action: 'list' }
 */
import { json, sameSecret } from '../../server/html.js';
import { createCoupons, listCoupons, pretty } from '../../server/coupons.js';

export async function onRequestPost({ request, env }) {
  const auth = request.headers.get('authorization') || '';
  if (!env.ADMIN_PASSWORD || !(await sameSecret(auth.replace(/^Bearer /, ''), env.ADMIN_PASSWORD))) {
    return json({ error: '관리자 비밀번호가 맞지 않아요.' }, 401);
  }
  if (!env.ORDERS) return json({ error: 'KV 저장소(ORDERS)가 아직 연결되지 않았어요. docs/event-coupons.md 1번을 먼저 해 주세요.' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: '요청 형식이 올바르지 않아요.' }, 400); }

  if (body.action === 'create') {
    const day = String(body.expires || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ error: '사용 기한 날짜를 골라 주세요.' }, 400);
    const expiresAt = new Date(`${day}T23:59:59+09:00`).toISOString(); // 그날 밤 11시 59분(한국 시간)까지
    if (Date.parse(expiresAt) < Date.now()) return json({ error: '사용 기한이 이미 지났어요.' }, 400);
    const made = await createCoupons(env, { count: body.count, kind: body.kind, label: body.label, expiresAt });
    return json({ codes: made.map((c) => pretty(c.code)), kind: made[0] && made[0].kind, expiresAt });
  }

  if (body.action === 'list') {
    const all = await listCoupons(env);
    all.sort((a, b) => String(b.u || '').localeCompare(String(a.u || '')) || a.code.localeCompare(b.code));
    return json({ coupons: all.map((c) => ({ ...c, code: pretty(c.code) })) });
  }

  return json({ error: '알 수 없는 요청이에요.' }, 400);
}

export const onRequestGet = () => json({ error: 'POST로만 쓸 수 있어요.' }, 405);
