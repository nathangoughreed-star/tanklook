// R279 stage 1b: what are the visible discontinuities? node scripts/r279-twitch-causes.mjs <seriesDir> <out.json> [labels] [popBL=0.08]
// pop = one-frame (1/60 s) change of the drawn tail-tip lateral offset (static curl/bend + tail beat) larger than popBL body lengths (the ordinary tail beat alone moves at most ~0.015 BL per frame).
// Each pop is attributed: cancel (a pulse cut short within 1 frame), pulsestart (A rises from 0), pulseend (A reaches 0 by itself), calm (tail-beat amplitude jump alone), other.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const [DIR, OUT, LB = 'old,D,Dbend', POP = '0.08'] = process.argv.slice(2), pop = +POP, labels = LB.split(','), files = readdirSync(DIR).filter(f => f.endsWith('.json'));
const KINK = +(process.env.KINK ?? 0.06); const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
const out = {};
for (const label of labels) {
  const R = { fishMin: 0, frames: 0, pops: { cancel: 0, pulsestart: 0, pulseend: 0, calm: 0, other: 0 }, popSizes: [], d1: [], cancelN: 0, pulses: 0, why: {}, cancelAge: [], cancelA: [], cancelPopTip: [], cancelPopB: [], cancelCalm: [], steerAfterCancel: { reversedWithin300ms: 0, n: 0 }, tipDeltaAll: [], perSeedPops: [], perSeedKinks: [], kinks: 0, kinkAll: [], perSeedCancel: [], perSeedFishMin: [] };
  for (const f of files.filter(f => f.startsWith(label + '-s'))) {
    const s = JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')), dt = s.dt, skip = Math.round(5 / dt); let seedPops = 0, seedCancel = 0, seedFm = 0; R.seedKinks = 0;
    for (let j = 0; j < s.fish.length; j++) {
      const F = s.fish[j], n = F.tip.length; seedFm += (n - skip) * dt / 60;
      const cx = new Map(s.cancels.filter(c => c.i === j).map(c => [c.k, c]));
      for (let k = Math.max(skip, 3); k < n - 8; k++) {
        const d = F.tip[k] - F.tip[k - 1], dd = F.tip[k + 1] - 2 * F.tip[k] + F.tip[k - 1]; R.kinkAll.push(Math.abs(dd)); if (Math.abs(dd) >= KINK) { R.kinks++; R.seedKinks++; } R.tipDeltaAll.push(Math.abs(d)); R.frames++;
        if (F.A[k - 1] === 0 && F.A[k] > 0 && label !== 'old') R.pulses++;
        const near = (fn, a = 2) => { for (let m = -a; m <= a; m++) if (fn(k + m)) return true; return false; };
        const isCancel = near(m => cx.has(m) || cx.has(m - 1), 1);
        if (cx.has(k) || cx.has(k - 1)) { /* count each cancel once, at its own frame */ }
        if (Math.abs(d) < pop) continue;
        seedPops++; R.popSizes.push(Math.abs(d));
        let cls;
        if (isCancel) cls = 'cancel'; else if (F.A[k - 1] === 0 && F.A[k] > 0 || near(m => F.A[m] > 0 && F.A[m - 1] === 0, 1)) cls = 'pulsestart'; else if (near(m => F.A[m] === 0 && F.A[m - 1] > 0, 1)) cls = 'pulseend'; else if (Math.abs(F.calm[k] - F.calm[k - 1]) > 0.1) cls = 'calm'; else cls = 'other';
        R.pops[cls]++;
      }
      for (const [k, c] of cx) {
        if (k < skip) continue; seedCancel++; R.cancelN++; R.why[c.why] = (R.why[c.why] ?? 0) + 1; R.cancelAge.push(c.t * 1000); R.cancelA.push(c.A);
        if (c.A > 0.25) { R.visCancel = (R.visCancel ?? 0) + 1; R.cancelPopTip.push(Math.abs(F.tip[k] - F.tip[k - 1])); R.cancelPopB.push(Math.abs(F.B[k] - F.B[k - 1])); R.cancelCalm.push(Math.abs(F.calm[k] - F.calm[k - 1])); }
        // does the yaw rate reverse within 300 ms after the cancel
        const rate = i => { let d = F.yaw[i + 1] - F.yaw[i - 1]; d = ((d + 540) % 360) - 180; return d / (2 * dt); }; const r0 = rate(k - 1); let rev = false; for (let m = 1; m <= 18; m++) { const r = rate(k + m); if (Math.abs(r) > 40 && Math.abs(r0) > 40 && Math.sign(r) !== Math.sign(r0)) { rev = true; break; } } R.steerAfterCancel.n++; if (rev) R.steerAfterCancel.reversedWithin300ms++;
      }
    }
    R.fishMin += seedFm; R.perSeedPops.push(seedPops / seedFm); R.perSeedKinks.push(R.seedKinks / seedFm); R.perSeedCancel.push(seedCancel / seedFm); R.perSeedFishMin.push(seedFm);
  }
  const ms = a => { const m = a.reduce((x, y) => x + y, 0) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); return { mean: +m.toFixed(2), sd: +sd.toFixed(2), ci95: +(2.26 * sd / Math.sqrt(a.length)).toFixed(2) }; };
  out[label] = { seeds: R.perSeedPops.length, fishMin: +R.fishMin.toFixed(0), popsPerFishMin: ms(R.perSeedPops), kinksPerFishMin: ms(R.perSeedKinks), kinkThrBL: KINK, kink2ndDiffBL: { p99: q(R.kinkAll, .99), p999: q(R.kinkAll, .999), max: q(R.kinkAll, 1) }, cancelsPerFishMin: ms(R.perSeedCancel), popClass: Object.fromEntries(Object.entries(R.pops).map(([k, v]) => [k, { n: v, perFishMin: +(v / R.fishMin).toFixed(3), share: R.popSizes.length ? +(v / R.popSizes.length).toFixed(3) : 0 }])), popSizeBL: { p50: q(R.popSizes, .5), p90: q(R.popSizes, .9), max: q(R.popSizes, 1) }, tipDeltaPerFrameBL: { p50: q(R.tipDeltaAll, .5), p99: q(R.tipDeltaAll, .99), p999: q(R.tipDeltaAll, .999), max: q(R.tipDeltaAll, 1) },
    cancel: R.cancelN ? { n: R.cancelN, visibleA_gt_0_25: R.visCancel, visiblePerFishMin: +(R.visCancel / R.fishMin).toFixed(2), tipJumpBL: { p50: q(R.cancelPopTip, .5), p90: q(R.cancelPopTip, .9) }, pulsesStarted: R.pulses, cancelShareOfPulses: +(R.cancelN / Math.max(1, R.pulses)).toFixed(2), whyBits: R.why, ageMs: { p10: q(R.cancelAge, .1), p50: q(R.cancelAge, .5), p90: q(R.cancelAge, .9) }, A: { p10: q(R.cancelA, .1), p50: q(R.cancelA, .5), p90: q(R.cancelA, .9) }, oneFrameBdeg: { p50: q(R.cancelPopB, .5), p90: q(R.cancelPopB, .9) }, oneFrameCalm: { p50: q(R.cancelCalm, .5), p90: q(R.cancelCalm, .9) }, steerReversedWithin300ms: R.steerAfterCancel } : null };
}
writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
