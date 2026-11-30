// R208 BH-A1: the authored clips (src/behavior/clip.ts): well-formed keys, the exit starts where the entry ended, and the kuhli never goes tail-first.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { BURY, UNBURY, sampleKeys, playClip, type Clip, type Keys } from '../src/behavior/clip';
import { makeUndulatorSim } from '../src/behavior/undSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const chans = (c: Clip) => [c.y, c.pitch, c.und, c.mouth].filter((k): k is Keys => !!k);
describe('clips', () => {
  it('have keys that run 0 to 1 in order, smooth between them', () => {
    for (const c of [BURY, UNBURY]) for (const k of chans(c)) {
      expect(k[0][0]).toBe(0); expect(k[k.length - 1][0]).toBeLessThanOrEqual(1);
      for (let i = 1; i < k.length; i++) expect(k[i][0]).toBeGreaterThan(k[i - 1][0]);
    }
    expect(sampleKeys([[0, 0], [1, 10]], 0.5)).toBeCloseTo(5, 5); expect(sampleKeys([[0, 3], [0.5, 4]], 2)).toBe(4);
  });
  it('exit starts in the pose the entry ended in (no pop), and ends on the bed', () => {
    expect(sampleKeys(UNBURY.y!, 0)).toBeCloseTo(sampleKeys(BURY.y!, 1), 3); expect(sampleKeys(UNBURY.pitch!, 0)).toBeCloseTo(sampleKeys(BURY.pitch!, 1), 3);
    expect(sampleKeys(UNBURY.und!, 0)).toBeCloseTo(sampleKeys(BURY.und!, 1), 3); expect(sampleKeys(UNBURY.pitch!, 1)).toBe(0); expect(sampleKeys(UNBURY.y!, 1)).toBeGreaterThan(0);
  });
  it('the shared player drives only the channels a clip lists, for any body', () => {
    const body = { x: 0, y: 50, z: 0, yaw: 0, pitch: 7, roll: 3, und: 0.2, fan: 0.4 }, C: Clip = { dur: 1, pitch: [[0, -30]], fan: [[0, 1]], fwd: 0.5, fwdU: [0, 1] };
    let u = 0; for (let i = 0; i < 40; i++) u = playClip(body, 0.05, C, u, 0, 100);
    expect(u).toBe(1); expect(body.pitch).toBeCloseTo(-30, 0); expect(body.fan).toBeGreaterThan(0.95);
    expect(body.roll).toBe(3); expect(body.und).toBe(0.2); expect(body.y).toBe(50);             // not listed: left to the sim
    expect(body.x).toBeCloseTo(50, 0);                                                          // 0.5 body lengths of 100 mm, forward along +x
  });
  it('the sunk fish only ever moves head first', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
    const specs: SwimmerSpec[] = S.fish.filter(f => f.species === 'kuhli').map(f => ({ id: f.id, len: 100, zone: 'bottom', band: [0, 0.2], kind: 'kuhli', rad: 5, tall: 5, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    const sim = makeUndulatorSim(specs, map, 31), prev = new Map<number, { x: number; z: number }>(); let sunk = 0, back = 0;
    for (let t = 0; t < 900; t += 0.1) {
      sim.step(0.1);
      for (const s of specs) {
        const p = sim.pose(s.id)!, q = prev.get(s.id); prev.set(s.id, { x: p.x, z: p.z });
        if (!q || (p.dig ?? 0) <= 0.5) continue; sunk++;
        const along = (p.x - q.x) * Math.cos(p.yaw * Math.PI / 180) - (p.z - q.z) * Math.sin(p.yaw * Math.PI / 180);
        if (along < -3) back++; // a push from a neighbour or a rock may nudge it a few mm; swimming tail-first is far more per step
      }
    }
    expect(sunk).toBeGreaterThan(30); expect(back).toBe(0);
  });
  it('burying is a rare quirk: about once every 2-3 minutes per fish', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
    const specs: SwimmerSpec[] = S.fish.filter(f => f.species === 'kuhli').map(f => ({ id: f.id, len: 100, zone: 'bottom', band: [0, 0.2], kind: 'kuhli', rad: 5, tall: 5, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    const sim = makeUndulatorSim(specs, map, 12), was = new Map<number, boolean>(); let dives = 0;
    for (let t = 0; t < 1800; t += 0.1) { sim.step(0.1); for (const s of specs) { const d = (sim.pose(s.id)!.dig ?? 0) > 1.5; if (d && !was.get(s.id)) dives++; was.set(s.id, d); } }
    const perFish = dives / specs.length; console.log('dives per fish in 30 min', perFish);
    expect(perFish).toBeGreaterThan(5); expect(perFish).toBeLessThan(18);
  });
});
