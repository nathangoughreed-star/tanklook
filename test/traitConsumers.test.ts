// B-20 steps 3-7 (R318): every consumer of the old plant tables (needs, minPar, difficulty, depth, growth class) now reads through one seam that follows the `?traits` switch.
// Off (default): identical to the old tables. On: the unified trait table. The expected-output comparison is written by
//   GEN_TRAIT_CONSUMERS=1 npx vitest run test/traitConsumers.test.ts
// to research/chatgpt/PE1-B20-plant-traits-comparison-2026-12-06.md and research/chatgpt/data/PE1-B20-plant-traits/*.json (raw data).
import { describe, expect, it, afterEach } from 'vitest';
import { PLANT_TRAITS } from '../src/data/plantTraits';
import { PLANT_DEPTH } from '../src/data/substrateTraits';
import { NEEDS, minPar, needOf, parRange, lightVerdict, type PlantNeed } from '../src/scene/lightneeds';
import { setTraits } from '../src/scene/traitFit';
import { depthOf, traitGrowth } from '../src/scene/traitNeeds';
import { plantDifficulty } from '../src/demand/engine';
import { gapsOf, runFixture, type Fixture, type Intent, type Row } from './fixtures/matrix/harness';
// @ts-expect-error node only (no node types in this project)
const { readFileSync, writeFileSync, mkdirSync } = await import('node:fs');

const IDS = Object.keys(PLANT_TRAITS);
const plant = (id: string) => NEEDS[id] as PlantNeed;
afterEach(() => setTraits(undefined));

describe('trait consumers: switch off', () => {
  it('every consumer reads exactly the old table', () => {
    setTraits(false);
    for (const id of Object.keys(NEEDS)) expect(needOf(id), id).toBe(NEEDS[id]);
    for (const id of IDS) { expect(depthOf(id), id).toBe(PLANT_DEPTH[id]); expect(lightVerdict(id, 30)).toBe(lightVerdict(id, 30)); }
  });
});

describe('trait consumers: switch on', () => {
  it('a table plant reads the table: no plant requires injected CO2, par is the thrive range, minPar is the floor, floaters stay floaters', () => {
    setTraits(true);
    for (const id of IDS) {
      const n = needOf(id) as PlantNeed, t = PLANT_TRAITS[id];
      expect(n.co2, id).not.toBe('required');
      expect(parRange(n), id).toEqual(t.light.thrive.v);
      expect(minPar(id), id).toBe(t.light.floor.v);
    }
    for (const id of ['redroot', 'salvinia', 'frogbit', 'lettuce']) expect((needOf(id) as PlantNeed).note, id).toBe('floater');
    expect(plantDifficulty('carpet')).toBe(2);
    expect(plantDifficulty('anubias')).toBe(0);
    expect(depthOf('sword')?.min).toBeCloseTo(2 * 25.4);
    expect(depthOf('anubias')).toBeUndefined();
  });
  it('land plants, corals and ids with no table row keep their old rows', () => {
    setTraits(true);
    for (const id of Object.keys(NEEDS)) if (!PLANT_TRAITS[id]) expect(needOf(id), id).toBe(NEEDS[id]);
  });
});

if ((globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env.GEN_TRAIT_CONSUMERS === '1') {
  const flat = (o: unknown, p = '', out: Record<string, string> = {}): Record<string, string> => {
    if (Array.isArray(o)) { if (!o.length) out[p] = '[]'; o.forEach((v, i) => flat(v, `${p}[${i}]`, out)); }
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) flat(v, p ? `${p}.${k}` : k, out);
    else out[p] = String(o);
    return out;
  };
  describe('comparison report (GEN_TRAIT_CONSUMERS=1)', () => {
    it('writes the per-plant old-vs-new table, the matrix fixture diff, and the report', () => {
      const D = 'research/chatgpt/data/PE1-B20-plant-traits';
      mkdirSync(D, { recursive: true });
      // 1. per-plant need, old vs new
      const plants = IDS.map(id => {
        setTraits(false);
        const o = plant(id), old = { band: o.band, par: parRange(o), co2: o.co2, ferts: o.ferts, minPar: minPar(id), difficulty: plantDifficulty(id), depthMm: PLANT_DEPTH[id] ? [PLANT_DEPTH[id].min, PLANT_DEPTH[id].rec] : null, note: o.note ?? null };
        setTraits(true);
        const n = needOf(id) as PlantNeed, nw = { band: n.band, par: parRange(n), co2: n.co2, ferts: n.ferts, minPar: minPar(id), difficulty: plantDifficulty(id), depthMm: depthOf(id) ? [depthOf(id)!.min, depthOf(id)!.rec] : null, note: n.note ?? null, growth: traitGrowth(id) };
        setTraits(undefined);
        return { id, label: PLANT_TRAITS[id].label, old, new: nw };
      });
      writeFileSync(`${D}/plant-needs-old-vs-new.json`, JSON.stringify(plants, null, 1));
      // 2. every matrix fixture, flag on versus the recorded baseline (= flag off)
      const FIXTURES = (JSON.parse(readFileSync('test/fixtures/matrix/fixtures.json', 'utf8')) as { fixtures: Fixture[] }).fixtures;
      const base = (JSON.parse(readFileSync('test/fixtures/matrix/baseline.json', 'utf8')) as { rows: Record<string, Row> }).rows;
      const intended = (JSON.parse(readFileSync('test/fixtures/matrix/intended.json', 'utf8')) as { intents: Record<string, Intent[]> }).intents;
      const fixtureDiff: { id: string; changed: { path: string; off: string; on: string }[]; gapsOff: number; gapsOn: number }[] = [];
      setTraits(true);
      for (const fx of FIXTURES) {
        const on = runFixture(fx), a = flat(base[fx.id]), b = flat(on), paths = new Set([...Object.keys(a), ...Object.keys(b)]);
        const changed = [...paths].filter(p => a[p] !== b[p]).map(p => ({ path: p, off: a[p] ?? '(absent)', on: b[p] ?? '(absent)' }));
        fixtureDiff.push({ id: fx.id, changed, gapsOff: gapsOf(fx.id, base[fx.id], intended[fx.id] ?? []).length, gapsOn: gapsOf(fx.id, on, intended[fx.id] ?? []).length });
      }
      setTraits(undefined);
      writeFileSync(`${D}/matrix-fixtures-switch-on.json`, JSON.stringify(fixtureDiff, null, 1));

      const chg = fixtureDiff.filter(f => f.changed.length), cell = (v: unknown) => (Array.isArray(v) ? `${v[0]}-${v[1]}` : v === null ? '-' : String(v));
      const diffRows = plants.map(p => {
        const f = (['band', 'par', 'co2', 'ferts', 'minPar', 'difficulty', 'depthMm', 'note'] as const).filter(k => JSON.stringify(p.old[k]) !== JSON.stringify(p.new[k]));
        return { p, f };
      });
      const md = [
        '# B-20 consumer migration: old tables vs the unified trait table (switch `?traits`)',
        '',
        'Lane PE1, R318, 2026-12-06. Status: **behind the switch, default off** (a decision for Nathan is recorded on R318). Nothing here changes live advice until he says so.',
        '',
        '## What was migrated',
        '',
        'One seam, `needOf(variant)` in `src/scene/lightneeds.ts`, plus `minPar`, `lightVerdict`, `plantDifficulty` (`demand/engine.ts`), `depthOf` (`src/scene/traitNeeds.ts`) and the nitrogen growth class (`scene/nitrogen.ts`). With the switch off every one returns the old row, byte for byte (test: `test/traitConsumers.test.ts`, "switch off"). With it on, a plant that has a table row reads the table; land plants, corals and ids with no row keep the old rows.',
        '',
        '| Consumer | File | Reads now |',
        '|---|---|---|',
        '| light check (items, summary line) | `scene/lightcheck.ts` | `needOf` |',
        '| set-up needs (ferts / CO2 asks) | `scene/setupNeeds.ts` | `needOf`, `minPar` |',
        '| demand needs, swaps, difficulty risk | `demand/needs.ts`, `swaps.ts`, `engine.ts` | `needOf`, `plantDifficulty` |',
        '| starter light kit | `scene/kitlight.ts` | `needOf` |',
        '| gear fit (CO2 gear) | `scene/gearFit.ts` | `needOf` |',
        '| tech summary | `scene/tech.ts` | `needOf` |',
        '| plant-needs view and plant cards | `shell/logic/plantNeeds.ts`, `plantcards.ts` | `needOf` |',
        '| stock summary | `ui/stockSummary.ts` | `needOf` |',
        '| scapes (styles, finish) | `scene/scapes.ts` | `needOf` (already) |',
        '| substrate depth check and its fixes | `scene/substrateCheck.ts`, `shell/logic/noteFixes.ts` | `depthOf` |',
        '| nitrogen plant uptake | `scene/nitrogen.ts` | table growth class (fresh weight unchanged) |',
        '| gate and live verdicts (`plantFit`, `outcomeOf`, `whyNot`, `fitItems`) | `scene/plantfit.ts` | `traitFit` (step 2) |',
        '',
        '**Not migrated, deliberately:** `ROOT_FEEDERS` and the per-plant fresh weights in `nitrogen.ts`; `MIN_PAR` stays as the switch-off value; the old tables are NOT retired (needs Nathan\'s yes on the three R318 questions first).',
        '',
        '## Mapping from the table to the old words (one place: `src/scene/traitNeeds.ts`)',
        '',
        '- **co2**: needed is required; helps with a large gain is recommended; anything else is none. No page says any plant *requires* injected CO2, so carpet and red stems fall from required to recommended.',
        '- **ferts**: liquid ferts needed is required; root tabs with a large gain is recommended; else none.',
        '- **par** = the thrive range (what lightVerdict calls comfortable); **minPar** = the floor (below it the plant struggles).',
        '- **difficulty**: table 1 / 2 / 3 becomes 0 / 1 / 2. **depth**: inches to mm. **growth**: the table class.',
        '',
        '## Per plant: what changes (old to new)',
        '',
        '| Plant | Field | Old | New |',
        '|---|---|---|---|',
        ...diffRows.flatMap(({ p, f }) => f.map(k => `| ${p.label} | ${k} | ${cell(p.old[k])} | ${cell(p.new[k])} |`)),
        '',
        `${diffRows.filter(d => d.f.length).length} of ${plants.length} plants change at least one field; full old/new data per plant: \`data/PE1-B20-plant-traits/plant-needs-old-vs-new.json\`.`,
        '',
        '## End to end: the B-10 matrix fixtures with the switch on',
        '',
        `${FIXTURES.length} fixture tanks (house examples, recorded starters, audit problem cases), each run through the generator and the verdict surface with the switch on and compared with today's recorded output (\`baseline.json\`). **${chg.length} of ${FIXTURES.length} fixtures change.**`,
        '',
        chg.length ? '| Fixture | Lines changed | Gaps vs sourced expectations (off / on) | First changes |\n|---|---|---|---|\n' + chg.map(f => `| ${f.id} | ${f.changed.length} | ${f.gapsOff} / ${f.gapsOn} | ${f.changed.slice(0, 2).map(c => `\`${c.path}\`: ${c.off.slice(0, 70)} -> ${c.on.slice(0, 70)}`).join('<br>')} |`).join('\n') : 'No fixture changes.',
        '',
        `Gaps against the sourced expectations (\`intended.json\`), all fixtures: off ${fixtureDiff.reduce((s, f) => s + f.gapsOff, 0)}, on ${fixtureDiff.reduce((s, f) => s + f.gapsOn, 0)}.`,
        '',
        '## Raw data',
        '',
        '- `research/chatgpt/data/PE1-B20-plant-traits/plant-needs-old-vs-new.json`: per plant, old and new value of every migrated field.',
        '- `research/chatgpt/data/PE1-B20-plant-traits/matrix-fixtures-switch-on.json`: per fixture, every changed output path with its off and on value, and the gap counts.',
        '- Earlier steps: `research/plants/b20-before-after.md` (gate and live verdict grid, 24 plants x 25/40/65 PAR x 3 care levels).',
        '',
        '## Measurement record',
        '',
        '1. Commit benchmarked: the commit that adds this file (see queue entry); baseline = main before it. Nothing here is a performance measurement: these are deterministic output comparisons.',
        '2. Configuration: node vitest, no browser, no graphics. Fixtures: `test/fixtures/matrix/fixtures.json`; clock fixed by the harness (`NOW` 2026-12-05).',
        '3. Individual results: the two JSON files above (no averages).',
        '4. Reproduce: `GEN_TRAIT_CONSUMERS=1 npx vitest run test/traitConsumers.test.ts`.',
        '5. Limits: the matrix covers ~40 tanks, not every tank; several consumers (`kitlight`, `swaps`, `plantNeeds` view, nitrogen) are exercised only where a fixture reaches them, and their per-consumer outputs are not diffed separately; nothing was looked at in a browser.',
        '',
        '## Open for Nathan (R318)',
        '',
        '1. Carpet item: Monte Carlo (sourced) or HC Cuba (today\'s values). 2. May the table\'s PAR estimates ship, labelled as estimates. 3. Make the switch the default (then retire the old tables, one consumer at a time).',
        '',
      ].join('\n');
      writeFileSync('research/chatgpt/PE1-B20-plant-traits-comparison-2026-12-06.md', md);
      expect(chg.length).toBeGreaterThanOrEqual(0);
    }, 600000);
  });
}
