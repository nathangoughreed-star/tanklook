// Turning clearance for every species (lane LB, PROTOTYPE, heuristic, not wired into any gate or tile): the tank's shortest floor side must
// be at least K x the animal's adult length so it can turn round. tankMin.ts only holds LARGE_BODY_MM (150 mm) fish to a width, and only a
// stated one; a small swimmer has no width check at all. K is open (research/length-bonus.md sweeps 1, 1.5, 2); a failure here is meant to
// read yellow, never red, until Nathan decides. Elongated bodies that bend or coil to turn are exempt (their card length is mostly tail).
// R309 (2026-12-05): the 1.0x width floor below (WIDTH_FLOOR_K, widthFloorApplies) IS a red line, held in tankMin.ts speciesMinimum; TURN_K stays the density model's credit width.
import type { Species } from '../data/species';
import type { Geometry } from './tankMin';

export const TURN_K_SWEEP = [1, 1.5, 2];
/** Nathan 2026-10-28: 1.5 adult body lengths, provisional; a failure is amber only (never a red gate) until the rule is reviewed. */
export const TURN_K = 1.5;
/** Bodies that bend or coil to turn: snakes, eel-shaped kuhli, long-tailed lizards (card aspect < 0.2). */
export const turnExempt = (sp: Species) => sp.body === 'snake' || sp.id === 'kuhli' || sp.aspect < 0.2;
/** R309 (Nathan 2026-12-05, "Approve all three"; evidence research/sprint-2026-12-04/B15-tank-minimum-repro.md): a RED width floor, the tank's
 *  front-to-back width at least WIDTH_FLOOR_K x the adult length, with the usual 10 % slack (tankMin.ts holds it like every red line), for the
 *  fish body plans that must turn round: fusiform cruisers, deep-bodied / rigid fish, bottom dwellers. Exempt: eel-shaped bodies that bend or
 *  coil (turnExempt, plus the bichir), knifefish that swim backwards on a long fin (until a source says what they need), and every animal
 *  that is not a fish (the axolotl holds the width its own page states instead, tankmin.json). Width = the tank's OUTER footprint's shorter
 *  side (tankMin.ts floorOf), as the B15 measurement used; inside glass is about 0.4 in less. */
export const WIDTH_FLOOR_K = 1;
const BENDS = new Set(['bichir', 'bambooshark', 'snowflakemoray', 'kuhli']);
const REVERSES = new Set(['clownknife', 'elephantnose']);
export const widthFloorApplies = (sp: Species) => /-fish$/.test(sp.cat) && !turnExempt(sp) && !BENDS.has(sp.id) && !REVERSES.has(sp.id);
/** The floor in mm for an animal of length `tl` (default the adult), 0 = none. */
export const widthFloorMm = (sp: Species, tl = sp.tl) => widthFloorApplies(sp) ? WIDTH_FLOOR_K * tl : 0;
export const WIDTH_FLOOR_SITE = 'room to turn round: one adult body length';

/** Front-to-back width the species wants, mm (0 = exempt). */
export const turnNeedMm = (sp: Species, k: number) => turnExempt(sp) ? 0 : k * sp.tl;
/** Percent like the other bars: 100 = exactly the width, over 100 = short of it. */
export const turnPct = (sp: Species, g: Pick<Geometry, 'widthMm'>, k: number) => 100 * turnNeedMm(sp, k) / Math.max(1, g.widthMm);
/** The stronger of a sourced width (tankMin) and the heuristic, mm: sourced values are kept, never weakened. */
export const turnWidthMm = (sp: Species, k: number, sourcedMm = 0) => Math.max(sourcedMm, turnNeedMm(sp, k));

/** Fraction of the length credit a floor width earns (lane LB, Nathan 2026-10-28): none at the turning width (TURN_K x adult length), all at the credit
 *  width (kCredit x adult length), a straight ramp between. It limits ONLY the length credit in the density model, never a stocking verdict.
 *  Exempt bodies and an unknown width (undefined) earn it all. */
export const creditFraction = (sp: Species, widthMm: number | undefined, kTurn: number, kCredit: number) => {
  if (widthMm === undefined || turnExempt(sp)) return 1;
  const lo = kTurn * sp.tl, hi = kCredit * sp.tl;
  return hi > lo ? Math.min(1, Math.max(0, (widthMm - lo) / (hi - lo))) : widthMm >= lo ? 1 : 0;
};
