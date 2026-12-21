// Cloudflare Pages 빌드: 손님에게 보일 파일만 dist/ 로 복사해요.
// (서버 코드 functions/, 테스트, node_modules 는 올리지 않아요)
import { cpSync, rmSync, readdirSync, writeFileSync } from 'node:fs';

const SKIP = new Set(['.git', '.github', 'node_modules', 'dist', 'functions', 'server', 'tests', 'scripts', 'docs',
  'package.json', 'package-lock.json', '.gitignore', 'README.md']);

rmSync('dist', { recursive: true, force: true });
for (const name of readdirSync('.')) {
  if (SKIP.has(name) || name.startsWith('.')) continue;
  cpSync(name, `dist/${name}`, { recursive: true });
}
writeFileSync('dist/_headers', [
  '/admin*',
  '  X-Robots-Tag: noindex, nofollow',
  '  Cache-Control: no-store',
  '/report*',
  '  X-Robots-Tag: noindex, nofollow',
  '  Referrer-Policy: no-referrer',
  '  Cache-Control: no-store',
  '',
].join('\n'));
console.log('dist 준비 완료');
