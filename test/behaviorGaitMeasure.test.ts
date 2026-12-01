// @ts-nocheck (uses node:fs; the repo tsconfig has no node types)
// R244: measures how each pilot species moves in the bh1 tank (fraction of time hovering / cruising / bursting, mean speed in body lengths per second,
// frights per minute). Writes research/behavior/s2/gait-measure-<GAIT_LABEL>.json; asserts only that it ran. Run: GAIT_LABEL=before npx vitest run test/behaviorGaitMeasure.test.ts
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { BH_SPECIES } from '../src/behavior/species';
import { GAITS } from '../src/behavior/gait';
import { frightLog } from '../src/behavior/tailSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const LEN: Record<string, number> = { pandacory: 45, peacockgudgeon: 35, kribensis: 80, kuhli: 85, betta: 60, angel: 100 };
describe('gaits', () => {
  it('every species names a gait; the gait supplies what the file leaves out; the file overrides', () => {
    for (const [k, s] of Object.entries(BH_SPECIES)) { expect(['glider', 'cruiser', 'darter', 'hoverer'], k).toContain(s.gait); expect(s.speedBL, k).toBeGreaterThan(0); expect(s.startle.radius, k).toBeGreaterThan(0); }
    expect(BH_SPECIES.angel.speedBL).toBe(GAITS.glider.speedBL); expect(BH_SPECIES.angel.clock.decay).toBe(1.2);
    expect(BH_SPECIES.betta.speedBL).toBe(GAITS.hoverer.speedBL); expect(BH_SPECIES.betta.mind.escape.speed).toBe(GAITS.hoverer.startle.dartSpeed);
    expect(BH_SPECIES.pandacory.speedBL).toBe(4); // written in the file: wins over the darter default (3.5)
    expect(BH_SPECIES.pandacory.mind.escape.speed).toBe(1.6);
  });
});
// GAIT_OLD=1 puts the pre-R244 angel and betta numbers back in place (in memory) so the same run gives the "before" figures and trails.
if (process.env.GAIT_OLD) {
  const a = BH_SPECIES.angel, b = BH_SPECIES.betta;
  for (const k of ['ramp', 'decay', 'pulse']) { delete a.clock[k]; delete b.clock[k]; }
  Object.assign(a, { speedBL: 2.6, turn: [170, 70] }); Object.assign(a.clock, { burst: [0.4, 0.9], glide: [0.8, 2.2], pause: [0.6, 2.5] }); Object.assign(a.startle, { radius: 1, chance: 1, dartT: 5, dartTurn: 1.5 }); a.mind.escape.speed = 3; a.mind.escape.spread = 0.8;
  Object.assign(b, { speedBL: 3.2, turn: [200, 80] }); Object.assign(b.clock, { burst: [0.3, 0.7], glide: [0.6, 1.6], pause: [0.5, 2.2] }); Object.assign(b.startle, { radius: 1, chance: 1, dartT: 5, dartTurn: 1.5 }); b.mind.escape.speed = 2.6; b.mind.escape.spread = 0.5;
}
describe('trails', () => {
  it('records 16 s of angel and betta tracks (side view x, y in mm, 20 Hz) for the strips', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]);
    const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: ['pandacory', 'kuhli'].includes(f.species) ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    const sim = makeMixedSim(specs, map.field, 5, { S, T: S.tank }), tr: Record<string, number[][]> = {};
    for (let t = 0; t < 120; t += 0.05) { sim.step(0.05); if (t < 100) continue; for (const f of fish) if (f.species === 'angel' || f.species === 'betta') { const p = sim.pose(f.id)!; (tr[`${f.species}${f.id}`] ??= []).push([p.x, p.y, p.fan ?? 0, p.yaw]); } }
    writeFileSync(`research/behavior/s2/trail-${process.env.GAIT_OLD ? 'before' : 'after'}.json`, JSON.stringify(tr));
    expect(Object.keys(tr).length).toBeGreaterThan(1);
  });
});
describe('gait measure', () => {
  it('runs', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
    const fish = S.fish.filter(f => LEN[f.species]);
    const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: ['pandacory', 'kuhli'].includes(f.species) ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    const agg: Record<string, { n: number; hover: number; cruise: number; burst: number; sp: number; peak: number; fright: number; fan: number }> = {};
    const SEEDS = [1, 2, 3], T = 300, dt = 0.05;
    for (const seed of SEEDS) {
      const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank });
      const last = new Map<number, { x: number; y: number; z: number; a: number }>();
      for (let t = 0; t < T; t += dt) {
        sim.step(dt);
        for (const f of fish) {
          const p = sim.pose(f.id)!, l = last.get(f.id), a = sim.act(f.id), len = LEN[f.species];
          if (l) {
            const v = Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z) / dt / len, g = (agg[f.species] ??= { n: 0, hover: 0, cruise: 0, burst: 0, sp: 0, peak: 0, fright: 0, fan: 0 });
            g.n++; g.sp += v; g.peak = Math.max(g.peak, v);
            if (v < 0.15) { g.hover++; if ((p.fan ?? 0) > 0.3) g.fan++; } else if (v < 2.0) g.cruise++; else g.burst++;
            if (a === 11 && l.a !== 11) g.fright++;
          }
          last.set(f.id, { x: p.x, y: p.y, z: p.z, a });
        }
      }
    }
    const out: Record<string, unknown> = { _frights: { ...frightLog, note: 'react() calls past the 1.5 s guard over 3 seeds x 300 s with no taps: tap = direct, spread = passed on by a bolting neighbour' } };
    for (const [k, g] of Object.entries(agg)) {
      const nf = fish.filter(f => f.species === k).length, mins = g.n / nf / 20 / 60;
      out[k] = { meanBLs: +(g.sp / g.n).toFixed(2), peakBLs: +g.peak.toFixed(1), hover: +(g.hover / g.n).toFixed(3), cruise: +(g.cruise / g.n).toFixed(3), burst: +(g.burst / g.n).toFixed(3), hoverFanShare: +(g.fan / Math.max(1, g.hover)).toFixed(2), startledPerFishMin: +(g.fright / nf / mins).toFixed(2) };
    }
    writeFileSync(`research/behavior/s2/gait-measure-${process.env.GAIT_LABEL ?? 'x'}.json`, JSON.stringify(out, null, 1));
    console.log(JSON.stringify(out));
    expect(Object.keys(out).length).toBeGreaterThan(3);
  });
});
