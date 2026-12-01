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
