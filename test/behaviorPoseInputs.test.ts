// R254: the behavior side of the renderer pose inputs: pose.thrust, pose.headWhip(+Hz), pose.dorsalFold.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { makeUndulatorSim } from '../src/behavior/undSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
const mk = (species: string, len: number, zone: 'bottom' | 'water'): SwimmerSpec[] => S.fish.filter(f => f.species === species).map(f => ({ id: f.id, len, zone, band: [0.1, 0.5], kind: species, rad: len * 0.1, tall: len * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));

describe('R254 tail swimmers: thrust and dorsalFold', () => {
  const specs = [...mk('kribensis', 90, 'water'), ...mk('angel', 110, 'water')];
  it('fields present and in 0..1; thrust ~0 when not swimming, ~1 on a dart; fold high after the startle, low in a display', () => {
    const sim = makeBehaviorSim(specs, map, 4);
    let bad = 0, absent = 0, set = 0, restThr = 0, restN = 0, maxThr = 0, maxFold = 0, dispFold = 0, dispN = 0;
    const dt = 0.05;
    for (let t = 0; t < 240; t += dt) {
      sim.step(dt);
      for (const s of specs) {
        const p = sim.pose(s.id)!;
        if (!(p.thrust! >= 0 && p.thrust! <= 1 && (p.dorsalFold === undefined || (p.dorsalFold >= 0 && p.dorsalFold <= 1)))) bad++; if (p.dorsalFold === undefined) absent++; else set++;
        if (sim.act(s.id) !== 0 && (p.und ?? 0) < 0.01) { restThr += p.thrust!; restN++; }
        if ((p.disp ?? 0) > 0 && (p.flare ?? 0) > 0.5) { dispFold += p.dorsalFold ?? 0; dispN++; }
      }
    }
    expect(bad).toBe(0); expect(absent).toBeGreaterThan(set); /* calm: the species default */ expect(restN).toBeGreaterThan(100); expect(restThr / restN).toBeLessThan(0.05);
    if (dispN) expect(dispFold / dispN).toBeLessThan(0.15);
    for (let k = 0; k < 6; k++) {
      const q = sim.pose(specs[0].id)!; sim.startle(q.x + 20, q.y, q.z + 20, 4000);
      for (let t = 0; t < 1.2; t += dt) { sim.step(dt); for (const s of specs) { const p = sim.pose(s.id)!; maxThr = Math.max(maxThr, p.thrust!); maxFold = Math.max(maxFold, p.dorsalFold ?? 0); } }
      for (let t = 0; t < 20; t += dt) sim.step(dt);
    }
    expect(maxThr).toBeGreaterThan(0.9); expect(maxFold).toBeGreaterThan(0.8);
  });
  it('a gliding angelfish: thrust stays low and the dorsal erect while it swims calmly', () => {
    const as = mk('angel', 110, 'water'), sim = makeBehaviorSim(as, map, 9); let n = 0, thr = 0, fold = 0, absent = 0;
    for (let t = 0; t < 200; t += 0.05) { sim.step(0.05); if (t < 5) continue; for (const s of as) { const p = sim.pose(s.id)!; if (sim.act(s.id) === 0) { n++; thr += p.thrust!; fold += p.dorsalFold ?? 0; if (p.dorsalFold === undefined) absent++; } } }
    expect(n).toBeGreaterThan(50); expect(thr / n).toBeLessThan(0.4); expect(fold / n).toBeLessThan(0.15); expect(absent / n).toBeGreaterThan(0.9);
  });
});

describe('R254 kuhli: headWhip and dorsalFold', () => {
  const specs = mk('kuhli', 100, 'bottom');
  it('headWhip is nonzero only while sifting (no body offset / bend); thrust 0 then; folded', () => {
    const sim = makeUndulatorSim(specs, map, 5); let whipN = 0, bad = 0, offBody = 0, foldSift = 0, foldN = 0, nonSift = 0;
    for (let t = 0; t < 600; t += 0.1) {
      sim.step(0.1);
      for (const s of specs) {
        const p = sim.pose(s.id)!, w = p.headWhip ?? 0;
        if (!(p.thrust! >= 0 && p.thrust! <= 1 && (p.dorsalFold === undefined || (p.dorsalFold >= 0 && p.dorsalFold <= 1)) && w >= 0 && p.headWhipHz! > 0)) bad++;
        if (w > 0.05) { whipN++; if (Math.abs(p.bend ?? 0) > 1e-9) offBody++; if (p.thrust! > 0.01) bad++; foldN++; foldSift += p.dorsalFold ?? 0; } else if (w === 0) nonSift++;
      }
    }
    expect(bad).toBe(0); expect(whipN).toBeGreaterThan(100); expect(offBody).toBe(0); expect(nonSift).toBeGreaterThan(50); expect(foldSift / foldN).toBeGreaterThan(0.9);
  });
  it('an escape bury reads thrust 1 and no whip', () => {
    const sim = makeUndulatorSim(specs, map, 31); let maxT = 0, whipDuring = 0;
    for (let t = 0; t < 120; t += 0.1) {
      if (Math.abs(t - 20) < 0.05) { const q = sim.pose(specs[0].id)!; sim.startle(q.x + 50, q.y + 30, q.z + 60, 3000); }
      sim.step(0.1);
      const p = sim.pose(specs[0].id)!; if (t > 20) { maxT = Math.max(maxT, p.thrust!); if (p.thrust! > 0.99) whipDuring = Math.max(whipDuring, p.headWhip ?? 0); }
    }
    expect(maxT).toBe(1); expect(whipDuring).toBe(0);
  });
});
