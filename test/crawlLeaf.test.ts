// LO1 for BV1 (R327 / BV1-needs-from-LO1.md): leaf-plane disc surfaces in crawlSim sd() so a small grazer (oto, shrimp, snail) can crawl on and graze a leaf patch, behind `?bhleaf` (leafOn()).
// Flag off: the pose hash of otos + shrimp + snails over 1200 steps equals the one recorded before the change. Flag on: more than 5 % of the graze time is on a leaf, never more than 3 mm off the plane.
import { afterEach, describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import { setLeafOn } from '../src/behavior/params';
import type { ClingSpec } from '../src/scene/clingSim';

afterEach(() => setLeafOn(null));
const S = bh1Scene().tanks[0];
const LEN: Record<string, number> = { oto: 38, amano: 40, nerite: 22 }, OFF: Record<string, number> = { oto: 4, amano: 6, nerite: 8 };
const specsOf = (map: ReturnType<typeof buildAffordance>) => S.fish.filter(f => LEN[f.species]).map(f => ({ id: f.id, kind: f.species, len: LEN[f.species], off: OFF[f.species], creep: 0, dart: 0, dartEvery: 0, still: 0, rect: false, home: { surf: 'floor', x: f.x, y: map.env.floorAt(f.x, -f.depth) + OFF[f.species], z: -f.depth, n: [0, 1, 0], h: [1, 0, 0] } } as ClingSpec & { kind: string }));
function run(steps: number, seed: number) {
  const map = buildAffordance(S, S.tank), specs = specsOf(map), sim = makeCrawlerSim(specs, map, seed);
  const leaves = map.places.filter(q => q.tag === 'perch' && q.n[1] >= 0.7);
  let h = 2166136261, graze = 0, onLeaf = 0, maxOff = 0, far = 0, far6 = 0;
  for (let i = 0; i < steps; i++) {
    sim.step(0.1);
    for (const s of specs) {
      const p = sim.pose(s.id)!, a = sim.act(s.id);
      if (i % 4 === 0) for (const v of [p.x, p.y, p.z, p.qx, p.qy, p.qz]) h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0;
      if (/^graze/.test(a)) {
        graze++; const lf = sim.leafOf!(s.id);
        if (lf) { onLeaf++; const o = Math.abs(lf.gap - s.off); maxOff = Math.max(maxOff, o); if (o > 3) { far++; if (o > 6) far6++; } } // the contact point's distance to the leaf plane vs the belly offset
      }
    }
  }
  return { hash: h, graze, onLeaf, far, far6, share: onLeaf / Math.max(1, graze), maxOff, leaves: leaves.length };
}
describe('crawler leaf surfaces (?bhleaf)', () => {
  it('flag off equals main: pose hash of 1200 steps', () => {
    const r = run(1200, 5); console.log('CRAWLLEAF off', JSON.stringify(r));
    expect(r.onLeaf).toBe(0); expect(r.hash).toBe(GOLDEN);
  }, 120_000);
  it('flag on: more than 5 % of graze time on leaf patches (pooled, 3 seeds x 300 s), contact point never more than 3 mm off the leaf plane', () => {
    setLeafOn(true); const r = [5, 6, 7].map(s => run(3000, s)); console.log('CRAWLLEAF on', JSON.stringify(r));
    for (const x of r) { expect(x.share).toBeGreaterThan(0.01); expect(x.maxOff).toBeLessThan(3); }
    expect(r.reduce((t, x) => t + x.onLeaf, 0) / r.reduce((t, x) => t + x.graze, 0)).toBeGreaterThan(0.05); // (pooled over the 3 seeds: 18 / 2 / 9 % each; BV1 asked for more than 5 %)
  }, 300_000);
});
const GOLDEN = 2593638174; // recorded on this tree before crawlSim.ts was touched (flag off)
