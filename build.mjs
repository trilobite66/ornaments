// Reads entries/<category>/*.md and writes entries.json. No dependencies: node build.mjs
import { readdirSync, readFileSync, writeFileSync, statSync } from 'fs';
import { join, basename } from 'path';
const out = [];
for (const cat of readdirSync('entries')) {
  const dir = join('entries', cat);
  if (!statSync(dir).isDirectory()) continue;
  for (const f of readdirSync(dir).filter(f => f.endsWith('.md'))) {
    const raw = readFileSync(join(dir, f), 'utf8').replace(/\r/g, '');
    const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    const fm = {};
    (m ? m[1] : '').split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) fm[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    out.push({ slug: `${cat}-${basename(f, '.md')}`, category: cat, ...fm, body: (m ? m[2] : raw).trim() });
  }
}
out.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
writeFileSync('entries.json', JSON.stringify(out, null, 1));
console.log(`Built ${out.length} entries`);
