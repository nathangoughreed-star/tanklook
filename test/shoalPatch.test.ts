// @ts-nocheck (uses node:fs; the repo tsconfig has no node types)
// R322 B-35: reversible school patch (scene/shoalPatch.ts), flag opts.shoal default off. Metrics from research/sprint-2026-12-04/L4-fish-behavior.md D2 / D3 on 10 danios:
// sync = share of frames with at least 8 of 10 fish slow (under 0.15 BL/s); pol = length of the mean unit heading (yaw); nn = median nearest-neighbour distance (BL).
// Set R322_OUT=<file.json> to write the raw numbers (research/chatgpt/data/R322/).
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { makeSwimSim } from '../src/scene/swimSim';
import { STYLE } from '../src/scene/fishBehavior';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { field } from './swimCast';

const N = 10, LEN = 50, FPS = 25;
const danios = (): SwimmerSpec[] => Array.from({ length: N }, (_, k) => ({ id: k + 1, len: LEN, zone: 'water', band: [0.3, 0.8], kind: 'danio', style: STYLE.danio, group: { key: 'danio', tight: true }, home: { x: 420 + (k % 5) * 30, y: 220 + Math.floor(k / 5) * 30, z: -200 - (k % 3) * 25, yaw: 0, pitch: 0, roll: 0 } }) as SwimmerSpec);
function measure(seed: number, shoal: boolean, secs: number, events: boolean) {
  const specs = danios(), sim = makeSwimSim(specs, field, seed, shoal ? { shoal: true } : undefined); sim.setEvents(events);
  const prev = specs.map(s => { const p = sim.pose(s.id)!; return [p.x, p.y, p.z]; });
  let frames = 0, sync = 0, none = 0, slowN = 0, polLow = 0, polHigh = 0; const pols: number[] = [], nns: number[] = [];
  for (let f = 0; f < secs * FPS; f++) {
    for (let k = 0; k < 2; k++) sim.step(1 / FPS / 2);
    const ps = specs.map(s => sim.pose(s.id)!);
    if (f < 30 * FPS) { ps.forEach((p, i) => { prev[i] = [p.x, p.y, p.z]; }); continue; } // 30 s warm-up
    let slow = 0, hx = 0, hz = 0;
    ps.forEach((p, i) => { const sp = Math.hypot(p.x - prev[i][0], p.y - prev[i][1], p.z - prev[i][2]) * FPS / LEN; if (sp < 0.15) slow++; prev[i] = [p.x, p.y, p.z]; hx += Math.cos(p.yaw * Math.PI / 180); hz += Math.sin(p.yaw * Math.PI / 180); });
    frames++; slowN += slow; if (slow >= 8) sync++; if (slow === 0) none++;
    const pol = Math.hypot(hx, hz) / N; pols.push(pol); if (pol < 0.5) polLow++; if (pol > 0.9) polHigh++;
    if (f % 25 === 0) for (let i = 0; i < N; i++) { let m = 1e9; for (let j = 0; j < N; j++) if (j !== i) m = Math.min(m, Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y, ps[i].z - ps[j].z)); nns.push(m / LEN); }
  }
  nns.sort((a, b) => a - b); pols.sort((a, b) => a - b);
  return { seed, shoal, events, seconds: secs - 30, frames, syncFrames: sync / frames, noneSlowFrames: none / frames, slowShare: slowN / frames / N, polLow: polLow / frames, polHigh: polHigh / frames, polMedian: pols[pols.length >> 1], nnMedianBL: nns[nns.length >> 1] };
}
const rows: ReturnType<typeof measure>[] = [];
describe('school patch (B-35)', () => {
  it('measures off vs on, 2 seeds, 10 min, 10 danios', () => {
    for (const events of [false, true]) for (const seed of [3, 4]) for (const shoal of [false, true]) rows.push(measure(seed, shoal, 630, events));
    if (process.env.R322_OUT) writeFileSync(process.env.R322_OUT, JSON.stringify({ metric: 'sync = >= 8 of 10 danios under 0.15 BL/s', rows }, null, 1));
    const avg = (shoal: boolean, events: boolean, k: 'syncFrames' | 'slowShare' | 'polLow' | 'polHigh' | 'nnMedianBL') => { const r = rows.filter(q => q.shoal === shoal && q.events === events); return r.reduce((a, q) => a + q[k], 0) / r.length; };
    for (const events of [false, true]) {
      expect(avg(true, events, 'syncFrames')).toBeLessThan(0.08);
      expect(Math.abs(avg(true, events, 'slowShare') - avg(false, events, 'slowShare'))).toBeLessThan(0.05);
      expect(avg(true, events, 'polHigh')).toBeLessThan(0.5);
      expect(avg(true, events, 'polLow')).toBeGreaterThan(0.1);
      expect(avg(true, events, 'nnMedianBL')).toBeGreaterThan(1.0); expect(avg(true, events, 'nnMedianBL')).toBeLessThan(1.6);
    }
  }, 600000);
  it('off is the default and bit-identical: no opts equals shoal false', () => {
    const specs = danios(), a = makeSwimSim(specs, field, 8), b = makeSwimSim(specs, field, 8, { shoal: false });
    for (let s = 0; s < 2000; s++) { a.step(0.04); b.step(0.04); }
    for (const s of specs) expect(b.pose(s.id)).toEqual(a.pose(s.id));
  });
});
