// toc.js 가 server/prompts.js 의 장 목록과 같은지 확인해요.
import { readFileSync } from 'node:fs';
import { tocSource } from '../scripts/make-toc.mjs';

const now = readFileSync(new URL('../toc.js', import.meta.url), 'utf8');
if (now !== tocSource()) {
  console.error('toc.js 가 리포트 틀과 달라요. node scripts/make-toc.mjs 를 돌려 주세요.');
  process.exit(1);
}
console.log('toc.js 목차 확인 완료');
