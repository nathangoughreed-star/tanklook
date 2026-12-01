// R251: fish vibrating when they meet objects (Nathan: "vibrating uncontrollably"). Root causes, all in tailSim.ts travel() / separate():
//  1. the head-on sidestep switched on and off at one threshold of the low-passed avoidance normal, swinging the wanted heading by 50 degrees every few frames (turn direction flipped);
//  2. a bottom fish steered off the floor it lives on (its floor clearance is its belly height, always "near");
//  3. a fish close to its spot kept pressing forward and the nose / tail pushout undid the step every frame (a 5 mm shudder for the 5 s stuck timer);
//  4. fish-to-fish separation threw the whole overlap back in one frame while follow / settle pulled them together again;
//  5. the pitch target swung through +-90 degrees when avoidance cancelled the horizontal steer.
// tailSim.ts counts (jitterLog) near-obstacle seconds, wanted-turn reversals and seconds a moving fish was pushed back out of what it pressed into. This runs the bh1 review tank
// (rock pile, wood, cave, plants, glass, other fish; panda cory, gudgeon, kribensis, betta, angel) at 30 and 60 Hz over several seeds and bounds both rates.
import { describe, expect, it } from 'vitest';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { jitterLog } from '../src/behavior/tailSim';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const LEN: Record<string, number> = { pandacory: 45, peacockgudgeon: 35, kribensis: 80, betta: 60, angel: 100 };
function run(seeds: number[], T: number, dt: number) {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]);
  const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: f.species === 'pandacory' ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  jitterLog.nearT = 0; jitterLog.flips = 0;
  for (const seed of seeds) { const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }); for (let t = 0; t < T; t += dt) sim.step(dt); }
  return { nearT: Math.round(jitterLog.nearT), flipsPerSec: +(jitterLog.flips / Math.max(1, jitterLog.nearT)).toFixed(4) };
}
describe('jitter near obstacles', () => {
  for (const dt of [1 / 30, 1 / 60]) {
    it(`wanted-turn reversals stay low near rock, wood, glass and other fish (${Math.round(1 / dt)} Hz)`, () => {
      const r = run([1, 2, 3, 4, 5, 6], 200, dt);
      console.log('JITTER', Math.round(1 / dt), JSON.stringify(r));
      expect(r.nearT).toBeGreaterThan(300);
      expect(r.flipsPerSec, 'turn reversals per second near an obstacle').toBeLessThan(0.15);
    });
  }
});

// R251 (2): the pleco's swim leg pressed into rock / wood and the push-out undid every step: a 3-frame, 6 mm limit cycle for up to 5 s. Counts frames of a 10-15 Hz position zigzag
// (second difference over 2 mm, opposite to the last two) on the presented pose, over the crawlers of the review tank at 60 Hz.
describe('crawler position shudder', () => {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), CR: Record<string, [number, number]> = { bristlenose: [125, 12], oto: [40, 4], amano: [35, 5] };
  const cf = S.fish.filter(f => CR[f.species]);
  const cspecs = cf.map(f => ({ id: f.id, kind: f.species, len: CR[f.species][0], off: CR[f.species][1], creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: 'floor', x: f.x, y: map.env.floorAt(f.x, -f.depth) + CR[f.species][1], z: -f.depth, n: [0, 1, 0], h: [1, 0, 0] } })) as any[];
  it('no zigzag frames in position', () => {
    let zig = 0, n = 0; const dt = 1 / 60;
    for (const seed of [1, 2, 3, 4]) {
      const cs = makeCrawlerSim(cspecs, map, seed), H = new Map<number, number[][]>(); for (const f of cf) H.set(f.id, []);
      for (let t = 0; t < 200; t += dt) { cs.step(dt); for (const f of cf) { const p = cs.pose(f.id)!; H.get(f.id)!.push([p.x, p.y, p.z]); } }
      for (const a of H.values()) for (let i = 3; i < a.length - 1; i++) {
        const d2 = (k: number) => [0, 1, 2].map(c => a[k + 1][c] - 2 * a[k][c] + a[k - 1][c]), m = (v: number[]) => Math.hypot(...v), e0 = d2(i), e1 = d2(i - 1), e2 = d2(i - 2);
        n++;
        if (m(e0) > 2 && m(e1) > 2 && m(e2) > 2 && e0.reduce((s, v, c) => s + v * e1[c], 0) < -0.5 * m(e0) * m(e1) && e1.reduce((s, v, c) => s + v * e2[c], 0) < -0.5 * m(e1) * m(e2)) zig++;
      }
    }
    console.log('CRAWL', JSON.stringify({ zigPer1000: +(1000 * zig / n).toFixed(3) }));
    expect(1000 * zig / n, 'zigzag frames per 1000').toBeLessThan(0.5);
  });
});

// R251 (3): the PRESENTED pose of the tail swimmers near rock / wood: pitch and roll reversals (rate over 30 deg/s that flips sign inside 0.25 s) per near-second, and the position
// high-pass residual (second difference / 2, mm), at 60 Hz.
describe('presented pose near obstacles', () => {
  it('pitch / roll do not flick back and forth and position does not buzz', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]), dt = 1 / 60;
    const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: f.species === 'pandacory' ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    let sec = 0, rev = 0, hp = 0, n = 0;
    for (const seed of [1, 2, 3, 4]) {
      const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }), H = new Map<number, number[][]>(); for (const f of fish) H.set(f.id, []);
      for (let t = 0; t < 150; t += dt) { sim.step(dt); for (const f of fish) { const p = sim.pose(f.id)!; H.get(f.id)!.push([p.x, p.y, p.z, p.pitch, p.roll, map.hardDist(p.x, p.y, p.z) < 0.6 * LEN[f.species] && !sim.behavior(f.id).startsWith('forage') ? 1 : 0]); } }
      for (const a of H.values()) { const last = [0, 0], run = [0, 0]; for (let i = 2; i < a.length - 1; i++) {
        if (!a[i][5]) { last[0] = last[1] = 0; continue; }
        sec += dt; n++; hp += ((a[i][0] - (a[i - 1][0] + a[i + 1][0]) / 2) ** 2 + (a[i][1] - (a[i - 1][1] + a[i + 1][1]) / 2) ** 2 + (a[i][2] - (a[i - 1][2] + a[i + 1][2]) / 2) ** 2) / 4 * 4;
        for (const c of [0, 1]) { const r = (a[i][3 + c] - a[i - 1][3 + c]) / dt; if (Math.abs(r) > 30) { const sg = Math.sign(r); if (last[c] && sg !== last[c] && run[c] < 0.25) rev++; if (sg !== last[c]) run[c] = 0; last[c] = sg; } run[c] += dt; }
      } }
    }
    console.log('PRESENTED', JSON.stringify({ nearSec: Math.round(sec), pitchRollRevPerSec: +(rev / sec).toFixed(4), posHpRms: +Math.sqrt(hp / n).toFixed(3) }));
    expect(rev / sec, 'pitch / roll reversals per second').toBeLessThan(BOUND_REV);
    expect(Math.sqrt(hp / n), 'position high-pass rms (mm)').toBeLessThan(BOUND_HP);
  });
});
const BOUND_REV = 0.06, BOUND_HP = 0.3;
