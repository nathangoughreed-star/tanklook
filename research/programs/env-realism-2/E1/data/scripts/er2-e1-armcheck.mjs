// ER2 E1: positive arm-activation check for the cold runs (review ER2-INV-1 finding 8). Reads cold-ab.json written with
// --probe "<roomShader chunk was fetched>": every cold load of arm A must report false, every load of B / C / Bbev true. Exit 1 on any mismatch.
import { readFileSync } from 'node:fs';
const j = JSON.parse(readFileSync(process.argv[2], 'utf8')), bad = [], seen = {};
for (const r of j.runs) {
  if (r.error) { bad.push(`${r.view} ${r.build}: ${r.error}`); continue; }
  const want = r.build !== 'A'; (seen[r.build] ??= []).push(r.probe);
  if (r.probe !== want) bad.push(`${r.view} ${r.build}: chunk fetched = ${JSON.stringify(r.probe)}, expected ${want}`);
}
console.log('arm activation (roomShader chunk fetched per cold load):', JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, `${v.filter(Boolean).length}/${v.length}`]))));
if (bad.length) { console.error('ACTIVATION CHECK FAILED:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('activation check passed');
