// B-18 / R320 (lane NR2, from NR1's script): before/after report from the JSON that `NR1_DUMP=<dir> npx vitest run test/nitrogenV2.test.ts` writes.
//   node scripts/nr2-report.mjs [dir]   -> prints markdown (also writes <dir>/report.md and <dir>/summary.json)
import fs from 'node:fs';
const dir = process.argv[2] ?? 'research/chatgpt/data/NR2-B18';
const J = f => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
const nOff = J('numbers-off.json'), nOn = J('numbers-on.json'), fOff = J('fixed-off.json'), fOn = J('fixed-on.json'), rOff = J('matrix-rows-off.json'), rOn = J('matrix-rows-on.json');
const f1 = x => (Math.round(x * 10) / 10).toString();
let md = '';
const out = s => { md += s + '\n'; };
// 1. B-10 matrix rows: every changed verdict line
const changed = [];
for (const id of Object.keys(rOff)) {
  const a = rOff[id], b = rOn[id], diffs = [];
  const cmp = (path, x, y) => { if (JSON.stringify(x) !== JSON.stringify(y)) diffs.push([path, x, y]); };
  cmp('pill', a.verdict.pill, b.verdict.pill); cmp('sizeLine', a.verdict.sizeLine, b.verdict.sizeLine);
  a.verdict.bars.forEach((x, i) => cmp(`bar ${x.split(' ')[0]}`, x, b.verdict.bars[i]));
  for (const k of new Set([...Object.keys(a.verdict.cats), ...Object.keys(b.verdict.cats)])) cmp(`cat ${k.split(':')[0]}`, a.verdict.cats[k], b.verdict.cats[k]);
  cmp('warnings', a.verdict.warnings, b.verdict.warnings); cmp('support', a.verdict.support, b.verdict.support);
  cmp('gen', a.gen, b.gen); cmp('pairs', a.pairs, b.pairs); cmp('plants', a.plants, b.plants);
  if (diffs.length) changed.push({ id, diffs });
}
const word = r => `${r.pill}`;
out(`## B-10 matrix (${Object.keys(rOff).length} fixtures): rows that change with the flag on`);
out(`${changed.length} of ${Object.keys(rOff).length} fixtures change anywhere in their recorded row; pill (headline verdict) changes on ${changed.filter(c => rOff[c.id].verdict.pill !== rOn[c.id].verdict.pill).length}.\n`);
out('| Fixture | Pill off -> on | Changed fields |\n|---|---|---|');
for (const c of changed) out(`| ${c.id} | ${rOff[c.id].verdict.pill} -> ${rOn[c.id].verdict.pill} | ${c.diffs.map(d => d[0]).join(', ')} |`);
out('\n### Verdict-line detail (bars and categories)');
for (const c of changed) {
  out(`\n**${c.id}**`);
  for (const [p, x, y] of c.diffs) if (!['gen', 'pairs', 'plants'].includes(p)) out(`- ${p}: \`${Array.isArray(x) ? x.join(' / ') : x}\` -> \`${Array.isArray(y) ? y.join(' / ') : y}\``);
  for (const [p] of c.diffs) if (['gen', 'pairs', 'plants'].includes(p)) out(`- ${p}: differs (see matrix-rows-off.json / -on.json)`);
}
// 2. numbers. REGENERATED = the generator picks its gear under each flag state (matrix fixtures; starters get the balanced-first build that meets its needs in a catalogue tank of about the size).
//    FIXED = stock and gear chosen with the flag OFF, then the same tank evaluated with the flag off and on (isolates the model from the gear choice).
const stat = (A, B, ks, f) => { const v = ks.map(k => f(A[k], B[k])).sort((a, b) => a - b); return { n: v.length, min: v[0], med: v[v.length >> 1], max: v[v.length - 1], mean: v.reduce((a, b) => a + b, 0) / v.length }; };
const row = (lab, s) => `| ${lab} | ${s.n} | ${f1(s.min)} | ${f1(s.med)} | ${f1(s.mean)} | ${f1(s.max)} |`;
const sets = (A, B) => { const keys = Object.keys(A); return [['matrix fixtures', keys.filter(k => k.startsWith('fx:'))], ['starter sweep (selected filters)', keys.filter(k => k.startsWith('starter:'))]]; };
const cnt = (A, B, ks, f) => ks.filter(k => f(A[k]) !== f(B[k])).length;
const summary = {};
for (const [name, A, B, blurb] of [['regenerated', nOff, nOn, 'REGENERATED builds: the generator picks its own gear under each flag state'], ['fixed', fOff, fOn, 'FIXED stock and gear (chosen with the flag off), flag toggled']]) {
  out(`\n## Stocking numbers, ${blurb}`);
  out('| Set / measure | n | min | median | mean | max |\n|---|---|---|---|---|---|');
  summary[name] = {};
  for (const [lab, ks] of sets(A, B)) {
    out(row(`${lab}: TAN on / TAN off (x, tanks with animals)`, stat(A, B, ks.filter(k => A[k].tan > 0), (a, b) => b.tan / a.tan)));
    out(row(`${lab}: filter capacity g TAN/day on / off (x)`, stat(A, B, ks.filter(k => A[k].filterGDay > 0), (a, b) => b.filterGDay / a.filterGDay)));
    out(row(`${lab}: filtration % change (points)`, stat(A, B, ks, (a, b) => b.filt - a.filt)));
    out(row(`${lab}: stock load % change (points)`, stat(A, B, ks, (a, b) => b.load - a.load)));
    out(row(`${lab}: water change %/wk change (points)`, stat(A, B, ks, (a, b) => b.wc - a.wc)));
    out(row(`${lab}: plant credit on / off (x, tanks with plants)`, stat(A, B, ks.filter(k => A[k].plantsGN > 0), (a, b) => b.plantsGN / a.plantsGN)));
    summary[name][lab] = { stockLoadCross100: cnt(A, B, ks, a => a.load > 100), filtrationBarCross100: cnt(A, B, ks, a => a.filt > 100), wcStateChanges: cnt(A, B, ks, a => a.wcState), filterChanged: cnt(A, B, ks, a => a.filter), overLoadOff: ks.filter(k => A[k].load > 100).length, overLoadOn: ks.filter(k => B[k].load > 100).length, filtOver100Off: ks.filter(k => A[k].filt > 100).length, filtOver100On: ks.filter(k => B[k].filt > 100).length, n: ks.length };
    const s = summary[name][lab];
    out(`\n${lab}: crossings of 100 % **stock load** (the "load" metric, a different number): ${s.stockLoadCross100}. Crossings of 100 % on the **filtration bar**: ${s.filtrationBarCross100} (over 100 % off ${s.filtOver100Off}, on ${s.filtOver100On}). Water-change state changes (routine / high / failure): ${s.wcStateChanges}. Tanks whose chosen filter differs: ${s.filterChanged} of ${s.n}.\n`);
  }
}
const fxk = Object.keys(nOff).filter(k => k.startsWith('fx:')), cap = x => `${x.filter} (${x.filterKind}, ${f1(x.filterMediaL)} L media, ${x.filterGDay.toFixed(3)} g TAN/d)`;
out('\n### Matrix fixtures, side by side: regenerated vs fixed gear (filter identity and capacity, g TAN/day)');
out('| Fixture | TAN off -> on (g/d) | REGEN filter off | REGEN filter on | REGEN filtration % | FIXED filtration % (same gear) | water change %/wk regen / fixed | state regen / fixed |\n|---|---|---|---|---|---|---|---|');
const top = fxk.map(k => [k, Math.abs(nOn[k].filt - nOff[k].filt) + Math.abs(nOn[k].wc - nOff[k].wc)]).sort((a, b) => b[1] - a[1]).slice(0, 18);
for (const [k] of top) { const a = nOff[k], b = nOn[k], x = fOff[k], y = fOn[k]; out(`| ${k.slice(3)} | ${a.tan.toFixed(4)} -> ${b.tan.toFixed(4)} | ${cap(a)} | ${cap(b)} | ${f1(a.filt)} -> ${f1(b.filt)} | ${f1(x.filt)} -> ${f1(y.filt)} | ${f1(a.wc)} -> ${f1(b.wc)} / ${f1(x.wc)} -> ${f1(y.wc)} | ${a.wcState} -> ${b.wcState} / ${x.wcState} -> ${y.wcState} |`); }
const oscar = 'fx:oscar-20l';
if (nOff[oscar]) out(`\nFiltration bar crossing 100 %: ${Object.keys(nOff).filter(k => (nOff[k].filt > 100) !== (nOn[k].filt > 100)).map(k => `${k} ${f1(nOff[k].filt)} -> ${f1(nOn[k].filt)}`).join('; ') || 'none (regenerated)'}.`);
out(`Fixed gear, filtration bar crossing 100 %: ${Object.keys(fOff).filter(k => (fOff[k].filt > 100) !== (fOn[k].filt > 100)).map(k => `${k} ${f1(fOff[k].filt)} -> ${f1(fOn[k].filt)}`).join('; ') || 'none'}.`);
fs.writeFileSync(`${dir}/report.md`, md);
fs.writeFileSync(`${dir}/summary.json`, JSON.stringify({ fixtures: Object.keys(rOff).length, rowsChanged: changed.length, pillChanged: changed.filter(c => rOff[c.id].verdict.pill !== rOn[c.id].verdict.pill).map(c => c.id), changedIds: changed.map(c => c.id), ...summary }, null, 1));
console.log(md);
