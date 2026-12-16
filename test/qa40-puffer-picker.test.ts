// R373 / W-5 (Nathan 2026-12-16): the green spotted puffer is never offered as a fit; the picker says why. Sandbox still lists it.
import { describe, expect, it } from 'vitest';
import nathan from '../research/visual/vf0/scenes/nathan-20g-long-2026-11-13.json';
import { parseScene } from '../src/scene/validate';
import { searchSpecies } from '../src/data/species';
import { createFitter } from '../src/ui/logic/animalPicker';
import { DEFAULT_QUERY, pickView } from '../src/shell/logic/animals';
import type { TankSetup } from '../src/scene/types';

const sp = searchSpecies('green spotted puffer')[0]!;
const big = (): TankSetup => { const sc = parseScene(nathan).scene, S = { ...sc.tanks[sc.active], fish: [] }; S.tank = { ...S.tank, L: 48 * 25.4, D: 24 * 25.4, H: 24 * 25.4 }; return S; };
describe('green spotted puffer in the picker', () => {
  it('is a Problem fit with the brackish reason in a roomy freshwater tank, and "Fits this tank" leaves it out', () => {
    const S = big(), f = createFitter();
    expect(f.fitsFor(S, 'in', 'guided')(sp).level).toBe('problem');
    expect(f.exactNow(S, 'in', 'guided', sp).text).toMatch(/brackish/);
    const v = pickView(S, 'in', 'guided', createFitter(), { ...DEFAULT_QUERY, q: 'green spotted puffer' });
    expect(v.groups.flatMap(g => g.rows.map(r => r.id))).not.toContain(sp.id);
    expect(v.held.some(h => h.id === sp.id && /brackish/.test(h.reason ?? ''))).toBe(true);
  });
  it('Sandbox grays nothing, as before', () => {
    expect(createFitter().fitsFor(big(), 'in', 'sandbox')(sp).level).toBe('ok');
  });
});
