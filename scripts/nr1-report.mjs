// B-18 / R320 (lane NR1): before/after report from the JSON that `NR1_DUMP=<dir> npx vitest run test/nitrogenV2.test.ts` writes.
//   node scripts/nr1-report.mjs [dir]   -> prints markdown (also writes <dir>/report.md and <dir>/summary.json)
import fs from 'node:fs';
const dir = process.argv[2] ?? 'research/chatgpt/data/NR1-B18';
const J = f => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
const nOff = J('numbers-off.json'), nOn = J('numbers-on.json'), rOff = J('matrix-rows-off.json'), rOn = J('matrix-rows-on.json');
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
// 2. numbers
const keys = Object.keys(nOff), fx = keys.filter(k => k.startsWith('fx:')), st = keys.filter(k => k.startsWith('starter:'));
const stat = (ks, f) => { const v = ks.map(k => f(nOff[k], nOn[k])).sort((a, b) => a - b); return { n: v.length, min: v[0], med: v[v.length >> 1], max: v[v.length - 1], mean: v.reduce((a, b) => a + b, 0) / v.length }; };
const row = (lab, s) => `| ${lab} | ${s.n} | ${f1(s.min)} | ${f1(s.med)} | ${f1(s.mean)} | ${f1(s.max)} |`;
out('\n## Stocking numbers, flag off vs on');
out('| Set / measure | n | min | median | mean | max |\n|---|---|---|---|---|---|');
for (const [lab, ks] of [['matrix fixtures', fx], ['starter sweep', st]]) {
  out(row(`${lab}: TAN on / TAN off (x)`, stat(ks.filter(k => nOff[k].tan > 0), (a, b) => b.tan / a.tan)));
  out(row(`${lab}: filtration % change (points)`, stat(ks, (a, b) => b.filt - a.filt)));
  out(row(`${lab}: load % change (points)`, stat(ks, (a, b) => b.load - a.load)));
  out(row(`${lab}: water change %/wk change (points)`, stat(ks, (a, b) => b.wc - a.wc)));
  out(row(`${lab}: plant credit on / off (x, tanks with plants)`, stat(ks.filter(k => nOff[k].plantsGN > 0), (a, b) => b.plantsGN / a.plantsGN)));
}
const cross = (ks, lim) => ks.filter(k => (nOff[k].load > lim) !== (nOn[k].load > lim)).length;
const wcChg = ks => ks.filter(k => nOff[k].wcState !== nOn[k].wcState).length;
out(`\nCrossings of the 100 % load line: matrix ${cross(fx, 100)}, starters ${cross(st, 100)}. Water-change state (routine / high / failure) changes: matrix ${wcChg(fx)}, starters ${wcChg(st)}.`);
out(`Starters over 100 % load with the flag on: ${st.filter(k => nOn[k].load > 100).length} of ${st.length} (off: ${st.filter(k => nOff[k].load > 100).length}).`);
out('\n### Matrix fixtures: the biggest numeric moves (filtration % and water change %/wk)');
out('| Fixture | filtration off -> on | load off -> on | water change off -> on | plant gN/day off -> on | wc state |\n|---|---|---|---|---|---|');
const top = fx.map(k => [k, Math.abs(nOn[k].filt - nOff[k].filt) + Math.abs(nOn[k].wc - nOff[k].wc)]).sort((a, b) => b[1] - a[1]).slice(0, 15);
for (const [k] of top) { const a = nOff[k], b = nOn[k]; out(`| ${k.slice(3)} | ${f1(a.filt)} -> ${f1(b.filt)} | ${f1(a.load)} -> ${f1(b.load)} | ${f1(a.wc)} -> ${f1(b.wc)} | ${a.plantsGN.toFixed(4)} -> ${b.plantsGN.toFixed(4)} | ${a.wcState} -> ${b.wcState} |`); }
fs.writeFileSync(`${dir}/report.md`, md);
fs.writeFileSync(`${dir}/summary.json`, JSON.stringify({ fixtures: Object.keys(rOff).length, rowsChanged: changed.length, pillChanged: changed.filter(c => rOff[c.id].verdict.pill !== rOn[c.id].verdict.pill).map(c => c.id), changedIds: changed.map(c => c.id), starters: st.length, load100Crossings: { matrix: cross(fx, 100), starters: cross(st, 100) } }, null, 1));
console.log(md);
