import { describe, expect, it } from 'vitest';
import { PLANT_EATERS, atRiskPlant, eatersOf } from '../src/data/plantEaters';
import { getSpecies } from '../src/data/species';
import { getTankModel } from '../src/data/tanks';
import { buildsFor, distinctBuilds, meetsNeeds, type Build } from '../src/scene/builds';
import { finishTiers } from '../src/scene/finish';
import { makeItem } from '../src/scene/items';
import { rankStyles } from '../src/scene/scapes';
import { tankFor, type AnimalCount } from '../src/scene/tankfit';
import { habitatView } from '../src/shell/logic/checks';
import type { TankSetup } from '../src/scene/types';

// B-12 (R314): the 8 plant-eating / uprooting species (9 roster ids: goldfish and comet are one species) and the safe controls.
const NOW = Date.parse('2026-12-05T12:00:00Z');
const EATERS = Object.keys(PLANT_EATERS), SAFE = ['cpo', 'mystery', 'bolivianram', 'molly', 'sae'];
const LIVE_OK = new Set(['anubias', 'fern', 'frogbit', 'salvinia', 'lettuce', 'redroot']);
const animalsOf = (id: string, n = 1): AnimalCount[] => [{ species: id, n }];
function buildOf(animals: AnimalCount[]): Build {
  const tf = tankFor(animals)!, bs = distinctBuilds(buildsFor(animals, getTankModel(tf.tank.id)!, NOW));
  return bs.filter(meetsNeeds)[0] ?? bs[0];
}
const planted = (S: TankSetup, variants = ['sword', 'stem', 'carpet']): TankSetup => {
  const T = structuredClone(S); T.items = T.items.filter(i => i.kind !== 'plant');
  variants.forEach((v, i) => T.items.push(makeItem(T.tank, v, 900 + i, 7 + i, T.tank.L * (i + 1) / (variants.length + 1), T.tank.D / 2)));
  return T;
};
const plantLines = (S: TankSetup) => habitatView(S, 'in').cats.flatMap(c => c.items).filter(i => /will be eaten or uprooted/.test(i.text));

describe('plant-eater table', () => {
  it('has the 9 roster ids, each with a real species, a habit, a quote and a source URL', () => {
    expect(EATERS.sort()).toEqual(['comet', 'convict', 'electricblueacara', 'goldfish', 'greenspotpuffer', 'jackdempsey', 'oscar', 'redclaw', 'silverdollar']);
    for (const [id, r] of Object.entries(PLANT_EATERS)) {
      expect(getSpecies(id), id).toBeTruthy();
      expect(r.url, id).toMatch(/^https:\/\/(www\.)?(seriouslyfish\.com\/species\/|aquariumcoop\.com\/blogs\/|fishkeeper\.co\.uk\/fish\/)/);
      expect(r.quote.length, id).toBeGreaterThan(20); expect(r.source, id).toBeTruthy();
    }
  });
  it('the safe species are not in it', () => { for (const id of SAFE) expect(eatersOf([id]), id).toEqual([]); });
  it('anubias, fern and floaters are safe; rooted, stem, carpet and moss plants are not', () => {
    for (const v of ['anubias', 'fern', 'frogbit', 'salvinia', 'lettuce', 'redroot']) expect(atRiskPlant(v), v).toBe(false);
    for (const v of ['sword', 'stem', 'carpet', 'crypt', 'moss', 'grass', 'hornwort', 'lotus']) expect(atRiskPlant(v), v).toBe(true);
  });
});

describe.each(EATERS)('%s', id => {
  const animals = animalsOf(id), build = buildOf(animals);
  it('no style returns the "nothing in it clashes" sentence, and each says why', () => {
    const ranked = rankStyles(animals);
    expect(ranked.length).toBeGreaterThan(0);
    for (const r of ranked) { expect(r.why.join(' | '), r.style).not.toMatch(/nothing in it clashes/); expect(r.why.join(' | '), r.style).toMatch(/anubias, Java fern and floating plants/); }
  });
  it('exactly one Plants advisory with rooted plants in the tank, none with none', () => {
    expect(plantLines(planted(build.setup))).toHaveLength(1);
    expect(plantLines(planted(build.setup, ['anubias', 'fern', 'frogbit']))).toHaveLength(0);
  });
  it('every generated finish keeps live plants to anubias, fern and floaters', () => {
    let n = 0;
    for (const f of finishTiers(build, NOW)) { n++; for (const i of f.setup.items) if (i.kind === 'plant') expect(LIVE_OK.has(i.variant) || !atRiskPlant(i.variant), `${f.finish?.tier}: ${i.variant}`).toBe(true); }
    expect(n).toBeGreaterThan(0);
  });
});

describe.each(SAFE)('safe control %s', id => {
  it('no Plants advisory and the "nothing clashes" reason is untouched', () => {
    const animals = animalsOf(id), tf = tankFor(animals);
    if (!tf) return;
    expect(plantLines(planted(buildOf(animals).setup))).toHaveLength(0);
    expect(rankStyles(animals).some(r => /anubias, Java fern and floating plants/.test(r.why.join(' ')))).toBe(false);
  });
});
