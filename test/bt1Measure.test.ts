// BT1: measures cory body bend while gliding and floor re-seat shuffles on LIVE sim frames (bh1 tank, deterministic seeds). Prints BT1 lines; no assertions beyond sanity.
import { describe, expect, it } from 'vitest';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { writeFileSync } from 'node:fs';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const LEN = 45;
export function measure(seeds: number[], T = 60, dt = 1 / 30) {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => f.species === 'pandacory');
  const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN, zone: 'bottom', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  const by: Record<string, number> = {}; const o = { frames: 0, slow: 0, slowBend: 0, bendFrames: 0, bendAbsSlow: 0, reseat: 0, secs: 0, rev: 0 };
  for (const seed of seeds) {
    const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank });
    const last = new Map<number, number[]>(), vprev = new Map<number, number[]>(), cool = new Map<number, number>();
    for (let t = 0; t < T; t += dt) {
      sim.step(dt);
      for (const f of fish) {
        const p = sim.pose(f.id)!, l = last.get(f.id);
        const b = Math.abs(p.bend ?? 0), c = Math.abs((p as any).curl ?? 0);
        if (l) {
          const vx = (p.x - l[0]) / dt, vz = (p.z - l[2]) / dt, v = Math.hypot(vx, vz) / LEN; // BL/s horizontal
          o.frames++; if (b > 0.05) o.bendFrames++;
          if (v < 1.2) { o.slow++; o.bendAbsSlow += b; if (b > 0.05) o.slowBend++; }
          // re-seat shuffle: a small slow move (0.02..0.6 BL/s) whose direction reverses against the previous one (dot < 0) within the same low-speed stretch
          const vp = vprev.get(f.id);
          if (vp && v > 0.05 && v < 0.8 && Math.hypot(vp[0], vp[1]) / LEN > 0.05 && Math.hypot(vp[0], vp[1]) / LEN < 0.8 && vx * vp[0] + vz * vp[1] < -0.3 * Math.hypot(vx, vz) * Math.hypot(vp[0], vp[1]) && (cool.get(f.id) ?? 0) <= 0) { o.reseat++; by[sim.behavior(f.id)+'/'+sim.act(f.id)]=(by[sim.behavior(f.id)+'/'+sim.act(f.id)]??0)+1; cool.set(f.id, 0.5); }
          cool.set(f.id, (cool.get(f.id) ?? 0) - dt);
          vprev.set(f.id, [vx, vz]);
        }
        last.set(f.id, [p.x, p.y, p.z]);
      }
    }
    o.secs += T * fish.length;
  }
  console.log('BT1by', JSON.stringify(by)); return { slowFrames: o.slow, pctSlowWithBend: +(100 * o.slowBend / Math.max(1, o.slow)).toFixed(2), meanAbsBendSlow: +(o.bendAbsSlow / Math.max(1, o.slow)).toFixed(4), pctAllBend: +(100 * o.bendFrames / o.frames).toFixed(2), reseatPerMinPerFish: +(o.reseat / (o.secs / 60)).toFixed(2), fishMinutes: +(o.secs / 60).toFixed(1) };
}
// BT1_TRACE=<file>: dumps one cory's 90 s trace (t, horizontal speed BL/s, bend, x, z) at 30 Hz for the before / after strip (research/behavior/bt1/strip.py)
function trace(file: string, seed = 11, T = 90, dt = 1 / 30) {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => f.species === 'pandacory');
  const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN, zone: 'bottom', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }), rows: number[][] = []; let l: number[] | null = null;
  for (let t = 0; t < T; t += dt) { sim.step(dt); const p = sim.pose(fish[0].id)!; rows.push([+t.toFixed(3), l ? +(Math.hypot(p.x - l[0], p.z - l[1]) / dt / LEN).toFixed(3) : 0, +(p.bend ?? 0).toFixed(4), +p.x.toFixed(1), +p.z.toFixed(1)]); l = [p.x, p.z]; }
  writeFileSync(file, JSON.stringify(rows));
}
if (process.env.BT1_TRACE) it('trace', () => trace(process.env.BT1_TRACE!));
describe('BT1 cory measure', () => { it('runs', () => { const r = measure([11, 12], 120); console.log('BT1', JSON.stringify(r)); expect(r.slowFrames).toBeGreaterThan(100); }); });
