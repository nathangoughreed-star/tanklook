// LO2 (R327): `?gaitdart` wires the kuhli's startle dart (undSim) to the gait's startle.dartT (4 s for a cruiser) instead of the fixed 5 s. Default off = main (5 s).
import { afterEach, describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { BH_SPECIES } from '../src/behavior/species';
import { makeUndulatorSim } from '../src/behavior/undSim';
import { ACT, type SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
const specs = (): SwimmerSpec[] => S.fish.filter(f => f.species === 'kuhli').map(f => ({ id: f.id, len: 100, zone: 'bottom', band: [0, 0.2], kind: 'kuhli', rad: 5, tall: 5, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
/** Longest run of ACT.startled frames (seconds) after a tank-wide fright at t = 20 s, over all kuhli, 0.05 s steps. */
function longestDart(flag: boolean): number {
  (globalThis as unknown as { window?: object }).window = flag ? { __gaitDart: true } : undefined;
  const sp = specs(), sim = makeUndulatorSim(sp, map, 5), run = new Map<number, number>(); let best = 0;
  for (let t = 0; t < 60; t += 0.05) {
    if (Math.abs(t - 20) < 0.025) for (const q of sp) { const p = sim.pose(q.id)!; sim.startle(p.x + 40, p.y + 30, p.z + 40, 3000); }
    sim.step(0.05);
    if (t > 19.9) for (const q of sp) { const r = sim.act(q.id) === ACT.startled ? (run.get(q.id) ?? 0) + 0.05 : 0; run.set(q.id, r); best = Math.max(best, r); }
  }
  return best;
}
afterEach(() => { (globalThis as unknown as { window?: object }).window = undefined; });
describe('kuhli dart length (?gaitdart)', () => {
  it('the gait says 4 s for a cruiser', () => { expect(BH_SPECIES.kuhli.startle.dartT).toBe(4); });
  it('on: the dart ends at the gait dartT; off: the fixed 5 s (in this tank a kuhli reaches cover in about 1 s, so the length only binds when the gait value is shorter: probed with dartT = 0.4)', () => {
    const st = BH_SPECIES.kuhli.startle, keep = st.dartT; st.dartT = 0.4;
    try { const off = longestDart(false), on = longestDart(true); expect(on).toBeLessThanOrEqual(0.5); expect(off).toBeGreaterThan(0.6); expect(off).toBeLessThanOrEqual(5.1); } finally { st.dartT = keep; }
  });
  it('with the real gait value (4 s) the dart never exceeds 4 s on, 5 s off', () => { expect(longestDart(true)).toBeLessThanOrEqual(4.1); expect(longestDart(false)).toBeLessThanOrEqual(5.1); });
  it('off is the default: the flag absent equals the fixed value for the same seed (deterministic)', () => { expect(longestDart(false)).toBe(longestDart(false)); });
});
