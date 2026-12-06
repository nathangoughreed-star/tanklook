// LO1 for BV1 (BV1-needs-from-LO1.md, second need): `?stress` shrinks a school's preferred neighbour spacing by up to 25 % x stressNow() (estimated), in the old school sim (swimSim separation radius)
// and in the tailSim follow spot. Flag off (stress 0) is bit-identical; stress 1 gives a measurably tighter school.
import { afterEach, describe, expect, it } from 'vitest';
import { setStress } from '../src/behavior/stress';
import { STYLE } from '../src/scene/fishBehavior';
import { makeSwimSim as real } from '../src/scene/swimSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { cast, field } from './swimCast';

afterEach(() => setStress(0));
const styled = (): SwimmerSpec[] => cast().map(f => (f.group?.key === 'danio' ? { ...f, kind: 'danio', style: STYLE.danio } : f.group?.key === 'tetra' ? { ...f, kind: 'neon', style: STYLE.neon } : f)).filter(f => f.zone === 'water' && f.group);
function nearest(k: number, seed: number, secs: number) {
  setStress(k); const fish = styled(), sim = real(fish, field, seed); sim.setEvents(false); const dt = 1 / 30; let sum = 0, n = 0;
  for (let s = 0; s < secs / dt; s++) {
    sim.step(dt); if (s < 20 / dt || s % 3) continue;
    for (const f of fish) { let best = 1e9; for (const g of fish) { if (g === f || g.group?.key !== f.group?.key) continue; const a = sim.pose(f.id)!, b = sim.pose(g.id)!; best = Math.min(best, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)); } if (best < 1e8) { sum += best / f.len; n++; } }
  }
  return { mean: sum / n, hash: fish.map(f => { const p = sim.pose(f.id)!; return [p.x, p.y, p.z].map(v => Math.round(v * 1000)).join(','); }).join('|') };
}
describe('?stress school spacing', () => {
  it('stress 0 is bit-identical to the default, and stress 1 is a tighter school (nearest same-kind neighbour, body lengths, 3 seeds x 120 s)', () => {
    const base = [3, 7, 11].map(s => nearest(0, s, 120)), again = [3, 7, 11].map(s => nearest(0, s, 120)), tight = [3, 7, 11].map(s => nearest(1, s, 120));
    const m = (r: { mean: number }[]) => r.reduce((t, x) => t + x.mean, 0) / r.length;
    console.log('STRESSSPACING', JSON.stringify({ k0: +m(base).toFixed(3), k1: +m(tight).toFixed(3), ratio: +(m(tight) / m(base)).toFixed(3) }));
    expect(again.map(x => x.hash)).toEqual(base.map(x => x.hash));
    expect(m(tight)).toBeLessThan(m(base));
  }, 300_000);
});
