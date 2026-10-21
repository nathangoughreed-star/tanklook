// Source combining (scripts/combine-sources.ts): the parsers keep each page in its own unit, the median is weighted, tiers split.
// `GEN_COMBINE=1 npx vitest run test/combine-sources.test.ts` rewrites research/sourcing/combined.md and combined.json.
import { describe, expect, it } from 'vitest';
import { changes, combine, loadPages, parseCare, parseCount, parseLength, parseRange, parseTank, parseTemper, report, tiers, weightedMedian } from '../scripts/combine-sources';
// @ts-expect-error node only (no node types in this project)
const { writeFileSync } = await import('node:fs');
// @ts-expect-error node only
const GEN = process.env.GEN_COMBINE === '1';

describe('parsers', () => {
  it('lengths: SL becomes TL, the mm figure wins, the max end of a range', () => {
    expect(parseLength('3.0 cm SL max')!.mm).toBeCloseTo(36);
    expect(parseLength('females up to 2 1/8 in (54 mm)')!.mm).toBe(54);
    expect(parseLength('female body length 0.75-0.9 in (19-23 mm)')!.mm).toBe(23);
    expect(parseLength('3.5 cm TL max; common 1.8 cm SL')!.mm).toBe(35);
  });
  it('ranges: F to C unless a C figure is given; one-sided words', () => {
    expect(parseRange('pH 4.0-6.0', '')).toMatchObject({ lo: 4, hi: 6 });
    expect(parseRange('60-80 F for limited periods (15.6-26.7 C)', 'C')).toMatchObject({ lo: 15.6, hi: 26.7 });
    const f = parseRange('day 82-88 F', 'C')!;
    expect(f.lo).toBeCloseTo(27.8, 1);
    expect(parseRange('night not below 65 F (18 C)', 'C')).toMatchObject({ lo: 18 });
    expect(parseRange('60-80%', '%')).toMatchObject({ lo: 60, hi: 80 });
  });
  it('tanks: a gallon figure sets litres only, a base sets length and area only', () => {
    const g = parseTank('10 gal (38 L)', 'Minimum tank size: 10 gallons')!;
    expect(g.L).toBeCloseTo(37.85); expect(g.lengthMm).toBeUndefined();
    const b = parseTank('base 60 x 30 cm, about 54 L', 'base dimensions of 60 ∗ 30 cm')!;
    expect(b).toMatchObject({ lengthMm: 600, areaCm2: 1800 }); expect(b.L).toBeUndefined();
    expect(parseTank('at least 120 x 30 x 30 cm, about 108 L', '120 ∗ 30 ∗ 30 cm')).toMatchObject({ L: 108, lengthMm: 1200, areaCm2: 3600 });
  });
  it('counts and words', () => {
    expect(parseCount('at least 8-10', 'group')).toBe(8);
    expect(parseCount('six or more', 'group')).toBe(6);
    expect(parseCount('pair allowed (75 gal)', 'max')).toBe(2);
    expect(parseCare('Easy to moderate')!.votes).toEqual([[1, 0.5], [2, 0.5]]);
    expect(parseCare('Moderate, not for beginners')!.votes).toEqual([[2, 1]]);
    expect(parseTemper('peaceful; males can become territorial')).toBe(0);
    expect(parseTemper('semi-aggressive')).toBe(1);
    expect(parseTemper('territorial bullies')).toBe(2);
    expect(parseTemper('relatively peaceful, territorial with conspecifics')).toBe(0);
    expect(parseTemper('females aggressive toward other females')).toBeNull();
    expect(parseTemper('fairly vigorous, not with shy species')).toBe(1);
    expect(parseTemper('docile, non-aggressive')).toBe(0);
    expect(parseCount('ideally 20 or more', 'group')).toBeNull();
    expect(parseLength('4-4.5 in SVL (102-114 mm); 8 in (203 mm) total length')!.mm).toBe(203);
    expect(parseLength('DLS about 7 in (18 cm)')).toBeNull();
  });
});

describe('combining', () => {
  it('weighted median: an odd page does not move it, equal halves give the midpoint', () => {
    expect(weightedMedian([{ v: 54, w: 1 }, { v: 57, w: 0.7 }, { v: 200, w: 0.5 }])).toBe(57);
    expect(weightedMedian([{ v: 54, w: 1 }, { v: 57, w: 1 }])).toBe(55.5);
    expect(weightedMedian([{ v: 54, w: 1 }, { v: 57, w: 0.7 }])).toBe(54);
  });
  it('tiers split at the widest gap past 1.5x', () => {
    expect(tiers([{ v: 38, w: 0.7 }, { v: 81, w: 1 }])).toEqual({ floor: 38, comfort: 81 });
    expect(tiers([{ v: 54, w: 1 }, { v: 57, w: 0.7 }])).toBeNull();
  });
  it('runs over the committed batches', () => {
    const L = loadPages(), all = combine(L);
    expect(all.length).toBeGreaterThan(300);
    if (GEN) {
      writeFileSync('research/sourcing/combined.md', report(L, all));
      writeFileSync('research/sourcing/combined.json', JSON.stringify({ generated: 'scripts/combine-sources.ts', fields: all.map(c => ({ ...c, change: changes(c) })) }, null, 1) + '\n');
    }
  });
});
