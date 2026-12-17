// R413 (Nathan 2026-12-17): sex shows only for species sold by sex or significantly dimorphic; others have one row, one model, one size,
// a random stored sex, and no sex wording in any warning, care or group line.
import { describe, expect, it } from 'vitest';
import { CARE } from '../src/data/care';
import { NEEDS } from '../src/data/careNeeds';
import { DIMORPHISM, isDimorphic, randomSexOf, showsSex } from '../src/data/dimorphism';
import { HERP } from '../src/data/herpstock';
import { soldBySex } from '../src/data/soldSex';
import { SPECIES, fishTL, getSpecies, speciesOf } from '../src/data/species';
import { defaultScene } from '../src/scene/defaults';
import { herpCheck } from '../src/scene/herpcheck';
import { crowdWarnings } from '../src/scene/territory';
import { giveRandomSex } from '../src/scene/randomSex';
import { parseScene } from '../src/scene/validate';
import type { Fish } from '../src/scene/types';
import { notesOf, overWarn, picksFromTank, sexFish, startPick } from '../src/ui/stockPlanLogic';
import { comboTank } from './aqcompare.test';

const fish = (species: string, id = 1, extra: Partial<Fish> = {}): Fish => ({ id, species, x: 300, y: 150, depth: 150, yaw: 0, pitch: 0, roll: 0, bend: 0, ...extra });
const SEXWORD = /\b(males?|females?|sex\w*|ratio|harem)\b/i;

describe('R413 class table', () => {
  it('holds the 37 researched species: 11 significant, 17 modest, 6 none-known, 3 unclear', () => {
    const by = (c: string) => Object.entries(DIMORPHISM).filter(([, v]) => v === c).map(([k]) => k);
    expect([by('significant').length, by('modest').length, by('none-known').length, by('unclear').length]).toEqual([11, 17, 6, 3]);
    for (const id of Object.keys(DIMORPHISM)) expect(SPECIES.some(s => s.id === id), id).toBe(true);
    expect(isDimorphic('cpd')).toBe(true); expect(isDimorphic('convict')).toBe(false); expect(isDimorphic('labeo')).toBe(false); expect(isDimorphic('nosuch')).toBe(false);
  });
  it('shows sex for sold-by-sex species and the significant ones only', () => {
    for (const id of ['guppy', 'betta', 'peacock', 'cherrybarb', 'cpd', 'gourami', 'auratus', 'greenanole']) expect(showsSex(id), id).toBe(true);
    for (const id of ['convict', 'yellowlab', 'peacockgudgeon', 'peapuffer', 'angel', 'discus', 'frontosa', 'demasoni', 'labeo', 'dartfrog']) expect(showsSex(id), id).toBe(false);
  });
});

describe('R413 one row, one model, one size where sex is not shown', () => {
  it('no female look and no ratio for a modest or none-known species; kept for sold-by-sex and significant ones', () => {
    for (const id of ['convict', 'yellowlab', 'peacockgudgeon', 'peapuffer']) { const sp = getSpecies(id)!; expect(sp.female, id).toBeUndefined(); expect(sp.sexHidden, id).toBe(true); expect(CARE[id].sexed, id).toBeUndefined(); }
    for (const id of ['angel', 'frontosa', 'demasoni']) expect(CARE[id]?.sexed, id).toBeUndefined();
    for (const id of ['guppy', 'cpd', 'gourami', 'auratus', 'greenanole']) { expect(getSpecies(id)!.female, id).toBeDefined(); expect(CARE[id].sexed, id).toBeDefined(); }
  });
  it('a stored female of such a species is drawn and sized as the one look', () => {
    const c = getSpecies('convict')!;
    expect(speciesOf(fish('convict', 1, { sex: 'f' }))).toBe(c);
    expect(fishTL(fish('convict', 1, { sex: 'f' }), c)).toBe(c.tl);
    expect(fishTL(fish('cpd', 1, { sex: 'f' }), getSpecies('cpd')!)).toBe(getSpecies('cpd')!.female!.tl);   // significant: unchanged
    expect(fishTL(fish('guppy', 1, { sex: 'f' }), getSpecies('guppy')!)).toBe(getSpecies('guppy')!.female!.tl);   // sold sexed: unchanged
  });
  it('the start pick is one count, not a 2M / 4F split; sold-by-sex and significant species still split', () => {
    expect(startPick('convict').f).toBeUndefined(); expect(startPick('yellowlab').f).toBeUndefined();
    expect(startPick('cpd').f).toBeGreaterThan(0); expect(startPick('guppy').f).toBeGreaterThan(0);
  });
  it('picks read back from a tank are one count for a hidden species, split by tracked sex for the others', () => {
    const t = { fish: [fish('convict', 1, { gender: 'm' }), fish('convict', 2, { gender: 'f', sex: 'f' }), fish('cpd', 3, { gender: 'm' }), fish('cpd', 4, { gender: 'f' })], pairs: undefined } as never;
    const p = picksFromTank(t);
    expect(p.find(x => x.id === 'convict')).toMatchObject({ n: 2 }); expect(p.find(x => x.id === 'convict')!.f).toBeUndefined();
    expect(p.find(x => x.id === 'cpd')).toMatchObject({ n: 1, f: 1 });
  });
});

describe('R413 random stored sex', () => {
  it('is deterministic per species and animal id, and mixes', () => {
    expect(randomSexOf('convict', 7)).toBe(randomSexOf('convict', 7));
    const s = Array.from({ length: 60 }, (_, i) => randomSexOf('convict', i + 1));
    expect(s.filter(x => x === 'f').length).toBeGreaterThan(15); expect(s.filter(x => x === 'm').length).toBeGreaterThan(15);
  });
  it('is stored on an added animal of a hidden species, once, and never on a shown one; a stored sex is not overwritten', () => {
    const a = fish('convict', 5), b = fish('convict', 5); giveRandomSex(a, getSpecies('convict')); giveRandomSex(b, getSpecies('convict'));
    expect(a.gender).toBe(randomSexOf('convict', 5)); expect(b).toEqual(a);
    expect(a.sex === 'f').toBe(a.gender === 'f');
    const g = fish('guppy', 5); giveRandomSex(g, getSpecies('guppy')); expect(g.gender).toBeUndefined(); expect(g.sex).toBeUndefined();
    const k = fish('convict', 9, { sex: 'f', gender: 'm' }); giveRandomSex(k, getSpecies('convict')); expect(k).toMatchObject({ sex: 'f', gender: 'm' });
    const have = [fish('yellowlab', 11), fish('yellowlab', 12)]; sexFish(have, { id: 'yellowlab', n: 2 });
    expect(have.map(f => f.gender)).toEqual([randomSexOf('yellowlab', 11), randomSexOf('yellowlab', 12)]);
  });
  it('sexFish still writes the split for a shown species (cpd 1M / 2F)', () => {
    const have = [fish('cpd', 1), fish('cpd', 2), fish('cpd', 3)]; sexFish(have, { id: 'cpd', n: 1, f: 2 });
    expect(have.map(f => f.gender)).toEqual(['m', 'f', 'f']); expect(have.map(f => f.sex)).toEqual([undefined, 'f', 'f']);
  });
});

describe('R413 saved tanks keep their sex values', () => {
  it('a saved sex and gender on a hidden species survive a load untouched; the size is the one size', () => {
    const s = defaultScene();
    s.tanks[0].fish = [fish('convict', 1, { sex: 'f', gender: 'f' }), fish('convict', 2, { gender: 'm' }), fish('cpd', 3, { sex: 'f' }), fish('neon', 4, { sex: 'f' })];
    const t = parseScene(JSON.parse(JSON.stringify(s))).scene.tanks[0];
    expect(t.fish[0]).toMatchObject({ sex: 'f', gender: 'f' }); expect(t.fish[1].gender).toBe('m');
    expect(t.fish[2].sex).toBe('f');
    expect(t.fish[3].sex).toBeUndefined();   // a species with no female record: unchanged
    expect(fishTL(t.fish[0], getSpecies('convict')!)).toBe(getSpecies('convict')!.tl);
  });
});

describe('R413 no sex wording or sex verdicts for a species not sold by sex', () => {
  const unsexed = SPECIES.filter(s => !soldBySex(s.id));
  it('no group line, territory note, "beyond" line or care need names a sex or a ratio', () => {
    expect(unsexed.length).toBeGreaterThan(30);
    for (const sp of unsexed) {
      const c = CARE[sp.id]; if (!c) continue;
      for (const [k, v] of Object.entries(c.msg ?? {})) expect(v, `${sp.id} msg.${k}`).not.toMatch(SEXWORD);
      expect(c.territory?.note ?? '', `${sp.id} territory`).not.toMatch(SEXWORD);
      expect(c.beyond ?? '', `${sp.id} beyond`).not.toMatch(SEXWORD);
      for (const n of NEEDS[sp.id] ?? []) expect(n.text, `${sp.id} need`).not.toMatch(SEXWORD);
      const h = HERP[sp.sci]; if (h) expect(h.groupNeutral ?? 'none', sp.id).not.toMatch(SEXWORD);
    }
  });
  it('the ratio line is at most a grey tip, and a hidden species has none', () => {
    for (const sp of unsexed) { const r = notesOf({ id: sp.id, n: 3, f: 1 }).ratio; if (r) expect(r, sp.id).toMatch(/^Tip: /); }
    for (const id of ['convict', 'yellowlab', 'angel', 'frontosa']) expect(notesOf({ id, n: 3, f: 1 }).ratio, id).toBeUndefined();
    expect(notesOf({ id: 'cpd', n: 3, f: 3 }).ratio).toMatch(/^Tip: /);   // significant: the controls and the grey tip stay
  });
  it('sold-by-sex species keep their verdicts', () => {
    expect(notesOf({ id: 'guppy', n: 3 }).ratio).toMatch(/short on females/);
    expect(overWarn({ id: 'cockatoo', n: 3 }, 75)).toMatch(/males fight/);
  });
  it('an animal recorded male still counts against no males rule when the species is not sold by sex', () => {
    const t = comboTank({ name: '', tank: [48, 18, 21], stock: [['cpd', 60]] });
    expect(crowdWarnings(t).join()).not.toMatch(/male/i);
    for (const f of t.fish) f.gender = 'm';
    expect(crowdWarnings(t).join()).not.toMatch(/male/i);
  });
  it('herp lines: no male / female wording for a species not sold by sex; kept for one with no sold-by call', () => {
    const tank = (id: string, genders: ('m' | 'f')[]) => { const t = comboTank({ name: '', tank: [48, 18, 21], stock: [[id, genders.length]] }); t.fish.forEach((f, i) => { f.gender = genders[i]; }); return t; };
    const text = (id: string, g: ('m' | 'f')[]) => herpCheck(tank(id, g)).map(i => i.text).join(' | ');
    for (const id of ['greenanole', 'brownanole', 'dartfrog']) expect(text(id, ['m', 'm', 'f']), id).not.toMatch(SEXWORD);
    expect(text('leopardgecko', ['m', 'm'])).toMatch(/males fight/);   // no SOLD_BY call: unchanged
  });
});
