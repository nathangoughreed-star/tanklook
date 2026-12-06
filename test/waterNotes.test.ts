// B-22 (R313): the pH-aware ammonia and blackwater notes (scene/waterNotes.ts).
import { describe, expect, it } from 'vitest';
import { SPECIES, getSpecies } from '../src/data/species';
import { CARE } from '../src/data/care';
import { waterNotes } from '../src/scene/waterNotes';

const of = (...ids: string[]) => waterNotes(ids.map(id => getSpecies(id)!));
const has = (n: string[], re: RegExp) => n.some(t => re.test(t));
describe('water notes', () => {
  it('the ammonia note fires for an all-mbuna tank and a reef', () => {
    const mbuna = SPECIES.filter(s => /^(demasoni|afra|yellowlab|labidochromis|saulosi|acei|elongatus|rusty|kenyi|zebra)/.test(s.id) && (CARE[s.id]?.ph?.[0] ?? 0) >= 7.5).map(s => s.id);
    expect(mbuna.length).toBeGreaterThan(1);
    expect(has(of(...mbuna), /toxic form/)).toBe(true);
    const reef = SPECIES.filter(s => s.salt).slice(0, 3).map(s => s.id);
    expect(has(of(...reef), /toxic form/)).toBe(true);
  });
  it('neither note fires for neon + cory', () => { expect(of('neon', 'bronzecory')).toEqual([]); });
  it('the blackwater note fires only when every species prefers acid water', () => {
    expect(has(of('greenneon', 'merah', 'dwarfrasbora'), /nitrifying bacteria slow/)).toBe(true);
    expect(has(of('greenneon', 'neon'), /nitrifying bacteria slow/)).toBe(false);
  });
});
