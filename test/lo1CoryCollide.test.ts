// LO1 (R327, gates R326 cory go-live): the cory 12 BL/s bursts (BV1 pandacory-on-trace.json `hot`, 15.9 BL/s for 5 frames in a 0.05 s step).
// Root cause: the cory's goal lay across the coconut cave; its look-ahead read hardDist only (positive = air inside the shell), so the snout went THROUGH the 2-3 mm shell;
// past the mid-plane collide() pushed it into the cave and then out through the mouth, 200 mm in 7 frames. Fix in tailSim.ts: the travel step is shortened if the snout or centre would
// enter hard material or a cave (lo1Tune.stepGuard), and one per-frame budget (lo1Tune.collideBLs = 4.9 BL/s) is shared by both collide passes and never lifts a frame above the travel step.
import { afterEach, describe, expect, it } from 'vitest';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { lo1Tune } from '../src/behavior/tailSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const keep = { ...lo1Tune };
afterEach(() => Object.assign(lo1Tune, keep));
function corys(seed: number, secs: number, dt = 0.05) {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => f.species === 'pandacory'), LEN = 45;
  const specs = fish.map(f => ({ id: f.id, len: LEN, zone: 'bottom', band: [0.1, 0.6], kind: 'pandacory', sex: f.sex ?? 'm', tall: LEN * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }); sim.setEvents?.(false);
  const last = new Map<number, { x: number; y: number; z: number }>(); let over9 = 0, over5 = 0, n = 0, max = 0;
  for (let k = 0; k < secs / dt; k++) {
    sim.step(dt);
    for (const s of specs) { const p = sim.pose(s.id)!, q = last.get(s.id); if (q && k * dt > 2) { n++; const v = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) / LEN / dt; if (v > 9) over9++; if (v > 5) over5++; if (v > max) max = v; } last.set(s.id, { x: p.x, y: p.y, z: p.z }); }
  }
  return { over9, over5, n, max: +max.toFixed(1) };
}
describe('cory collide bursts', () => {
  it('before / after in one process: the old behaviour has frames over 9 BL/s, the fix has none (4 corys, 2 seeds x 600 s)', () => {
    Object.assign(lo1Tune, { stepGuard: false, collideBLs: 0 }); const before = [1, 2].map(s => corys(s, 600));
    Object.assign(lo1Tune, { stepGuard: true, collideBLs: 4.9 }); const after = [1, 2].map(s => corys(s, 600));
    console.log('CORYCOLLIDE', JSON.stringify({ before, after }));
    expect(before.reduce((t, r) => t + r.over9, 0)).toBeGreaterThan(0);
    expect(after.reduce((t, r) => t + r.over9, 0)).toBe(0);
  }, 300_000);
});
