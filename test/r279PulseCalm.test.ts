// R279 stage 1b: ?pulsecalm (default OFF). Off = the old hard cut (and no tick hook); on = the drawn body of a cut-short pulse relaxes smoothly while the sim heading hand-over is untouched.
import { describe, it, expect, afterEach } from 'vitest';
import { makePulse, pulseCalmOn } from '../src/behavior/pulseTurn';

const W: any = globalThis; if (!W.window) W.window = globalThis;
afterEach(() => { delete W.__pulseCalm; delete W.__pulseBend; delete W.__pulseCancelLog; });
const drive = (calm: boolean, cutAt: number) => {
  if (calm) W.__pulseCalm = true; else delete W.__pulseCalm;
  const c = makePulse(1), dt = 1 / 60, rows: { curl: number; bend: number; yaw: number; calm: number }[] = [];
  c.start(0, 60, 0, 2);
  for (let k = 0; k < 40; k++) {
    c.tick?.(0, dt);
    if (c.active(0)) { if (k === cutAt) c.cancel(0, 1); else c.step(0, dt); }
    const P: any = { curl: 0, bend: 0, yaw: 0, calm: 1 }; c.pose(0, P); rows.push({ curl: P.curl, bend: P.bend, yaw: P.yaw, calm: P.calm });
  }
  return { c, rows };
};
describe('R279 pulsecalm', () => {
  it('is off by default and adds no tick hook', () => { expect(pulseCalmOn()).toBe(false); expect(makePulse(1).tick).toBeUndefined(); });
  it('flag off: the cut is a one-frame snap of the drawn bend, the yaw offset and the tail-beat fade', () => {
    const { rows } = drive(false, 6), a = rows[5], b = rows[6];
    expect(Math.abs(a.curl)).toBeGreaterThan(0.02); expect(b.curl).toBe(0); expect(b.yaw).toBe(0); expect(b.calm).toBe(1);
  });
  it('flag on: no one-frame jump, monotone relaxation to zero, and the heading side (active) is untouched', () => {
    const { c, rows } = drive(true, 6); expect(pulseCalmOn()).toBe(true);
    expect(c.active(0)).toBe(false);
    const a = rows[5], b = rows[6]; expect(Math.abs(b.curl - a.curl)).toBeLessThan(0.25 * Math.abs(a.curl) + 1e-6);   // no snap
    expect(Math.abs(b.yaw - a.yaw)).toBeLessThan(0.25 * Math.abs(a.yaw) + 1e-6); expect(1 - b.calm).toBeGreaterThan(0.5 * (1 - a.calm) - 1e-6);
    expect(Math.abs(rows[39].curl)).toBeLessThan(1e-3);   // fully relaxed within ~0.55 s
    expect(rows[39].yaw).toBe(0); expect(rows[39].calm).toBe(1);
    for (let k = 8; k < 39; k++) expect(Math.abs(rows[k + 1].curl)).toBeLessThanOrEqual(Math.abs(rows[k].curl) + 1e-9);   // relaxes, never re-grows
  });
  it('a natural pulse (no cut) is identical with the flag on or off', () => {
    const off = drive(false, 999).rows, on = drive(true, 999).rows; expect(on).toEqual(off);
  });
});
