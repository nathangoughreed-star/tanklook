// B-10 regression matrix harness (lane RM1, 2026-12-05). Read-only over src/: builds each fixture tank and records what the
// generator proposes for it and what the verdict surface says about it, as plain JSON (numbers rounded so float noise never
// shows as drift). test/regressionMatrix.test.ts compares this against baseline.json; scripts/matrix-baseline.mjs rewrites it.
import { getSpecies, type Species } from '../../../src/data/species';
import { getTankModel } from '../../../src/data/tanks';
import { SCENES } from '../../../src/examples/scenes';
import { parseScene } from '../../../src/scene/validate';
import { preyRisk, whysAnimal } from '../../../src/scene/animalfit';
import { buildsFor, distinctBuilds, meetsNeeds, type Build } from '../../../src/scene/builds';
import { finishTiers } from '../../../src/scene/finish';
import { makeItem } from '../../../src/scene/items';
import { fitInputs, plantFit, substrateOf } from '../../../src/scene/plantfit';
import { rankStyles } from '../../../src/scene/scapes';
import { substrateCheck } from '../../../src/scene/substrateCheck';
import { tankFor, type AnimalCount } from '../../../src/scene/tankfit';
import { volume } from '../../../src/scene/physics';
import { habitatView } from '../../../src/shell/logic/checks';
import type { SubstrateType, TankSetup } from '../../../src/scene/types';

/** Fixed clock: finishTiers and buildsFor read prices and sales by date. */
export const NOW = Date.parse('2026-12-05T12:00:00Z');

export interface Fixture {
  id: string; group: 'example' | 'starter' | 'problem'; ref: string;
  example?: string; tank?: string; animals?: AnimalCount[]; plants?: string[];
  substrate?: string; par?: number; co2?: 'none' | 'liquid' | 'inject'; liquid?: boolean; tabs?: boolean; tempF?: number;
}

/** One fixture's recorded outputs. Every field is plain JSON; `null` = the surface does not apply to this tank. */
export interface Row {
  tank: string;
  gen: {
    /** tankFor: the smallest catalogue tank the generator proposes for these animals, and why it still fails if none holds them */
    smallestTank: string | null;
    smallestFails: string[] | null;
    smallestCramped: boolean | null;
    /** rankStyles: the scape style it puts first, and the reason it gives */
    topStyle: string | null;
    topStyleWhy: string[] | null;
    /** finishTiers (lush tier) in this tank: the plants and hardscape it draws, kind:variant x count */
    finishLush: string[] | null;
  };
  verdict: {
    pill: string;
    sizeLine: string;
    /** the Habitat drawer's bars: key level text */
    bars: string[];
    /** each check category: `Label: Word` and its lines */
    cats: Record<string, string[]>;
    warnings: string[];
    support: string[];
    /** tank minimum, per species in the tank: the minimum bar text (repeated from bars for the gap table) */
    tankMinimum: string | null;
    filterLoad: string | null;
  };
  /** every ordered pair of distinct species: predator > prey risk (preyRisk) and what the add gate says when the second is added to the first */
  pairs: Record<string, string>;
  plants: {
    substrateRead: string;
    /** plantFit per live plant variant with the fixture's inputs: state (reasons) */
    fit: Record<string, string>;
    /** plant-tab notes the verdict carries (substrateCheck plant / deep notes) */
    notes: string[];
  } | null;
}

const r0 = (x: number) => Math.round(x);

function exampleSetup(id: string): TankSetup {
  const sc = parseScene(JSON.parse(SCENES[id])).scene;
  return sc.tanks[sc.active];
}

/** The animals in a setup, as counts by species (order of first appearance). */
const countsOf = (S: TankSetup): AnimalCount[] => {
  const m = new Map<string, number>();
  for (const f of S.fish) m.set(f.species, (m.get(f.species) ?? 0) + 1);
  return [...m].map(([species, n]) => ({ species, n }));
};

/** The generator's build for these animals in this tank (buildsFor, as the stocking screen offers it: the first that meets its own
 *  needs, else the cheapest): the verdict judges the tank the generator would hand over, lid and gear included. */
function buildOf(animals: AnimalCount[], tankId: string): Build | undefined {
  const m = getTankModel(tankId);
  if (!m) throw new Error(`unknown tank ${tankId}`);
  const bs = distinctBuilds(buildsFor(animals, m, NOW));
  return bs.filter(meetsNeeds)[0] ?? bs[0];
}

export function fixtureSetup(fx: Fixture): { S: TankSetup; tankId: string; animals: AnimalCount[]; build?: Build } {
  if (fx.example) { const S = exampleSetup(fx.example); return { S, tankId: `example:${fx.example}`, animals: countsOf(S) }; }
  const animals = fx.animals ?? [];
  const tankId = fx.tank ?? tankFor(animals)?.tank.id;
  if (!tankId) throw new Error(`${fx.id}: no tank`);
  const build = buildOf(animals, tankId);
  if (!build) throw new Error(`${fx.id}: no build in ${tankId}`);
  const S = structuredClone(build.setup);
  if (fx.substrate) S.substrate.type = fx.substrate as SubstrateType;
  if (fx.co2 && fx.co2 !== 'none' || fx.liquid || fx.tabs) S.layout.plantOpen = { ...(fx.co2 && fx.co2 !== 'none' ? { co2: fx.co2 } : {}), ...(fx.liquid ? { liquid: true as const } : {}), ...(fx.tabs ? { tabs: true as const } : {}) };
  const n = (fx.plants ?? []).length;
  (fx.plants ?? []).forEach((v, i) => S.items.push(makeItem(S.tank, v, 1000 + i, 7 + i, S.tank.L * (i + 1) / (n + 1), S.tank.D * 0.5)));
  return { S, tankId, animals, build };
}

const countList = (xs: string[]) => { const m = new Map<string, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([k, n]) => `${k} x${n}`); };

function generator(animals: AnimalCount[], build: Build | undefined): Row['gen'] {
  const wet = animals.filter(a => getSpecies(a.species)?.habitat !== 'land');
  const none: Row['gen'] = { smallestTank: null, smallestFails: null, smallestCramped: null, topStyle: null, topStyleWhy: null, finishLush: null };
  if (!animals.length) return none;
  const tf = tankFor(animals);
  const out: Row['gen'] = { ...none, smallestTank: tf ? `${tf.tank.id} (${r0(tf.gallons)} gal)` : null, smallestFails: tf ? [...tf.fails] : null, smallestCramped: tf ? !!(tf as { cramped?: boolean }).cramped : null };
  if (wet.length) {
    const st = rankStyles(animals)[0];
    if (st) { out.topStyle = st.style; out.topStyleWhy = st.why; }
  }
  // the lush finish the generator draws on its build in this tank (examples are hand-built: no build, no finish)
  if (build && wet.length) {
    const lush = finishTiers(build, NOW).next().value as Build | undefined;
    out.finishLush = lush ? countList(lush.setup.items.map(i => `${i.kind}:${i.variant}`)) : null;
  }
  return out;
}

function verdict(S: TankSetup): Row['verdict'] {
  const v = habitatView(S, 'in');
  const bar = (k: string) => { const b = v.bars.find(x => x.key === k); return b ? `${b.bar.level} ${b.bar.text}` : null; };
  const cats: Record<string, string[]> = {};
  for (const c of v.cats) cats[`${c.label}: ${c.word}`] = c.items.map(i => i.text);
  return {
    pill: v.pill.word, sizeLine: v.sizeLine,
    bars: v.bars.map(b => `${b.key} ${b.bar.level} ${b.bar.text}`),
    cats, warnings: v.warnings.map(w => w.text), support: v.support.map(m => m.label),
    tankMinimum: bar('min'), filterLoad: bar('filter'),
  };
}

function pairs(S: TankSetup, animals: AnimalCount[]): Row['pairs'] {
  const sps = animals.map(a => getSpecies(a.species)).filter((s): s is Species => !!s);
  const litres = volume(S.tank).litres, out: Row['pairs'] = {};
  for (const a of sps) for (const b of sps) {
    if (a.id === b.id) continue;
    const risk = preyRisk(a, b) ?? 'none';
    // the add gate (whysAnimal) when b joins a tank holding a: compatibility lines only (size and expertise are other rows)
    const gate = whysAnimal(b, litres, 3, [a]).filter(w => w.kind === 'compat').map(w => w.text);
    out[`${a.id} > ${b.id}`] = `prey: ${risk}; add ${b.id} to ${a.id}: ${gate.length ? gate.join(' | ') : 'nothing'}`;
  }
  return out;
}

function plants(S: TankSetup, fx: Fixture): Row['plants'] {
  const live = S.items.filter(i => i.kind === 'plant');
  if (!live.length) return null;
  const par = fx.par ?? 40, fit: Record<string, string> = {};
  const inputs = { ...fitInputs(S, par), ...(fx.tempF !== undefined ? { tempF: fx.tempF } : {}) };
  for (const v of [...new Set(live.map(i => i.variant))].sort()) { const r = plantFit(v, inputs); fit[v] = `${r.state}${r.reasons.length ? ` (${r.reasons.join('; ')})` : ''}`; }
  let notes: string[] = [];
  try { notes = substrateCheck(S).filter(n => n.level === 'plant' || n.level === 'deep').map(n => n.text); } catch { notes = ['substrateCheck threw']; }
  return { substrateRead: `${S.substrate.type} -> ${substrateOf(S)}`, fit, notes };
}

export function runFixture(fx: Fixture): Row {
  const { S, tankId, animals, build } = fixtureSetup(fx);
  return { tank: tankId, gen: generator(animals, build), verdict: verdict(S), pairs: pairs(S, animals), plants: plants(S, fx) };
}

// ---------------- intended outcomes and the gap report ----------------

/** One sourced expectation for one field. `path` is a dotted path into the Row (e.g. `verdict.pill`, `pairs.arowana > neon`,
 *  `plants.fit.carpet`). Exactly one test: is (equal), has (the field, joined as text, contains it), lacks (it does not), or
 *  decided: null (the expectation is not decided yet: listed, never checked). */
export interface Intent { path: string; is?: unknown; has?: string; lacks?: string; source: string; note?: string; decided?: null }

export const at = (row: unknown, path: string): unknown => {
  // pair keys hold spaces and '>', so a path is split on the first two dots only after the top-level key
  const [top, ...rest] = path.split('.');
  let cur = (row as Record<string, unknown>)?.[top];
  if (!rest.length) return cur;
  if (top === 'pairs' || top === 'cats') return (cur as Record<string, unknown>)?.[rest.join('.')];
  for (const k of rest) cur = (cur as Record<string, unknown> | null | undefined)?.[k];
  return cur;
};
const asText = (v: unknown): string => typeof v === 'string' ? v : JSON.stringify(v ?? null);
/** For `has` / `lacks` on verdict.cats: every line of every category, with the category heading. */
const textOf = (row: Row, path: string): string => path === 'verdict.cats'
  ? Object.entries(row.verdict.cats).map(([k, v]) => [k, ...v].join(' / ')).join(' // ')
  : asText(at(row, path));

export interface Gap { id: string; path: string; want: string; got: string; source: string; note?: string; decided: boolean }
export function gapsOf(id: string, row: Row, intents: Intent[]): Gap[] {
  const out: Gap[] = [];
  for (const it of intents) {
    const got = textOf(row, it.path), short = got.length > 160 ? got.slice(0, 157) + '...' : got;
    if (it.decided === null) { out.push({ id, path: it.path, want: 'not decided yet', got: short, source: it.source, note: it.note, decided: false }); continue; }
    const ok = it.is !== undefined ? JSON.stringify(at(row, it.path)) === JSON.stringify(it.is)
      : it.has !== undefined ? got.includes(it.has) : it.lacks !== undefined ? !got.includes(it.lacks) : true;
    if (!ok) out.push({ id, path: it.path, want: it.is !== undefined ? `is ${asText(it.is)}` : it.has !== undefined ? `says "${it.has}"` : `never says "${it.lacks}"`, got: short, source: it.source, note: it.note, decided: true });
  }
  return out;
}
export const gapTable = (gaps: Gap[]): string => [
  '| Fixture | Field | Intended | Baseline (today) | Source |',
  '|---|---|---|---|---|',
  ...gaps.map(g => `| ${g.id} | \`${g.path}\` | ${g.want}${g.note ? ` (${g.note})` : ''} | ${g.got.replace(/\|/g, '/')} | ${g.source} |`),
].join('\n');
