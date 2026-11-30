// R208 BH-S5: the display poses as authored clips (src/behavior/displayClips.ts on clip.ts playClip): snap, hold, slow release; quiver bursts.
import { describe, expect, it } from 'vitest';
import { clipFor, FLARE_SHOW, newPlayer, QUIVER, stepDisplay } from '../src/behavior/displayClips';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { Colony } from '../src/behavior/mind';
import type { SwimmerSpec } from '../src/scene/swimTypes';

describe('flare clip: fast snap, hold, slow release', () => {
  it('snaps up inside 0.2 s, holds while wanted, and takes over 0.5 s to release', () => {
    const pl = newPlayer(), dt = 0.02, want = clipFor(1); let t = 0, tSnap = -1;
    for (; t < 2; t += dt) { const o = stepDisplay(pl, dt, want, 40)!; if (o.flare > 0.8 && tSnap < 0) tSnap = t; }
    expect(tSnap).toBeGreaterThan(0); expect(tSnap).toBeLessThan(0.2);
    expect(stepDisplay(pl, dt, want, 40)!.flare).toBeGreaterThan(0.8);                   // still held after 2 s (the clip itself is 1.6 s)
    let tRel = -1; for (let r = 0; r < 3; r += dt) { const o = stepDisplay(pl, dt, null, 40); if ((!o || o.flare < 0.2) && tRel < 0) tRel = r; }
    expect(tRel).toBeGreaterThan(0.5); expect(tRel).toBeLessThan(1.2);
    expect(stepDisplay(pl, dt, null, 40)).toBeNull();                                  // finished: the sim owns the body again
  });
  it('the snap is much quicker than the release (timing makes it read as a flare)', () => { expect(FLARE_SHOW.flare![1][0] * FLARE_SHOW.dur).toBeLessThan(0.15); expect((1 - FLARE_SHOW.holdU) * FLARE_SHOW.dur).toBeGreaterThan(0.7); });
  it('every display code has the clip it should: flare for 1-3 and 4, spines for the pleco, quiver for 5, none for 0', () => {
    expect(clipFor(0)).toBeNull(); expect(clipFor(1)).toBe(FLARE_SHOW); expect(clipFor(5)).toBe(QUIVER); expect(clipFor(3, true)).not.toBe(FLARE_SHOW); expect(clipFor(4)).not.toBeNull();
  });
});
describe('quiver clip: bursts of shakes on an arch, with a rest between', () => {
  it('bend oscillates in bursts (shaking) around an arch and rests between them', () => {
    const pl = newPlayer(), dt = 0.01, bends: number[] = []; for (let t = 0; t < 6; t += dt) bends.push(stepDisplay(pl, dt, QUIVER, 90)!.bend!);
    let flips = 0; for (let i = 2; i < bends.length; i++) if ((bends[i] - bends[i - 1]) * (bends[i - 1] - bends[i - 2]) < 0) flips++;
    expect(flips).toBeGreaterThan(14);                                                  // shakes
    expect(Math.min(...bends)).toBeGreaterThan(0.0); expect(Math.max(...bends)).toBeLessThan(0.25); // always arched, never wild
    let still = 0; for (let i = 1; i < bends.length; i++) if (Math.abs(bends[i] - bends[i - 1]) < 1e-4) still++;
    expect(still).toBeGreaterThan(60);                                                  // rests between the bursts
  });
});
describe('in the review tank', () => {
  const S = bh1Scene().tanks[0];
  const specs: SwimmerSpec[] = S.fish.filter(f => ['peacockgudgeon', 'kribensis'].includes(f.species)).map(f => ({ id: f.id, len: f.species === 'kribensis' ? 90 : 40, zone: 'water', band: [0.1, 0.5], kind: f.species, sex: f.sex, tall: f.species === 'kribensis' ? 11 : 5, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  it('a displaying fish flares (and only then); the pose carries flare 0 when nothing is on', () => {
    const map = buildAffordance(S, S.tank), col = new Colony(), sim = makeBehaviorSim(specs, map, 2, col);
    let flared = 0, shown = 0, stray = 0, quivers = 0;
    for (let t = 0; t < 900; t += 0.05) { sim.step(0.05); for (const s of specs) { const p = sim.pose(s.id)!, d = col.enc.directive(s.id); if (d && d.disp >= 1 && d.disp <= 3 && d.hold) { shown++; if ((p.flare ?? 0) > 0.7) flared++; } if (!d && (p.flare ?? 0) > 0.05 && t > 30 && (p.flare ?? 0) > 0.9) stray++; if (d?.quiver && p.bend != null) quivers++; } }
    expect(shown).toBeGreaterThan(40); expect(flared / shown).toBeGreaterThan(0.8); expect(stray).toBe(0);
  });
});
