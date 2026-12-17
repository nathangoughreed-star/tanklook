// R279 stage 1b: does the drawn body clip a solid more often? Per label: frames (per danio-minute) whose drawn body (5 points, bent as drawn) is inside a solid (clearance < 0), vs the same frame with a straight body, and min clearance.
// node scripts/r279-twitch-clear.mjs <seriesDir> <out.json> [labels]   (series need cl / cl0 from the probe)
import { readFileSync, writeFileSync } from 'node:fs';
const [DIR, OUT, LB = 'old,D,Dcalm,Dbend,Dbendcalm'] = process.argv.slice(2), out = {};
for (const label of LB.split(',')) {
  const per = []; for (let seed = 1; seed <= 10; seed++) { const s = JSON.parse(readFileSync(`${DIR}/${label}-s${seed}.json`)); let fm = 0, neg = 0, neg0 = 0, extra = 0, touch = 0, mn = 1e9; const skip = 300; for (const F of s.fish) { fm += (F.cl.length - skip) / 3600; for (let k = skip; k < F.cl.length; k++) { const c = F.cl[k], c0 = F.cl0[k]; mn = Math.min(mn, c); if (c < 0) neg++; if (c0 < 0) neg0++; if (c < 0 && c0 >= 0) extra++; if (c < 4) touch++; } } per.push({ seed, negPerFm: neg / fm, straightNegPerFm: neg0 / fm, extraPerFm: extra / fm, within4mmPerFm: touch / fm, minMm: mn }); }
  const ms = k => { const v = per.map(r => r[k]), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); return { mean: +m.toFixed(1), sd: +sd.toFixed(1), ci95: +(2.26 * sd / Math.sqrt(v.length)).toFixed(1) }; };
  out[label] = { 'framesInsideSolid_per_fishMin(drawn)': ms('negPerFm'), 'framesInsideSolid_per_fishMin(straight body, same pose)': ms('straightNegPerFm'), 'extra_due_to_bend': ms('extraPerFm'), 'frames_within_4mm_per_fishMin': ms('within4mmPerFm'), minClearanceMm: Math.min(...per.map(r => r.minMm)) };
}
writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
