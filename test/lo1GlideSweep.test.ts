// @ts-nocheck (process env; opt-in sweep)
// LO1: parameter sweep for ?glide (opt-in: LO1_SWEEP=1). Prints mean speed, slowest/fastest in 1 s, share under 0.1 BL/s and BL per kick for (rate factor, tau factor, tau cap) combos, same seed.
import { describe, it } from 'vitest';
import { glideTune, setGlide } from '../src/scene/glideStyle';
import { STYLE } from '../src/scene/fishBehavior';
import { makeSwimSim as real } from '../src/scene/swimSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { cast, field } from './swimCast';

const styled = (): SwimmerSpec[] => cast().map(f => (f.group?.key === 'danio' ? { ...f, kind: 'danio', style: STYLE.danio } : f.group?.key === 'tetra' ? { ...f, kind: 'neon', style: STYLE.neon } : f)).filter(f => f.zone === 'water' && f.group);
function metrics(seed: number) {
  const fish = styled(), sim = real(fish, field, seed); sim.setEvents(false);
  const dt = 1 / 30, last = fish.map(f => ({ ...sim.pose(f.id)! })), sp: number[][] = fish.map(() => []);
  for (let s = 0; s < 300 / dt; s++) { sim.step(dt); fish.forEach((f, i) => { const p = sim.pose(f.id)!; if (s > 10 / dt) sp[i].push(Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z) / dt / f.len); last[i] = { ...p }; }); }
  let tot = 0, n = 0, slow = 0, all = 0, sum = 0, d = 0, k = 0;
  for (const x of sp) {
    for (let i = 0; i + 30 <= x.length; i += 30) { const w = x.slice(i, i + 30), mx = Math.max(...w), mn = Math.min(...w); if (mx > 0.8) { tot += mn / mx; n++; } }
    let acc = 0, was = false; for (const v of x) { all++; sum += v; if (v < 0.1) slow++; const hi = v > 0.8; if (hi && !was && acc > 0) { d += acc; k++; acc = 0; } was = hi; acc += v / 30; }
  }
  return { mean: +(sum / all).toFixed(3), ratio: +(tot / n).toFixed(2), slow: +(slow / all).toFixed(3), blPerKick: +(d / k).toFixed(2) };
}
const avg = (seeds: number[]) => { const m = seeds.map(metrics); const f = (k: string) => +(m.reduce((t, x) => t + x[k], 0) / m.length).toFixed(3); return { mean: f('mean'), ratio: f('ratio'), slow: f('slow'), blPerKick: f('blPerKick') }; };
describe.skipIf(!process.env.LO1_SWEEP)('glide sweep', () => {
  it('prints the table (mean over seeds 7, 11, 13, 17)', () => {
    const seeds = [7, 11, 13, 17, 19, 23];
    setGlide(false); console.log('SWEEP off', JSON.stringify(avg(seeds)));
    setGlide(true);
    for (const [rate, tau, tauMax, gain] of [[0.5, 5, 2, 1.6]] as const) { Object.assign(glideTune, { rate, tau, tauMax, gain }); console.log('SWEEP', rate, tau, tauMax, gain, JSON.stringify(avg(seeds))); }
    setGlide(null);
  }, 1_800_000);
});
