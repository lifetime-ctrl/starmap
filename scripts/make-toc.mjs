// 상품별 리포트 목차(toc.js)를 server/prompts.js 의 장 목록에서 만들어요.
// 리포트 틀을 바꾸면 `node scripts/make-toc.mjs` 를 한 번 돌려 주세요. (npm test 가 어긋나면 알려 줘요)
import { writeFileSync } from 'node:fs';
import { PRODUCTS } from '../server/prompts.js';

export function tocSource() {
  const toc = Object.fromEntries(Object.entries(PRODUCTS).map(([id, p]) => [id, p.sections]));
  return '/* 자동으로 만든 파일이에요. 고치려면 server/prompts.js 를 바꾸고 node scripts/make-toc.mjs 를 돌려요. */\n'
    + `window.STARMAP_TOC = ${JSON.stringify(toc, null, 2)};\n`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(new URL('../toc.js', import.meta.url), tocSource());
  console.log('toc.js 준비 완료');
}
