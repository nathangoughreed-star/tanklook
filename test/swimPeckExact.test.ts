// GZ1 (R220 b): a pecking fish's snout tip touches the REAL rock, not the swim field's fatter shape.
// The test field's rock is a box 14 mm fatter on every side than the real one (as the live field's bounding boxes are); `hard` answers for the real box.
import { describe, expect, it } from 'vitest';
import { HABIT } from '../src/scene/fishBehavior';
import { makeSwimSim } from './quietSim';
import { boxTank, type Obs } from './swimFieldDouble';
import { ACT } from '../src/scene/swimTypes';
import type { SwimmerSpec, V3 } from '../src/scene/swimTypes';

const L = 900, D = 450, TOP = 400, GROUND = 30, FAT = 14;
const REAL = { min: [300, 0, -300] as V3, max: [480, 200, -180] as V3 };
const fatObs: Obs[] = [{ kind: 'box', min: [REAL.min[0] - FAT, 0, REAL.min[2] - FAT], max: [REAL.max[0] + FAT, REAL.max[1] + FAT, REAL.max[2] + FAT] }];
const hard = (x: number, y: number, z: number, out: V3) => { // distance to the real box + outward normal (box sd)
  const cx = Math.max(REAL.min[0], Math.min(x, REAL.max[0])), cy = Math.max(REAL.min[1], Math.min(y, REAL.max[1])), cz = Math.max(REAL.min[2], Math.min(z, REAL.max[2]));
  const dx = x - cx, dy = y - cy, dz = z - cz, d = Math.hypot(dx, dy, dz);
  if (d > 0) { if (d < 47) { out[0] = dx / d; out[1] = dy / d; out[2] = dz / d; } return d; }
  const f: [number, number, number, number][] = [[x - REAL.min[0], -1, 0, 0], [REAL.max[0] - x, 1, 0, 0], [y - REAL.min[1], 0, -1, 0], [REAL.max[1] - y, 0, 1, 0], [z - REAL.min[2], 0, 0, -1], [REAL.max[2] - z, 0, 0, 1]];
  let b = f[0]; for (const q of f) if (q[0] < b[0]) b = q; out[0] = b[1]; out[1] = b[2]; out[2] = b[3]; return -b[0];
};
const sd = (x: number, y: number, z: number) => hard(x, y, z, [0, 0, 0]);

function gaps(withHard: boolean): number[] {
  const field = boxTank(L, D, TOP, GROUND, fatObs);
  if (withHard) field.hard = hard;
  const habit = { ...HABIT.auratus, leash: 2.5, hold: [...HABIT.auratus.hold] as [number, number] };
  const fish: SwimmerSpec[] = [{ id: 1, len: 90, zone: 'water', band: [0.1, 0.5], habit, home: { x: 390, y: 120, z: -240, yaw: 0, pitch: 0, roll: 0 } }];
  const sim = makeSwimSim(fish, field, 7), out: number[] = [], dt = 1 / 30;
  let was = false, t = 0, last = -1, held = false; const trail: V3[] = [];
  for (let s = 0; s < 2400 / dt; s++) {
    sim.step(dt); t += dt;
    const p = sim.pose(1)!, pecking = sim.act(1) === ACT.peck;
    if (was && !pecking && last >= 0) { if (held) out.push(last); last = -1; } // the gap at the end of each peck episode (the bites at the surface come last)
    if (pecking && t > 20) {
      const yw = p.yaw * Math.PI / 180, pt = p.pitch * Math.PI / 180, L2 = 90 * 0.5; // heading from yaw (nose +x, heading (cos p cos y, sin p, -cos p sin y))
      const tip: V3 = [p.x + Math.cos(pt) * Math.cos(yw) * L2, p.y + Math.sin(pt) * L2, p.z - Math.cos(pt) * Math.sin(yw) * L2];
      const g = sd(tip[0], tip[1], tip[2]); last = last < 0 ? g : Math.min(last, g);
    }
    trail.push([p.x, p.y, p.z]); if (trail.length > 16) trail.shift(); const q0 = trail[0]; held = trail.length === 16 && Math.hypot(p.x - q0[0], p.y - q0[1], p.z - q0[2]) < 4; // still for the last half second = it was biting at the surface
    was = pecking;
  }
  return out;
}

describe('swimPeckExact', () => {
  it('snout tip on the real rock while pecking (a few mm), where the field-only peck stood about 25 mm off', () => {
    const a = gaps(true).sort((x, y) => x - y), b = gaps(false).sort((x, y) => x - y);
    expect(a.length).toBeGreaterThan(8);
    const med = (v: number[]) => v[Math.floor(v.length / 2)];
    expect(med(a)).toBeLessThan(4); // mm: a 2 % L mouth gap (1.8 mm) and a little bob
    expect(a[0]).toBeGreaterThan(-8); // never far inside it
    if (b.length) expect(med(a)).toBeLessThan(med(b));
  });
});

describe('swimPeckExact: a bottom dweller grazes a piece standing on the bed', () => {
  it('pecks the real wood/rock with its snout tip on it', () => {
    const field = boxTank(L, D, TOP, GROUND, fatObs); field.hard = hard;
    field.anchors = [{ kind: 'wood', variant: 'branch', x: 390, z: -240, y0: GROUND, y1: 200, r: 130 }];
    const habit = { ...HABIT.bichir, peck: 6, hold: [...HABIT.bichir.hold] as [number, number] }; // a floor dweller with a peck habit (the catfish R220 turned out to be the bristlenose pleco, which is not a roam fish)
    const fish: SwimmerSpec[] = [{ id: 1, len: 110, zone: 'bottom', band: [0, 0.05], habit, home: { x: 390, y: GROUND + 14, z: -330, yaw: 0, pitch: 0, roll: 0 } }];
    const sim = makeSwimSim(fish, field, 3), dt = 1 / 30, out: number[] = [];
    let was = false, last = -1, held = false; const trail: V3[] = [];
    for (let s = 0; s < 3000 / dt; s++) {
      sim.step(dt);
      const p = sim.pose(1)!, pecking = sim.act(1) === ACT.peck;
      if (was && !pecking && last >= 0) { if (held) out.push(last); last = -1; }
      if (pecking) {
        const yw = p.yaw * Math.PI / 180, pt = p.pitch * Math.PI / 180, h = 55;
        const g = sd(p.x + Math.cos(pt) * Math.cos(yw) * h, p.y + Math.sin(pt) * h, p.z - Math.cos(pt) * Math.sin(yw) * h); last = last < 0 ? g : Math.min(last, g);
      }
      trail.push([p.x, p.y, p.z]); if (trail.length > 16) trail.shift(); held = trail.length === 16 && Math.hypot(p.x - trail[0][0], p.y - trail[0][1], p.z - trail[0][2]) < 4;
      was = pecking;
    }
    console.log('syno pecks', out.length, out.map(v => v.toFixed(0)).join(','));
    expect(out.length).toBeGreaterThan(3);
    out.sort((a, b) => a - b); expect(out[Math.floor(out.length / 2)]).toBeLessThan(15);
  });
});
