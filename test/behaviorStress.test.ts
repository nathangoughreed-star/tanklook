// R326 BV1 L4-R7 stocking-verdict flag (`?stress`, default OFF). Flag off must equal main (the same golden pose hash as behaviorLeafFlag.test.ts); on, a forced high stress level shows as more hiding.
import { describe, expect, it } from 'vitest';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { stressOn, setStressOn, setStressLevel } from '../src/behavior/params';
import { stressOf, stressNow, STRESS_FROM, STRESS_FULL } from '../src/behavior/stress';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0];
const specs: SwimmerSpec[] = S.fish.filter(f => f.species !== 'bristlenose').map(f => ({ id: f.id, len: f.species === 'kuhli' ? 90 : 60, zone: f.species === 'pandacory' || f.species === 'kribensis' || f.species === 'kuhli' ? 'bottom' : 'water', band: [0.1, 0.9], kind: f.species, tall: 12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
function run(steps: number) {
  const map = buildAffordance(S, S.tank), sim = makeMixedSim(specs, map.field, 7, { S, T: S.tank }, () => true);
  let h = 2166136261, hides = 0, follows = 0;
  for (let i = 0; i < steps; i++) {
    sim.step(0.05);
    if (i % 4 === 0) for (const s of specs) { const p = sim.pose(s.id)!; for (const v of [p.x, p.y, p.z, p.yaw, p.pitch]) { h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; } }
    if (i % 10 === 0) for (const s of specs) { const b = sim.behavior(s.id); if (b.startsWith('hide')) hides++; else if (b.startsWith('follow')) follows++; }
  }
  return { hash: h, hides, follows };
}
describe('stocking verdict in behavior (R326 L4-R7)', () => {
  it('defaults OFF and stress level 0', () => { expect(stressOn()).toBe(false); run(1); expect(stressNow()).toBe(0); });
  it('level maps the verdict fullness: 0 at the ideal limit, 1 at 150 %, clamped, unknown = 1', () => {
    expect(stressOf(50)).toBe(0); expect(stressOf(STRESS_FROM)).toBe(0); expect(stressOf((STRESS_FROM + STRESS_FULL) / 2)).toBeCloseTo(0.5, 6); expect(stressOf(400)).toBe(1); expect(stressOf(Infinity)).toBe(1);
  });
  it('flag off equals main: the 1200-step pose hash matches the golden recorded on main', () => { expect(run(1200).hash).toBe(GOLDEN); });
  it('a forced level set while the flag is OFF is ignored (the sims read level 0)', () => {
    setStressLevel(1); try { run(1); expect(stressNow()).toBe(0); } finally { setStressLevel(null); }
  });
  it('flag on, forced level 1: the run differs and more fish are hiding or following than at level 0', () => {
    const a = run(3000);
    setStressOn(true); setStressLevel(1);
    try { const b = run(3000); expect(b.hash).not.toBe(a.hash); expect(b.hides + b.follows).toBeGreaterThan(a.hides + a.follows); expect(stressNow()).toBe(1); }
    finally { setStressOn(null); setStressLevel(null); }
  });
});
const GOLDEN = 47048516; // same golden as behaviorLeafFlag.test.ts (flag off); re-recorded by LO1 (R327) after the cory step guard in tailSim.ts, was 4249369095
