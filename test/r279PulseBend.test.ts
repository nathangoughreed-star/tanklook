// R279 stage 1: the ?pulsebend flag deepens the danio pulse bend, scales it with speed, and is OFF by default (no change to the existing pulse).
import { describe, it, expect } from 'vitest';
import { makePulse, bendSpeedGain } from '../src/behavior/pulseTurn';
const run = (bend: boolean, dphi: number, spd: number) => {
  (globalThis as any).window = { __pulseVar: 'D', __pulseBend: bend };
  const c = makePulse(1), P: any = { curl: 0, bend: 0, yaw: 0, calm: 1 }; c.start(0, dphi, 0, spd, true);
  let pk = 0, endOn = 0; const calm: number[] = [];
  for (let k = 0; k < 300; k++) { c.step(0, 0.002); P.curl = 0; P.bend = 0; P.yaw = 0; P.calm = 1; c.pose(0, P); pk = Math.max(pk, Math.abs(P.curl)); calm.push(P.calm); if (c.active(0)) endOn = k; }
  return { pk, endOn, calm };
};
describe('pulse bend stage 1', () => {
  it('is off by default: same pose as before', () => { const a = run(false, 48, 2), b = run(false, 48, 0.5); expect(a.pk).toBeCloseTo(b.pk, 9); expect(a.pk).toBeCloseTo(0.2656, 3); });
  it('flag on deepens the bend about 45 percent at normal speed', () => { const a = run(false, 48, 2), b = run(true, 48, 2); expect(b.pk / a.pk).toBeGreaterThan(1.4); expect(b.pk / a.pk).toBeLessThan(1.5); });
  it('slow movements bend less, and the tail beat returns more slowly', () => { const f = run(true, 48, 2), s = run(true, 48, 0.3); expect(s.pk).toBeLessThan(f.pk * 0.85); expect(bendSpeedGain(undefined)).toBe(1); expect(bendSpeedGain(0)).toBeCloseTo(0.6); expect(f.endOn).toBeGreaterThan(run(false, 48, 2).endOn); });
});
