/* 마크다운 본문을 '## 제목' 단위로 나눠요 */
export function chaptersOf(md) {
  const list = [];
  let cur = null;
  String(md || '').replace(/\r/g, '').split('\n').forEach((line) => {
    const m = /^#{1,2}\s+(.+)$/.exec(line.trim());
    if (m) { cur = { title: m[1].trim(), lines: [] }; list.push(cur); return; }
    if (!cur) { if (!line.trim()) return; cur = { title: '', lines: [] }; list.push(cur); }
    cur.lines.push(line);
  });
  return list.filter((c) => c.title || c.lines.join('').trim()).map((c) => ({ title: c.title, text: c.lines.join('\n') }));
}
