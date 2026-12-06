// The tank's minimum-size gate (Nathan 2026-10-20): separate from stocking density. Density (stocking.ts space / filtration) asks "is
// the water crowded for THIS many animals"; this asks "is the tank big enough for the species at all, however few".
// Lane MM (2026-10-21) moved it onto the lines Nathan decided (research/sourcing/decisions.md MX1-MX9, research/tank-minimum-first-principles.md
// "Decisions"): per species a RED line, the minimum (below it the species fails), and an optional GREEN line, the Recommended mark (at or
// above it all is well); between the two = yellow, "below the recommended size", allowed. Data: src/data/tankmin.json (scripts/tank-min-data.mjs
// from research/sourcing/tank-minimum/summary.json); every value is sourced, sourced (est) or derived (est) from a gallon figure.
// Each measure is held on its own (no surplus covers a shortfall); water volume is never a gate (Decision 2): it gives the yellow note, and below
// VOL_CAUTION of the sourced gallon figure a Caution (R309, 2026-12-05). R309 also adds a red width floor for fish that must turn (turnclear.ts).
// Percent = what the tank would have to be / what it is, so 100 = exactly the line and over 100 = short of it, like the other bars.
import TM from '../data/tankmin.json';
import { getSpecies, type Species } from '../data/species';
import { shareOf, youngLengths } from '../data/growth';
import { bioloadLitres } from './starter';
import { careOf, zoneOf } from './zone';
import { tankExtent } from './space';
import { footprint } from './shape';
import { countsAgainstWater } from './stocking';
import { MIN_SLACK_PCT } from './animalfit';
import { SUBSTRATE_CAP, volume, waterY } from './physics';
import { widthFloorMm, WIDTH_FLOOR_SITE } from './turnclear';
import type { TankSetup } from './types';

/** Where a value comes from (Decision 5): a page states it; a page states it without conditions; or worked out from a gallon figure via the smallest catalogue tank holding it. */
export type Mark = 'sourced' | 'sourced (est)' | 'derived (est)';
/** A footprint line, mm (L the longest floor side, W front to back) and, where a page states one "or equivalent", a floor area (cm2). */
export interface MinLine { L: number; W?: number; areaCm2?: number; mark: Mark; site: string; url: string; states: string; from: string; ref?: string }
export interface HeightLine { H: number; mark: Mark; site: string; url: string; states: string }
/** Decision 4 depth notes (no page states a required minimum water depth for any species, MX7). */
export interface DepthNote { recommendedTankHeightMm?: number; advisoryTankHeightMm?: number; maxWaterDepthMm?: number; mark?: string; note: string }
export interface MinData { red?: MinLine; green?: MinLine; /** the green line when this species' one animal is alone in the water (betta, Nathan 2026-11-02: a lone betta in a 12 in cube reads green) */ greenAlone?: MinLine; hRed?: HeightLine; hGreen?: HeightLine; depth?: DepthNote; vol?: { gal: number; mark: string; site: string; url: string };
  /** FS1 (2026-11-10): a gallon floor that grows with the COUNT of this species in the water (aggression within the group, not room: the stocking percent is blind to it). Highest step whose `from` <= n applies; a gate like volGate. */
  groupVol?: { from: number; provisional?: boolean; gal: number; /** optional swim-run floor, mm of tank length (same step) */ L?: number; mark: string; site: string; url: string }[]; why: string }
const lines = (TM as unknown as { species: Record<string, MinData> }).species;
/** The decided lines of one species; undefined = none (aquatic invertebrates and the regal jumper: never fail on size). */
export const minDataOf = (id: string): MinData | undefined => lines[id];

/** Decision 3: a large-bodied swimmer is held to the stated front-to-back width as well as the length; smaller swimmers to the length. Adult length at or over this, mm. */
export const LARGE_BODY_MM = 150;
const GAL_L = 3.785;
/** R309 (Nathan 2026-12-05): a tank holding less than this share of the species' sourced gallon figure (`vol`, full tank volume) gets a Caution
 *  in Tank minimums: never a fail (Decision 2 stands), only louder than the yellow "below the recommended size" note. */
export const VOL_CAUTION = 0.67;
/** Where a species' minimum comes from when tankmin.json has no red line for it (S245): the care table's minimum volume. */
export const MINL_SITE = 'the care table, no tank-minimum line';

/** The tank's floor area, cm2, any shape (outer footprint); its longest floor side and its shortest (front to back for a rectangle), mm. */
export function floorOf(T: TankSetup['tank']): { areaCm2: number; runMm: number; widthMm: number } {
  const ring = footprint(T).ring, e = tankExtent(T);
  let a = 0;
  for (let i = 0; i < ring.length; i++) { const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length]; a += x1 * y2 - x2 * y1; }
  return { areaCm2: Math.abs(a) / 2 / 100, runMm: Math.max(e.w, e.d), widthMm: Math.min(e.w, e.d) };
}

/** What a tank offers: water (litres at the working fill), floor area, longest and shortest floor side; its height, its usable water depth and its full volume where known. */
export interface Geometry { litres: number; areaCm2: number; lengthMm: number; widthMm: number; heightMm?: number; /** water level minus substrate, mm (Decision 4); absent = no water */ depthMm?: number; /** the tank's full volume, L, for the gallon advisory (a "10 gal" figure is a tank size); absent = `litres` */ tankLitres?: number }
export const geometryOf = (S: TankSetup): Geometry => {
  const f = floorOf(S.tank), T = S.tank, s = S.substrate, cap = T.H * SUBSTRATE_CAP, sub = s?.show ? (Math.min(s.fl, cap) + Math.min(s.fr, cap) + Math.min(s.bl, cap) + Math.min(s.br, cap)) / 4 : 0;
  return { litres: bioloadLitres(S), areaCm2: f.areaCm2, lengthMm: f.runMm, widthMm: f.widthMm, heightMm: T.H, tankLitres: volume(T).litres,
    ...(S.water.on ? { depthMm: Math.max(0, waterY(T, S.water.level) - sub) } : {}) };
};
/** Usable water depth: the measured one, else 90 % of the tank height (labelled fallback, Decision 4), else the water spread over the floor. */
const depthOf = (g: Geometry) => g.depthMm ?? (g.heightMm ? 0.9 * g.heightMm : g.litres * 1e4 / Math.max(1, g.areaCm2));

export type Limit = 'length' | 'width' | 'floor area' | 'height' | 'water';
export interface Measured {
  pct: number; limiting: Limit;
  /** what the species wants of the limiting measure and what the tank has, in its own unit (mm, mm, cm2, mm, L) */
  need: number; have: number;
  /** where the line comes from; `derived (est)` = estimated from a gallon figure (its failure reads differently) */
  mark: Mark | 'advisory'; site: string; states: string;
}
/** What a species is held to and how it lives: a bottom dweller or land animal lives on the floor, swimmers use the run. */
export interface Who { floor: boolean; water: boolean; tl: number }
export const whoOf = (sp: Species): Who => ({ floor: sp.habitat === 'land' || zoneOf(sp) === 'bottom', water: sp.habitat === 'water', tl: sp.tl });

type Check = Omit<Measured, 'pct'>;
/**
 * The measures one line holds (Decision 3: classes choose which measures to look for, the species' values populate them).
 * Floor dwellers (bottom zone, land animals): the floor area, and the length and width a page states. Swimmers: the length; the width
 * too for a large-bodied fish; a stated "or equivalent" floor area (swordtail) on its own. A line DERIVED from a gallon figure gives one
 * requirement only (Decision 5): the floor area for floor dwellers, the length for swimmers.
 */
function checksOf(w: Who, l: MinLine | undefined, h: HeightLine | undefined, g: Geometry): Check[] {
  const out: Check[] = [];
  if (l) {
    const derived = l.mark === 'derived (est)', at = { mark: l.mark, site: l.site, states: l.states };
    const area = l.areaCm2 ?? (w.floor && l.W ? l.L * l.W / 100 : 0);
    if (area > 0) out.push({ limiting: 'floor area', need: area, have: g.areaCm2, ...at });
    if (!(derived && w.floor && area > 0)) out.push({ limiting: 'length', need: l.L, have: g.lengthMm, ...at });
    if (l.W && !derived && (w.floor || w.tl >= LARGE_BODY_MM)) out.push({ limiting: 'width', need: l.W, have: g.widthMm, ...at });
  }
  if (h && g.heightMm) out.push({ limiting: 'height', need: h.H, have: g.heightMm, mark: h.mark, site: h.site, states: h.states });
  return out;
}
const worst = (cs: Check[]): Measured => cs.reduce<Measured>((b, c) => { const pct = 100 * (c.have > 0 ? c.need / c.have : Infinity); return pct > b.pct ? { ...c, pct } : b; },
  { pct: 0, limiting: 'length', need: 0, have: 0, mark: 'sourced', site: '', states: '' });

export interface Lines {
  /** against the red line (the minimum); pct 0 = no line */
  red: Measured;
  /** against the green line (the Recommended mark; the red line where none is stated) and the gallon figure (advisory) */
  green: Measured;
  /** false = the tank cannot be judged for this species (Decision 3: kuhli in 2 in of water): not a pass */
  assessed: boolean;
  /** usable water depth, mm, and the advisory maximum it is over (ADF: deeper water than advised; never fails), 0 = none */
  depthMm: number; tooDeepMm: number;
}
/** How a length, a floor area and a volume print (cm by default; the tile passes its own units). */
export interface Fmt { len: (mm: number) => string; area: (cm2: number) => string; vol?: (litres: number) => string }
const CM: Fmt = { len: mm => `${Math.round(mm / 10)} cm`, area: cm2 => `${Math.round(cm2)} cm2` };

/** One species' lines against a tank geometry. */
export function measureLines(w: Who, d: MinData | undefined, g: Geometry): Lines {
  const red = worst(checksOf(w, d?.red, d?.hRed, g));
  const gc = checksOf(w, d?.green ?? d?.red, d?.hGreen ?? d?.hRed, g);
  // Decision 2: the gallon figure is husbandry guidance, a Recommended mark (mystery snail 5 gal), never a gate
  // a gallon figure names the catalogue size and the glass holds up to 10 % less (a 20 gal long, 30 x 12 x 12 in, is 71 L, not 75.7): the red lines' 10 % slack applies (Nathan 2026-10-26)
  if (d?.vol) gc.push({ limiting: 'water', need: d.vol.gal * GAL_L * 100 / MIN_SLACK_PCT, have: g.tankLitres ?? g.litres, mark: 'advisory', site: d.vol.site, states: `${d.vol.gal} gal` });
  const depth = depthOf(g), max = d?.depth?.maxWaterDepthMm ?? 0;
  // no page states a minimum water depth (MX7), and no tank-height rule follows from body length (Nathan 2026-11-25, R150: a 3 ft
  // knifefish or bamboo shark turns side to side, not end over end): only a wet species in a tank with no water is not assessed
  return { red, green: worst(gc), assessed: !(w.water && depth <= 0), depthMm: depth, tooDeepMm: max && depth > max ? max : 0 };
}

const what = (m: Measured, f: Fmt, n: number) => m.limiting === 'length' ? `${f.len(n)} long` : m.limiting === 'width' ? `${f.len(n)} front to back`
  : m.limiting === 'height' ? `${f.len(n)} tall` : m.limiting === 'floor area' ? `${f.area(n)} of floor` : (f.vol ?? (l => `${Math.round(l)} L`))(n);
const haveOf = (m: Measured, f: Fmt) => m.limiting === 'floor area' ? `this tank has ${what(m, f, m.have)}` : m.limiting === 'water' ? `this tank holds ${what(m, f, m.have)}` : `this one is ${what(m, f, m.have)}`;
/** The unmet red measure in words. A derived line says it is estimated from a gallon figure (Decision 5), a sourced one names its page. */
export function reasonOf(m: Measured, f: Fmt = CM): string {
  if (m.mark === 'derived (est)') return `estimated from a gallon figure (${m.site}: ${m.states.replace(/ -> /, ', the smallest such tank is a ')}): wants about ${what(m, f, m.need)}, ${haveOf(m, f)}`;
  return `wants ${m.limiting === 'floor area' ? '' : 'a tank '}at least ${what(m, f, m.need)} (${m.site}), ${haveOf(m, f)}`;
}
/** The yellow line: below the Recommended mark (allowed). */
export function recommendedOf(m: Measured, f: Fmt = CM): string {
  if (m.limiting === 'water') return `below the recommended size: ${m.site} gives ${m.states} of water, ${haveOf(m, f)}; a small volume swings fast`;
  return `below the recommended size: ${m.site} recommends ${m.mark === 'derived (est)' ? 'about ' : ''}${what(m, f, m.need)}, ${haveOf(m, f)}`;
}
/** EV3 (R224): a shortfall the reader cannot see is not "below the recommended size". A tank sold as 24 in long measures 23.9 in inside: "recommends about 24 in long, this one is 23.9 in long" read as a contradiction, and "24 in, this one is 24 in" too.
 *  A length, width or height within 0.75 % (at least 3 mm: rounding) of the Recommended mark counts as meeting it; areas use the same share, and a volume is never rounded away. */
export const sameInPrint = (m: Measured, f: Fmt = CM): boolean => {
  if (m.limiting === 'water') return false;
  const near = Math.abs(m.need - m.have) <= (m.limiting === 'floor area' ? m.need * 0.015 : Math.max(3, m.need * 0.0075));
  return near || (m.limiting === 'floor area' ? f.area(m.need) === f.area(m.have) : what(m, f, m.need) === what(m, f, m.have));
};
/** The red sentence of a row in these units: the unmet measure, or why it is not assessed. */
export const reasonIn = (x: MinRow, f: Fmt = CM) => x.assessed ? reasonOf(x.measure, f) : `not assessed: the tank holds no water (${f.len(x.depthMm)}), and no source states a minimum water depth`;
/** R309: the volume Caution in words, in these units (undefined when the tank holds enough). */
export const volCautionIn = (x: MinRow, f: Fmt = CM) => x.volCaution
  ? `this tank holds ${(f.vol ?? (l => `${Math.round(l)} L`))(x.volCaution.haveLitres)}, under two thirds of the ${x.volCaution.gal} gal ${x.volCaution.site} gives; a small volume swings fast (a caution, not a minimum)`
  : undefined;
/** Advisories that never fail, in these units. */
export const notesIn = (x: MinRow, f: Fmt = CM) => x.tooDeepMm ? [`${f.len(x.depthMm)} of water, deeper than advised (${minDataOf(x.id)?.depth?.note})`] : [];

export interface MinRow {
  id: string; name: string; n: number;
  /** floor dwellers are held to floor area, swimmers to the run (the longest floor side) */
  kind: 'run' | 'area';
  /** against the red line (over 100 = short of the minimum; Infinity = not assessed) and the green line (over 100 = below the recommended size) */
  pct: number; comfortPct: number;
  /** the red line's length, mm (0 = no line) */
  minLengthMm: number;
  limiting: Limit;
  /** the sentence for the red line (or "not assessed"), and for the green one, in cm (reasonIn / recommendedOf print other units) */
  reason: string; comfortReason: string;
  measure: Measured; comfort: Measured;
  /** the red line's limiting measure is derived from a gallon figure */
  derived: boolean;
  assessed: boolean;
  /** usable water depth (mm), adult length (mm), the advisory maximum depth it is over (0 = none) */
  depthMm: number; tl: number; tooDeepMm: number;
  /** the deepest water it tolerates, mm (GroupCare maxDepthMm, a limit even beside a sourced advisory maximum: ADF, Nathan 2026-10-22); Infinity = no limit */
  maxDepthMm: number;
  /** judged as the only animal in the water: its `greenAlone` line stood in for the green one */
  alone?: boolean;
  /** R309: the tank holds under VOL_CAUTION of the sourced gallon figure (a Caution, never a fail): the figure, its page, the tank's full volume in L */
  volCaution?: { gal: number; site: string; haveLitres: number };
}
export interface TankMinimum {
  /** the highest species percent; 0 with no animals in the water; Infinity when a species cannot be assessed */
  percent: number;
  /** the highest Recommended percent: over 100 = below the recommended size for some species (allowed) */
  comfortPercent: number;
  litres: number; lengthMm: number;
  /** species by percent, most demanding first */
  rows: MinRow[];
  /** Pass / fail limits the tank-fit engine reads (lane HB, 2026-10-21; they used to live in tankfit.ts): the tank is shorter than some
   *  species' red-line length by more than the 10 % slack every red line gets (MIN_SLACK_PCT; S207 2026-10-22: strict, it failed the 29 gal
   *  for rummynose on a line derived from the 20 long, 756 vs 765 mm inside, while the tile passed it at 101 %), and its water is deeper than some species
   *  tolerates. `depthMm` is the usable water depth, `maxDepthMm` the shallowest limit (Infinity = none). */
  lengthShort: boolean; tooDeep: boolean; depthMm: number; maxDepthMm: number;
}

/** A juvenile's lines (S228, Nathan 2026-10-26): every measure a line states (length, width, floor area, height, the gallon figure)
 *  scales with its length share `k`, linearly, the way the herp stages scale the floor. `k` 1 = the lines as decided. */
export function scaleMin(d: MinData | undefined, k: number): MinData | undefined {
  if (!d || k >= 1) return d;
  // the page stated the adult's line; the scaled one is ours, and says so where it is named ("Seriously Fish's adult line, scaled to its length")
  const at = (site: string) => `${site}'s adult line, scaled to its length`;
  const l = (x?: MinLine) => x && { ...x, site: at(x.site), L: x.L * k, ...(x.W ? { W: x.W * k } : {}), ...(x.areaCm2 ? { areaCm2: x.areaCm2 * k } : {}) };
  const h = (x?: HeightLine) => x && { ...x, site: at(x.site), H: x.H * k };
  return { ...d, red: l(d.red), green: l(d.green), ...(d.greenAlone ? { greenAlone: l(d.greenAlone) } : {}), hRed: h(d.hRed), hGreen: h(d.hGreen), ...(d.vol ? { vol: { ...d.vol, gal: d.vol.gal * k } } : {}) };
}

/** One species against a tank (the same answer the Fullness tile, the tank-fit engine, the animal gate and the hard truths all use).
 *  `alone` = its one animal is the only one in the water: a `greenAlone` line replaces the green one (BT1, Nathan 2026-11-02). */
export function speciesMinimum(sp: Species, g: Geometry, tl?: number, alone = false): MinRow {
  const k = shareOf(tl, sp.tl), w = whoOf(sp), d0 = scaleMin(minDataOf(sp.id), k), solo = alone && !!d0?.greenAlone;
  const d = solo ? { ...d0, green: d0!.greenAlone } : d0, r = measureLines(w, d, g);
  // S245 (Nathan 2026-10-26): no animal in the water is exempt from a minimum. With no red line the care table's minimum volume (CARE.minL,
  // sourced per species in provenance.ts) is the line, held in litres against the tank's full volume with the same 10 % slack.
  const minL = !d?.red && countsAgainstWater(sp) ? (careOf(sp.id)?.minL ?? 0) * Math.min(1, k) : 0; // S228: a juvenile's line scales with its length share, like the others
  if (minL > 0) { const have = g.tankLitres ?? g.litres; r.red = { pct: 100 * (have > 0 ? minL / have : Infinity), limiting: 'water', need: minL, have, mark: 'advisory', site: MINL_SITE, states: `${minL} L` }; }
  // lane U5 (Nathan 2026-10-28): for a species marked `volGate` the gallon figure is a gate too, so a short tank is not saved by a length that suits a 12 in cube (betta: 5 gal floor)
  const vd = d as unknown as { volGate?: string; vol?: { gal: number; site: string } } | undefined;
  if (vd?.volGate && vd.vol && countsAgainstWater(sp)) {
    const need = vd.vol.gal * GAL_L, have = g.tankLitres ?? g.litres, pct = 100 * (have > 0 ? need / have : Infinity);
    if (pct > r.red.pct) r.red = { pct, limiting: 'water', need, have, mark: 'advisory', site: vd.vol.site, states: `${vd.vol.gal} gal` };
  }
  // R309: the width floor (turnclear.ts widthFloorMm), a red line like a stated width, at this animal's own length (a juvenile's scales with it)
  const floor = widthFloorMm(sp, sp.tl * Math.min(1, k));
  if (floor > 0) {
    const chk: Measured = { pct: 100 * floor / Math.max(1, g.widthMm), limiting: 'width', need: floor, have: g.widthMm, mark: 'advisory', site: WIDTH_FLOOR_SITE, states: `${Math.round(floor)} mm front to back` };
    if (chk.pct > r.red.pct) r.red = chk;
    if (chk.pct > r.green.pct) r.green = chk;
  }
  const vol = d?.vol, tankL = g.tankLitres ?? g.litres;
  const volCaution = vol && countsAgainstWater(sp) && tankL < VOL_CAUTION * vol.gal * GAL_L ? { gal: vol.gal, site: vol.site, haveLitres: tankL } : undefined;
  const row: MinRow = { id: sp.id, name: sp.name, n: 1, kind: w.floor ? 'area' : 'run', pct: r.assessed ? r.red.pct : Infinity, comfortPct: r.green.pct, minLengthMm: d?.red?.L ?? 0,
    limiting: r.red.limiting, reason: '', comfortReason: recommendedOf(r.green), measure: r.red, comfort: r.green,
    derived: r.red.mark === 'derived (est)', assessed: r.assessed, depthMm: r.depthMm, tl: w.tl, tooDeepMm: r.tooDeepMm,
    maxDepthMm: careOf(sp.id)?.maxDepthMm ?? Infinity, ...(solo ? { alone: true } : {}), ...(volCaution ? { volCaution } : {}) };
  row.reason = reasonIn(row);
  return row;
}

export function tankMinimum(S: TankSetup): TankMinimum {
  // each species is judged at its largest animal's length (S228: a juvenile by its own; an adult-sized one as decided)
  const g = geometryOf(S), by = new Map<string, MinRow>(), young = youngLengths(S.fish);
  const wet = S.fish.map(fi => getSpecies(fi.species)).filter((sp): sp is Species => !!sp && countsAgainstWater(sp)), alone = wet.length === 1;
  for (const sp of wet) {
    const have = by.get(sp.id);
    if (have) { have.n++; continue; }
    by.set(sp.id, speciesMinimum(sp, g, young[sp.id], alone));
  }
  for (const row of by.values()) {
    const step = (minDataOf(row.id)?.groupVol ?? []).filter(x => row.n >= x.from).pop();
    if (!step) continue;
    // PROVISIONAL (FS1 follow-up, 2026-11-10): the 5+ step (75 gal, 900 mm) is our estimate where hobby guides disagree, and volume alone does not
    // establish suitability for an active swimmer, so a step may also state a tank LENGTH (the swim run). Whichever line is further short applies.
    const need = step.gal * GAL_L, have = g.tankLitres ?? g.litres, vp = 100 * (have > 0 ? need / have : Infinity), lp = step.L ? 100 * step.L / Math.max(1, g.lengthMm) : 0;
    const byLen = lp > vp, pct = byLen ? lp : vp;
    if (pct <= row.pct) continue;
    row.measure = { ...row.measure, pct, limiting: byLen ? 'length' : 'water', need: byLen ? step.L! : need, have: byLen ? g.lengthMm : have, mark: 'advisory', site: step.site, states: byLen ? `${Math.round(step.L! / 25.4)} in long for ${step.from}+` : `${step.gal} gal for ${step.from}+` } as Measured;
    row.pct = pct; row.limiting = byLen ? 'length' : 'water'; if (byLen) row.minLengthMm = Math.max(row.minLengthMm, step.L!); row.reason = reasonIn(row);
  }
  const rows = [...by.values()].sort((a, b) => b.pct - a.pct);
  const depthMm = depthOf(g), maxDepthMm = Math.min(Infinity, ...rows.map(r => r.maxDepthMm));
  return { percent: rows[0]?.pct ?? 0, comfortPercent: Math.max(0, ...rows.map(r => r.comfortPct)), litres: g.litres, lengthMm: g.lengthMm, rows,
    lengthShort: rows.some(r => r.minLengthMm / Math.max(1, g.lengthMm) * 100 > MIN_SLACK_PCT), tooDeep: depthMm > maxDepthMm, depthMm, maxDepthMm };
}

/** The animal gate's view of a tank: each species against this tank's geometry (pass as AnimalEnv.fit). */
export const minFit = (S: TankSetup) => { const g = geometryOf(S); return (sp: Species) => { const r = speciesMinimum(sp, g); return { pct: r.pct, reason: r.reason }; }; };
