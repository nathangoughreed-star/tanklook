// `node scripts/perf-harness-analyze.mjs research/perf/harness [more dirs]`: A/A noise of the A/B RATIO (what an optimization test uses).
// Per condition: per-run ratio of medians (A/B, CPU and GPU), its spread across runs, the per-pair log-ratio sd, and the pairs N
// needed to detect a 5 % change (two-sided 95 %, power 80 %: N = ((1.96 + 0.84) * sd / 0.05)^2, sd of the per-pair ratio).
import { readFileSync, readdirSync } from 'node:fs';
const med = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s[s.length >> 1]; };
const sd = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
for (const dir of process.argv.slice(2)) {
  console.log('\n' + dir); const by = {};
  for (const f of readdirSync(dir).filter(f => f.startsWith('run-'))) { const r = JSON.parse(readFileSync(`${dir}/${f}`)); (by[r.cond] ??= []).push(r); }
  for (const [c, rs] of Object.entries(by)) for (const k of ['cpu', 'gpu']) {
    const ratio = rs.map(r => med(r.raw.A[k]) / med(r.raw.B[k])), pair = rs.flatMap(r => r.raw.A[k].map((a, i) => Math.log(a / r.raw.B[k][i])).filter(Number.isFinite));
    const half = 100 * (Math.max(...ratio) - Math.min(...ratio)) / 2, s1 = sd(pair), n = Math.ceil(((1.96 + 0.84) * (Math.exp(s1) - 1) / 0.05) ** 2);
    console.log(`${c.padEnd(22)} ${k}  ratio per run ${ratio.map(x => x.toFixed(3)).join(' ')}  spread +-${half.toFixed(1)} %  per-pair sd ${(100 * s1).toFixed(0)} %  N pairs for 5 %: ${n}`);
  }
}
