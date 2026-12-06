// FM1 (R323) B-14: on a typed search, the animals "Fits this tank" holds back are listed greyed with the engine's reason, and a size reason carries a "Tanks that fit" gallons figure.
// The filter stays on and Add accepts what it did: the held rows are not in `groups` (the rows that can be added from the picker).
import { describe, expect, it } from 'vitest';
import nathan from '../research/visual/vf0/scenes/nathan-20g-long-2026-11-13.json';
import { parseScene } from '../src/scene/validate';
import { searchSpecies } from '../src/data/species';
import { createFitter } from '../src/ui/logic/animalPicker';
import { DEFAULT_QUERY, pickView } from '../src/shell/logic/animals';
import type { TankSetup } from '../src/scene/types';

const tank20 = (): TankSetup => { const sc = parseScene(nathan).scene; return { ...sc.tanks[sc.active], fish: [] }; };
const view = (q: string, fitsOnly = true) => pickView(tank20(), 'in', 'guided', createFitter(), { ...DEFAULT_QUERY, q, fitsOnly });
const ids = (v: ReturnType<typeof view>) => v.groups.flatMap(g => g.rows.map(r => r.id));

describe('B-14 held-back matches on a typed search', () => {
  it('"oscar" in a 20 gal long: the oscar is greyed with a reason naming its size or minimum tank, and is not addable here', () => {
    const v = view('oscar'), oscar = searchSpecies('oscar').find(s => /oscar/i.test(s.name))!;
    const row = v.held.find(r => r.id === oscar.id);
    expect(row, 'oscar listed as held back').toBeTruthy();
    expect(row!.reason).toMatch(/gal|in\b|inch|size|adult|long|tank/i);
    expect(ids(v)).not.toContain(oscar.id);          // Add still accepts exactly what it did
    expect(v.hidden).toBeGreaterThan(0);
  });
  it('every held-back row has reason text; a size reason carries a bigger tank than this one', () => {
    for (const q of ['oscar', 'cichlid', 'pleco', 'shark']) {
      const v = view(q);
      for (const r of v.held) { expect(r.reason.length, `${q}: ${r.name}`).toBeGreaterThan(0); if (r.needGal !== undefined) expect(r.needGal).toBeGreaterThan(20); }
    }
    expect(view('oscar').held.some(r => r.needGal !== undefined)).toBe(true);   // an oscar fits some catalogue tank: "Tanks that fit" has a figure
  });
  it('no typed search, or the filter off: nothing extra is listed, and the default list is unchanged', () => {
    expect(view('').held).toEqual([]);
    const off = view('oscar', false);
    expect(off.held).toEqual([]);
    expect(ids(off)).toContain(searchSpecies('oscar').find(s => /oscar/i.test(s.name))!.id);
  });
});
