// The plan of path 1, "An animal I want" (lane P6b, 2026-10-20): for the tank as it stands in the editor, does it fit (space and filtration
// from the stocking engine, hard truths from the care gates), what to buy with each item tied to the need it serves (an item no need asks for
// is flagged, a need with nothing on the list is flagged), the totals (the demand model's one number each) and the sales that fit.
// Pure; src/ui/planSheet.ts draws it and writes the text. It READS stocking, tankfit, tech, the care gates and the demand model.
import { needWarnOn } from './needwarn';
import { fmtMin } from '../units';
import { dealShip } from '../data/deals';
import { gearShip } from '../data/gearDeals';
import { getSpecies } from '../data/species';
import { defaultProfile, type Contribution, type Demand } from '../demand/types';
import { demandOf, type DemandOpts } from '../demand/engine';
import { mean3 } from '../demand/range';
import { rhythmNote, rhythmOf } from '../demand/rhythm';
import { GEAR_SLOT_NAME, gearOffers } from '../demand/gearDeals';
import { whysAnimal } from './animalfit';
import { checkLevel, holdCheck, measuredCheck, operatingCheck, rangeVerdict, sharedRange } from './temprange';
import { LIBRARY } from './items';
import type { Build } from './builds';
import { finSensitiveNames, plantNeeds, priceScape } from './scapes';
import { IDEAL_MAX, countsAgainstWater, stockingOf } from './stocking';
import { ROOM_C, specialHeaters, techOf, tempEvidence, tempFit } from './tech';
import { dryFit, lenTxt, sizeTxt, tankLabel, type AnimalCount } from './tankfit';
import { dryGearOf } from './drygear';
import { volume } from './physics';
import { minFit, tankMinimum } from './tankMin';
import { tankWeight } from './weight';
import type { TankSetup, Units } from './types';

export type Level = 'ok' | 'warn' | 'bad';
export interface PlanRow {
  item: string;
  usd: number;
  /** the need this item serves, in words (for an overspend: why nothing asks for it) */
  serves: string;
  /** 'need' = an animal or the water asks for it; 'look' = the look of the tank (the user's taste); 'extra' = nothing here asks for it */
  kind: 'need' | 'look' | 'extra';
  /** lane PR1: this line is, or (a grouped line) includes, a price the user typed (S.priceOverrides): shown as "your figure" */
  yours?: boolean;
}
export interface PlanDeal { text: string }
export interface Plan {
  title: string;
  tank: string;
  animals: string[];
  spacePct: number;
  /** the two limits behind spacePct (lane HB): water column and floor, percent */
  waterPct: number; floorPct: number;
  filtrationPct: number;
  fits: boolean;
  /** `more`: the other material reasons under a line's main one (shown indented under it) */
  verdict: { text: string; level: Level; more?: string[] }[];
  rows: PlanRow[];
  /** needs that have no item on the list */
  missing: string[];
  setupUsd: number;
  /** a pinned starter kit (demand/pinned.ts pinnedKit) the set-up is priced as (lane GV10): the brief bar's price, not the parts */
  bundle?: { label: string; usd: number };
  upkeepUsdMo: number;
  minPerWeek: number;
  /** care rhythm and away-days (demand/rhythm.ts), information only */
  rhythm: string;
  awayText: string;
  rhythmNote: string;
  deals: PlanDeal[];
  cycleNote: string;
}

export const CYCLE_NOTE = 'Cycle the tank before adding animals; read about the nitrogen cycle.';
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/** The animals in the scene, one entry per species. */
export function animalsOfSetup(S: TankSetup): AnimalCount[] {
  const m = new Map<string, number>();
  for (const f of S.fish) m.set(f.species, (m.get(f.species) ?? 0) + 1);
  return [...m].map(([species, n]) => ({ species, n }));
}

/** The room temperature where the tank stands, deg C: the user's Tech-menu setting, else the default. */
const roomOf = (S: TankSetup) => (S.tech ? techOf(S).roomC : undefined) ?? ROOM_C;

/** Hard truths: what is wrong with this stocking in this tank, whatever the user's taste (from the care gates, the tank-fit limits, temperature and plants). */
export function hardTruths(S: TankSetup, animals: AnimalCount[], heater: boolean, u: Units = 'cm'): { text: string; level: Level; more?: string[] }[] {
  const out: { text: string; level: Level; more?: string[] }[] = [];
  const sp = animals.flatMap(a => { const s = getSpecies(a.species); return s && a.n > 0 ? [s] : []; });
  const litres = volume(S.tank).litres, salt = S.water.on && !!S.water.salt;
  for (const s of sp) {
    // every blocking reason, the main one first; temperature is said once for the whole stocking below
    const why = whysAnimal(s, litres, 3, sp.filter(o => o !== s), { corals: S.items.some(it => it.kind === 'coral' && it.variant !== 'macroalgae' && it.variant !== 'anemone'), fit: minFit(S) }).filter(w => !w.concern && !w.temp);
    if (why.length) out.push({ text: `${s.name}: ${why[0].text}`, level: 'bad', ...(why.length > 1 ? { more: why.slice(1).map(w => w.text.replace(/^compatibility: /, '')) } : {}) }); // size is judged by tankMin (floor area, length, water), with its 10 % slack
  }
  const tm = tankMinimum({ ...S, fish: sp.map((s, i) => ({ id: i + 1, species: s.id, x: 0, y: 0, depth: 0, yaw: 0, pitch: 0, roll: 0, bend: 0 })) }); // lane HB: the same depth limit the tank fit reads
  if (tm.tooDeep) out.push({ text: `Some of your animals need shallow water (${lenTxt(tm.maxDepthMm, u)} at most); this tank's water is ${lenTxt(tm.depthMm, u)} deep`, level: 'bad' });
  // water temperature (temprange.ts), kept apart: the shared range of every aquatic species, then this plan's water: its target (or, with
  // no heater, the room it is modelled to follow: who it is too cold or warm for), whether the setup holds it, and a measurement
  const shared = sharedRange(sp);
  if (shared.state !== 'unknown') {
    // the Tech menu's heater choice when one is made (the shopping list keeps a heater row even when it is set to none), else the list's
    const ev = tempEvidence(S, salt ? true : S.tech?.rows.heater !== undefined ? undefined : heater, u === 'in'), checks = ev ? [operatingCheck(shared, ev), holdCheck(ev), measuredCheck(shared, ev)] : [];
    out.push(rangeVerdict(shared, checks, u === 'in')); // never positive while the plan's water is definitively outside the range
    for (const k of checks) if (k && shared.range) out.push({ text: k.text, level: checkLevel(k) }); // no usable range: the range line says it
  }
  const longFinned = finSensitiveNames(animals);
  if (longFinned.length && S.items.some(it => it.variant.startsWith('plastic'))) out.push({ text: `Hard plastic leaves can tear the long fins of ${longFinned.join(', ')}: use silk plants`, level: 'warn' });
  return out;
}

/** The parts an all-in-one kit can contain (demand engine: `kit.includes`). */
const KIT_PARTS = ['tank', 'stand', 'lid', 'light', 'filter', 'heater'];
/** A kit row serves what its parts serve: needed when any part is, listing the needs ("Includes ..."). */
function kitServes(parts: ({ serves: string; kind: PlanRow['kind'] } | undefined)[]): { serves: string; kind: PlanRow['kind'] } {
  const need = parts.filter((p): p is { serves: string; kind: PlanRow['kind'] } => p?.kind === 'need');
  return need.length ? { serves: `Includes what these need: ${need.map(p => p.serves).join('; ')}`, kind: 'need' } : { serves: 'Part of the set-up', kind: 'look' };
}

/** A terrarium's own rows (lane LT): what its heat, UVB, gauge and misting are for. */
function dryServe(k: string, S: TankSetup, animals: AnimalCount[]): { serves: string; kind: PlanRow['kind'] } | undefined {
  const names = [...new Set(animals.map(a => getSpecies(a.species)?.name).filter(Boolean))].slice(0, 3).join(', ');
  if (k === 'tank') return { serves: `Floor: your animals need ${Math.round(dryFit(S.tank, animals).spacePct)}% of its floor at the minimum the sources accept`, kind: 'need' };
  if (k === 'heatlamp') return { serves: S.tech?.rows.heatlamp === 'mat' || dryGearOf(S).heat === 'mat' ? `Heat: ${names} want it warmer than a room` : `Heat: a warm basking spot for ${names}`, kind: 'need' };
  if (k === 'thermostat') return { serves: 'Holds the heat at its setting: no burns, no cold nights', kind: 'need' };
  if (k === 'uvb') return { serves: 'UVB: vitamin D3 and calcium for the animals that bask', kind: 'need' };
  if (k === 'gauge') return { serves: 'Checking the warm spot and the humidity', kind: 'need' };
  if (k === 'mist') return { serves: dryGearOf(S).mist === 'auto' ? 'Humidity, by itself: these animals want 60% or more' : 'Humidity: these animals want 60% or more', kind: 'need' };
  if (k === 'timer') return { serves: 'Less work: the lights go on and off by themselves', kind: 'look' };
  if (k === 'lid') return { serves: 'Keeps the animals in and lets air through', kind: 'need' };
  return undefined;
}

/** What each priced row serves; undefined = skip the row (no set-up price). */
function serve(r: Contribution, S: TankSetup, animals: AnimalCount[], needs: ReturnType<typeof plantNeeds>, st: ReturnType<typeof stockingOf>, wantsHeat: boolean): { serves: string; kind: PlanRow['kind'] } | undefined {
  const k = r.key, wet = animals.map(a => getSpecies(a.species)?.name).filter(Boolean);
  if (!S.water.on) { const d = dryServe(k, S, animals); if (d) return d; }
  if (k === 'tank') return { serves: `Space: your animals take ${Math.round(st.waterPercent)}% of its water column and ${Math.round(st.floorPercent)}% of its floor`, kind: 'need' };
  if (k === 'filter' || k === 'filter+') return { serves: `Waste: your animals produce ${Math.round(st.filtrationPercent)}% of what this filter (and the plants) can clear`, kind: 'need' };
  if (k === 'heater' || k === 'heater+') return wantsHeat
    ? { serves: `Temperature: ${[...new Set(wet)].slice(0, 3).join(', ')} ${new Set(wet).size === 1 && animals[0].n === 1 ? 'wants' : 'want'} warmer water than a room`, kind: 'need' }
    : { serves: S.tech?.roomC !== undefined ? 'Nothing here needs it: your animals are comfortable at room temperature' : `Nothing here needs it if your room stays near ${Math.round(ROOM_C)} °C (${Math.round(ROOM_C * 9 / 5 + 32)} °F, assumed: set your room temperature to confirm)`, kind: 'extra' };
  if (k === 'light') return needs.live ? { serves: `Plants: ${needs.light.replace(/^./, c => c.toLowerCase())}`, kind: 'need' } : { serves: 'So you can see the tank; no plant or animal here needs it', kind: 'look' };
  if (k === 'co2') return needs.live && needs.co2 !== 'No CO2 needed' ? { serves: 'Plants: some of your live plants want CO2', kind: 'need' } : { serves: 'Nothing here needs it: your plants grow without CO2', kind: 'extra' };
  if (k === 'ferts') return needs.live ? { serves: 'Plants: feeding the live plants', kind: 'need' } : { serves: 'Nothing here needs it: there are no live plants', kind: 'extra' };
  if (k === 'skimmer') return { serves: 'Salt water: takes waste out before it breaks down', kind: 'need' };
  if (k === 'stand') return { serves: `Carries the tank (${Math.round(tankWeight(S).total)} kg full)`, kind: 'need' };
  if (k === 'lid') return { serves: 'Keeps animals in and the water from evaporating', kind: 'need' };
  if (k === 'substrate') return { serves: 'The ground: plants root in it and bottom dwellers rest on it', kind: 'look' };
  if (k === 'testkit') return { serves: 'Checking ammonia and nitrite while the tank cycles', kind: 'need' };
  if (k.startsWith('hard:') && LIBRARY[k.slice(5)]?.kind === 'artificial') return { serves: 'Cover and the green look, with no light, CO2 or feeding needed (they take up no waste)', kind: 'look' };
  if (k.startsWith('hard:')) return { serves: 'Cover and territories for the animals, and the look', kind: 'look' };
  if (k.startsWith('plant:')) return { serves: 'They take up some waste and give cover', kind: 'look' };
  if (k.startsWith('animal:')) return { serves: 'The animals you chose', kind: 'need' };
  if (k === 'ato' || k === 'rounit') return { serves: 'Less work: topping up and water by itself', kind: 'look' };
  if (k === 'wcmethod') return { serves: 'Quality of life: no buckets for the weekly water change', kind: 'extra' };
  if (k === 'feeder') return { serves: 'Quality of life: no daily feeding trips', kind: 'extra' };
  return { serves: 'Part of the set-up', kind: 'look' };
}

/**
 * The plan for the tank in `S` (the editor's current tank). `build`: the build the user picked, for its bundle and gear sales (it prices
 * the set-up the way the builds screen did). Without one, list prices.
 */
export function planOf(S: TankSetup, build?: Build, now = Date.now(), u: Units = 'cm', pinKit?: DemandOpts['kit']): Plan {
  const animals = animalsOfSetup(S), st = stockingOf(S);
  const D: Demand = pinKit ? demandOf(S, defaultProfile(), { now, kit: pinKit }) : priceScape(S, build ?? ({ animals, gearDeals: [] } as unknown as Build), now);
  const needs = plantNeeds(S);
  const wantsHeat = (S.water.on && !!S.water.salt) || animals.some(a => { const sp = getSpecies(a.species); return sp && countsAgainstWater(sp) && tempFit(sp.id, roomOf(S)) !== 'ok'; });
  const rows: PlanRow[] = [];
  const grouped = new Map<string, PlanRow>();
  // a kit's one price stands in for the parts it contains (their rows lose their price): the kit row serves their needs
  const kit = D.items.some(r => r.key === 'kit' && r.setup), inKit = (r: Contribution) => kit && !r.setup && KIT_PARTS.includes(r.key);
  for (const r of D.items) {
    if (!r.setup || mean3(r.setup) <= 0) continue;
    const s = r.key === 'kit' ? kitServes(D.items.filter(inKit).map(p => serve(p, S, animals, needs, st, wantsHeat))) : serve(r, S, animals, needs, st, wantsHeat); if (!s) continue;
    const row: PlanRow = { item: r.label, usd: Math.round(mean3(r.setup)), ...s, ...(r.yours ? { yours: true } : {}) };
    // one line for the hardscape, one for the plants, one for the animals: the shopping list is a list, not the parts catalogue
    const g = r.key.startsWith('hard:') ? (LIBRARY[r.key.slice(5)]?.kind === 'artificial' ? 'fake' : 'hard') : r.key.startsWith('plant:') ? 'plant' : r.key.startsWith('animal:') ? 'animal' : '';
    if (!g) { rows.push(row); continue; }
    const old = grouped.get(g);
    if (old) { old.usd += row.usd; if (row.yours) old.yours = true; continue; }
    grouped.set(g, { ...row, item: g === 'hard' ? 'Hardscape (rock, wood, caves, dishes)' : g === 'plant' ? 'Live plants' : g === 'fake' ? 'Artificial plants' : 'Animals' });
  }
  for (const g of ['animal', 'hard', 'plant', 'fake'] as const) { const r = grouped.get(g); if (r) rows.push(r); }
  const missing: string[] = [];
  if (wantsHeat && !specialHeaters(S, techOf(S)).length && !D.items.some(r => r.key === 'heater' && (r.setup || inKit(r)))) missing.push('Heater: your animals want warmer water than a room and the list has none');
  if (st.filtrationPercent > 100) missing.push('Filter: none on the list clears what these animals produce (choose a stronger one or a bigger tank)');
  const heater = D.items.some(r => r.key === 'heater');
  const truths = hardTruths(S, animals, heater, u);
  const df = S.water.on ? undefined : dryFit(S.tank, animals); // lane LT: a terrarium is judged on floor and height, no water
  const verdict: Plan['verdict'] = df ? [
    { text: `Floor: ${Math.round(df.spacePct)}% of it at the minimum the sources accept${df.fails.includes('floor') ? ' (not enough floor for them)' : ''}`, level: df.fails.includes('floor') ? 'bad' : df.spacePct >= IDEAL_MAX ? 'warn' : 'ok' },
    ...(df.fails.includes('height') ? [{ text: 'Height: not tall enough for these climbers', level: 'bad' as const }] : []),
    ...truths,
  ] : [
    { text: `Space: water column ${Math.round(st.waterPercent)}%, floor ${Math.round(st.floorPercent)}%${st.spacePercent > 100 ? st.spaceBy === 'floor' ? ' (too many bottom dwellers for its floor)' : ' (too many animals for it)' : ''}`, level: st.spacePercent > 100 ? 'bad' : st.spacePercent >= IDEAL_MAX ? 'warn' : 'ok' },
    { text: `Filtration: ${Math.round(st.filtrationPercent)}% of what the filter and plants clear${st.filtrationPercent > 100 ? ' (the filter cannot keep up)' : ''}`, level: st.filtrationPercent > 100 ? 'bad' : st.filtrationPercent >= IDEAL_MAX ? 'warn' : 'ok' },
    ...truths,
  ];
  const names = animals.map(a => `${a.n} ${getSpecies(a.species)?.name ?? a.species}`);
  const fits = verdict.every(v => v.level !== 'bad') && (needWarnOn() || missing.length === 0);   // QA34 ?needwarn (R360): a missing heater / filter on the list is a warning line, not "does not fit"
  const deals: PlanDeal[] = [];
  const dealLine = (s: string) => { if (!deals.some(d => d.text === s)) deals.push({ text: s }); };
  if (build?.bundle) dealLine(`Bundle: ${build.bundle.retailer} ${build.bundle.name}, ${usd(build.bundle.price.usd)}${build.bundle.price.regularUsd ? ` (was ${usd(build.bundle.price.regularUsd)})` : ''}, ${dealShip(build.bundle).text}`);
  if (build?.tankDeal) dealLine(`Tank on sale at ${build.tankDeal.retailer}: ${usd(build.tankDeal.usd)} (was ${usd(build.tankDeal.regularUsd)})`);
  for (const d of build?.gearDeals ?? []) dealLine(`${d.title} on sale at ${d.store}: ${usd(d.price.usd)} (was ${usd(d.price.regularUsd)}), ${gearShip(d).text}`);
  if (!build?.bundle && !pinKit) for (const d of gearOffers(S, D, now)) dealLine(`${GEAR_SLOT_NAME[d.slot][0].toUpperCase()}${GEAR_SLOT_NAME[d.slot].slice(1)}: ${d.title} on sale at ${d.store}, ${usd(d.price.usd)} (was ${usd(d.price.regularUsd)}), ${gearShip(d).text}`);
  const rhy = rhythmOf(D, S);
  return {
    title: S.water.on ? 'Your animal tank: the plan' : 'Your terrarium: the plan', tank: build ? tankLabel(build.tank, u) : `${Math.round(volume(S.tank).gallons)} gal (${sizeTxt(S.tank.L, S.tank.D, u)})`, animals: names,
    spacePct: Math.round(st.spacePercent), waterPct: Math.round(st.waterPercent), floorPct: Math.round(st.floorPercent), filtrationPct: Math.round(st.filtrationPercent), fits, verdict, rows, missing,
    setupUsd: Math.round(D.totals.setupUsd), upkeepUsdMo: Math.round(D.totals.upkeepUsdMo), minPerWeek: Math.round(D.totals.minPerWeek),
    ...(pinKit ? { bundle: { label: pinKit.label ?? pinKit.id, usd: Math.round(pinKit.priceUsd) } } : {}),
    rhythm: rhy.text, awayText: rhy.awayText, rhythmNote: rhythmNote(rhy),
    deals, cycleNote: CYCLE_NOTE,
  };
}

/** The pinned kit's line (lane GV10): the set-up is the bundle's one price in place of the parts it includes. */
export const bundleLine = (b: NonNullable<Plan['bundle']>) => `Priced as the bundle: ${b.label}, ${usd(b.usd)}, in place of the parts it includes.`;

/** The plan as plain text (the .txt download and the clipboard copy). */
export function planText(p: Plan): string {
  const L: string[] = [p.title, `${p.tank}: ${p.animals.join(', ')}`, ''];
  L.push(p.fits ? 'It fits.' : 'It does not fit yet:');
  for (const v of p.verdict) { L.push(`  ${v.level === 'ok' ? '+' : v.level === 'warn' ? '~' : '!'} ${v.text}`); for (const m of v.more ?? []) L.push(`      also: ${m}`); }
  for (const m of p.missing) L.push(`  ! ${m}`);
  L.push('', 'Shopping list (each item and the need it serves)');
  for (const r of p.rows) L.push(`  ${usd(r.usd).padStart(7)}  ${r.item}${r.kind === 'extra' ? ' [not needed]' : ''}: ${r.serves}`);
  L.push('', ...(p.bundle ? [bundleLine(p.bundle)] : []), `Set-up ${usd(p.setupUsd)}; ${usd(p.upkeepUsdMo)} a month; about ${fmtMin(p.minPerWeek)} a week.`, `Rhythm: ${p.rhythm} (estimate).${p.awayText ? ` Can be left: ${p.awayText}.` : ''}`);
  if (p.deals.length) { L.push('', 'Sales that fit'); for (const d of p.deals) L.push(`  ${d.text}`); }
  L.push('', p.cycleNote);
  return L.join('\n');
}

