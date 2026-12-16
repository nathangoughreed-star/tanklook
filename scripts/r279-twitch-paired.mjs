// R279 stage 1b: PAIRED before/after at every cut-short pulse. The sim state (x, z, heading) is bit-identical with and without ?pulsecalm, so the same cancel events occur at the same frames:
// compare the DRAWN discontinuity at that frame. node scripts/r279-twitch-paired.mjs <seriesDir> <out.json> <baseLabel=D> <newLabel=Dcalm> [minA=0.25]
import { readFileSync, writeFileSync } from 'node:fs';
const [DIR, OUT, BL = 'D', NL = 'Dcalm', MINA = '0.25'] = process.argv.slice(2), minA = +MINA, q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(3) : null; };
const angd = (a, b) => { let d = a - b; d = ((d + 540) % 360) - 180; return Math.abs(d); };
const M = { base: { tip: [], dtip: [], dB: [], dyaw: [], dcalm: [] }, neu: { tip: [], dtip: [], dB: [], dyaw: [], dcalm: [] } }; let fm = 0, maxStepB = 0, maxStepN = 0; const allB = [], allN = [];
for (let seed = 1; seed <= 10; seed++) {
  const A = JSON.parse(readFileSync(`${DIR}/${BL}-s${seed}.json`)), B = JSON.parse(readFileSync(`${DIR}/${NL}-s${seed}.json`)); fm += A.fish.length * (A.fish[0].tip.length / 60 - 5) / 60;
  for (const c of A.cancels) { if (c.A <= minA || c.k < 400 || c.k > A.fish[0].tip.length - 40) continue; for (const [nm, X] of [['base', A.fish[c.i]], ['neu', B.fish[c.i]]]) { const k = c.k, m = M[nm]; m.tip.push(Math.abs(X.tip[k] - X.tip[k - 1])); m.dtip.push(Math.abs((X.tip[k] - X.tip[k - 1]) - (X.tip[k - 1] - X.tip[k - 2]))); m.dB.push(Math.abs(X.B[k] - X.B[k - 1])); m.dyaw.push(angd(X.yaw[k], X.yaw[k - 1]) - 0); m.dcalm.push(Math.abs(X.calm[k] - X.calm[k - 1])); } }
  for (const [X, arr] of [[A, allB], [B, allN]]) for (const F of X.fish) for (let k = 400; k < F.tip.length; k++) arr.push(Math.abs(F.tip[k] - F.tip[k - 1]));
}
const sm = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { n: v.length, p50: q(v, .5), p90: q(v, .9), max: q(v, 1) }]));
// settle time: frames after the cancel until drawn |B| < 5 deg (calm) -- not available for base (immediate)
const res = { events: M.base.tip.length, fishMinutes: +fm.toFixed(0), minA, base: sm(M.base), calm: sm(M.neu), allFrameTipStepBL: { base: { p99: q(allB, .99), p999: q(allB, .999), max: q(allB, 1) }, calm: { p99: q(allN, .99), p999: q(allN, .999), max: q(allN, 1) } } };
writeFileSync(OUT, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
