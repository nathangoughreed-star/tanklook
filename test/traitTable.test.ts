// B-20 (R318): the unified plant trait table and its one evaluation (src/scene/traitFit.ts). ON by default since 2026-12-06 (Nathan D4 via C35); `?traits=0` is the off-ramp.
//   npx vitest run test/traitTable.test.ts                       checks
//   GEN_TRAIT_REPORT=1 npx vitest run test/traitTable.test.ts    also rewrites research/plants/b20-before-after.md, test/fixtures/plant-old-verdicts.json (the ?traits=0 off-ramp) and test/fixtures/plant-new-verdicts.json (the default)
import { describe, expect, it, afterEach } from 'vitest';
import { PLANT_TRAITS, SOURCES } from '../src/data/plantTraits';
import { NEEDS, RESPONSE, isLand } from '../src/scene/lightneeds';
import { fits, gateFits, outcomeOf, plantFit, whyNot, type FitInputs } from '../src/scene/plantfit';
import { setTraits, traitFit, traitsOn } from '../src/scene/traitFit';
import type { GrowFeed } from '../src/scene/types';
// @ts-expect-error node only (no node types in this project)
const { readFileSync, writeFileSync } = await import('node:fs');

const IDS = Object.keys(PLANT_TRAITS), CARES: GrowFeed[] = ['low', 'ferts', 'co2'], PARS = [10, 15, 20, 25, 30, 40, 50, 65, 80, 100, 150], PAR3 = [25, 40, 65];
const inputs = (par: number, care: GrowFeed): FitInputs => ({ par, co2: care === 'co2' ? 'inject' : 'none', liquid: care !== 'low', rootTabs: care !== 'low', substrate: 'sand' });
afterEach(() => setTraits(undefined));

describe('trait table', () => {
  it('has a row for every library aquatic plant (the plant-fit gate list), each on at least two pages read', () => {
    for (const [k, n] of Object.entries(NEEDS)) { if (isLand(n) || 'dosing' in n || (n as { note?: string }).note === 'succulent') continue; expect(PLANT_TRAITS[k], k).toBeTruthy(); }
    expect(IDS.length).toBe(24);
    for (const [k, t] of Object.entries(PLANT_TRAITS)) { expect(t.sources.length, k).toBeGreaterThanOrEqual(2); for (const s of t.sources) expect(SOURCES[s], k).toMatch(/^https:\/\//); }
  });
  it('every sourced field names pages; estimates are marked', () => {
    for (const [k, t] of Object.entries(PLANT_TRAITS)) for (const f of ['co2', 'root', 'substrate', 'temperature', 'pH', 'growth', 'difficulty'] as const) {
      const c = t[f]; if (c.st === 'sourced' || c.st === 'single-source') expect(c.src.length, `${k}.${f}`).toBeGreaterThan(0);
      if (c.v === null) expect(c.st === 'not-applicable' || c.st === 'unsourced', `${k}.${f}`).toBe(true);
    }
    for (const [k, t] of Object.entries(PLANT_TRAITS)) { expect(t.light.floor.est, k).toBe(true); expect(t.light.thrive.est, k).toBe(true); } // no page gives PAR
  });
  it("the table equals today's RESPONSE field by field, except the listed corrections", () => {
    // fields the table corrects on the sources (research/sprint-2026-12-04/B20-plant-trait-schema.md section 6); anything else must match exactly
    const rootOK = new Set(['crypt', 'balansae', 'sword', 'ozelot', 'grass', 'sagittaria', 'lotus', 'hairgrass']); // root 'needed' refuted: helps
    const co2Fix = new Set(['stemred']); // CO2 'needed' not supported for A. reineckii
    const carpetFix = new Set(['carpet']); // D4 (Nathan 2026-12-06): the carpet item is Monte Carlo, with its own sourced numbers (floor, thrive, algaeOver, liquid ferts), not the old HC Cuba ones
    const diffs: string[] = [];
    for (const k of IDS) {
      const r = RESPONSE[k], t = PLANT_TRAITS[k];
      if (t.light.floor.v !== r.floor && !carpetFix.has(k)) diffs.push(`${k}.floor`);
      if (JSON.stringify(t.light.thrive.v) !== JSON.stringify(r.thrive) && !carpetFix.has(k)) diffs.push(`${k}.thrive`);
      if ((t.light.algaeOver.v ?? undefined) !== r.algaeOver && !carpetFix.has(k)) diffs.push(`${k}.algaeOver`);
      const rn = t.root.v!.need; if (rn !== r.root && !(rootOK.has(k) && r.root === 'needed' && rn === 'helps')) diffs.push(`${k}.root`);
      const cn = t.co2.v!.need; if (cn !== r.co2 && !(co2Fix.has(k) && r.co2 === 'needed' && cn === 'helps')) diffs.push(`${k}.co2`);
      if ((t.liquidFerts.v ?? 'none') !== r.liquid && !carpetFix.has(k)) diffs.push(`${k}.liquid`);
    }
    expect(diffs).toEqual([]);
  });
});

describe('the trait switch is on by default; ?traits=0 changes nothing from the old verdicts', () => {
  it('on by default (no ?traits in a test run), off with the override', () => { expect(traitsOn()).toBe(true); setTraits(false); expect(traitsOn()).toBe(false); });
  it('new default verdicts are exactly the recorded ones (outcomeOf, whyNot, plantFit over the grid)', () => {
    const rec = JSON.parse(readFileSync('test/fixtures/plant-new-verdicts.json', 'utf8')) as Record<string, string>;
    for (const k of IDS) for (const c of CARES) for (const p of PARS) {
      const o = outcomeOf(k, p, c), w = whyNot(k, p, c), g = plantFit(k, inputs(p, c));
      expect(`${o.state}/${o.why}/${o.short}|${w ? w.kind : '-'}|${g.state}`, `${k} ${c} ${p}`).toBe(rec[`${k}|${c}|${p}`]);
    }
  });
  it('old verdicts (?traits=0) are exactly the recorded ones (outcomeOf, whyNot, plantFit over the grid)', () => {
    setTraits(false);
    const rec = JSON.parse(readFileSync('test/fixtures/plant-old-verdicts.json', 'utf8')) as Record<string, string>;
    for (const k of IDS) for (const c of CARES) for (const p of PARS) {
      const o = outcomeOf(k, p, c), w = whyNot(k, p, c), g = plantFit(k, inputs(p, c));
      expect(`${o.state}/${o.why}/${o.short}|${w ? w.kind : '-'}|${g.state}`, `${k} ${c} ${p}`).toBe(rec[`${k}|${c}|${p}`]);
    }
  });
});

describe('one evaluation (switch on)', () => {
  it('advice and gate disagree in 0 of 792 cells', () => {
    setTraits(true); let bad = 0;
    for (const k of IDS) for (const c of CARES) for (const p of PARS) if (fits(k, p, c) !== gateFits(plantFit(k, inputs(p, c)).state)) bad++;
    expect(bad).toBe(0);
  });
  it('too bright never yields a struggle (except marimo, whose sourced hard limit RESPONSE.harm.brightPar keeps its old rule)', () => {
    setTraits(true);
    for (const k of IDS) for (const c of CARES) for (const p of [150, 250, 400]) { if (k === 'marimo') continue; const o = outcomeOf(k, p, c); expect(o.state === 'struggle' && o.why === 'bright', `${k} ${c} ${p}`).toBe(false); }
  });
  it('86 F flags exactly the five sourced plants; hornwort is not flagged at 82 F; vallisneria is a caution, not harmed', () => {
    setTraits(true);
    const flagged = (tempF: number) => IDS.filter(k => traitFit(k, { ...inputs(40, 'co2'), tempF }).cautions.some(c => c.includes('°F'))).sort();
    expect(flagged(86)).toEqual(['buce', 'carpet', 'hairgrass', 'ludwigia', 'marimo']);
    expect(flagged(82)).not.toContain('hornwort');
    const v = traitFit('grass', { ...inputs(40, 'co2'), co2: 'liquid' }); expect(v.state).not.toBe('harmed'); expect(v.cautions.join()).toMatch(/liquid carbon/);
    expect(traitFit('anacharis', { ...inputs(40, 'co2'), co2: 'liquid' }).cautions.join()).toMatch(/liquid carbon/);
    expect(plantFit('hornwort', { ...inputs(40, 'co2'), tempF: 82 }).state).not.toBe('harmed');
  });
  it('the B-13 carpet cases still hold, and root tabs no longer hide the beginner plants at low-tech', () => {
    setTraits(true);
    const base = { par: 65, co2: 'inject' as const, liquid: true, rootTabs: false };
    expect(plantFit('carpet', { ...base, substrate: 'soil' }).state).toBe('thrives');
    expect(plantFit('carpet', { ...base, substrate: 'gravel' }).state).toBe('struggles');
    for (const k of ['crypt', 'sword', 'grass', 'sagittaria']) expect(gateFits(plantFit(k, { ...inputs(30, 'low'), substrate: 'gravel' }).state), k).toBe(true);
  });
});

describe('report (GEN_TRAIT_REPORT=1)', () => {
  it('regenerates the old-verdict record and the before/after report', () => {
    if (!(globalThis as unknown as { process?: { env: Record<string, string> } }).process?.env.GEN_TRAIT_REPORT) return;
    const rec: Record<string, string> = {}, recNew: Record<string, string> = {};
    for (const [on, dst] of [[false, rec], [true, recNew]] as const) { setTraits(on); for (const k of IDS) for (const c of CARES) for (const p of PARS) { const o = outcomeOf(k, p, c), w = whyNot(k, p, c), g = plantFit(k, inputs(p, c)); dst[`${k}|${c}|${p}`] = `${o.state}/${o.why}/${o.short}|${w ? w.kind : '-'}|${g.state}`; } }
    setTraits(undefined);
    writeFileSync('test/fixtures/plant-old-verdicts.json', JSON.stringify(rec) + '\n'); writeFileSync('test/fixtures/plant-new-verdicts.json', JSON.stringify(recNew) + '\n');
    const oldO: Record<string, string> = {}, newO: Record<string, string> = {}, oldG: Record<string, string> = {}, newG: Record<string, string> = {};
    const key = (k: string, c: string, p: number) => `${k}|${c}|${p}`;
    for (const on of [false, true]) { setTraits(on); for (const k of IDS) for (const c of CARES) for (const p of PAR3) { (on ? newO : oldO)[key(k, c, p)] = outcomeOf(k, p, c).state; (on ? newG : oldG)[key(k, c, p)] = plantFit(k, inputs(p, c)).state; } }
    setTraits(undefined);
    const cells = Object.keys(oldO), chg = cells.filter(x => oldO[x] !== newO[x]), gchg = cells.filter(x => oldG[x] !== newG[x]);
    const trans = (a: Record<string, string>, b: Record<string, string>, ks: string[]) => { const m = new Map<string, number>(); for (const x of ks) { const t = `${a[x]} -> ${b[x]}`; m.set(t, (m.get(t) ?? 0) + 1); } return [...m].sort((p, q) => q[1] - p[1]).map(([t, n]) => `| ${t} | ${n} |`).join('\n'); };
    const byPlant = IDS.map(k => { const cs = cells.filter(x => x.startsWith(k + '|')); return `| ${k} | ${cs.filter(x => oldO[x] !== newO[x]).length} | ${cs.filter(x => oldG[x] !== newG[x]).length} |`; }).join('\n');
    const grid = (a: Record<string, string>, k: string) => CARES.map(c => PAR3.map(p => a[key(k, c, p)][0]).join('')).join(' ');
    const rows = IDS.map(k => `| ${k} | ${grid(oldO, k)} | ${grid(newO, k)} | ${grid(oldG, k)} | ${grid(newG, k)} |`).join('\n');
    let dOld = 0, dNew = 0;
    for (const k of IDS) for (const c of CARES) for (const p of PARS) { setTraits(false); if (fits(k, p, c) !== gateFits(plantFit(k, inputs(p, c)).state)) dOld++; setTraits(true); if (fits(k, p, c) !== gateFits(plantFit(k, inputs(p, c)).state)) dNew++; }
    setTraits(undefined);
    const md = `# B-20 before / after: the unified plant trait table (lane PE1, R318, generated)

Generated by \`GEN_TRAIT_REPORT=1 npx vitest run test/traitTable.test.ts\`. The trait switch is **on by default** since 2026-12-06 (\`?traits=0\` is the off-ramp); with it off every verdict is exactly the recorded old one (\`test/fixtures/plant-old-verdicts.json\`, tested); the default's verdicts are recorded in \`test/fixtures/plant-new-verdicts.json\` (tested).
Old = \`outcomeOf\` (live) and \`plantFit\` (gate) as shipped. New = the same functions with the switch on (one evaluation, \`src/scene/traitFit.ts\`, rows from \`src/data/plantTraits.ts\`).
Cells: 24 plants x PAR 25 / 40 / 65 x care low-tech / ferts / CO2 = ${cells.length}. Care: low = nothing added; ferts = liquid ferts + root tabs; CO2 = the same + injection. Sand substrate. **PAR numbers in the table are the code's current estimates for every plant (no page read gives PAR).**

## Headline

- Advice (\`outcomeOf\` / \`whyNot\` / \`fits\`) against gate (\`plantFit\` / \`gateFits\`) over the 792-cell grid (11 PAR levels): **old ${dOld} disagreeing cells, new ${dNew}.**
- Live verdict states changed in **${chg.length} of ${cells.length}** cells; gate states changed in **${gchg.length} of ${cells.length}**.

## State changes, live verdict (outcomeOf)

| old -> new | cells |
|---|---|
${trans(oldO, newO, chg)}

## State changes, gate (plantFit)

| old -> new | cells |
|---|---|
${trans(oldG, newG, gchg)}

## Per plant: cells changed (live, gate) of 9

| plant | live | gate |
|---|---|---|
${byPlant}

## Every plant, compact (t = thrive/thrives, o = ok, s = struggle/struggles, p = plainer, a = algae, h = harmed; per care low / ferts / CO2, each PAR 25 40 65)

| plant | live old | live new | gate old | gate new |
|---|---|---|---|---|
${rows}
`;
    writeFileSync('research/plants/b20-before-after.md', md);
  });
});
