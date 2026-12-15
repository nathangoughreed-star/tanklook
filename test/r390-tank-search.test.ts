// R390 (Nathan 2026-12-15): a tank search looks through every tank, whatever tab or wording; "60 breeder" must not come back empty.
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { commercialRows } from '../src/shell/logic/tank';
import { tankSearch } from '../src/ui/tankDockLogic';

const S = defaultSetup(), names = (q: string) => commercialRows(S, 'in', { q }).rows.map(r => r.name);
describe('tank search', () => {
  it.each(['60 breeder', '60 gal breeder', '60 gallon breeder', 'breeder 60', '60g breeder', '60-gallon breeder', ' 60  Breeder '])('%s finds the 60 breeder', q => {
    expect(names(q).some(n => /^60 gal breeder/.test(n))).toBe(true);
    expect(names(q).some(n => /Aqueon .*60 Breeder/.test(n))).toBe(true);
  });
  it('a maker and a size together find that maker only', () => {
    const r = names('petco 40'); expect(r.length).toBeGreaterThan(0); expect(r.every(n => /petco/i.test(n))).toBe(true);
    expect(names('55 gallon aqueon').length).toBeGreaterThan(0);
  });
  it('numbers match whole, and gallons mean gallons', () => {
    expect(tankSearch('60')('160 gal')).toBe(false); expect(tankSearch('60')('60L rimless')).toBe(true); expect(tankSearch('5.5')('5.5 gal')).toBe(true);
    expect(tankSearch('60 gallon')('Ultum 60L', 17)).toBe(false); expect(tankSearch('60 gallon')('Cube', 60)).toBe(true);
  });
  it('an empty search keeps everything; nonsense finds nothing', () => { expect(names('').length).toBe(names(' ').length); expect(names('').length).toBeGreaterThan(500); expect(names('zzzz')).toEqual([]); });
});
