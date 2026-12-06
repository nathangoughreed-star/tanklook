// LO1 / R327 objective 2: `?pivot` travel-coupled turn rate for burst-and-coast fish (default off). Parity when off; fewer spins on the spot when on; obstacle legality and mean speed unchanged.
import { afterEach, describe, expect, it } from 'vitest';
import { PIVOT_FLOOR, pivotWay, pivotOn, setPivot } from '../src/scene/pivotRule';
import { STYLE } from '../src/scene/fishBehavior';
import { makeSwimSim as real } from '../src/scene/swimSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { cast, field } from './swimCast';

afterEach(() => setPivot(null));
const styled = (): SwimmerSpec[] => cast().map(f => (f.group?.key === 'danio' ? { ...f, kind: 'danio', style: STYLE.danio } : f.group?.key === 'tetra' ? { ...f, kind: 'neon', style: STYLE.neon } : f));
function run(fish: SwimmerSpec[], seed: number, secs: number) {
  const sim = real(fish, field, seed); sim.setEvents(false); const dt = 1 / 30;
  let spins = 0, n = 0, minClr = 1e9, sp = 0; const last = fish.map(f => ({ ...sim.pose(f.id)! }));
  for (let s = 0; s < secs / dt; s++) {
    sim.step(dt);
    fish.forEach((f, i) => { const p = sim.pose(f.id)!, l = last[i]; last[i] = { ...p }; if (s < 10 / dt) return; let dy = p.yaw - l.yaw; dy = ((dy + 540) % 360) - 180; const rate = Math.abs(dy) / dt, v = Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z) / dt / f.len; n++; sp += v; if (v < 0.3 && rate > 60) spins++; minClr = Math.min(minClr, field.clearance(p.x, p.y, p.z, undefined, 1e6) / (f.len * 0.12)); });
  }
  return { spinShare: spins / n, minClr, mean: sp / n };
}
describe('pivot rule', () => {
  it('off by default; the way factor rises from the floor to 1 at 0.6 BL/s', () => {
    expect(pivotOn()).toBe(false);
    expect(pivotWay(0, 50)).toBeCloseTo(PIVOT_FLOOR, 9); expect(pivotWay(0.6 * 50, 50)).toBe(1); expect(pivotWay(500, 50)).toBe(1);
    expect(pivotWay(10, 50)).toBeGreaterThan(pivotWay(2, 50));
  });
  it('parity: explicitly off is bit-identical to the default', () => {
    const fish = styled(), a = real(fish, field, 5); a.setEvents(false); setPivot(false); const b = real(fish, field, 5); b.setEvents(false);
    for (let s = 0; s < 900; s++) { a.step(1 / 30); b.step(1 / 30); }
    for (const f of fish) expect(b.pose(f.id)).toEqual(a.pose(f.id));
  });
  it('on: fewer frames spinning on the spot (under 0.3 BL/s, over 60 deg/s); mean speed within 10 %; no obstacle entered', () => {
    const fish = styled().filter(f => f.zone === 'water' && f.group), off = run(fish, 7, 300);
    setPivot(true); const on = run(fish, 7, 300); setPivot(null);
    console.log('PIVOT', JSON.stringify({ off, on }));
    expect(on.spinShare).toBeLessThanOrEqual(off.spinShare);
    expect(Math.abs(on.mean / off.mean - 1)).toBeLessThan(0.1);
    expect(on.minClr).toBeGreaterThanOrEqual(0.99);
  });
});
