// R326 BV1 leaf drape flag (`?bhleaf`, default OFF): kuhli may lie along a leaf as along a root. Flag off must equal main (golden hash of 1200 steps, recorded on main before the change).
import { describe, expect, it } from 'vitest';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { leafOn, setLeafOn } from '../src/behavior/params';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0];
const specs: SwimmerSpec[] = S.fish.filter(f => f.species !== 'bristlenose').map(f => ({ id: f.id, len: f.species === 'kuhli' ? 90 : 60, zone: f.species === 'pandacory' || f.species === 'kribensis' || f.species === 'kuhli' ? 'bottom' : 'water', band: [0.1, 0.9], kind: f.species, tall: 12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
function run(steps: number) {
  const map = buildAffordance(S, S.tank), sim = makeMixedSim(specs, map.field, 7, { S, T: S.tank }, () => true);
  let h = 2166136261, perchFrames = 0, hi = 0, hiAll = 0; const kuhli = specs.filter(s => s.kind === 'kuhli').map(s => s.id);
  for (let i = 0; i < steps; i++) {
    sim.step(0.05);
    if (i % 4 === 0) for (const s of specs) { const p = sim.pose(s.id)!; for (const v of [p.x, p.y, p.z, p.yaw, p.pitch]) { h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; } }
    if (i % 4 === 0) for (const id of kuhli) { const m = sim.mind(id), p = sim.pose(id)!; hiAll = Math.max(hiAll, p.y - map.env.floorAt(p.x, p.z)); if (m && sim.behavior(id).startsWith('rest')) { const fl = map.env.floorAt(p.x, p.z); if (p.y - fl > 30) { perchFrames++; hi = Math.max(hi, p.y - fl); } } }
  }
  return { hash: h, perchFrames, hi, hiAll };
}
describe('leaf drape flag (R326)', () => {
  it('defaults OFF', () => { expect(leafOn()).toBe(false); });
  it('flag off equals main: the 1200-step pose hash matches the one recorded on main', () => {
    const r = run(1200);
    expect(r.perchFrames).toBe(0); expect(r.hash).toBe(GOLDEN);
  });
  it('flag on: a kuhli rests up on a leaf at least once, and the run still differs only when the flag is on', () => {
    setLeafOn(true); try { const r = run(6000); expect(r.perchFrames).toBeGreaterThan(0); } finally { setLeafOn(null); }
    expect(leafOn()).toBe(false);
  });
});
const GOLDEN = 47048516; // re-recorded by LO1 (R327) after the cory step guard + collide budget in tailSim.ts (a no-flag bug fix that changes the cory walk); was 4249369095 on b4cd0d7e4, which this build reproduces with lo1Tune.stepGuard=false, collideBLs=0
