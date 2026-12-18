// P5 analysis (predeclared in PROTOCOL-P5.md). node p5-analyze.mjs <dataDir e.g. data/p5/arc> -> summary.md/json
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const DIR = process.argv[2], RUNS = join(DIR, 'runs'), meta = JSON.parse(readFileSync(join(DIR, 'meta.json'), 'utf8'));
const T = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228], t975 = df => df < 1 ? NaN : df <= 10 ? T[df] : 2.1;
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
const r3 = x => (x == null || !Number.isFinite(x) ? null : +x.toFixed(3));
const ci = a => { const n = a.length, m = mean(a), h = t975(n - 1) * sd(a) / Math.sqrt(n); return { n, mean: r3(m), half: r3(h), lo: r3(m - h), hi: r3(m + h) }; };
const want = meta.gpuMode === 'nvidia' ? /NVIDIA/i : /Arc/i;
const runs = {}, fails = [];
for (const f of readdirSync(RUNS).filter(f => f.endsWith('.json'))) {
  const r = JSON.parse(readFileSync(join(RUNS, f), 'utf8')), m = /^(g20L|g60|g125)-(\w+)-r(\d+)$/.exec(r.tag); if (!m) continue;
  const g = r.raw.gpuMs ?? [], n = r.raw.log.cpu.length, why = [];
  if (!want.test(r.hardware?.renderer ?? '')) why.push('gpu ' + r.hardware?.renderer);
  if (g.filter(Number.isFinite).length < 0.95 * n) why.push('timer validity');
  if (why.length) fails.push({ tag: r.tag, why });
  ((runs[m[1]] ??= {})[m[2]] ??= {})[m[3]] = { gpuP50: r.stats.gpuP50, gpuP95: r.stats.gpuP95, cpuP50: r.stats.cpuP50, fps: r.stats.deliveredFps, gapP95: r.stats.gapP95, pre: r.preResult, why, busy: [r.cpuBusyBeforePct, r.cpuBusyAfterPct] };
}
const md = [`# P5 substrate scaling summary (${DIR}; gpuMode ${meta.gpuMode}; SHA ${meta.sha}; measured, artificial fixtures)`, '', `Harness failures: ${fails.length ? JSON.stringify(fails) : 'none'}. Deltas = arm minus control (\`none\`, same rep), 95 % t-interval over reps; A/A = \`aa\` (none, ?x=2) minus \`none\`. A reading is "resolved" only if its interval excludes 0 and the A/A interval includes 0. GPU ms = timer query per draw in an orbit loop (GPU cost only; not interactive latency).`, ''];
const out = {};
for (const [sz, arms] of Object.entries(runs)) {
  md.push(`## ${sz}`, '', '| arm | triangles | instances | calls | GPU p50 level | GPU delta vs none [95 %] | verdict | CPU p50 | fps | GPU p95 |', '|---|---|---|---|---|---|---|---|---|---|');
  const reps = Object.keys(arms.none ?? {}).filter(k => arms.aa?.[k] && !arms.none[k].why.length && !arms.aa[k].why.length);
  const aaD = reps.length >= 3 ? ci(reps.map(k => arms.aa[k].gpuP50 - arms.none[k].gpuP50)) : null; out[sz] = { aa: aaD, arms: {} };
  for (const [arm, d] of Object.entries(arms)) {
    const ok = reps.filter(k => d[k] && !d[k].why.length); if (!ok.length) continue;
    const lvl = mean(ok.map(k => d[k].gpuP50)), dl = arm === 'none' ? null : ok.length >= 3 ? ci(ok.map(k => d[k].gpuP50 - arms.none[k].gpuP50)) : null;
    const verdict = arm === 'none' ? 'control' : arm === 'aa' ? 'A/A' : !dl ? 'insufficient' : (aaD && (aaD.lo > 0 || aaD.hi < 0)) ? 'control biased' : (dl.lo > 0 || dl.hi < 0) ? 'resolved' : 'unresolved';
    const p = d[ok[0]].pre ?? {}; out[sz].arms[arm] = { level: r3(lvl), delta: dl, verdict, pre: p };
    md.push(`| ${arm} | ${p.triangles ?? ''} | ${p.instances ?? ''} | ${p.calls ?? ''} | ${r3(lvl)} | ${dl ? `${dl.mean} [${dl.lo}, ${dl.hi}]` : ''} | ${verdict} | ${r3(mean(ok.map(k => d[k].cpuP50)))} | ${r3(mean(ok.map(k => d[k].fps)))} | ${r3(mean(ok.map(k => d[k].gpuP95)))} |`);
  }
  md.push(`\nA/A GPU p50 delta ${aaD ? `${aaD.mean} [${aaD.lo}, ${aaD.hi}] (resolution +-${aaD.half} ms, n=${aaD.n})` : 'insufficient'}`, '');
}
writeFileSync(join(DIR, 'summary.md'), md.join('\n')); writeFileSync(join(DIR, 'summary.json'), JSON.stringify({ fails, out }, null, 1)); console.log(md.join('\n'));
