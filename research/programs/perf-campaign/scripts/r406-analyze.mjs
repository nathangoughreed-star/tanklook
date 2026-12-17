// R406 analysis (aggregates only). node r406-analyze.mjs <t2|t1|t3|ba> <dir> [dirB]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const [kind, dir] = process.argv.slice(2);
const T = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131];
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sd = a => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)) : NaN; };
const ci = a => { const n = a.length, m = mean(a), h = n > 1 ? (T[Math.min(n - 1, 15)] ?? 2.0) * sd(a) / Math.sqrt(n) : NaN; return { n, mean: +m.toFixed(2), lo: +(m - h).toFixed(2), hi: +(m + h).toFixed(2), half: +h.toFixed(2) }; };
const pct = (a, f) => { const x = [...a].filter(Number.isFinite).sort((p, r) => p - r); return x.length ? x[Math.min(x.length - 1, Math.floor(f * x.length))] : NaN; };
const load = d => readdirSync(d).filter(f => f.endsWith('.json')).map(f => ({ f, ...JSON.parse(readFileSync(join(d, f), 'utf8')) }));
const markT = (r, name) => r.p.marks.find(m => m[0] === name)?.[1];
const win = (r, a, b) => ({ lt: r.p.lt.filter(x => x.s >= a && x.s < b), raf: r.p.raf.filter(t => t >= a && t < b) });
const gaps = raf => raf.slice(1).map((t, i) => t - raf[i]);
const amb = r => `${r.ambient?.before?.cpuMean ?? '?'}/${r.ambient?.during?.cpuMean ?? '?'}`;
export { ci, pct, load, mean, gaps, win, markT, amb };

if (kind === 't2') {
  const rs = load(dir).filter(r => r.job === 'cold'); const by = {};
  for (const r of rs) { const n = r.fishArg; (by[n] ??= []).push(r); }
  const xs = [], ys = [];
  for (const n of Object.keys(by).map(Number).sort((a, b) => a - b)) {
    const R = by[n], cnt = R.map(r => r.p.tdu.length), ms = R.map(r => r.p.tdu.reduce((a, x) => a + x.ms, 0)), usable = R.map(r => r.p.tUsable), bl = R.map(r => (r.p.calls.buildAndLink ?? []).reduce((a, x) => a + x[1], 0)), dr = R.map(r => r.sceneInfo.drifters), lt = R.map(r => r.p.lt.filter(x => x.d > 50).length);
    for (const r of R) { xs.push(r.sceneInfo.drifters); ys.push(r.p.tdu.reduce((a, x) => a + x.ms, 0)); }
    console.log(`fish ${n}: drifters ${dr.join(',')} | toDataURL count ${cnt.join(',')} | ms ${JSON.stringify(ci(ms))} | buildAndLink ms ${JSON.stringify(ci(bl))} | usable ms ${JSON.stringify(ci(usable))} | long>50 ${lt.join(',')} | amb ${R.map(amb).join(' ')}`);
  }
  const mx = mean(xs), my = mean(ys), b = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  console.log(`slope ${b.toFixed(2)} ms per swimming fish (least squares, ${xs.length} runs), intercept ${(my - b * mx).toFixed(1)}`);
}
if (kind === 't1') {
  const rs = load(dir).filter(r => r.job === 'hover'); const by = {};
  for (const r of rs) (by[r.scene + (r.fishArg != null ? '-' + r.fishArg : '')] ??= []).push(r);
  for (const [sc, R] of Object.entries(by)) {
    const stat = k => R.map(r => pct(r.res.direct[k].slice(20), 0.5)), st95 = k => R.map(r => pct(r.res.direct[k].slice(20), 0.95));
    const mv = R.map(r => { const a = (r.p.calls.hitTest0 ?? []).filter(c => c[2] === 'hover').map(c => c[1]); const b = (r.p.calls.handleAt ?? []).filter(c => c[2] === 'hover').map(c => c[1]); return [a.length, pct(a, 0.5), pct(b, 0.5), mean(b) * b.length]; });
    const hw = R.map(r => { const [a, b2] = [markT(r, 'hover'), markT(r, 'hover-end')]; const w = win(r, a, b2); const g = gaps(w.raf); return { lt50: w.lt.filter(x => x.d > 50).length, ltMax: Math.max(0, ...w.lt.map(x => x.d)), p95: pct(g, 0.95), p99: pct(g, 0.99), max: Math.max(...g), s: (b2 - a) / 1000 }; });
    console.log(`${sc} (n=${R.length}) scene ${JSON.stringify(R[0].sceneInfo)} meshes/tris ${JSON.stringify(R[0].res.sizes)}`);
    console.log(`  direct median ms: hitTest0 ${JSON.stringify(ci(stat('hit')))} handleAt ${JSON.stringify(ci(stat('handle')))} standAt ${JSON.stringify(ci(stat('stand')))}; p95 hitTest0 ${JSON.stringify(ci(st95('hit')))}`);
    console.log(`  real moves: hitTest0 calls/run ${mv.map(m => m[0]).join(',')} median ${mv.map(m => m[1]?.toFixed(1)).join(',')} | handleAt median ${mv.map(m => m[2]?.toFixed(1)).join(',')} | handleAt total ms/run ${mv.map(m => m[3].toFixed(0)).join(',')}`);
    console.log(`  hover window (${hw[0].s.toFixed(1)} s): long>50 ${hw.map(h => h.lt50).join(',')} maxLT ${hw.map(h => h.ltMax.toFixed(0)).join(',')} frame p95 ${hw.map(h => h.p95?.toFixed(1)).join(',')} p99 ${hw.map(h => h.p99?.toFixed(1)).join(',')} max ${hw.map(h => h.max.toFixed(0)).join(',')} | amb ${R.map(amb).join(' ')}`);
  }
}
if (kind === 't3') {
  const rs = load(dir).filter(r => r.job === 'edit'); const names = rs[0].res.per.map(e => e.name);
  for (const nm of names) {
    const row = rs.map(r => { const m0 = markT(r, 'e:' + nm), m1 = r.p.marks.find(m => m[1] > m0 && m[0] === 'quiet')?.[1] ?? m0 + 3500, last = r.res.per.find(e => e.name === nm).lastBuild;
      const gl = r.p.glSlow.filter(x => x.t >= m0 && x.t < m1), link = gl.reduce((a, x) => a + x.ms, 0), maxGl = Math.max(0, ...gl.map(x => x.ms));
      const lt = r.p.lt.filter(x => x.s >= m0 - 50 && x.s < m1), roam = (r.p.calls.roam ?? []).filter(c => c[0] >= m0 && c[0] < m1), bl = (r.p.calls.buildAndLink ?? []).filter(c => c[0] >= m0 && c[0] < m1);
      const w = gaps(r.p.raf.filter(t => t >= m0 && t < m1));
      return { last: last.join('/'), linkMs: link, maxGl, glN: gl.length, lt50: lt.filter(x => x.d > 50).length, ltMax: Math.max(0, ...lt.map(x => x.d)), roamMax: Math.max(0, ...roam.map(c => c[1])), buildMs: bl.reduce((a, c) => a + c[1], 0), frameMax: Math.max(0, ...w), tdu: r.p.tdu.filter(x => x.t >= m0 && x.t < m1).length }; });
    console.log(`${nm}: lastBuild ${row.map(x => x.last).join(' | ')} | slow(>5ms) GL ms ${row.map(x => x.linkMs.toFixed(0)).join(',')} max ${row.map(x => x.maxGl.toFixed(0)).join(',')} n ${row.map(x => x.glN).join(',')} | buildAndLink ms ${row.map(x => x.buildMs.toFixed(0)).join(',')} | long>50 ${row.map(x => x.lt50).join(',')} maxLT ${row.map(x => x.ltMax.toFixed(0)).join(',')} | roam.update max ${row.map(x => x.roamMax.toFixed(0)).join(',')} | frame max ${row.map(x => x.frameMax.toFixed(0)).join(',')} | toDataURL ${row.map(x => x.tdu).join(',')}`);
  }
  const roamAll = rs.map(r => { const c = (r.p.calls.roam ?? []).filter(c => c[2] === 'quiet' || c[2] === 'settled').map(c => c[1]); return [pct(c, 0.5), pct(c, 0.99)]; });
  console.log('roam.update steady (quiet/settled) median/p99 ms per run', JSON.stringify(roamAll.map(a => a.map(x => +x.toFixed(2)))), 'worldKey 1000 calls ms', rs.map(r => r.res.worldKey.ms1000.toFixed(0)).join(','), 'chars', rs[0].res.worldKey.chars | 0, 'amb', rs.map(amb).join(' '));
}
