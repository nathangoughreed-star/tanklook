import { afterEach, describe, expect, it } from 'vitest';
import { PL1_TIER, pl1Tier } from '../src/art/plantPL1';
import { plantPlan } from '../src/render/items';
import { plant3d, plantGeometry } from '../src/render/plant3d';
import { defaultScene } from '../src/scene/defaults';
import { makeItem } from '../src/scene/items';
import { parseScene } from '../src/scene/validate';
import type { Item, TankSetup } from '../src/scene/types';

// Lane PL3 (R331, 2026-12-08): under ?pl1 the detail a plant is built at must not depend on how many plants the tank held when it was planned
// (ChatGPT PR #3 review of the PL2 count gate: an incrementally built tank kept 406.8k vertices where the same tank loaded fresh built 363.1k,
// and Compare / thumbnails / preview switches re-keyed the plants).
const MIX = ['lotus', 'lotus', 'hornwort', 'lotus', 'stem', 'lettuce', 'lotus', 'ludwigia', 'anacharis', 'lotus'];
function tank(n: number): TankSetup {
  const S = defaultScene().tanks[0], T = S.tank;
  S.items = Array.from({ length: n }, (_, i) => makeItem(T, MIX[i % MIX.length], i + 1, 3 + i, 150 + (i * 97) % (T.L - 300), 120 + (i * 53) % Math.max(60, T.D - 240), { growth: 0.6 }, S));
  return S;
}
const keyOf = (S: TankSetup, it: Item) => plantPlan(S, S.tank, it, true)!.kf;
const keys = (S: TankSetup) => new Map(S.items.map(it => [it.id, keyOf(S, it)]));
const argsDetail = (S: TankSetup, it: Item) => (plantPlan(S, S.tank, it, true)!.args[3] as { detail?: number }).detail;
/** Vertex count plus an FNV-1a hash over every attribute's bytes and the index: byte-identical geometry <=> equal hashes. */
function geoHash(g: { attributes: Record<string, { array: ArrayLike<number>; count: number }>; index: { array: ArrayLike<number> } | null }) {
  let h = 2166136261 >>> 0;
  const eat = (a: ArrayLike<number>) => { const u = new Uint32Array(new Float32Array(a as ArrayLike<number> as number[]).buffer); for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619) >>> 0; } };
  for (const k of Object.keys(g.attributes).sort()) eat(g.attributes[k].array);
  if (g.index) eat(g.index.array);
  return { n: g.attributes.position.count, attrs: Object.keys(g.attributes).sort().join(','), h };
}
const was = { ...plant3d };
afterEach(() => Object.assign(plant3d, was));

describe('?pl1 deterministic detail (PL3)', () => {
  it('tiers: lotus keeps the base, every other species builds at 0, off = the knob', () => {
    expect(PL1_TIER.lotus).toBe(1);
    expect(pl1Tier('lotus', 0.4)).toBe(0.4);
    expect(pl1Tier('hornwort', 0.4)).toBe(0);
    expect(pl1Tier('stem', 1)).toBe(0);
  });

  it('the same composition gets the same geometry keys fresh, incrementally, after Compare and after save -> reload', () => {
    plant3d.pl1 = 'all'; plant3d.pl1Gate = 'tier';
    const N = 31, full = tank(N), fresh = keys(full);
    // incremental: each plant is planned when it is added, at that moment's scene (what the viewer does: the key is taken at plan time and kept)
    const inc = new Map<number, string>();
    for (let n = 1; n <= N; n++) { const S = tank(n); inc.set(S.items[n - 1].id, keyOf(S, S.items[n - 1])); }
    expect(inc).toEqual(fresh);
    // edit -> Compare -> return: the pair candidates are other compositions (showPair rebuilds everything), then the working tank again
    for (const k of [5, 14, 22]) keys(tank(k));
    expect(keys(full)).toEqual(fresh);
    // save -> reload
    const re = parseScene(JSON.parse(JSON.stringify({ ...defaultScene(), tanks: [full] }))).scene.tanks[0];
    expect(keys(re)).toEqual(fresh);
    // one key per species, whatever the count (a lotus is a lotus at 1 or 31 plants)
    const lotusKeys = new Set(full.items.filter(i => i.variant === 'lotus').map(i => keyOf(full, i).match(/\|3d[^|]*d[0-9.]+/)?.[0]));
    expect(lotusKeys.size).toBe(1);
  });

  it('the geometry (vertex count) is the same however the tank was reached', () => {
    plant3d.pl1 = 'all'; plant3d.pl1Gate = 'tier';
    const small = tank(8), big = tank(31), pick = (S: TankSetup) => S.items.filter(i => i.variant === 'lotus' || i.variant === 'hornwort').slice(0, 3);
    for (const [a, b] of pick(small).map((it, i) => [it, pick(big)[i]] as const)) {
      expect(argsDetail(small, a)).toBe(argsDetail(big, b));
      const ga = plantGeometry(...plantPlan(small, small.tank, a, true)!.args), gb = plantGeometry(...plantPlan(big, big.tank, b, true)!.args);
      expect(ga.attributes.position.count).toBe(gb.attributes.position.count);
    }
  });

  it('the PL2 count gate (?pl1g=count, kept only as a measurement control) does depend on the count: the bug this fixes', () => {
    plant3d.pl1 = 'all'; plant3d.pl1Gate = 'count';
    const a = tank(8), b = tank(31);
    expect(keyOf(a, a.items[0])).not.toBe(keyOf(b, b.items[0]));
  });

  it('?pl1g=0 builds every plant at the base detail whatever the count', () => {
    plant3d.pl1 = 'all'; plant3d.pl1Gate = 'off';
    const a = tank(8), b = tank(31);
    expect(argsDetail(a, a.items[2])).toBe(plant3d.pl1Detail);
    expect(keyOf(a, a.items[2])).toBe(keyOf(b, b.items[2]));
  });

  it('flag off: no detail option, no detail in the key, nothing depends on the gate mode', () => {
    plant3d.pl1 = '';
    const S = tank(31), base = keys(S);
    for (const g of ['tier', 'count', 'off'] as const) { plant3d.pl1Gate = g; expect(keys(S)).toEqual(base); }
    for (const it of S.items) { expect(argsDetail(S, it)).toBeUndefined(); expect(keyOf(S, it)).not.toMatch(/\|3d[^|]*d[0-9.]/); }
    // and the geometry is the species row's, exactly: like-for-like inputs (the planned args, with and without the detail key, under every gate mode) give the same attributes, hashed
    for (const it of S.items.filter((_, i) => i < 10)) {
      const plan = plantPlan(S, S.tank, it, true)!, [type, seed, h, clump, g0, more, size] = plan.args;
      const ref = geoHash(plantGeometry(type, seed, h, { ...clump, detail: undefined }, g0, more, size));
      expect(ref.n).toBeGreaterThan(0);
      for (const g of ['tier', 'count', 'off'] as const) { plant3d.pl1Gate = g; expect(geoHash(plantGeometry(...plantPlan(S, S.tank, it, true)!.args))).toEqual(ref); }
      delete (clump as { detail?: number }).detail; // the key absent altogether, not just undefined
      expect(geoHash(plantGeometry(type, seed, h, clump, g0, more, size))).toEqual(ref);
    }
  });

  it('the geometry hash separates real changes (the check above can fail): flag on at detail 0.4 differs from flag off for a lotus', () => {
    plant3d.pl1 = '';
    const S = tank(10), it = S.items.find(i => i.variant === 'lotus')!, off = geoHash(plantGeometry(...plantPlan(S, S.tank, it, true)!.args));
    plant3d.pl1 = 'all'; plant3d.pl1Gate = 'tier';
    expect(geoHash(plantGeometry(...plantPlan(S, S.tank, it, true)!.args))).not.toEqual(off);
  });
});
