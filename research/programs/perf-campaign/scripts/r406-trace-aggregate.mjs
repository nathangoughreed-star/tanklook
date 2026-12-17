// R406: sanitized aggregate of a Chrome performance trace (.json.gz). Usage: node --max-old-space-size=6000 r406-trace-aggregate.mjs <trace.json.gz>
// Streams nothing to disk (gunzips in memory). Prints ONLY aggregates: renderer-main RunTask counts, the three largest tasks' sampled
// stacks (function names + script file basenames, no URLs/queries), the dominant self-time function of every >50 ms task, rAF callback gaps.
// It never prints URLs, titles, screenshots or metadata. The trace itself must stay outside the repo.
import fs from 'fs'; import zlib from 'zlib';
const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2])).toString('utf8')), ev = Array.isArray(j) ? j : j.traceEvents;
const t0 = Math.min(...ev.filter(e => e.ts > 0).slice(0, 5000).map(e => e.ts));
const bn = u => { try { return new URL(u).pathname.split('/').pop(); } catch { return (u || '').split('?')[0].split('/').pop(); } };
const mainT = ev.find(e => e.ph === 'M' && e.name === 'thread_name' && e.args.name === 'CrRendererMain'), TID = mainT.tid, PID = mainT.pid;
const prof = new Map(); for (const e of ev) if (e.name === 'Profile' && e.pid === PID && e.tid === TID) prof.set(e.pid + ':' + e.id, e.args.data.startTime);
const nodes = new Map(), S = [], tc = new Map();
for (const e of ev) if (e.name === 'ProfileChunk' && prof.has(e.pid + ':' + e.id)) {
  const k = e.pid + ':' + e.id, cp = e.args.data.cpuProfile; if (!cp) continue; let m = nodes.get(k); if (!m) { m = new Map(); nodes.set(k, m); tc.set(k, 0); }
  for (const n of cp.nodes || []) m.set(n.id, { p: n.parent, f: n.callFrame.functionName || '(anon)', u: bn(n.callFrame.url), l: n.callFrame.lineNumber });
  const s = cp.samples || [], d = e.args.data.timeDeltas || []; for (let i = 0; i < s.length; i++) { tc.set(k, tc.get(k) + d[i]); S.push([k, s[i], prof.get(k) + tc.get(k)]); }
}
const run = ev.filter(e => e.ph === 'X' && e.name === 'RunTask' && e.tid === TID && e.pid === PID);
console.log('RunTask', run.length, '>50', run.filter(e => e.dur > 5e4).length, '>100', run.filter(e => e.dur > 1e5).length, '>500', run.filter(e => e.dur > 5e5).length, '>1s', run.filter(e => e.dur > 1e6).length);
const inWin = (t, f) => { for (const [k, id, ts] of S) if (ts >= t.ts && ts <= t.ts + t.dur) f(nodes.get(k), id); };
for (const t of [...run].sort((a, b) => b.dur - a.dur).slice(0, 3)) {
  const st = new Map(); inWin(t, (m, id) => { const ch = []; let c = m.get(id), g = 0; while (c && g++ < 8) { ch.push(c.f + '@' + c.u); c = m.get(c.p); } const k = ch.join(' < '); st.set(k, (st.get(k) || 0) + 1); });
  console.log('TASK start', ((t.ts - t0) / 1e6).toFixed(2), 's dur', (t.dur / 1e3).toFixed(0), 'ms'); [...st].sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([k, v]) => console.log('  ', v, k));
}
const bucket = new Map();
for (const t of run.filter(e => e.dur > 5e4)) { const loc = new Map(); inWin(t, (m, id) => { const l = m.get(id); if (l.f === '(idle)' || l.f === '(program)') return; const k = l.f + '@' + l.u; loc.set(k, (loc.get(k) || 0) + 1); }); const top = [...loc].sort((a, b) => b[1] - a[1])[0]; const k = top ? top[0] : '(none)', b = bucket.get(k) || [0, 0]; b[0]++; b[1] += t.dur / 1e3; bucket.set(k, b); }
console.log('dominant self function of each >50 ms task'); [...bucket].sort((a, b) => b[1][1] - a[1][1]).forEach(([k, v]) => console.log('  ', v[0], v[1].toFixed(0) + 'ms', k));
const f = ev.filter(e => e.ph === 'X' && e.name === 'FireAnimationFrame' && e.tid === TID).sort((a, b) => a.ts - b.ts), gaps = []; for (let i = 1; i < f.length; i++) gaps.push((f[i].ts - f[i - 1].ts) / 1e3); gaps.sort((a, b) => a - b);
const q = p => gaps[Math.floor(p * (gaps.length - 1))].toFixed(1); console.log('rAF', f.length, 'gap p50', q(.5), 'p95', q(.95), 'p99', q(.99), 'max', gaps.at(-1).toFixed(0), '>50', gaps.filter(x => x > 50).length, '>100', gaps.filter(x => x > 100).length);
