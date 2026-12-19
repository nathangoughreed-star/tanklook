// R145 round 2 (2026-12-18): the clingers' surface trip (render/clingGulp.ts) and the ?bhgulp gate on trial GULP rows.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GulpTrips, type GulpPose } from '../src/render/clingGulp';
import { GULP, gulpFor } from '../src/scene/fishBehavior';
import { setGulpOn } from '../src/behavior/params';
import { field, GROUND } from './swimCast';
import { boxTank } from './swimFieldDouble';

const dt = 1 / 30;
afterEach(() => setGulpOn(null));

describe('clinger air gulp (R145 round 2)', () => {
  it('trial rows act only with ?bhgulp; the first-round rows are unchanged', () => {
    expect(GULP.paradisefish.trial).toBe(true);
    setGulpOn(false); expect(gulpFor('paradisefish', false, false)).toBeUndefined();
    setGulpOn(true); expect(gulpFor('paradisefish', false, false)).toEqual({ perHour: 12, dart: false });
    setGulpOn(false); expect(gulpFor('betta', false, false)).toEqual({ perHour: 12, dart: false });
    expect(gulpFor('pleco', true, true)!.perHour).toBeCloseTo(3);
  });

  for (const [name, x, z] of [['open floor', 450, -100], ['near the glass', 40, -60]] as const) it(`a forced trip from the ${name} puts the snout through the surface, stays clear and hands back to the sim pose`, () => {
    const len = 90, g = new GulpTrips(3), q = new THREE.Quaternion();
    const sim = (t: number): GulpPose => ({ x: x + t * 2, y: GROUND + 8, z, qx: q.x, qy: q.y, qz: q.z, qw: q.w }); // the sim creeps 2 mm/s underneath
    expect(g.force(1, sim(0), len, field)).toBe(true);
    expect(g.force(1, sim(0), len, field)).toBe(false);
    let top = -1e9, minC = 1e9, t = 0, last = sim(0);
    while (g.busy(1) && t < 20) { t += dt; const p = sim(t); g.step(1, p, len, 0, field, dt); top = Math.max(top, p.y); if (p.y > GROUND + len * 0.5) minC = Math.min(minC, field.clearance(p.x, p.y, p.z, undefined, 1e6)); last = p; }
    expect(t).toBeLessThan(6); // a trip is a few seconds
    expect(top + 0.5 * len * Math.sin(70 * Math.PI / 180)).toBeGreaterThan(field.waterTop); // snout through the surface
    expect(minC).toBeGreaterThan(len * 0.12); // body kept clear of rock and glass
    const s = sim(t); expect(Math.hypot(last.x - s.x, last.y - s.y, last.z - s.z)).toBeLessThan(1); // back on the sim's pose
    expect(Math.abs(last.qw - 1)).toBeLessThan(1e-3);
  });

  it('a fish nearly as long as the water is deep tilts less but still gets its snout up (15 in pleco in 15 in of water)', () => {
    const open = boxTank(914, 457, 381, 30, []), len = 380, g = new GulpTrips(5), p0 = { x: 450, y: 139, z: -230, qx: 0, qy: 0, qz: 0, qw: 1 }; // the dev page's numbers (gulp1 scene)
    expect(g.force(2, { ...p0 }, len, open)).toBe(true);
    let top = -1e9, t = 0, upFwdY = 0;
    while (g.busy(2) && t < 20) { t += dt; const p = { ...p0 }; g.step(2, p, len, 0, open, dt); if (p.y > top) { top = p.y; upFwdY = new THREE.Vector3(1, 0, 0).applyQuaternion(new THREE.Quaternion(p.qx, p.qy, p.qz, p.qw)).y; } }
    expect(top).toBeGreaterThan(p0.y + len * 0.2); // it does leave the floor
    expect(upFwdY).toBeLessThan(Math.sin(70 * Math.PI / 180) - 0.02); // about 63 degrees here: tilted less than the 70 degree dart
    expect(top + 0.5 * len * upFwdY).toBeGreaterThan(open.waterTop - 1); // snout at the surface
  });

  it('on its own it goes up at about its rate', () => {
    const g = new GulpTrips(9), q = { x: 450, y: GROUND + 8, z: -100, qx: 0, qy: 0, qz: 0, qw: 1 };
    let trips = 0, was = false;
    for (let t = 0; t < 4 * 3600; t += 0.25) { const p = { ...q }; g.step(7, p, 90, 6, field, 0.25); const b = g.busy(7); if (b && !was) trips++; was = b; }
    expect(trips).toBeGreaterThan(14); expect(trips).toBeLessThan(40); // 6 an hour for 4 hours
  });
});
