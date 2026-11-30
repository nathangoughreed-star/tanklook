// Lane PD1 (R234): the Stems / Density sliders stop at a fully established patch, scaled by the tank's feeding.
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import * as E from '../src/scene/itemEdit';
import { makeItem } from '../src/scene/items';
import { PATCH_FLOAT, PATCH_STEMS, densLimit, stemLimit, tierScale } from '../src/scene/patch';
import { pieceView } from '../src/shell/logic/scape';
import { clumpAuto } from '../src/render/plant3d';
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
  it('a leaner tank gives a lower ceiling: low <= ferts <= co2', () => {
    for (const v of ['grass', 'stem', 'rotala', 'crypt']) {
      const k = (['low', 'ferts', 'co2'] as GrowFeed[]).map(f => tierScale(v, f));
      expect(k[0]).toBeLessThanOrEqual(k[1]); expect(k[1]).toBeLessThanOrEqual(k[2]); expect(k[2]).toBe(1);
    }
    const lo = mk('grass', 'low'), hi = mk('grass', 'co2');
    expect(stemLimit(lo.it, lo.s, 4 * IN)!).toBeLessThan(stemLimit(hi.it, hi.s, 4 * IN)!);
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
    const lo = mk('salvinia', 'low'); expect(densLimit(lo.it, lo.s)!).toBeGreaterThanOrEqual(100); expect(densLimit(lo.it, lo.s)!).toBeLessThan(200);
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
});
