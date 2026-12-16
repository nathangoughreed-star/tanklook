// UI2 shell step 1 (lane S1, 2026-11-13): the check bar's four readouts and the read-only drawers' content, as plain data.
// Pure (no DOM, no Preact), so node tests cover it; the components in src/shell/ only draw what these return.
// Engines: habitat = ui/logic/habitat.ts (P6) + stockSummary; cost = demand/engine.ts demandOf, priced as the old cost panel prices
// it (pinned kit, gear deals, plant bundle); water = data/climate.ts; notes = scene/verdict.ts.
import { fmtMinDelta, fmtMin } from '../../units';
import type { TankSetup, Units } from '../../scene/types';
import type { Brief } from '../../scene/brief';
import { emptyBrief, rulesOf } from '../../scene/brief';
import { checksNote } from '../../scene/rules';
import { stockingMemo, plural, type Stocking } from '../../scene/stocking';
import { roomWorking, type RoomWorking } from '../../ui/logic/room';
import { bar as barOf } from '../../ui/logic/habitat';
import { briefOf } from './brief';
import { whyOf, type WhyData, type WhyKey } from './why';
import { tileState, topBy, tankSizeLine, nitrateView, type NitrateView, type Bar, type TileState, type TopRow } from '../../ui/logic/habitat';
import { nitrateRowsOn } from '../../scene/nitrateFlag';
import { waterNotes } from '../../scene/waterNotes';
import { getSpecies } from '../../data/species';
import { stockSummary, type StockSummary, type CatLevel } from '../../ui/stockSummary';
import { demandOf, drivers, type Demand, type UserProfile } from '../../demand';
import { setupOf } from '../../demand/engine';
import { swapsFor, type Bar as DBar, type Delta, type Swap } from '../../demand/swaps';
import { rhythmOf, rhythmNote } from '../../demand/rhythm';
import { pinnedKit } from '../../demand/pinned';
import { gearParts } from '../../demand/gearDeals';
import { lowerIt, type LowerItem } from './lowerIt';
import { bundleLine,gearSaleCount, type BundleLine, type GearSale } from './deals';
import { plantBundleOpt } from '../../demand/plantBundles';
import { nominalGalOf } from '../../data/tanks';
import { standOf, standCheck, standsFor, standLabel, standRatingLine } from '../../data/stands';
import { setStandProduct } from '../../scene/placement';
import { filledLb } from './tank';
import { volume } from '../../scene/physics';
import { climateOf, climateText, climateChart, type Climate, type Status } from '../../data/climate';
import { fixPlans, GO_LID, GO_FILTER, GO_HEATER, type FixPlan, type GoTarget } from './noteFixes';
import { lidIssues, tempIssues } from './lidTemp';
import { tempEvidence } from '../../scene/tech';
import { lifeFixPlans } from './lifeFix';
import { rowFixesOf } from './needFix';
import { lifeSupportOf, notChosenLine, type Missing } from '../../scene/lifeSupport';
import { needWarnOn } from '../../scene/needwarn';
import { basicsOf, incompleteLine, type Basic } from '../../scene/basics';
import type { Evaluation } from '../../scene/issues/model';
import { verdictOf, type Issue, type Verdict } from '../../scene/verdict';

/** One look for every status pill in the shell (tokens.css .pill). */
export type Tone = 'ok' | 'warn' | 'bad' | 'neutral' | 'accent';
export type CheckId = 'habitat' | 'cost' | 'water' | 'notes' | 'system';
export const CHECKS: { id: CheckId; title: string }[] = [
  { id: 'habitat', title: 'Habitat check' }, { id: 'cost', title: 'Cost and time' }, { id: 'water', title: 'Water' }, { id: 'notes', title: 'Notes' },
];

export const usd = (v: number) => '$' + Math.round(v).toLocaleString('en-US');
const TONE: Record<CatLevel, Tone> = { ok: 'ok', caution: 'warn', problem: 'bad', unknown: 'neutral' };
export const toneOfBar = (b: Bar): Tone => b.level === 'over' ? 'bad' : b.level === 'near' ? 'warn' : 'ok';

// ---------- Habitat ----------
/** R373: the one-click fix for "the stand is rated for less than this tank": the best listed stand that holds the filled tank (made-for first, then cheapest). Undefined = none listed. */
function standFixOf(S: TankSetup, lb: number, gal: number): FixPlan | undefined {
  const cur = standOf(S), sold = nominalGalOf(S.tank), pick = standsFor(S.tank, true, { lb, gal, ...(sold !== undefined ? { sold } : {}) }).find(p => p.id !== cur?.id && !standCheck(p, lb, gal, sold));
  if (!pick) return undefined;
  const rate = standRatingLine(pick);
  return {
    kind: 'stand', label: 'Fix this', what: `Use the ${standLabel(pick)}`, count: 1, ids: ['stand:rating'],
    describe: `Swaps the stand under this tank for the ${standLabel(pick)} (${rate ?? 'no rating stated'}, about $${Math.round(pick.priceUsd)}, ${pick.seller}${pick.est.includes('priceUsd') ? ', price is a guess' : ''}). The tank itself is not touched.`,
    apply: t => { setStandProduct(t, pick); },
  };
}

export interface HabitatView {
  /** nothing to judge: no water or no animals */
  empty: boolean;
  pill: { tone: Tone; word: string };
  sizeLine: string;
  cats: { label: string; word: string; tone: Tone; items: { text: string; /** R242: the one plain line (the full text is behind the tap) and the changes that would clear it */ short: string; how: string[]; /** HV: the one-click fix that states its effect (shell/logic/lifeFix.ts), for a missing heater or filter */ fix?: FixPlan; /** R117: the "Fix it" button's destination, when the row has an obvious section */ go?: GoTarget }[] }[];
  bars: { key: string; label: string; bar: Bar; tone: Tone; top: TopRow[]; topLines: string[]; /** HV: the Room bar's working: ticks at 75 and 100, the count-as line, the headroom */ room?: RoomWorking; /** SX1 (R152): the per-species working, computed when opened */ why?: () => WhyData }[];
  warnings: { tone: Tone; text: string; short: string; how: string[]; /** R373: a stand that holds this tank, when one is listed */ fix?: FixPlan }[];
  /** QA33 (R357): the nitrate and water-change rows; present only under `?nitrate` (scene/nitrateFlag.ts), absent otherwise so the drawer is unchanged */
  nitrate?: NitrateView;
  /** B-22 (R313): the pH-aware ammonia and blackwater notes for the stocked species (scene/waterNotes.ts); text only, no verdict */
  waterNotes: string[];
  reason: string;
  /** HV: the heater / filter the animals need and the tank lacks (scene/lifeSupport.ts), the same list the checklist, cost drawer and plan sheet read */
  support: Missing[];
  /** the scene it was worked from (the drawer's AqAdvisor row asks about it) */
  tank: TankSetup;
}
export function habitatView(S: TankSetup, units: Units, r: Stocking = stockingMemo(S), price?: (T: TankSetup) => number): HabitatView {
  const st: TileState = tileState(S, r, units), sm: StockSummary = stockSummary(S, r, st.mins, units);
  const empty = !S.water.on || !r.contributors.length, support = lifeSupportOf(S, units === 'in');
  const fixes = empty ? {} : lifeFixPlans(S, units), rowFix = empty ? undefined : (() => { try { return rowFixesOf(S, units, price); } catch { return undefined; } })();   // QA38: a one-click add for the other rows too (plants, a cave, a lid, more of a group)
  const tooBig = st.fit?.fits === false;
  const pill = empty ? { tone: 'neutral' as Tone, word: S.water.on ? 'No animals' : 'No water' }
    : { tone: tooBig && sm.worst === 'ok' ? 'bad' as Tone : TONE[sm.worst], word: `${sm.worstWord}${tooBig ? ' · too big' : ''}${sm.unchecked ? ` · ${sm.unchecked} not checked` : ''}` };
  // SX1: a species named in a check line below (compatibility, size, needs) says so in its row: the first such line
  const flagOf = (name: string) => { for (const c of sm.cats) for (const i of c.items) if (i.text.replace(/^\d+ /, '').startsWith(name)) return `In the checks: ${i.text.length > 110 ? i.text.slice(0, 107) + '...' : i.text}`; return undefined; };
  // HV: a share of the bar's fill, not of the tank: one species fills all of what is used ("all of the room used"), several say their part of it
  const lines = (top: TopRow[], what = 'the load') => top.length === 1 && top[0].share > 0.995 && !top[0].note ? [`All of ${what} is ${plural(top[0].n, top[0].name)}`]
    : top.map(t => `${plural(t.n, t.name)}: ${t.note ?? `${Math.round(t.share * 100)}% of ${what}`}`);
  const bars: HabitatView['bars'] = empty ? [] : [
    { key: 'water', label: 'Room used', bar: st.water, top: topBy(r, 'space') },
    { key: 'floor', label: 'Floor', bar: st.floor, top: st.topFloor },
    ...(st.topMin.length ? [{ key: 'min', label: 'Tank minimum', bar: st.min, top: st.topMin }] : []),
  ].map(b => ({ ...b, tone: toneOfBar(b.bar), topLines: lines(b.top, b.key === 'water' ? 'the room used' : b.key === 'floor' ? 'the floor used' : 'the load'), ...(b.key === 'water' ? { room: roomWorking(S, r) } : {}), ...(b.key === 'water' || b.key === 'floor' ? { why: () => whyOf(S, r, b.key as WhyKey, units, flagOf) } : {}) }));
  // R153: the filtration meter back in the drawer, with the live-plant credit visible and tagged as our judgment (stocking.ts PLANT_MAX: up to +25 % filter capacity, a documented guess).
  // It is a meter of how hard the filter works, never the verdict; its colour stops at amber because the waste classes behind it are our judgment (no red from an unsourced rule).
  if (!empty && st.filter === 'chosen' && Number.isFinite(r.filtrationPercent)) {
    const fb = barOf(r.filtrationPercent), credit = Math.round((r.capacity.plants - 1) * 100), n = r.capacity.plantCount;
    const lines = [credit > 0 ? `Live plants (${n}) add about ${credit}% to the filter's capacity here: our judgment, a documented guess, up to 25%` : 'No live plants are counted toward the filter (up to 25% extra capacity with about 15 plants per 26 gal: our judgment)'];
    bars.push({ key: 'filter', label: 'Filtration', bar: fb, tone: fb.level === 'ok' ? 'ok' : 'warn', top: [], topLines: lines, why: () => whyOf(S, r, 'filter', units, flagOf) });
  }
  const warnings = [
    ...(st.compat ? [{ tone: st.compat.level === 'over' ? 'bad' as Tone : 'warn' as Tone, text: st.compat.text, ...briefOf(st.compat.text) }] : []),
    ...st.mins.map(w => ({ tone: w.level === 'over' && !w.soft ? 'bad' as Tone : 'warn' as Tone, text: w.text, ...briefOf(w.text) })),
  ];
  const sc = (() => { try { const sp = standOf(S); return sp ? standCheck(sp, filledLb(S), volume(S.tank).gallons, nominalGalOf(S.tank)) : undefined; } catch { return undefined; } })();
  if (sc) { const fix = (() => { try { return standFixOf(S, filledLb(S), volume(S.tank).gallons); } catch { return undefined; } })(); warnings.push({ tone: sc.level === 'over' ? 'bad' as Tone : 'warn' as Tone, text: sc.text, ...briefOf(sc.text), ...(fix ? { fix } : {}) }); }
  return {
    ...(!empty && nitrateRowsOn() ? (() => { const nitrate = nitrateView(r.nitrogen); return nitrate ? { nitrate } : {}; })() : {}),
    empty, tank: S, waterNotes: empty ? [] : waterNotes([...new Set(S.fish.map(f => f.species))].flatMap(id => { const x = getSpecies(id); return x ? [x] : []; })), support: empty ? [] : support, pill, sizeLine: tankSizeLine(S, r, units), reason: st.reason, warnings, bars,
    cats: empty ? [] : sm.cats.map(c => ({ label: c.label, word: c.word, tone: TONE[c.level], items: c.items.map(i => ({ text: i.text, ...briefOf(i.text), ...(i.support && fixes[i.support] ? { fix: fixes[i.support] } : rowFix?.(i.text) ? { fix: rowFix(i.text) } : {}), ...(i.go ? { go: i.go === 'lid' ? GO_LID : i.go === 'heater' ? GO_HEATER : GO_FILTER } : {}) })) })),
  };
}

// ---------- Cost and time ----------
/** The tank's expected cost and time, priced the way the old cost panel prices it (ui/demandPanel.ts recompute). */
export function demandFor(S: TankSetup, active: number, P: UserProfile): Demand {
  return demandOf(S, P, { kit: pinnedKit(S, active, P), parts: gearParts(S), plantBundle: plantBundleOpt(S) });
}
/** R389: a tank priced as a bundle: the advertised price, and what the total adds for things the bundle does not include. */
export function bundleSplit(D: Demand): { price: string; more?: string; what: string[] } | undefined {
  const kit = D.items.find(i => i.key === 'kit'); if (!kit) return undefined;
  const p = Math.round(setupOf(kit)), rest = D.items.filter(i => i !== kit && setupOf(i) >= 0.5).sort((a, b) => setupOf(b) - setupOf(a)), more = Math.round(D.totals.setupUsd) - p;
  return { price: usd(p), ...(more >= 1 ? { more: usd(more) } : {}), what: rest.map(i => i.label.replace(/ \([^)]*\)$/, '').replace(/ \/ .*$/, '')) };
}
export function bundleCostNote(D: Demand): string {
  const b = bundleSplit(D); if (!b) return '';
  return b.more ? `The bundle is ${b.price}; the total also counts ${b.more} for what it does not include: ${b.what.slice(0, 6).map(w => w[0].toLowerCase() + w.slice(1)).join(', ')}${b.what.length > 6 ? ' and more' : ''}.` : `The bundle is ${b.price}.`;
}
export interface CostView {
  /** R389: the bundle's own price and the rest, when the tank is priced as one */
  bundle?: { price: string; more?: string; what: string[] }; bundleNote?: string;
  /** DL1: the one bundle worth a line (same tank, saves money, read within 14 days) and how many gear sales fit */
  /** HV: "Not chosen yet: a heater" when the animals need gear the price leaves out (scene/lifeSupport.ts) */
  notChosen?: string;
  /** EV2: the same basics the print list names (scene/basics.ts), each a guess that is not in the total */ incomplete?: string; basics?: Basic[];
  deal?: BundleLine; gearSales?: { n: number; first?: GearSale };
  /** PP1 (R232): what the plants cost to buy at planting (they multiply), beside the grown-in price in the total, with the user's own count per kind */
  planting?: { line: string; rows: { variant: string; label: string; buy: number; grown: number; own: boolean }[] };
  /** PR1 (R315, B-16): every priced line with the person's own figure when they typed one (`yours`); `usd` is what the total uses, `guess` our estimate. Blank input puts the guess back (App's onPrice). */
  prices: { key: string; label: string; usd: number; guess: number; yours: boolean }[];
  setup: string; monthly: string; minutes: string;
  /** 0-10, the old panel's "Relative difficulty" */
  risk: number; riskWord: string;
  /** what costs most to set up, biggest first */
  rows: { label: string; setup: string }[];
  /** the breakdown behind one figure, built on demand from the same `drivers` / `swapsFor` / `rhythmOf` the old panel uses */
  detail: (bar: DBar) => Breakdown;
  /** R138: what would lower the weekly time (information only); worked out when asked */
  lower: () => LowerItem[];
}
export interface Breakdown {
  title: string;
  rows: { label: string; value: string; swaps: string[] }[];
  /** Time only: the minutes as a rhythm, and how long the tank can be left */
  rhythm?: { text: string; away?: string; note: string };
  /** Difficulty only: the plan's problems */
  warnings: string[];
  empty: string;
}
const BREAK_TITLE: Record<DBar, string> = { setup: 'Costs most to set up', upkeep: 'Where the upkeep goes', minutes: 'Where the time goes', risk: 'What makes it harder' };
const sgn = (v: number, f: (n: number) => string) => (f(Math.abs(v)).replace(/[^0-9.]/g, '').replace(/^0+(\.0+)?$/, '') === '' ? 'same' : (v < 0 ? '−' : '+') + f(Math.abs(v)));
/** one swap's effect, as the old panel words it (US units) */
export const swapEffect = (d: Delta) => [`set-up ${sgn(d.setup, usd)}`, `upkeep ${sgn(d.upkeep, usd)}/mo`, `time ${sgn(d.minutes, fmtMinDelta)}`, `risk ${sgn(d.risk, v => v.toFixed(1))}`].join(' · ');
export const swapLine = (s: Swap) => `${s.kind === 'remove' ? 'Leave them out' : `Swap for ${s.to}`}: ${swapEffect(s.delta)}`;
/** The breakdown of one bar: the old panel's fillDrill + rhythmLine, same functions, same numbers. */
export function breakdownOf(D: Demand, S: TankSetup, P: UserProfile, bar: DBar): Breakdown {
  const unit = bar === 'setup' || bar === 'upkeep' ? usd : (v: number) => (bar === 'risk' ? v.toFixed(1) : `${fmtMin(v)}/wk`);
  const rows = drivers(D, P, bar, 6).map(r => {
    let swaps: string[] = [];
    if (r.key.startsWith('animal:') || r.key.startsWith('plant:')) { try { swaps = swapsFor(S, P, r.key, bar, {}, 2).map(swapLine); } catch { /* no swap to offer */ } }
    return { label: r.n > 1 ? `${r.label} × ${r.n}` : r.label, value: unit(r.mean), swaps };
  });
  const out: Breakdown = { title: BREAK_TITLE[bar], rows, warnings: bar === 'risk' ? D.warnings.slice(0, 8) : [], empty: 'Nothing in this tank adds to it.' };
  if (bar === 'minutes') { const r = rhythmOf(D, S); out.rhythm = { text: r.text, ...(r.awayText ? { away: r.awayText } : {}), note: rhythmNote(r) }; }
  return out;
}
export const riskWord = (r: number) => r < 3 ? 'Easy' : r < 6 ? 'Moderate' : 'Demanding';
/** PP1: the at-planting plant line and the per-kind rows the keeper can overwrite with their own count. */
export function plantingView(A: NonNullable<Demand['atPlanting']>): NonNullable<CostView['planting']> {
  const cut = A.rows.filter(r => r.buy < r.grown).slice(0, 3).map(r => `${r.label} ${r.buy} of ${r.grown}`), full = A.rows.filter(r => r.buy >= r.grown && !r.own).slice(0, 3).map(r => r.label);
  const wk = A.weeksToFill >= 52 ? 'a year or more' : `about ${Math.round(A.weeksToFill)} weeks`;
  const line = A.savedUsd < 1 ? `Plants at planting: ${usd(A.setupUsd)}, the same as grown in: nothing here spreads fast enough to buy less.`
    : `Plants at planting: ${usd(A.setupUsd)} instead of ${usd(A.grownUsd)} grown in (${usd(A.savedUsd)} less). Buy ${cut.join(', ')}; the rest fills in over ${wk}${full.length ? `. Slow, so buy all: ${full.join(', ')}` : ''}. A guess from how each plant spreads; some need trimming and replanting. The total above stays the grown-in design.`;
  return { line, rows: [...A.rows].sort((a, b) => a.label.localeCompare(b.label)).map(r => ({ variant: r.variant, label: r.label, buy: r.buy, grown: r.grown, own: !!r.own })) };
}
export function costView(D: Demand, k = 8, ctx?: { S: TankSetup; P: UserProfile }): CostView {
  const t = D.totals, deal = ctx ? bundleLine(ctx.S, ctx.P) : undefined, gs = ctx ? gearSaleCount(ctx.S) : undefined;
  return {
    ...(ctx && notChosenLine(lifeSupportOf(ctx.S)) ? { notChosen: notChosenLine(lifeSupportOf(ctx.S)) } : {}),
    ...(ctx && basicsOf(ctx.S, ctx.P).length ? (b => ({ incomplete: incompleteLine(b), basics: b }))(basicsOf(ctx.S, ctx.P)) : {}),
    ...(deal ? { deal } : {}), ...(gs?.n ? { gearSales: gs } : {}), ...(D.atPlanting ? { planting: plantingView(D.atPlanting) } : {}),
    prices: D.items.filter(i => i.setup && (i.yours || setupOf(i) >= 0.5)).map(i => ({ key: i.key, label: (i.label.replace(/ \(your figure\)$/, '').replace('; your figure)', ')')) + (i.n && i.n > 1 ? ` × ${i.n}` : ''), usd: Math.round(setupOf(i)), guess: Math.round(i.guessUsd ?? setupOf(i)), yours: !!i.yours })),
    ...(bundleSplit(D) ? { bundle: bundleSplit(D), bundleNote: bundleCostNote(D) } : {}),
    setup: usd(t.setupUsd), monthly: `${usd(t.upkeepUsdMo)}/mo`, minutes: `${fmtMin(t.minPerWeek)}/wk`,
    risk: Math.round(t.risk * 10) / 10, riskWord: ctx && lifeSupportOf(ctx.S).length ? `Incomplete: ${lifeSupportOf(ctx.S).map(m => m.label.replace(/^a /, '')).join(' and ')} not chosen` : riskWord(t.risk), // HV: a tank missing life support is never "Easy"
    // QA15 (R348b): each line is what the set-up total adds for it (setupOf: mean x the store price level, a typed figure exact), the same figure as the price fields and the set-up breakdown; it was the bare mode, so a $41 override moved the line by $67 and the header by $73
    rows: D.items.filter(i => setupOf(i) >= 0.5).sort((a, b) => setupOf(b) - setupOf(a)).slice(0, k)
      .map(i => ({ label: i.n && i.n > 1 ? `${i.label} × ${i.n}` : i.label, setup: usd(setupOf(i)) })),
    lower: () => (ctx ? lowerIt(ctx.S, ctx.P) : []),
    detail: (bar: DBar) => ctx ? breakdownOf(D, ctx.S, ctx.P, bar) : { title: BREAK_TITLE[bar], rows: [], warnings: [], empty: 'Nothing in this tank adds to it.' },
  };
}

// ---------- Water ----------
const STATUS_WORD: Record<Status, string> = { ideal: 'in range', fine: 'ok', stretch: 'not long term', unsafe: 'too far' };
const STATUS_TONE: Record<Status, Tone> = { ideal: 'ok', fine: 'ok', stretch: 'warn', unsafe: 'bad' };
const RANK: Record<Status, number> = { ideal: 0, fine: 1, stretch: 2, unsafe: 3 };
export const fmtTemp = (c: number, units: Units) => units === 'in' ? `${Math.round(c * 9 / 5 + 32)} °F` : `${Math.round(c * 2) / 2} °C`;
export interface WaterView {
  /** the check bar: "75 °F" and a verdict */
  temp: string; pill: { tone: Tone; word: string };
  rows: { label: string; line: string; note?: string; /** the old per-species stacked range charts (temperature, humidity, pH) as markup; '' when no inhabitant has data */ chart: string; per: { name: string; word: string; tone: Tone }[] }[];
}
export function waterView(S: TankSetup, units: Units, rows: Climate[] = climateOf(S)): WaterView {
  const main = rows.find(r => r.label === 'Water') ?? rows[0];
  const per = (r: Climate) => (r.fit?.per ?? []).map(p => ({ name: p.name, word: STATUS_WORD[p.status], tone: STATUS_TONE[p.status] }));
  const worst = main?.fit?.per.reduce<Status>((w, p) => RANK[p.status] > RANK[w] ? p.status : w, 'ideal');
  const pill = !main ? { tone: 'neutral' as Tone, word: 'none' } : !main.fit ? { tone: 'neutral' as Tone, word: 'no data' }
    : worst === 'unsafe' ? { tone: 'bad' as Tone, word: 'does not fit' } : worst === 'stretch' ? { tone: 'warn' as Tone, word: 'tight' } : { tone: 'ok' as Tone, word: 'fits' };
  // HV: the chip says what the water WOULD be, from the same list as the drawer: with the heater missing it is the room (assumed unless entered), never the setpoint the species want, and never "fits"
  const noHeater = main && lifeSupportOf(S, units === 'in').some(m => m.kind === 'heater'), ev = noHeater ? tempEvidence(S, undefined, units === 'in') : undefined;
  return {
    temp: ev ? `${fmtTemp(ev.room, units)}${ev.roomSet ? '' : ' (assumed)'} room` : main ? fmtTemp(main.at, units) : '-', pill: ev ? { tone: 'warn' as Tone, word: 'no heater' } : pill,
    // EV4 (R225): one temperature story. With no heater the Water row tells what the chip tells (the room, assumed unless entered), not the setpoint the species want, and its per-species words are not "in range" of a setpoint nobody holds.
    rows: rows.map(r => r === main && ev ? { label: r.label, line: `No heater chosen: the water would follow the ${fmtTemp(ev.room, units)} room${ev.roomSet ? '' : ' (assumed: enter your room to check)'}${/pH [^·]*/.exec(climateText(r, units === 'in'))?.[0] ? `. ${/pH [^·]*/.exec(climateText(r, units === 'in'))![0].trim()}` : ''}`, chart: climateChart(r, units === 'in'), ...(r.note ? { note: r.note } : {}), per: [] }
      : { label: r.label, line: climateText(r, units === 'in'), chart: climateChart(r, units === 'in'), ...(r.note ? { note: r.note } : {}), per: per(r) }),
  };
}

// ---------- Notes ----------
export interface NotesView { count: number; tone: Tone; info: string; groups: { title: string; items: Issue[] }[]; /** NF1: the "Fix these" buttons, one per kind of fix that applies (empty without a tank to read) */ fixes: FixPlan[]; /** QA38 (R367): a one-click add for a single row, by the row's text: the need rows (plants, a cave, heater, filter, lid) and a group below its advised size */ rowFixes: Record<string, FixPlan> }
export function notesView(v: Verdict, brief: Brief = emptyBrief(), S?: TankSetup, ctx: { units?: Units; price?: (T: TankSetup) => number } = {}): NotesView {
  // LW1: the open-top and hold-the-temperature warnings the old UI had; the engine verdict does not carry them, so they join the Advice here
  let extra: Issue[] = [];
  if (S) try { extra = [...lidIssues(S), ...tempIssues(S, ctx.units ?? 'in')]; } catch { /* nothing to add */ }
  v = { ...v, advisories: [...v.advisories, ...extra] };
  // QA34 ?needwarn (R360): what the animals need and the tank lacks (heater, filter, lid, cover, a bottom dweller's substrate, water in an enclosure) is its own warning group, first; it stays until the need is met or the animal is removed (the list is read from the live tank)
  const isNeed = (i: Issue) => i.id.startsWith('need:') || i.id === 'lid:open' || i.id.startsWith('substrate:needs:');
  // QA35: the older "Water temperature ... add a heater" note (temp:hold:noheater / temp:target, carries the Fix button) and the plain "Heater not chosen" need are one need: say it once, with the Fix
  const isHeaterTemp = (i: Issue) => /^temp:(hold:noheater|target)$/.test(i.id) && /heater/i.test(i.text);
  const heaterTemp = needWarnOn() && v.advisories.some(isHeaterTemp);
  if (heaterTemp) v = { ...v, advisories: v.advisories.filter(i => i.id !== 'need:heater') };
  const isNeed2 = (i: Issue) => isNeed(i) || (heaterTemp && isHeaterTemp(i));
  const needs = needWarnOn() ? v.advisories.filter(isNeed2).filter((i, _, all) => !(i.id === 'need:lid' && all.some(x => x.id === 'lid:open'))) : [];
  if (needs.length) v = { ...v, advisories: v.advisories.filter(i => !isNeed2(i)) };
  const groups = [
    ...(needs.length ? [{ title: 'Needs not met yet', items: needs }] : []),
    { title: 'Welfare and physical limits', items: v.gates }, { title: 'Your limits', items: v.hard },
    { title: 'Preferences not met', items: v.targets }, { title: 'Advice', items: v.advisories },
  ].filter(g => g.items.length);
  const count = groups.reduce((s, g) => s + g.items.length, 0);
  let fixes: FixPlan[] = [];
  if (S && count) try { fixes = fixPlans(S, groups.flatMap(g => g.items), { ...(ctx.price ? { price: ctx.price } : {}), units: ctx.units ?? 'in' }); } catch { /* no fix offered */ }
  const rowFixes: Record<string, FixPlan> = {};
  if (S && count) try {   // QA38: the rows the group buttons above do not cover (lid:open already has its own; a heater-temperature note gets one only when no group heater button is shown)
    const rf = rowFixesOf(S, ctx.units ?? 'in', ctx.price);
    for (const i of groups.flatMap(g => g.items)) if (/^need:(heater|filter|lid|cover)$/.test(i.id) || i.id === 'cat:social:caution' || i.id === 'cat:environment:caution' || (/^temp:(hold:noheater|target)$/.test(i.id) && !fixes.some(f => f.kind === 'heater'))) { const p = rf(i.text, i.id); if (p) rowFixes[i.text] = p; }
  } catch { /* no row fix offered */ }
  return { count, tone: v.gates.length + v.hard.length + needs.length ? 'warn' : 'neutral', info: count ? checksNote(rulesOf(brief)) : '', groups, fixes, rowFixes };
}

/** Everything the check bar and the drawers show, for one tank, in one pass (each engine is memoised or cheap). */
export interface ChecksModel { habitat: HabitatView; cost: CostView | null; water: WaterView; notes: NotesView; /** QA40 (R373): the System Evaluation list; present only under `?checkmgr` (scene/issues/checkmgr.ts), absent otherwise so every old surface is unchanged */ system?: Evaluation }
export function checksModel(S: TankSetup, active: number, units: Units, P: UserProfile): ChecksModel {
  const brief = S.brief ?? emptyBrief();
  let D: Demand | null = null;
  try { D = demandFor(S, active, P); } catch { /* an unfinished tank has no price yet */ }
  let notes: NotesView = { count: 0, tone: 'neutral', info: '', groups: [], fixes: [], rowFixes: {} };
  try { notes = notesView(verdictOf(S, brief, { units, limits: P.limits, ...(D ? { totals: D.totals } : {}) }), brief, S, { units, price: T => demandFor(T, active, P).totals.setupUsd }); } catch { /* nothing to judge */ }
  let water: WaterView = { temp: '-', pill: { tone: 'neutral', word: 'none' }, rows: [] };
  try { water = waterView(S, units); } catch { /* ignore */ }
  return { habitat: habitatView(S, units, undefined, T => demandFor(T, active, P).totals.setupUsd), cost: D ? costView(D, 8, { S, P }) : null, water, notes };
}
