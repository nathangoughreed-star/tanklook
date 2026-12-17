// R267 Stage E2: the albino look is held until R397 draws it. The seven species keep `albinoHeld` (the source for the new look); nothing offers the
// switch, the search tag or the info row; a saved `albino: true` still opens, keeps its flag, draws normal colour and warns once.
import { describe, it, expect } from 'vitest';
import { SPECIES, getSpecies, speciesOf, searchSpecies, wantsAlbino } from '../src/data/species';
import { PLANS } from '../src/art/fishgen';
import { parseScene } from '../src/scene/validate';
import { emptyScene } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { selectionView, setAlbino, speciesDetail } from '../src/shell/logic/animals';
import { carryAnimals } from '../src/scene/carry';
import { addSpecies } from '../src/shell/logic/animals';
import { addPick } from '../src/shell/logic/discover';
import { reconcileFish } from '../src/scene/reeval';

const HELD = ['angel', 'bristlenose', 'bronzecory', 'oscar', 'pepperedcory', 'rainbowshark', 'tigerbarb'];
const fish = (id: string, extra: object = {}) => ({ id: 1, species: id, x: 100, y: 100, depth: 100, yaw: 0, pitch: 0, roll: 0, bend: 0, ...extra });

describe('R267 E2: held albino looks', () => {
  it('seven species hold an albino look with a source; none offers one', () => {
    expect(SPECIES.filter(s => s.albinoHeld).map(s => s.id).sort()).toEqual(HELD);
    for (const id of HELD) { const s = getSpecies(id)!; expect(s.albinoHeld, id).toMatch(/^https:\/\//); expect(s.albino, id).toBeUndefined(); expect(s.albinoForm, id).toBeUndefined(); expect(PLANS[s.art + '~albino'], id).toBeUndefined(); }
    expect(SPECIES.some(s => s.albino)).toBe(false);
    expect(getSpecies('neon')!.albinoHeld).toBeUndefined();
  });
  it('a fish flagged albino is drawn in the species normal look and size', () => {
    for (const id of HELD) { const n = speciesOf({ species: id })!, a = speciesOf({ species: id, albino: true })!; expect(a, id).toBe(n); }
    expect(speciesOf({ species: 'oscar', albino: true })!.look).toBe('oscar');
  });
  it('a saved albino:true keeps its flag on the held species, warns once, and is dropped on other species as before', () => {
    const S = emptyScene(); S.tanks[0].fish = [fish('oscar', { albino: true }), fish('angel', { id: 4, albino: true }), fish('neon', { id: 2, albino: true }), fish('bristlenose', { id: 3 })] as never;
    const { scene, warnings } = parseScene(JSON.parse(JSON.stringify(S))), back = scene.tanks[0].fish;
    expect(back.find(f => f.species === 'oscar')!.albino).toBe(true);
    expect(back.find(f => f.species === 'angel')!.albino).toBe(true);
    expect(back.find(f => f.species === 'neon')!.albino).toBeUndefined();
    expect(back.find(f => f.species === 'bristlenose')!.albino).toBeUndefined();
    expect(warnings).toEqual(['2 albino animals are shown in normal colour until their new models are ready.']);
    const again = parseScene(JSON.parse(JSON.stringify(scene)));   // re-saved: the flag survives for R397, the one warning repeats
    expect(again.scene.tanks[0].fish.filter(f => f.albino).length).toBe(2); expect(again.warnings.length).toBe(1);
    const one = emptyScene(); one.tanks[0].fish = [fish('oscar', { albino: true })] as never;
    expect(parseScene(JSON.parse(JSON.stringify(one))).warnings).toEqual(['1 albino animal is shown in normal colour until their new models are ready.']);
  });
  it('no switch, no info row, no search tag; the albino word is ignored in search', () => {
    const st = new Store(); st.edit(s => { s.fish = [fish('oscar'), fish('neon', { id: 3 })] as never; });
    expect(selectionView(st.tank, 1, 'in')!.albino).toBeNull();
    st.select(1); setAlbino(st, true); expect(st.tank.fish.some(f => f.albino)).toBe(false);
    expect(speciesDetail(emptyScene().tanks[0], getSpecies('oscar')!, { level: 'ok', text: '', more: [], inTank: 0 } as never, 'in').rows.some(r => r[0] === 'Albino form')).toBe(false);
    const ids = (q: string) => searchSpecies(q).map(s => s.id);
    expect(wantsAlbino('Albino cory')).toBe(true); expect(wantsAlbino('albinotic')).toBe(false);
    expect(ids('albino cory')).toEqual(ids('cory'));
    expect(ids('albino cory')).toContain('bronzecory');
    expect(ids('oscar albino')).toEqual(ids('oscar'));
    expect(ids('albino')).toEqual([]);
    const s2 = new Store(); addSpecies(s2, getSpecies('bronzecory')!, undefined, 100, true); expect(s2.tank.fish.some(f => f.albino)).toBe(false);
    expect(addPick([], 'bronzecory', true)[0].albino).toBeUndefined();
  });
  it('carrying animals between tanks keeps a held albino flag (the copy of a saved fish)', () => {
    const a = { fish: [fish('oscar', { albino: true })] }, b = { fish: [fish('oscar')] };
    carryAnimals(a as never, b as never); expect((b.fish[0] as { albino?: boolean }).albino).toBe(true);
    const T = { fish: [], pairs: undefined } as never; reconcileFish(T, [{ id: 'oscar', n: 1, albino: true } as never]);
    expect((T as { fish: { albino?: boolean }[] }).fish.every(f => f.albino)).toBe(true);   // a stock plan with the flag keeps it for R397
  });
});
