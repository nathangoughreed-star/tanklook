import { describe, expect, it } from 'vitest';
import { newBite, sampleBite, biteDur, POSTURE } from '../src/behavior/peckClip';

describe('R247 peck bout', () => {
  const mk = (n: number, len = 110) => { let s = 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: n }, () => newBite(rnd, len)); };
  it('each bite varies: back-off 0.5-1.5 in (capped for a small fish), fast strike, withdrawal 2-3x slower, pause 0.3-2 s', () => {
    const bites = mk(300);
    for (const b of bites) {
      expect(b.back).toBeGreaterThanOrEqual(12.7); expect(b.back).toBeLessThanOrEqual(38.1); expect(Math.abs(b.yaw)).toBeLessThanOrEqual(4);
      expect(b.strike).toBeGreaterThanOrEqual(0.12); expect(b.strike).toBeLessThanOrEqual(0.2);
      expect(b.out / b.strike).toBeGreaterThanOrEqual(2); expect(b.out / b.strike).toBeLessThanOrEqual(3);
      expect(b.pause).toBeGreaterThanOrEqual(0.3); expect(b.pause).toBeLessThanOrEqual(2.2);
    }
    expect(new Set(bites.map(b => Math.round(b.back))).size).toBeGreaterThan(10);
    expect(Math.max(...mk(50, 20).map(b => b.back))).toBeLessThanOrEqual(11);
  });
  it('a bite reaches the surface (lunge 1) at the end of the strike, then backs off more slowly to where it started; posture is head-down, not a tilt cycle', () => {
    const b = mk(1)[0];
    expect(sampleBite(0, b).lunge).toBe(0); expect(sampleBite(b.strike, b).lunge).toBe(1); expect(sampleBite(biteDur(b), b).lunge).toBe(0);
    expect(sampleBite(b.strike * 0.5, b).lunge).toBeGreaterThan(0.4); // fast in
    expect(sampleBite(b.strike + b.hold + b.out * 0.5, b).lunge).toBeGreaterThan(0.4); // and still half way out after the same fraction of a longer time
    expect(sampleBite(b.strike, b).mouth).toBeGreaterThan(0.5);
    expect(POSTURE.dip).toBeGreaterThan(0); expect(POSTURE.pitch).toBeLessThan(0);
  });
});
