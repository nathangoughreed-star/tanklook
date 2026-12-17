// R267 Stage 0: the saved-tank gate for "delete the pre-build-B fish models" (research/design/R267-delete-old-models.md).
// Every later stage must keep this green. The corpus in test/fixtures/r267/ is FROZEN (scripts/r267-corpus.mjs wrote it once from the ids of
// 2026-12-16): one animal for every species id the app has ever had (124 fish, 43 non-fish, the bare build-B review looks), a female / albino /
// colour form / fin form of every species that has one, the R388 pair, ids that a later stage turns into aliases, a v1 file, and the same
// tanks as share links. A tank is "loaded" when parseScene keeps every animal with no warning, the species resolves to something drawable,
// and the file survives a share link round trip. Nothing here builds a 3D tank; it is the data half of "every saved tank keeps loading".
import { describe, expect, it } from 'vitest';
import { ALIASES, getSpecies, speciesOf, SPECIES } from '../src/data/species';
import { bodyPlan } from '../src/art/fishgen';
import fishLive from '../src/data/fishLive.json';
import speciesJson from '../src/data/species.json';
import { EXAMPLES } from '../src/examples';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { readShare, shareHash } from '../src/scene/share';

const fixtures = import.meta.glob('./fixtures/r267/*.json', { eager: true, import: 'default' }) as Record<string, any>;
const read = (f: string) => { const j = fixtures['./fixtures/r267/' + f]; if (!j) throw new Error('missing corpus file ' + f); return structuredClone(j); };
const links = read('share-links.json') as Record<string, string>;
const live = fishLive.live as Record<string, { look: string }>;
const anat = import.meta.glob('../src/data/fishart/*.anatomy.json', { eager: true, import: 'default' }) as Record<string, any>;
const photo = new Set(Object.values(anat).map(a => a?.anatomy?.render?.photo?.art).filter(Boolean));
const NONFISH = new Set(['land-invert', 'fw-invert', 'reptile', 'amphibian', 'sw-invert']);
type Raw = { id: string; cat?: string };
const rows = speciesJson.species as Raw[];

const names = ['species-all', 'variants', 'r388-flameangel-copperband', 'dogfood-review-looks'];

describe('R267 corpus: saved tanks that name any species id keep loading', () => {
  it('the corpus covers every species row (a new row must be added to the corpus by scripts/r267-corpus.mjs)', () => {
    const inCorpus = new Set(read('species-all.json').tanks[0].fish.map((f: { species: string }) => f.species));
    // rows added after 2026-12-16 are allowed to be missing; rows the corpus names must still exist (or be an alias)
    for (const id of inCorpus) expect(getSpecies(id as string), `${id} is in the corpus but no longer resolves: add an alias`).toBeTruthy();
    expect(inCorpus.size).toBeGreaterThanOrEqual(296);
    expect(rows.length + Object.keys(ALIASES).length).toBeGreaterThanOrEqual(296);   // 292 rows + 4 aliases (Stage B)
  });

  for (const name of names) it(`${name}.json opens with every animal and no warning`, () => {
    const raw = read(name + '.json'), want = raw.tanks[0].fish as { species: string; sex?: string; albino?: boolean; form?: string; finForm?: string }[];
    const { scene, warnings } = parseScene(raw);
    // R267 E2: the one allowed warning is the held-albino line (a saved albino:true of the 7 species keeps its flag and draws normal colour)
    const held = want.filter(w => w.albino && getSpecies(w.species)?.albinoHeld).length;
    expect(warnings).toEqual(held ? [`${held} albino animal${held === 1 ? ' is' : 's are'} shown in normal colour until their new models are ready.`] : []);
    const got = scene.tanks[0].fish;
    expect(got.length).toBe(want.length);
    want.forEach((w, i) => {
      // sex / albino / forms the file asked for are kept: nothing in a later stage may stop accepting them
      if (w.sex) expect(got[i].sex, `${w.species} female`).toBe('f');
      if (w.albino) expect(got[i].albino, `${w.species} albino`).toBe(true);
      if (w.form) expect(got[i].form, `${w.species} form ${w.form}`).toBe(w.form);
      if (w.finForm) expect(got[i].finForm, `${w.species} fin form ${w.finForm}`).toBe(w.finForm);
    });
  });

  it('an alias id (a deleted review row) opens as its species, and the alias map only points at real, listed species', () => {
    for (const [from, to] of Object.entries(ALIASES)) {
      expect(rows.some(r => r.id === from), `${from} is deleted, not both a row and an alias`).toBe(false);
      expect(SPECIES.some(s => s.id === to), `${from} -> ${to}`).toBe(true);
      const { scene, warnings } = parseScene({ ...read('r388-flameangel-copperband.json'), tanks: [{ ...read('r388-flameangel-copperband.json').tanks[0], fish: [{ id: 1, species: from }] }] });
      expect(warnings, from).toEqual([]);
      expect(scene.tanks[0].fish.map(f => f.species), from).toEqual([to]);
    }
  });

  it('every animal in the corpus resolves to a species with art, and a fish with art that can be drawn', () => {
    const problems: string[] = [];
    for (const name of names) for (const f of parseScene(read(name + '.json')).scene.tanks[0].fish) {
      const sp = speciesOf(f), base = getSpecies(f.species);
      if (!sp || !base) { problems.push(`${name}: ${f.species} resolves to nothing`); continue; }
      if (!sp.art) problems.push(`${name}: ${f.species} has no art`);
      const fish = !NONFISH.has((rows.find(r => r.id === f.species)?.cat) ?? 'fw-fish');
      // a fish draws either on a plan (the old model, until a stage retires it) or on its build-B look from fishLive.json (R388)
      if (fish && !bodyPlan(sp.art) && !photo.has(sp.art) && !live[base.id]) problems.push(`${name}: ${f.species} (${sp.art}) has no model`);
    }
    expect(problems).toEqual([]);
  });

  it('every full fish row has its build-B look live, and the look has a built model', () => {
    const fishRows = SPECIES.filter(s => !NONFISH.has(rows.find(r => r.id === s.id)?.cat ?? 'fw-fish') && !s.kind);
    expect(fishRows.length).toBeGreaterThanOrEqual(124);
    expect(fishRows.filter(s => !live[s.id]).map(s => s.id)).toEqual([]);
    for (const [id, e] of Object.entries(live)) expect(photo.has(getSpecies(e.look)?.art), `${id} -> ${e.look}`).toBe(true);
  });

  it('opening the tanks as share links gives the same tank as opening the files', async () => {
    for (const [name, hash] of Object.entries(links)) {
      const fromLink = await readShare(hash), fromFile = parseScene(read(name + '.json'));
      expect(fromLink.warnings, name).toEqual(fromFile.warnings);
      expect(fromLink.scene.tanks[0].fish.map(f => f.species), name).toEqual(fromFile.scene.tanks[0].fish.map(f => f.species));
    }
  });

  it('what the app saves from a corpus tank opens again (save -> open round trip)', async () => {
    for (const name of names) {
      const once = parseScene(read(name + '.json')).scene, twice = await readShare(await shareHash(once));
      expect(twice.warnings.filter(w => !/albino animal/.test(w)), name).toEqual([]);   // (the held-albino line repeats, R267 E2)
      expect(twice.scene.tanks[0].fish.length, name).toBe(once.tanks[0].fish.length);
    }
  });

  it('a version 1 file keeps its animals (only its removed edge mode may warn)', () => {
    const { scene, warnings } = parseScene(read('legacy-v1.json'));
    expect(scene.tanks[0].fish.map(f => f.species)).toEqual(['neon', 'guppy', 'angel', 'bronzecory']);
    expect(warnings.filter(w => /unknown species/.test(w))).toEqual([]);
  });

  it('the shipped example tanks open with every animal', () => {
    for (const x of EXAMPLES) {
      const raw = JSON.parse(SCENES[x.id]), { scene, warnings } = parseScene(raw);
      expect(warnings.filter(w => /unknown species/.test(w)), x.id).toEqual([]);
      // every animal the file holds is kept (parseScene may ADD one: a clownfish tank gets its host anemone)
      raw.tanks.forEach((t: { fish: { species: string }[] }, i: number) => {
        const got = new Map<string, number>(); for (const f of scene.tanks[i].fish) got.set(f.species, (got.get(f.species) ?? 0) + 1);
        for (const f of t.fish) got.set(f.species, (got.get(f.species) ?? 0) - 1);
        expect([...got].filter(([, n]) => n < 0).map(([id]) => id), `${x.id} tank ${i}`).toEqual([]);
      });
    }
  });
});
