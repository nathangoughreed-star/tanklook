// R326 BV1 cost guard: the sim-step-only cost of the mixed sim with 4 panda corys on the new system (`?bhsp=pandacory`) against the old sim alone, bh1 tank (37 fish).
// Measured 2026-12-06 (node, optimized V8, no render): old sim 0.07-0.13 ms median, mixed with 4 corys 0.12-0.14 ms median, mean 0.13-0.18 ms; extra cost of 1 cory over the
// old sim 0.00-0.02 ms. BV1's reserve is 0.6 ms (research/programs/performance.md). The limits here are loose (a loaded PC), they catch an order-of-magnitude regression only.
import { describe, expect, it } from 'vitest';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0];
const specs: SwimmerSpec[] = S.fish.filter(f => f.species !== 'bristlenose').map(f => ({ id: f.id, len: 60, zone: f.species === 'pandacory' ? 'bottom' : 'water', band: [0.1, 0.9], kind: f.species, tall: 12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
const med = (a: number[]) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
function stepMs(gate: (k: string | undefined) => boolean) {
  const map = buildAffordance(S, S.tank), sim = makeMixedSim(specs, map.field, 7, { S, T: S.tank }, gate), T: number[] = [];
  for (let i = 0; i < 400; i++) sim.step(0.05);
  for (let i = 0; i < 1500; i++) { const t0 = performance.now(); sim.step(0.05); T.push(performance.now() - t0); }
  return med(T);
}
describe('behavior sim cost (R326)', () => {
  it('mixed step with 4 corys on is far under the 0.6 ms reserve and not far above the old sim', () => {
    const old = stepMs(() => false), on = stepMs(k => k === 'pandacory');
    expect(on).toBeLessThan(0.3); expect(on - old).toBeLessThan(0.2);
  }, 60000);
});
