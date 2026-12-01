// Lane PD1 (R234): the Stems / Density sliders stop at a fully established patch, scaled by the tank's feeding.
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import * as E from '../src/scene/itemEdit';
import { makeItem } from '../src/scene/items';
import { PATCH_FLOAT, PATCH_STEMS, densLimit, patchTarget, stemLimit, tierScale } from '../src/scene/patch';
import { pieceView } from '../src/shell/logic/scape';
import { clumpAuto, plantGeometry } from '../src/render/plant3d';
import type { PlantType } from '../src/art/plants';
import type { GrowFeed, Item, TankSetup } from '../src/scene/types';

const mk = (variant: string, feed: GrowFeed = 'co2'): { s: TankSetup; it: Item } => {
  const s = defaultSetup(); s.items = []; s.grow.feed = feed;
  const it = makeItem(s.tank, variant, 1, 7, s.tank.L / 2, s.tank.D / 2, {}, s); s.items.push(it); return { s, it };
};
const IN = 25.4;

describe('PD1 established-patch limit', () => {
  it('every listed species has a guess flag, a source and a positive density', () => {
    for (const r of [...Object.values(PATCH_STEMS), ...Object.values(PATCH_FLOAT)]) { expect(r.conf).toBe('guess'); expect(r.src.length).toBeGreaterThan(20); expect(r.url.length).toBeGreaterThan(3); }
    for (const r of Object.values(PATCH_STEMS)) expect(r.perSqIn).toBeGreaterThan(0);
  });
  it('vallisneria: the stems limit grows with the spread and stops at the render cap', () => {
    const { s, it } = mk('grass');
    const small = stemLimit(it, s, 2 * IN)!, big = stemLimit(it, s, 4 * IN)!;
    expect(big).toBeGreaterThan(small);
    expect(stemLimit(it, s, 40 * IN)).toBe(40);
  });
  it('never under the species\' own auto count', () => {
    for (const v of Object.keys(PATCH_STEMS)) {
      const { s, it } = mk(v, 'low'); const auto = clumpAuto(v as PlantType, it.seed, it.size);
      expect(stemLimit(it, s, auto.spread)!).toBeGreaterThanOrEqual(auto.stems);
    }
  });
  it('tier scale is monotone and, per research, flat (same end density, slower)', () => {
    for (const v of ['grass', 'stem', 'rotala', 'crypt']) {
      const k = (['low', 'ferts', 'co2'] as GrowFeed[]).map(f => tierScale(v, f));
      expect(k[0]).toBeLessThanOrEqual(k[1]); expect(k[1]).toBeLessThanOrEqual(k[2]); expect(k[2]).toBe(1);
      expect(k[0]).toBe(1); // research: feeding sets the speed, not the end density (DENSITY_TIER_EFFECT = 0)
    }
    const lo = mk('grass', 'low'), hi = mk('grass', 'co2');
    expect(stemLimit(lo.it, lo.s, 4 * IN)).toBe(stemLimit(hi.it, hi.s, 4 * IN));
  });
  it('the stems slider is capped, a narrower spread pulls the count down, an override wins', () => {
    const { s, it } = mk('grass', 'low'); it.spread = 6 * IN;
    const lim = stemLimit(it, s)!;
    E.ITEM_FIELDS.iStems(it, 40, s); expect(it.stems).toBe(lim);
    E.ITEM_FIELDS.iSpread(it, 3 * IN, s); expect(it.stems).toBeLessThanOrEqual(stemLimit(it, s)!);
    E.ITEM_FIELDS.iStemsMax(it, 30, s); expect(stemLimit(it, s)).toBe(30);
    E.ITEM_FIELDS.iStems(it, 40, s); expect(it.stems).toBe(30);
  });
  it('floaters: density stops at the mat limit, at least the species\' own; override works', () => {
    const { s, it } = mk('salvinia', 'co2');
    expect(densLimit(it, s)).toBe(200);
    E.ITEM_FIELDS.iDens(it, 300, s); expect(it.dens).toBeCloseTo(2);
    const lo = mk('salvinia', 'low'); expect(densLimit(lo.it, lo.s)!).toBeGreaterThanOrEqual(100); expect(densLimit(lo.it, lo.s)!).toBeLessThanOrEqual(200);
    E.ITEM_FIELDS.iDensMax(it, 120, s); expect(densLimit(it, s)).toBe(120); expect(it.dens).toBeCloseTo(1.2);
  });
  it('plants with no entry have no limit (land plants keep 1-40)', () => {
    const { s, it } = mk('pothos'); expect(stemLimit(it, s)).toBeUndefined();
  });
  it('the shell control carries the limit', () => {
    const { s, it } = mk('grass', 'low'); it.spread = 6 * IN;
    const f = pieceView(s, it, 'imperial' as never).fields, st = f.find(x => x.id === 'iStems')!, lm = f.find(x => x.id === 'iStemsMax')!;
    expect(st.max).toBe(stemLimit(it, s)); expect(lm.value).toBe(stemLimit(it, s)); expect(lm.text).toContain('auto');
  });
  it('R235: a placed patch below its limit grows into more stems and a wider circle; an unplaced one is left alone', () => {
    const { s, it } = mk('grass'); expect(patchTarget(it, s)).toBeUndefined();
    it.spread = 4 * IN; it.stems = 3;
    const t = patchTarget(it, s)!;
    expect(t.fill).toBeGreaterThan(3); expect(t.reach).toBeGreaterThan(4 * IN); expect(t.reach).toBeLessThanOrEqual(4 * IN * 2.5 + 1);
    expect(t.fill).toBeLessThanOrEqual(40);
    it.stems = stemLimit(it, s)!; const t2 = patchTarget(it, s)!; expect(t2.fill).toBeGreaterThanOrEqual(it.stems);
    const { s: s2, it: it2 } = mk('pothos'); it2.spread = 100; expect(patchTarget(it2, s2)).toBeUndefined();
  });
  it('R235 renderer: the grown patch is wider and carries more stems than the same patch without a target', () => {
    const { s, it } = mk('grass'); it.spread = 4 * IN; it.stems = 3; it.size = 300;
    const t = patchTarget(it, s)!;
    const span = (c: object) => { const g = plantGeometry('grass', it.seed, it.size, c, 0.2, true, it.size); g.computeBoundingBox(); const b = g.boundingBox!; return { w: Math.max(b.max.x - b.min.x, b.max.z - b.min.z), n: g.attributes.position.count }; };
    const before = span({ spread: it.spread, stems: it.stems }), after = span({ spread: it.spread, stems: it.stems, fill: t.fill, reach: t.reach });
    expect(after.w).toBeGreaterThan(before.w); expect(after.n).toBeGreaterThan(before.n);
  });
  it('R235 timeline: every capped clump species has a flagged start and width exponent; runners lag, stems lead', async () => {
    const { PATCH_TIME } = await import('../src/scene/patch');
    for (const v of Object.keys(PATCH_STEMS)) { const t = PATCH_TIME[v]; expect(t, v).toBeTruthy(); expect(t.conf).toBe('guess'); expect(t.start).toBeGreaterThanOrEqual(0); expect(t.start).toBeLessThan(0.9); expect(t.wexp).toBeGreaterThanOrEqual(1); expect(t.src.length).toBeGreaterThan(10); }
    expect(PATCH_TIME.crypt.start).toBeGreaterThan(PATCH_TIME.grass.start); expect(PATCH_TIME.grass.start).toBeGreaterThan(PATCH_TIME.stem.start);
    const { s, it } = mk('crypt'); it.spread = 3 * IN; it.stems = 1;
    const t = patchTarget(it, s)!; expect(t.start).toBe(PATCH_TIME.crypt.start); expect(t.wexp).toBe(2);
  });
  it('R235: a crypt cannot grow past (1 + daughters) x its planted stems; a user limit overrides', () => {
    const { s, it } = mk('crypt'); it.spread = 6 * IN; it.stems = 2;
    expect(stemLimit(it, s)!).toBeGreaterThan(8);
    const t = patchTarget(it, s)!; expect(t.fill).toBe(2 * (1 + 3));
    it.stemsMax = 20; expect(patchTarget(it, s)!.fill).toBeGreaterThan(8);
    const g = mk('grass'); g.it.spread = 6 * IN; g.it.stems = 2; expect(patchTarget(g.it, g.s)!.fill).toBeGreaterThan(8);
  });
});
