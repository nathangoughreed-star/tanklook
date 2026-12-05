// R309 follow-on (lane RF1, 2026-12-05): the audit rules in src/data/provenance.ts quote each species' tank minimum in their `says`
// text. R309 replaced the averaged minimums in src/data/tankmin.json with the lowest figure two counted pages accept; this test fails
// when a `says` quotes an averaged minimum again, or names a tank minimum that tankmin.json does not hold.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/data/provenance';
import tankminJson from '../src/data/tankmin.json';

const TM = (tankminJson as unknown as { species: Record<string, { vol?: { gal?: number; site?: string } }> }).species;
const QUOTE = /tank minimum \(R309, tankmin\.json\): the lowest figure two counted pages accept, (.+?) ([\d.]+) gal/;
const idOf = (path: string) => /^([a-z0-9]+)\./.exec(path)?.[1];

describe('provenance.ts quotes the tank minimums tankmin.json uses', () => {
  const rules = Object.values(RULES).flat();
  it('no rule quotes an averaged tank minimum (R309: never averaged)', () => {
    expect(rules.filter(r => /averaged[^"]*= [\d.]+ gal/.test(r.says ?? '')).map(r => r.path)).toEqual([]);
  });
  it('every quoted tank minimum is the one in tankmin.json', () => {
    const quoted = rules.filter(r => QUOTE.test(r.says ?? ''));
    expect(quoted.length).toBeGreaterThan(0);
    const bad = quoted.flatMap(r => {
      const [, site, gal] = QUOTE.exec(r.says!)!, v = TM[idOf(r.path) ?? '']?.vol;
      return v && v.gal === Number(gal) && v.site === site ? [] : [`${r.path}: says ${site} ${gal} gal, tankmin.json ${v ? `${v.site} ${v.gal} gal` : 'has no vol'}`];
    });
    expect(bad).toEqual([]);
  });
});
