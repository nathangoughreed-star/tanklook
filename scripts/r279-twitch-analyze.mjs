// R279 stage 1b: classify twitch episodes in the series written by test/r279TwitchProbe.test.ts.
// node scripts/r279-twitch-analyze.mjs <seriesDir> <out.json> [labels=old,D,Dbend] [bendThrDeg=15] [gapS=0.3]
// Per fish: bend segments (|B| >= thr, same sign), bend REVERSALS (opposite-sign segments whose gap is <= gapS), classified by driver:
//   counterflick = both segments in ONE pulse event (the tail's own overshoot back); pulsepulse = two different pulse events (repeated opposite-sign pulses);
//   cancelled = either neighbouring pulse was cut short (obstacle hand-over); slewpulse = a pulse segment next to a non-pulse segment; other = neither is a pulse (the old rigid slew's bend).
// Also: steering reversals (yaw-rate sign flips, |rate| >= 40 deg/s, gap <= gapS) split by whether a pulse frame is involved, pulse cancels (A drops from > 0.25 to 0 in one frame) with the bend/calm pop,
// opposite-sign pulse gaps, and the plain tail-beat flip rate.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const [DIR, OUT, LB = 'old,D,Dbend', THR = '15', GAP = '0.3'] = process.argv.slice(2); const thr = +THR, gapS = +GAP;
const labels = LB.split(','), files = readdirSync(DIR).filter(f => f.endsWith('.json'));
const sgn = x => (x > 0 ? 1 : x < 0 ? -1 : 0);
function segs(vals, thr, minGapFrames = 2) {   // runs of same-sign |v| >= thr (a short dip below thr inside a run is bridged)
  const out = []; let cur = null, below = 0;
  for (let k = 0; k < vals.length; k++) {
    const v = vals[k], s = Math.abs(v) >= thr ? sgn(v) : 0;
    if (s !== 0 && cur && cur.sg === s) { cur.end = k; cur.pk = Math.abs(v) > Math.abs(cur.pkv) ? k : cur.pk; cur.pkv = Math.abs(v) > Math.abs(cur.pkv) ? v : cur.pkv; below = 0; }
    else if (s !== 0) { if (cur) out.push(cur); cur = { sg: s, start: k, end: k, pk: k, pkv: v }; below = 0; }
    else if (cur) { below++; if (below > minGapFrames) { out.push(cur); cur = null; below = 0; } }
  }
  if (cur) out.push(cur); return out;
}
function analyzeFish(F, dt, cks = new Set()) {
  const n = F.B.length, A = F.A, B = F.B, rec = { bendSeg: 0, bendRev: [], steerRev: [], cancels: [], pulses: [], oppPulseGaps: [], tailFlips: 0, frames: n };
  // pulse events: rising edges of A
  const evId = new Int32Array(n).fill(-1); let id = -1, pulseEnds = [];
  for (let k = 0; k < n; k++) { if (A[k] > 0 && (k === 0 || A[k - 1] === 0)) { id++; rec.pulses.push({ id, t0: k, sg: 0, end: k, cancelled: false }); } if (A[k] > 0) { evId[k] = id; rec.pulses[id].end = k; } }
  for (const p of rec.pulses) { let m = 0, mv = 0; for (let k = p.t0; k <= p.end; k++) if (Math.abs(B[k]) > m) { m = Math.abs(B[k]); mv = B[k]; } p.sg = sgn(mv); p.peak = m; const e = p.end; if (e + 1 < n && A[e] > 0.25) { p.cancelled = true; rec.cancels.push({ t: e * dt, A: A[e], dB: Math.abs(B[e + 1] - B[e]), dCalm: Math.abs(F.calm[e + 1] - F.calm[e]) }); } }
  for (let i = 1; i < rec.pulses.length; i++) { const a = rec.pulses[i - 1], b = rec.pulses[i]; if (a.sg !== 0 && b.sg !== 0 && a.sg !== b.sg) rec.oppPulseGaps.push((b.t0 - a.t0) * dt); }
  const S = segs(B, thr); rec.bendSeg = S.length;
  for (let i = 1; i < S.length; i++) {
    const a = S[i - 1], b = S[i]; if (a.sg === b.sg) continue; const gap = (b.start - a.end) * dt, pk = (b.pk - a.pk) * dt; if (gap > gapS) continue;
    const ea = evId[a.pk], eb = evId[b.pk], pa = ea >= 0, pb = eb >= 0; let cls;
    if (pa && pb && ea === eb) cls = 'counterflick';
    else if ((pa && rec.pulses[ea].cancelled) || (pb && rec.pulses[eb].cancelled)) cls = 'cancelled';
    else if (pa && pb) cls = 'pulsepulse';
    else if (pa || pb) cls = 'slewpulse'; else cls = 'other';
    rec.bendRev.push({ t: a.end * dt, gap, pk, cls, magA: Math.abs(a.pkv), magB: Math.abs(b.pkv) });
  }
  // steering reversals from the smoothed yaw rate
  const yr = new Float64Array(n); for (let k = 2; k < n - 2; k++) { let d = F.yaw[k + 2] - F.yaw[k - 2]; d = ((d + 540) % 360) - 180; yr[k] = d / (4 * dt); }
  const Y = segs(Array.from(yr), 40, 2);
  for (let i = 1; i < Y.length; i++) { const a = Y[i - 1], b = Y[i]; if (a.sg === b.sg) continue; const gap = (b.start - a.end) * dt; if (gap > gapS) continue; let pul = false, cad = false; for (let k = a.start; k <= b.end; k++) if (A[k] > 0) { pul = true; break; } for (let k = a.start - 6; k <= b.end + 6; k++) if (cks.has(k)) { cad = true; break; } rec.steerRev.push({ t: a.end * dt, gap, pulse: pul, cancelAdj: cad, rateA: Math.abs(a.pkv), rateB: Math.abs(b.pkv) }); }
  // tail beat flips (the beat alone)
  for (let k = 1; k < n; k++) if (F.tail[k - 1] * F.tail[k] < 0) rec.tailFlips++;
  return rec;
}
const out = { params: { thrDeg: thr, gapS }, byLabel: {} };
for (const label of labels) {
  const per = []; for (const f of files.filter(f => f.startsWith(label + '-s'))) {
    const s = JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')), dt = s.dt, skip = Math.round(5 / dt);
    const sl = a => a.slice(skip), nf = s.fish.length; const R = { seed: s.seed, fishMin: nf * (s.fish[0].B.length - skip) * dt / 60, cls: {}, steer: { pulse: 0, nonpulse: 0 }, bendSeg: 0, cancels: [], pulses: 0, opp: [], tailFlips: 0, secs: 0, bendRevRaw: [], steerRaw: 0 };
    for (const F of s.fish) { const G = {}; for (const k of Object.keys(F)) G[k] = sl(F[k]); const cks = new Set(s.cancels.filter(c => c.i === s.fish.indexOf(F) && c.A > 0.25).map(c => c.k - skip)); const r = analyzeFish(G, dt, cks); R.bendSeg += r.bendSeg; for (const e of r.bendRev) { R.cls[e.cls] = (R.cls[e.cls] ?? 0) + 1; R.bendRevRaw.push(e); } for (const e of r.steerRev) { R.steer[e.pulse ? 'pulse' : 'nonpulse']++; if (e.cancelAdj) R.steerCancelAdj = (R.steerCancelAdj ?? 0) + 1; } R.cancels.push(...r.cancels); R.pulses += r.pulses.length; R.opp.push(...r.oppPulseGaps); R.tailFlips += r.tailFlips; R.secs += G.B.length * dt; }
    R.bendRevTotal = Object.values(R.cls).reduce((a, b) => a + b, 0); R.nCancel = R.cancels.length;
    R.cancelPopBdeg = R.cancels.length ? R.cancels.reduce((a, c) => a + c.dB, 0) / R.cancels.length : 0; R.cancelPopCalm = R.cancels.length ? R.cancels.reduce((a, c) => a + c.dCalm, 0) / R.cancels.length : 0;
    R.oppLe300 = R.opp.filter(g => g <= 0.3).length; R.oppLe500 = R.opp.filter(g => g <= 0.5).length; R.nopp = R.opp.length;
    R.perFishMin = { steerCancelAdj: (R.steerCancelAdj ?? 0) / R.fishMin, bendRev: R.bendRevTotal / R.fishMin, steerRev: (R.steer.pulse + R.steer.nonpulse) / R.fishMin, cancel: R.nCancel / R.fishMin, pulses: R.pulses / R.fishMin, tailFlipsPerFishS: R.tailFlips / (R.fishMin * 60), bendSeg: R.bendSeg / R.fishMin };
    for (const c of ['counterflick', 'pulsepulse', 'cancelled', 'slewpulse', 'other']) R.perFishMin['rev_' + c] = (R.cls[c] ?? 0) / R.fishMin;
    delete R.cancels; delete R.opp; per.push(R);
  }
  const stat = key => { const v = per.map(r => r.perFishMin[key]); const m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1)), tt = { 1: 12.7, 2: 4.3, 3: 3.18, 4: 2.78, 5: 2.57, 6: 2.45, 7: 2.36, 8: 2.31, 9: 2.26 }[v.length - 1] ?? 2.1; return { mean: +m.toFixed(2), sd: +sd.toFixed(2), ci95: +(tt * sd / Math.sqrt(v.length)).toFixed(2) }; };
  const keys = Object.keys(per[0].perFishMin); out.byLabel[label] = { seeds: per.map(r => r.seed), perFishMin: Object.fromEntries(keys.map(k => [k, stat(k)])), perSeed: per.map(r => ({ seed: r.seed, fishMin: +r.fishMin.toFixed(1), ...r.perFishMin, nopp: r.nopp, oppLe300: r.oppLe300, oppLe500: r.oppLe500, cancelPopBdeg: +r.cancelPopBdeg.toFixed(1), cancelPopCalm: +r.cancelPopCalm.toFixed(2), steerPulse: r.steer.pulse, steerNon: r.steer.nonpulse })) };
  const allRev = per.flatMap(r => r.bendRevRaw); out.byLabel[label].revGapMedianMs = allRev.length ? Math.round(1000 * allRev.map(e => e.gap).sort((a, b) => a - b)[allRev.length >> 1]) : null;
  out.byLabel[label].revPeakMedianDeg = allRev.length ? Math.round(allRev.map(e => Math.min(e.magA, e.magB)).sort((a, b) => a - b)[allRev.length >> 1]) : null;
}
writeFileSync(OUT, JSON.stringify(out, null, 1));
for (const [l, v] of Object.entries(out.byLabel)) { console.log(l, 'seeds', v.seeds.length); for (const k of ['pulses', 'bendSeg', 'bendRev', 'rev_counterflick', 'rev_pulsepulse', 'rev_cancelled', 'rev_slewpulse', 'rev_other', 'steerRev', 'cancel', 'tailFlipsPerFishS']) console.log('  ', k.padEnd(18), JSON.stringify(v.perFishMin[k])); }
