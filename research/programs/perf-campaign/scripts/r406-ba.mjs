// R406 matched before/after. node r406-ba.mjs <dir> cold|hover   (round 1 = discarded warm-up; A/A = A2-A1; effect = B-mean(A1,A2) per round)
import { ci, pct, load, gaps, markT, amb } from './r406-analyze.mjs';
const [dir, kind] = process.argv.slice(2);
const rs = load(dir).filter(r => +/-r(\d)-/.exec(r.tag)[1] > 1), arm = r => /-(A1|A2|B)$/.exec(r.tag)[1], rd = r => +/-r(\d)-/.exec(r.tag)[1];
const metric = {
  tdu_n: r => r.p.tdu.length, tdu_ms: r => r.p.tdu.reduce((a, x) => a + x.ms, 0), usable_ms: r => r.p.tUsable, long50: r => r.p.lt.filter(x => x.d > 50).length, long100: r => r.p.lt.filter(x => x.d > 100).length, ltmax: r => Math.max(0, ...r.p.lt.map(x => x.d)),
  buildAndLink_ms: r => (r.p.calls.buildAndLink ?? []).reduce((a, c) => a + c[1], 0),
  post_p95: r => { const g = gaps(r.p.raf.filter(t => t >= r.p.tUsable && t < r.p.tUsable + 5000)); return pct(g, 0.95); }, post_p99: r => { const g = gaps(r.p.raf.filter(t => t >= r.p.tUsable && t < r.p.tUsable + 5000)); return pct(g, 0.99); }, post_max: r => { const g = gaps(r.p.raf.filter(t => t >= r.p.tUsable && t < r.p.tUsable + 5000)); return Math.max(...g); },
};
if (kind === 'hover') { const hw = r => { const a = markT(r, 'hover'), b = markT(r, 'hover-end'); return { lt: r.p.lt.filter(x => x.s >= a && x.s < b), g: gaps(r.p.raf.filter(t => t >= a && t < b)) }; };
  for (const k of ['tdu_n', 'tdu_ms', 'usable_ms', 'buildAndLink_ms', 'long50', 'long100', 'ltmax', 'post_p95', 'post_p99', 'post_max']) delete metric[k];
  Object.assign(metric, { hitTest0_calls: r => (r.p.calls.hitTest0 ?? []).filter(c => c[2] === 'hover').length, hitTest0_sum_ms: r => (r.p.calls.hitTest0 ?? []).filter(c => c[2] === 'hover').reduce((a, c) => a + c[1], 0), handleAt_sum_ms: r => (r.p.calls.handleAt ?? []).filter(c => c[2] === 'hover').reduce((a, c) => a + c[1], 0), handleAt_med_ms: r => pct((r.p.calls.handleAt ?? []).filter(c => c[2] === 'hover').map(c => c[1]), 0.5), standAt_sum_ms: r => (r.p.calls.standAt ?? []).filter(c => c[2] === 'hover').reduce((a, c) => a + c[1], 0),
    direct_handleAt_med: r => pct(r.res.direct.handle.slice(20), 0.5), direct_handleAt_p95: r => pct(r.res.direct.handle.slice(20), 0.95), direct_handleAt_mean: r => { const a = r.res.direct.handle.slice(20); return a.reduce((x, y) => x + y, 0) / a.length; },
    hover_long50: r => hw(r).lt.filter(x => x.d > 50).length, hover_p95: r => pct(hw(r).g, 0.95), hover_p99: r => pct(hw(r).g, 0.99), hover_max: r => Math.max(...hw(r).g) }); }
for (const [k, f] of Object.entries(metric)) {
  const by = {}; for (const r of rs) (by[rd(r)] ??= {})[arm(r)] = f(r);
  const R = Object.values(by).filter(x => x.A1 != null && x.A2 != null && x.B != null && [x.A1, x.A2, x.B].every(Number.isFinite));
  const aa = R.map(x => x.A2 - x.A1), eff = R.map(x => x.B - (x.A1 + x.A2) / 2), A = R.map(x => (x.A1 + x.A2) / 2), B = R.map(x => x.B);
  const f1 = a => JSON.stringify(ci(a));
  console.log(`${k}: A mean ${ci(A).mean} B mean ${ci(B).mean} | effect B-A ${f1(eff)} | A/A ${f1(aa)} | rounds ${R.length}`);
}
console.log('ambient before/during CPU% per run:', rs.map(r => `${arm(r)}${rd(r)}:${amb(r)}`).join(' '));
