/*
 * 정기 확인 (Cloudflare Pages Function)
 * POST /api/tick  — Authorization: Bearer <TICK_SECRET>
 *
 * 아직 끝나지 않은 주문을 훑어서, 다 쓴 리포트는 검사하고 손님에게 완성 메일을 보내요.
 * 손님이 링크를 열지 않아도 완성 메일이 가도록 GitHub Actions(.github/workflows/report-tick.yml)가 10분마다 불러요.
 */
import { queued } from '../../server/store.js';
import { advance } from '../../server/pipeline.js';
import { json, sameSecret, siteUrl } from '../../server/html.js';

export async function onRequestPost({ request, env }) {
  const auth = request.headers.get('authorization') || '';
  if (!env.TICK_SECRET || !(await sameSecret(auth.replace(/^Bearer /, ''), env.TICK_SECRET))) return json({ error: 'unauthorized' }, 401);
  if (!env.ORDERS) return json({ error: 'ORDERS 저장소가 없어요.' }, 503);
  const site = siteUrl(env, request);
  const list = await queued(env, 20);
  const out = [];
  for (const no of list) {
    try {
      const o = await advance(env, no, site);
      out.push({ no, status: o ? o.status : 'gone' });
    } catch (err) {
      console.error(`tick ${no}: ${err.message}`);
      out.push({ no, status: 'error' });
    }
  }
  return json({ checked: out.length, orders: out.map((o) => o.status) });
}

export const onRequestGet = () => json({ error: 'POST로만 쓸 수 있어요.' }, 405);
