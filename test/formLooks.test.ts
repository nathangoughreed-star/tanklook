import { describe, it, expect } from 'vitest';
import { ALBINO, FORM_LOOKS, formLookLive, getSpecies, hasForm, speciesOf } from '../src/data/species';
import { parseScene } from '../src/scene/validate';
import { emptyScene } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { selectionView, setForm } from '../src/shell/logic/animals';

const anat = import.meta.glob('../src/data/fishart/*.anatomy.json', { eager: true, import: 'default' }) as Record<string, any>;
const fish = (id: string, extra: object = {}) => ({ id: 1, species: id, x: 100, y: 100, depth: 100, yaw: 0, pitch: 0, roll: 0, bend: 0, ...extra });

describe('R147: colour forms drawn from their own build-B sheet (formLooks.json)', () => {
  it('every entry is a real colour form (or albino of an albino species) with a built build-B model of the same fish', () => {
    expect(FORM_LOOKS.length).toBeGreaterThan(0);
    for (const e of FORM_LOOKS) {
      const s = getSpecies(e.species), l = getSpecies(e.look);
      expect(s, e.species).toBeTruthy(); expect(l, e.look).toBeTruthy();
      expect(e.form === ALBINO ? !!s!.albino : hasForm(e.species, 'colour', e.form), `${e.species}:${e.form}`).toBe(true);
      expect(l!.sci, `${e.species}:${e.form} -> ${e.look}`).toBe(s!.sci);
      expect(anat[`../src/data/fishart/${l!.art}.anatomy.json`]?.anatomy?.render?.photo?.art, e.look).toBe(l!.art);
      if (e.approved) expect(e.approved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('discus red-turquoise and green swordtail are the first entries', () => {
    const m = new Map(FORM_LOOKS.map(e => [`${e.species}:${e.form}`, e.look]));
    expect(m.get('discus:red-turquoise')).toBe('discusc');
    expect(m.get('swordtail:green')).toBe('swordtailb');
  });

  it('before its images load a form keeps the repaint; once live it draws the look; a fin form or a female keeps the repaint', () => {
    const before = speciesOf({ species: 'swordtail', form: 'green' })!;
    expect(before.art).toContain('~f:green:');
    expect(formLookLive('swordtail', 'green', 'swordtailb')).toBe(true);
    const l = getSpecies('swordtailb')!, now = speciesOf({ species: 'swordtail', form: 'green' })!;
    expect([now.art, now.aspect, now.look]).toEqual([l.art, l.aspect, l.look]);
    expect(now.tl).toBe(getSpecies('swordtail')!.tl);   // sized by the species, care stays the species'
    expect(now.id).toBe('swordtail');
    expect(speciesOf({ species: 'swordtail', form: 'green', finForm: 'hifin' })!.art).toContain('~f:green:hifin');
    expect(speciesOf({ species: 'swordtail', sex: 'f', form: 'green' })!.art).toContain('~f:green:');
    expect(speciesOf({ species: 'swordtail', form: 'wag' })!.art).toContain('~f:wag:');   // other forms untouched
    expect(speciesOf({ species: 'swordtail' })!.art).toBe(getSpecies('swordtail')!.art);
  });

  it('refuses a form the species does not have, an unknown look, or albino of a species without one', () => {
    expect(formLookLive('discus', 'bogus', 'discusc')).toBe(false);
    expect(formLookLive('discus', 'red-turquoise', 'nope')).toBe(false);
    expect(formLookLive('discus', ALBINO, 'discusc')).toBe(false);
  });

  it('an albino sheet draws the albino form when live', () => {
    const a = speciesOf({ species: 'oscar', albino: true })!;
    expect(a.look).toBe('oscar~a');
    expect(formLookLive('oscar', ALBINO, 'oscarb')).toBe(true);
    expect(speciesOf({ species: 'oscar', albino: true })!.art).toBe(getSpecies('oscarb')!.art);
  });
});

describe('R147: albino is a colour form in the menu', () => {
  it('listed last under Colour for albino species, own menu for albino-only species, none for others', () => {
    const st = new Store(); st.edit(s => { s.fish = [fish('angel'), fish('angel', { id: 2 }), fish('bronzecory', { id: 3 }), fish('neon', { id: 4 })] as never; });
    const v = (id: number) => selectionView(st.tank, id, 'in')!;
    const col = v(1).forms!.axes.find(a => a.axis === 'colour')!;
    expect(col.list.at(-1)).toMatchObject({ id: ALBINO, name: 'Albino' });
    expect(col.list.at(-1)!.art).toBe(getSpecies('angel')!.albinoForm!.art);
    expect(v(3).forms!.axes.map(a => a.axis)).toEqual(['colour']);
    expect(v(3).forms!.axes[0].list.map(x => x.id)).toEqual(['', ALBINO]);
    expect(v(4).forms).toBeNull();
  });

  it('picking Albino sets the saved flag (never form: albino); a colour or Standard clears it; just-this-one works', () => {
    const st = new Store(); st.edit(s => { s.fish = [fish('angel'), fish('angel', { id: 2 })] as never; });
    const on = (id: number) => selectionView(st.tank, id, 'in')!.forms!.axes[0].on;
    st.select(1); setForm(st, 'colour', 'koi'); setForm(st, 'colour', ALBINO);
    expect(st.tank.fish.every(f => f.albino && !f.form)).toBe(true); expect(on(1)).toBe(ALBINO);
    setForm(st, 'colour', 'gold', false); expect(st.tank.fish.map(f => [f.form, !!f.albino])).toEqual([['gold', false], [undefined, true]]);
    setForm(st, 'colour', ''); expect(st.tank.fish.some(f => f.form || f.albino)).toBe(false);
    st.edit(s => { s.fish = [fish('neon')] as never; }); st.select(1); setForm(st, 'colour', ALBINO); expect(st.tank.fish[0].albino).toBeUndefined();
  });

  it('a saved tank with the old albino flag loads albino and shows Albino ticked', () => {
    const S = emptyScene(); S.tanks[0].fish = [fish('oscar', { albino: true })] as never;
    const back = parseScene(JSON.parse(JSON.stringify(S))).scene;
    expect(back.tanks[0].fish[0].albino).toBe(true);
    const st = new Store(); st.edit(s => { s.fish = back.tanks[0].fish; });
    expect(selectionView(st.tank, 1, 'in')!.forms!.axes[0].on).toBe(ALBINO);
  });
});
