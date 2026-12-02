// @ts-nocheck (uses node:fs; the repo tsconfig has no node types)
// R255: presented swim speed per pilot species in the bh1 tank: histogram of BL/s in bins, hover vs cruise share, and the max being reached only in startles.
// Default 300 s (bounds); SPEED_T=1200 SPEED_LABEL=after writes research/behavior/s2/speed-measure-<label>.json; SPEED_OLD=1 puts the pre-R255 model back in memory for the "before" run.
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { BH_SPECIES } from '../src/behavior/species';
import { sizeK } from '../src/behavior/speed';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const LEN: Record<string, number> = { pandacory: 45, peacockgudgeon: 35, kribensis: 80, kuhli: 85, betta: 60, angel: 100 };
const EDGES = [0.1, 0.3, 0.7, 1.5, 3], NAMES = ['<0.1', '0.1-0.3', '0.3-0.7', '0.7-1.5', '1.5-3', '>3'];
if (process.env.SPEED_OLD) for (const s of Object.values(BH_SPECIES)) s.speed.legacy = true;
describe('speed model', () => {
  it('size factor falls with length and the species carry hover < cruise < travel < max', () => {
    expect(sizeK(100)).toBeLessThan(sizeK(45));
    for (const [k, s] of Object.entries(BH_SPECIES)) if (!s.speed.legacy && s.body !== 'crawl') { expect(s.speed.hover, k).toBeLessThan(s.speed.cruise); expect(s.speed.cruise, k).toBeLessThan(s.speed.travel); expect(s.speed.travel, k).toBeLessThan(s.speed.max * 1.01); }
    expect(BH_SPECIES.pandacory.speed.legacy).toBe(true);
  });
  it('measures', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]);
    const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: ['pandacory', 'kuhli'].includes(f.species) ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    const T = +(process.env.SPEED_T ?? 300), dt = 0.05, sim = makeMixedSim(specs, map.field, 1, { S, T: S.tank });
    const g: Record<string, { n: number; hist: number[]; nsN: number; nsHist: number[]; stN: number; stMax: number; nsMax: number; hover: number; peakNon: number }> = {};
    const last = new Map<number, { x: number; y: number; z: number }>();
    for (let t = 0; t < T; t += dt) {
      if (t > 0 && Math.abs(t % 150) < dt) { const f = fish.find(q => q.species === 'angel')!, p = sim.pose(f.id)!; sim.startle(p.x, p.y, p.z, 380); }
      sim.step(dt);
      for (const f of fish) {
        const p = sim.pose(f.id)!, l = last.get(f.id), len = LEN[f.species]; last.set(f.id, { x: p.x, y: p.y, z: p.z });
        if (!l) continue;
        const v = Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z) / dt / len, st = sim.act(f.id) === 11, bin = EDGES.filter(e => v >= e).length;
        const q = (g[f.species] ??= { n: 0, hist: [0, 0, 0, 0, 0, 0], nsN: 0, nsHist: [0, 0, 0, 0, 0, 0], stN: 0, stMax: 0, nsMax: 0, hover: 0, peakNon: 0 });
        q.n++; q.hist[bin]++; if (v < 0.1) q.hover++;
        if (st) { q.stN++; q.stMax = Math.max(q.stMax, v); } else { q.nsN++; q.nsHist[bin]++; q.nsMax = Math.max(q.nsMax, v); }
      }
    }
    const out: Record<string, unknown> = { _bins: NAMES, _T: T };
    for (const [k, q] of Object.entries(g)) out[k] = { frames: q.n, histPct: q.hist.map(c => +(100 * c / q.n).toFixed(1)), nonStartleHistPct: q.nsHist.map(c => +(100 * c / Math.max(1, q.nsN)).toFixed(1)), hoverPct: +(100 * q.hover / q.n).toFixed(1), startleFramesPct: +(100 * q.stN / q.n).toFixed(1), startleMaxBLs: +q.stMax.toFixed(2), nonStartleMaxBLs: +q.nsMax.toFixed(2) };
    if (process.env.SPEED_LABEL) writeFileSync(`research/behavior/s2/speed-measure-${process.env.SPEED_LABEL}.json`, JSON.stringify(out, null, 1));
    console.log(JSON.stringify(out));
    if (!process.env.SPEED_OLD) {
      for (const [k, q] of Object.entries(g)) expect(q.hover, k).toBeGreaterThan(0);
      for (const k of ['angel', 'kribensis']) { const q = g[k]; expect(q.nsHist[4] + q.nsHist[5], k).toBeLessThan(0.02 * q.nsN); }
    }
  }, 600000);
});
