// B-22 (R313): breeding-pair guard areas scale with the fish and add up across pair-forming species (care.ts GUARD_BL2, territory.ts compatRisks).
import { describe, expect, it } from 'vitest';
import { comboTank } from './aqcompare.test';
import { CARE, GUARD_BL2, GUARD_FLOOR_CM2 } from '../src/data/care';
import { getSpecies } from '../src/data/species';
import { compatRisks } from '../src/scene/territory';

describe('guard areas', () => {
  it('every guard follows the one rule: GUARD_BL2 x length(cm)^2, floored', () => {
    const ids = Object.entries(CARE).filter(([, c]) => c.guard).map(([id]) => id);
    expect(ids.length).toBe(11);
    for (const id of ids) {
      const tl = getSpecies(id)!.tl / 10;
      expect(CARE[id].guard, id).toBe(Math.max(GUARD_FLOOR_CM2, Math.round(GUARD_BL2 * tl * tl)));
    }
  });
  it('the Jack Dempsey guard exceeds the kribensis guard', () => { expect(CARE.jackdempsey.guard!).toBeGreaterThan(CARE.kribensis.guard!); });
});

/** a tank with each listed species as one mated pair (the first fish male, the second female) */
const pairs = (tank: [number, number, number], ids: string[], extra: [string, number][] = []) => {
  const S = comboTank({ name: '', tank, stock: [...ids.map(id => [id, 2] as [string, number]), ...extra] });
  for (const id of ids) S.fish.filter(f => f.species === id)[1].sex = 'f';
  return S;
};
describe('summed guards', () => {
  it('a kribensis pair plus a convict pair in a 30 gal breeder (36 x 18 in) raises the concern, naming both', () => {
    const r = compatRisks(pairs([36, 18, 12], ['kribensis', 'convict']))!;
    expect(r.items.join('\n')).toMatch(/Kribensis, Convict cichlid breeding pairs together defend about \d+ sq in of the 648 sq in floor/);
  });
  it('each pair alone is judged as before; a pair alone with no tankmates says nothing', () => {
    expect(compatRisks(pairs([36, 18, 12], ['kribensis']))).toBeNull();
    expect(compatRisks(pairs([36, 18, 12], ['kribensis'], [['dwarfgourami', 1]]))).toBeNull(); // 2 x 1800 < 4181 cm2: room for one pair
  });
  it('a big floor holds both pairs', () => { expect(compatRisks(pairs([96, 24, 20], ['kribensis', 'convict']))).toBeNull(); });
});
