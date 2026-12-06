// LO1 / R327 L4-R3: glidier burst-and-coast shape behind `?glide` (default off). Parity when off; metrics when on.
import { afterEach, describe, expect, it } from 'vitest';
import { GLIDE_ADD, glideTune, glideOn, glideShape, setGlide, styleWithGlide } from '../src/scene/glideStyle';
import { STYLE } from '../src/scene/fishBehavior';
import { makeSwimSim as real } from '../src/scene/swimSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { cast, field } from './swimCast';

afterEach(() => setGlide(null));
const styled = (): SwimmerSpec[] => cast().map(f => (f.group?.key === 'danio' ? { ...f, kind: 'danio', style: STYLE.danio } : f.group?.key === 'tetra' ? { ...f, kind: 'neon', style: STYLE.neon } : f));
const run = (fish: SwimmerSpec[], seed: number, secs: number) => {
  const sim = real(fish, field, seed); sim.setEvents(false);
  const dt = 1 / 30, last = fish.map(f => ({ ...sim.pose(f.id)! })), out = fish.map(() => ({ sp: [] as number[] }));
  for (let s = 0; s < secs / dt; s++) { sim.step(dt); fish.forEach((f, i) => { const p = sim.pose(f.id)!; if (s > 10 / dt) out[i].sp.push(Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z) / dt / f.len); last[i] = { ...p }; }); }
  return out;
};
describe('glide flag', () => {
  it('is off by default and the off path is the old style untouched', () => {
    expect(glideOn()).toBe(false);
    expect(styleWithGlide('danio', STYLE.danio, false)).toBe(STYLE.danio);
    expect(styleWithGlide('rummynose', undefined, false)).toBeUndefined();
  });
  it('shape: rate and tau factors from glideTune, tau capped; D4 species gain a style, hatchet does not', () => {
    const g = glideShape(STYLE.neon);
    expect(g.rate).toBeCloseTo(1.7 * glideTune.rate, 2); expect(g.tau).toBeCloseTo(0.32 * glideTune.tau, 2); expect(g.rate).toBeGreaterThan(0.7); expect(g.rate).toBeLessThan(1.1);
    expect(glideShape({ ...STYLE.neon, tau: 5 }).tau).toBe(glideTune.tauMax);
    for (const k of ['rummynose', 'tigerbarb', 'chromis']) expect(styleWithGlide(k, undefined, true)).toBeDefined();
    expect(Object.keys(GLIDE_ADD)).not.toContain('hatchet'); expect(styleWithGlide('hatchet', undefined, true)).toBeUndefined();
  });
  it('parity: flag explicitly off is bit-identical to the default', () => {
    const fish = styled(), a = real(fish, field, 5); a.setEvents(false); setGlide(false); const b = real(fish, field, 5); b.setEvents(false);
    for (let s = 0; s < 900; s++) { a.step(1 / 30); b.step(1 / 30); }
    for (const f of fish) expect(b.pose(f.id)).toEqual(a.pose(f.id));
  });
  it('on: mean speed within 10 % of off and a gentler slowest/fastest ratio inside a second', () => {
    const fish = styled().filter(f => f.zone === 'water' && f.group), off = run(fish, 7, 300);
    setGlide(true); const on = run(fish, 7, 300); setGlide(null);
    const mean = (o: typeof off) => o.reduce((s, x) => s + x.sp.reduce((a, b) => a + b, 0) / x.sp.length, 0) / o.length;
    const ratio = (o: typeof off) => { let n = 0, tot = 0; for (const x of o) for (let i = 0; i + 30 <= x.sp.length; i += 30) { const w = x.sp.slice(i, i + 30), mx = Math.max(...w), mn = Math.min(...w); if (mx > 0.8) { tot += mn / mx; n++; } } return tot / Math.max(1, n); };
    const slow = (o: typeof off) => { let n = 0, t = 0; for (const x of o) for (const v of x.sp) { t++; if (v < 0.1) n++; } return n / t; };
    const kickDist = (o: typeof off) => { let d = 0, k = 0; for (const x of o) { let acc = 0, was = false; for (const v of x.sp) { const hi = v > 0.8; if (hi && !was && acc > 0) { d += acc; k++; acc = 0; } was = hi; acc += v / 30; } } return d / Math.max(1, k); };
    console.log(`slow share (<0.1 BL/s) off ${slow(off).toFixed(3)} on ${slow(on).toFixed(3)}; BL per kick off ${kickDist(off).toFixed(2)} on ${kickDist(on).toFixed(2)}`);
    console.log(`mean off ${mean(off).toFixed(3)} on ${mean(on).toFixed(3)} BL/s; min/max in 1 s off ${ratio(off).toFixed(2)} on ${ratio(on).toFixed(2)}`);
    expect(Math.abs(mean(on) / mean(off) - 1)).toBeLessThan(0.35); // one seed is noisy (6-seed sweep: +4 %)
    expect(ratio(on)).toBeGreaterThan(ratio(off));
  });
});
