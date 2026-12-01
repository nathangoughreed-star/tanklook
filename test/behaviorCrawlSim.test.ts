// R208 BH-S3: the surface crawler (src/behavior/crawlSim.ts): belly on the surface at any angle, steps, hiding in the cave.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import type { ClingSpec } from '../src/scene/clingSim';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), f = S.fish.find(q => q.species === 'bristlenose')!;
const spec = { id: f.id, kind: 'bristlenose', len: 125, off: 12, creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: 'floor', x: f.x, y: map.env.floorAt(f.x, -f.depth) + 12, z: -f.depth, n: [0, 1, 0], h: [1, 0, 0] } } as ClingSpec & { kind: string };
const rot = (q: { qx: number; qy: number; qz: number; qw: number }, v: [number, number, number]): [number, number, number] => { // v rotated by q
  const { qx: x, qy: y, qz: z, qw: w } = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
};

describe('pleco crawler', () => {
  const sim = makeCrawlerSim([spec], map, 3), st = { n: 0, off: 0, upsideDown: 0, glass: 0, cave: 0, moved: 0, swim: 0, still: 0, maxGap: 0, out: 0 };
  let last: [number, number, number] = [spec.home.x, spec.home.y, spec.home.z], streak = 0, maxStreak = 0, far = 0;
  for (let t = 0; t < 1200; t += 0.1) {
    sim.step(0.1); const p = sim.pose(f.id)!, mode = sim.act(f.id); st.n++;
    const m = Math.hypot(p.x - last[0], p.y - last[1], p.z - last[2]); st.moved += m; last = [p.x, p.y, p.z];
    if (p.x < 0 || p.x > S.tank.L || p.z > 0 || p.z < -S.tank.D || p.y > map.field.waterTop) st.out++;
    streak = mode === 'swim' ? streak + 1 : 0; maxStreak = Math.max(maxStreak, streak);
    if (Math.min(map.hardDist(p.x, p.y, p.z), map.env.clearance(p.x, p.y, p.z, undefined, 400)) > 125) far++;   // more than a body length from anything
    if (mode === 'swim') { st.swim++; continue; }
    const up = rot(p, [0, 1, 0]), d = Math.min(map.hardDist(p.x, p.y, p.z), map.env.clearance(p.x, p.y, p.z, undefined, 80));
    st.maxGap = Math.max(st.maxGap, Math.abs(d - spec.off)); if (Math.abs(d - spec.off) > 12) st.off++;
    if (up[1] < -0.5) st.upsideDown++; if (Math.abs(up[1]) < 0.3) st.glass++;
    if (map.hollowAt(p.x, p.y, p.z)) st.cave++;
    if (m < 0.01) st.still++;
  }
  it('stays on the surface (belly to it), inside the tank', () => { expect(st.out).toBe(0); expect(st.off / st.n).toBeLessThan(0.1); });
  it('moves around, mostly still between steps', () => { expect(st.moved).toBeGreaterThan(1000); expect(st.still / st.n).toBeGreaterThan(0.3); });
  it('swims only in short hops and is never far from a surface (not floating about in open water)', () => { expect(maxStreak * 0.1).toBeLessThan(9); expect(st.swim / st.n).toBeLessThan(0.1); expect(far / st.n).toBeLessThan(0.03); });
  it('uses the glass and goes into the cave, clinging to the ceiling', () => { expect(st.glass).toBeGreaterThan(20); expect(st.cave).toBeGreaterThan(20); expect(st.upsideDown).toBeGreaterThan(10); });
});

// R208 BH-S2 lane B: otocinclus, Amano shrimp, nerite snail on the same crawler; the startle clips.
describe('S2 grazers', () => {
  const mk = (kind: string, len: number) => S.fish.filter(q => q.species === kind).map(q => ({ id: q.id, kind, len, off: 6, creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: 'floor', x: q.x, y: map.env.floorAt(q.x, -q.depth) + 6, z: -q.depth, n: [0, 1, 0], h: [1, 0, 0] } })) as unknown as ClingSpec[];
  for (const [kind, len] of [['oto', 40], ['amano', 38], ['nerite', 25]] as const) {
    it(`${kind}: stays inside the tank, a nerite never swims`, () => {
      const specs = mk(kind, len), sim = makeCrawlerSim(specs, map, 5); let out = 0, swim = 0;
      expect(specs.length).toBeGreaterThan(0);
      for (let t = 0; t < 600; t += 0.1) { sim.step(0.1); for (const s of specs) { const p = sim.pose(s.id)!; if (p.x < 0 || p.x > S.tank.L || p.z > 0 || p.z < -S.tank.D) out++; if (sim.act(s.id) === 'swim') swim++; } }
      expect(out).toBe(0);
      if (kind === 'nerite') expect(swim).toBe(0);
    });
  }
  it('a startle plays the Amano tail-flip (curl) and the nerite pull-in (retract, held)', () => {
    for (const [kind, len] of [['amano', 38], ['nerite', 25]] as const) {
      const specs = mk(kind, len), sim = makeCrawlerSim(specs, map, 9); let maxCurl = 0, maxRet = 0;
      for (let t = 0; t < 20; t += 0.1) sim.step(0.1);
      for (let k = 0; k < 12; k++) sim.startle(0, 0, 0, 1e7); // the gait scales startle chance below 1 (R244): tap until it takes
      for (let t = 0; t < 4; t += 0.05) { sim.step(0.05); for (const s of specs) { const p = sim.pose(s.id)!; maxCurl = Math.max(maxCurl, p.curl); maxRet = Math.max(maxRet, p.retract); } }
      if (kind === 'amano') { expect(maxCurl).toBeGreaterThan(0.3); expect(maxRet).toBe(0); } else expect(maxRet).toBeGreaterThan(0.9);
    }
  });
});
