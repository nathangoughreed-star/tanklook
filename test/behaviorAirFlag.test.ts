// R326 RR-BV-1 (gh#6) air-trip timing flag (`?bhair`, default OFF): independent stochastic intervals (refractory + exponential) instead of the steady drive fill.
// Flag off must equal main: the drive/reset sequence is identical (airReset only zeroes the drive), checked here by the steady spacing and the unchanged random stream.
import { describe, expect, it } from 'vitest';
import { Mind } from '../src/behavior/mind';
import { BH_SPECIES } from '../src/behavior/species';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { Colony } from '../src/behavior/mind';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { airOn, airRate, setAirOn } from '../src/behavior/params';

const rng = (s = 1) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** Seconds between successive air trips of one cory over `hours`, driving the mind the way tailSim does (tick every 0.5 s, reset when it needs air). */
function intervals(seed: number, hours: number): number[] {
  const m = new Mind(BH_SPECIES.pandacory.mind, rng(seed), 1); m.p.activity = 0.5; m.d.air = 0;
  const out: number[] = []; let last = 0;
  for (let t = 0; t < hours * 3600; t += 0.5) { m.tick(0.5, 'rest', 0, 0.3); if (m.needsAir) { out.push(t - last); last = t; m.airReset(); } }
  return out;
}
const stats = (v: number[]) => { const mean = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length); return { mean, cv: sd / mean, min: Math.min(...v) }; };

describe('air-trip timing flag (RR-BV-1)', () => {
  it('defaults OFF', () => { expect(airOn()).toBe(false); expect(airRate()).toBeNull(); });
  it('flag off: trips are steady (the old drive fill), spacing almost constant', () => {
    const s = stats(intervals(3, 200).slice(1));
    expect(s.cv).toBeLessThan(0.01);
    expect(s.mean).toBeGreaterThan(600); expect(s.mean).toBeLessThan(900); // about 5 per hour x (0.6 + 0.8 x 0.5) = 5/hr, i.e. 720 s
  });
  it('flag on: independent intervals, same mean, spread like refractory + exponential, never shorter than the refractory', () => {
    const off = stats(intervals(3, 200).slice(1));
    setAirOn(true);
    try {
      const v = intervals(3, 400).slice(1), s = stats(v);
      expect(v.length).toBeGreaterThan(300);
      expect(Math.abs(s.mean / off.mean - 1)).toBeLessThan(0.12);
      expect(s.cv).toBeGreaterThan(0.6); expect(s.cv).toBeLessThan(0.9); // 0.8 x exponential has CV 0.8 (capped tail trims it a little)
      expect(s.min).toBeGreaterThan(0.2 * off.mean * 0.95);
    } finally { setAirOn(null); }
    expect(airOn()).toBe(false);
  });
  it('flag on with a rate: ?bhair=10 doubles the trips, ?bhair=1 cuts them to a fifth', () => {
    const base = intervals(5, 100).length;
    setAirOn(true, 10); let hi: number; try { hi = intervals(5, 100).length; } finally { setAirOn(null); }
    setAirOn(true, 1); let lo: number; try { lo = intervals(5, 100).length; } finally { setAirOn(null); }
    expect(hi / base).toBeGreaterThan(1.7); expect(hi / base).toBeLessThan(2.3);
    expect(lo / base).toBeGreaterThan(0.12); expect(lo / base).toBeLessThan(0.3);
  });
  it('flag on, whole sim: corys still go up for air through the tailSim override path (and the surface trips are not synchronous)', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
    const cs = S.fish.filter(f => f.species === 'pandacory').map(f => ({ id: f.id, len: 50, zone: 'bottom', band: [0.1, 0.5], kind: f.species, sex: f.sex, tall: 6, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    setAirOn(true, 10);
    try {
      const sim = makeBehaviorSim(cs, map, 3, new Colony()); const first = new Map<number, number>(); let up = 0;
      for (let t = 0; t < 1800; t += 0.2) { sim.step(0.2); for (const s of cs) { if (sim.pose(s.id)!.y > map.env.waterTop - 45) { up++; if (!first.has(s.id)) first.set(s.id, t); } } }
      expect(first.size).toBeGreaterThanOrEqual(2); expect(up).toBeGreaterThan(5);
      expect(new Set([...first.values()].map(v => Math.round(v / 20))).size).toBeGreaterThan(1); // first trips do not all fall in the same 20 s
    } finally { setAirOn(null); }
  });
  it('the random stream is untouched with the flag off (airReset draws nothing)', () => {
    let n = 0; const r = rng(9), counting = () => { n++; return r(); };
    const a = new Mind(BH_SPECIES.pandacory.mind, counting, 1), built = n; a.airReset();
    expect(a.d.air).toBe(0); expect(n).toBe(built);
  });
});
