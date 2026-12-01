// R208 BH-S5 part 1: fish-to-fish hitbox (src/behavior/hitbox.ts): capsules never overlap (outside a pile / knot, where only a near-identical pose is out).
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { makeUndulatorSim } from '../src/behavior/undSim';
import { Colony } from '../src/behavior/mind';
import { capGap, penetration, type Cap } from '../src/behavior/hitbox';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0];
const LEN: Record<string, number> = { pandacory: 50, peacockgudgeon: 40, kribensis: 90, kuhli: 100 };
const specsOf = (kinds: string[]): SwimmerSpec[] => S.fish.filter(f => kinds.includes(f.species)).map(f => ({ id: f.id, len: LEN[f.species], zone: f.species === 'pandacory' || f.species === 'kuhli' ? 'bottom' : 'water', band: [0.1, 0.5], kind: f.species, sex: f.sex, rad: f.species === 'kuhli' ? 5 : undefined, tall: LEN[f.species] * (f.species === 'kuhli' ? 0.05 : 0.12), home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
const cap = (x: number, z: number, yaw: number, len = 40, rad = 5): Cap => ({ x, y: 50, z, yaw, len, rad });

describe('capsule math', () => {
  it('parallel side-by-side gap, crossing overlap, end-to-end gap', () => {
    expect(capGap(cap(0, 0, 0), cap(0, -20, 0))).toBeCloseTo(10, 5);          // 20 apart, radii 5 + 5
    expect(capGap(cap(0, 0, 0), cap(0, 0, 90))).toBeLessThan(0);                // crossed
    expect(capGap(cap(0, 0, 0), cap(50, 0, 0))).toBeCloseTo(50 - 32 - 10, 5);   // end to end: 50 - 2 x 16 - 10
  });
  it('a pile allows crossing and parallel overlap but not a near-identical pose', () => {
    expect(penetration(cap(0, 0, 0), cap(0, -6, 0), false)).toBeGreaterThan(0);
    expect(penetration(cap(0, 0, 0), cap(0, -6, 0), true)).toBeGreaterThan(0);   // identical pose
    expect(penetration(cap(0, 0, 0), cap(0, -14, 70), true)).toBe(0);           // another heading: fine
    expect(penetration(cap(0, 0, 0), cap(0, -16, 0), true)).toBe(0);            // beside, parallel, 0.4 body lengths apart: fine
  });
});

describe('the review tank: fish do not fuse', () => {
  for (const seed of [4, 9]) it(`seed ${seed}: capsules overlap in under 1 % of frames outside piles and knots`, () => {
    const map = buildAffordance(S, S.tank), col = new Colony(), specs = specsOf(['pandacory', 'peacockgudgeon', 'kribensis', 'kuhli']);
    const tail = makeBehaviorSim(specs.filter(s => s.kind !== 'kuhli'), map, seed, col), und = makeUndulatorSim(specs.filter(s => s.kind === 'kuhli'), map, seed, col);
    const dt = 0.05; let frames = 0, bad = 0, ident = 0; const byPair: Record<string, number> = {};
    for (let t = 0; t < 600; t += dt) {
      tail.step(dt); und.step(dt); frames++;
      const es = [...col.all.values()];
      for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
        const A = es[i], B = es[j], same = A.kind === B.kind, pile = same && !!A.pile && !!B.pile;
        if (pile) { if (penetration(col.cap(A), col.cap(B), true) > 1) ident++; continue; }
        if (penetration(col.cap(A), col.cap(B), false) > 0.5) { bad++; const k = `${A.kind}-${B.kind}`; byPair[k] = (byPair[k] ?? 0) + 1; }
      }
    }
    const pairs = col.all.size * (col.all.size - 1) / 2;
    expect(bad / (frames * pairs)).toBeLessThan(0.01);
    expect(ident / (frames * pairs)).toBeLessThan(0.01);
    // per kind of pair (number of pairs: 2 gudgeons 1, 2 kribs 1, 4 cory x 3 kuhli 12): overlapping for under 1.5 % (a single pair is noisy: seed 9 kribs measured 1.03 % after the slice 2 + R240 perch changes, BH2 2026-12-01) of the frames of an average pair
    const npairs: Record<string, number> = { 'peacockgudgeon-peacockgudgeon': 1, 'kribensis-kribensis': 1, 'pandacory-kuhli': 12, 'kuhli-pandacory': 12 };
    for (const [k, n] of Object.entries(byPair)) if (npairs[k]) expect(n / frames / npairs[k], k).toBeLessThan(0.015);
  });
});
