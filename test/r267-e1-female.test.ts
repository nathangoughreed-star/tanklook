// R267 Stage E1: a fish's female has no picture of her own any more (species.json `female` is only `{tl}`; the 25 `<id>_f` plans are gone).
// She is drawn with her species' look at the female size; every sex mechanic (size, toggle, rows, advice) is untouched.
import { describe, expect, it } from 'vitest';
import { getSpecies, goLive, speciesOf, fishTL } from '../src/data/species';
import { bodyPlan, artMeta } from '../src/art/fishgen';
import { formArt, FORMS } from '../src/art/forms';
import fishLive from '../src/data/fishLive.json';
import speciesJson from '../src/data/species.json';
import { showsSex } from '../src/data/dimorphism';

const live = (fishLive as any).live as Record<string, { look: string }>;
const rows = (speciesJson.species as any[]).filter(r => r.female);
const allFishRows = rows.filter(r => live[r.id]);
// R413 (2026-12-17): a species whose sex the app does not show (not sold by sex, not significantly dimorphic) has no separate female look or size
const fishRows = allFishRows.filter(r => showsSex(r.id));

describe('R267 E1: female pictures', () => {
  it('25 fish have a female, none with its own art; the 4 non-fish keep theirs', () => {
    expect(allFishRows.length).toBe(25);
    for (const r of allFishRows) expect(r.female.art, r.id).toBeUndefined();
    for (const r of allFishRows.filter(r => !showsSex(r.id))) { expect(getSpecies(r.id)!.female, r.id).toBeUndefined(); expect(getSpecies(r.id)!.sexHidden, r.id).toBe(true); }
    for (const r of rows.filter(r => !live[r.id])) expect(r.female.art, r.id).toBeTruthy();
  });
  it('she is the species look at the female size, with her sex mechanics intact', () => {
    for (const r of fishRows) {
      const sp = getSpecies(r.id)!, f = sp.female!;
      expect(f.sex, r.id).toBe('f'); expect(f.tl, r.id).toBe(r.female.tl); expect(f.art, r.id).toBe(sp.art);
      expect(f.look, r.id).toBe(r.id + '~f');
      expect(speciesOf({ species: r.id, sex: 'f' }), r.id).toBe(f);
      expect(fishTL({ sex: 'f' }, sp), r.id).toBe(r.female.tl);
      expect(bodyPlan(f.art) ?? artMeta(f.art), r.id).toBeTruthy();
    }
  });
  it('goLive moves her with the species, and her forms keep a plan (female strength)', () => {
    for (const r of fishRows) {
      const sp = getSpecies(r.id)!, f = sp.female!, oldArt = sp.art;
      if (!goLive(r.id, live[r.id].look)) continue;   // already live in an earlier test file's module state: nothing to check
      expect(f.art, r.id).toBe(sp.art); expect(f.aspect, r.id).toBe(sp.aspect);
      expect(f.formBase, r.id).toBe(oldArt);
      const F = FORMS[r.id]; if (!F) continue;
      const c = F.colour[0].id, fs = speciesOf({ species: r.id, sex: 'f', form: c })!;
      expect(fs.art, r.id).toBe(formArt(oldArt, c, undefined, true));
      expect(bodyPlan(fs.art), r.id).toBeTruthy(); expect(artMeta(fs.art), r.id).toBeTruthy();
      expect(speciesOf({ species: r.id, form: c })!.art, r.id).toBe(formArt(oldArt, c));   // the male's form is unchanged
    }
  });
});
