// B-20 (R318, 2026-12-06): ONE evaluation of "does this plant suit this tank", read from the unified trait table (data/plantTraits.ts). The gate (`plantFit`) and the live
// verdicts (`outcomeOf`, `whyNot`, `fits`) become views of it, but only while the trait switch is on (`?traits` in the page address, or `__traitsSet(true)` in the dev
// console). Default OFF: with it off nothing in plantfit.ts calls this file, so live advice is unchanged until Nathan has read the before/after report
// (scripts/plant-traits-compare.mjs, research/plants/b20-before-after.md).
// Rules this table encodes (B-20 / L5 R3, R4): requirement and gain are separate; bright light is never a struggle on its own; liquid-carbon sensitivity, temperature,
// pH and KH are CAUTIONS (never a block, never a hide); the algae state is a plainer-growth note that still fits; root tabs help, they are not required.
import { PLANT_TRAITS, type PlantTraits } from '../data/plantTraits';
import type { FitInputs, FitResult, Outcome, WhyNot } from './plantfit';
import type { GrowFeed } from './types';

let override: boolean | undefined;
/** The plants-trait switch: `?traits` in the page address turns it on; `__traitsSet(false)` flips it for an old-vs-new comparison. Off by default. */
export const traitsOn = (): boolean => override ?? (typeof location !== 'undefined' && /[?&]traits(=1|=on|&|$)/.test(location.search));
export const setTraits = (on: boolean | undefined): void => { override = on; };
if (typeof window !== 'undefined') (window as unknown as { __traitsSet: typeof setTraits }).__traitsSet = setTraits;

export const traitsOf = (variant: string): PlantTraits | undefined => PLANT_TRAITS[variant];
const rnd = (n: number) => Math.round(n);
const val = <T>(c: { v: T | null }): T | null => c.v;

export interface TraitInputs extends FitInputs { /** water pH and KH (dKH) when known: outside the plant's range is a caution */ pH?: number; kh?: number }
export interface TraitResult extends FitResult { cautions: string[] }

export function traitFit(variant: string, i: TraitInputs): TraitResult {
  const t = PLANT_TRAITS[variant];
  if (!t) return { state: 'thrives', reasons: [], fixes: [], cautions: [] };
  const floor = val(t.light.floor) ?? 0, thrive = val(t.light.thrive) ?? [0, 400], algae = val(t.light.algaeOver);
  const co2 = val(t.co2), root = val(t.root), liquid = val(t.liquidFerts) ?? 'none', carbonSrc = val(t.carbon), subs = val(t.substrate);
  const cautions: string[] = [];
  // cautions first: they never change the state
  const T = val(t.temperature);
  if (T && i.tempF !== undefined && (i.tempF < T.toleranceF[0] || i.tempF > T.toleranceF[1])) cautions.push(`water at ${rnd(i.tempF)} °F is outside its ${T.toleranceF[0]}-${T.toleranceF[1]} °F range`);
  const ph = val(t.pH); if (ph && i.pH !== undefined && (i.pH < ph[0] || i.pH > ph[1])) cautions.push(`pH ${i.pH} is outside its ${ph[0]}-${ph[1]} range`);
  const kh = val(t.kh); if (kh && i.kh !== undefined && (i.kh < kh[0] || i.kh > kh[1])) cautions.push(`KH ${i.kh} is outside its ${kh[0]}-${kh[1]} range`);
  const lc = val(t.liquidCarbon);
  if (i.co2 === 'liquid' && lc === 'caution') cautions.push('sensitive to liquid carbon: dose lightly, every other day');
  const res = (state: TraitResult['state'], reasons: string[], fixes: string[] = []): TraitResult => ({ state, reasons, fixes, cautions });
  if (i.co2 === 'liquid' && lc === 'harmed') return res('harmed', ['liquid carbon harms it'], ['turn liquid carbon off (injected CO2 is fine)']);

  const bad: string[] = [], fix: string[] = [], rooted = i.rootTabs || i.substrate === 'soil';
  if (i.par < floor) { bad.push(`needs at least ${rnd(floor)} PAR, this tank gives about ${rnd(i.par)}`); fix.push('brighter light'); }
  if (co2?.need === 'needed' && i.co2 !== 'inject') { bad.push('needs injected CO2'); fix.push('open to CO2'); }
  if (liquid === 'needed' && !i.liquid) { bad.push('needs liquid ferts'); fix.push('open to liquid ferts'); }
  if (root?.need === 'needed' && !rooted) { bad.push('needs root tabs in plain gravel or sand'); fix.push('open to root tabs (or aqua soil)'); }
  if (subs === 'fine' && i.substrate === 'gravel') { bad.push('needs sand, fine gravel or soil to root in'); fix.push('fine substrate'); }
  if (bad.length) return res('struggles', bad, fix);

  const plain: string[] = [], pf: string[] = [];
  if (i.par < thrive[0]) { plain.push(`thrives from ${rnd(thrive[0])} PAR, grows slower and plainer at ${rnd(i.par)}`); pf.push('brighter light'); }
  else if (i.par > thrive[1]) plain.push(`best at ${rnd(thrive[0])}-${rnd(thrive[1])} PAR, a lot of light for it`);
  // algae: a CO2 user under light that outruns the carbon (no CO2 at all) may collect algae. A caution that still fits, never a hide (no page gives a PAR for it: estimate)
  if (algae !== null && carbonSrc === 'co2' && i.co2 === 'none' && i.par > algae) { plain.push(`over ${rnd(algae)} PAR without CO2 its leaves may collect algae`); pf.push('dim the light', 'open to CO2'); }
  if (co2?.gain === 'large' && i.co2 === 'none') { plain.push('stays sparse and leggy without CO2'); pf.push('open to CO2'); }
  if (root?.need === 'helps' && root.gain === 'large' && !rooted) { plain.push('grows slower and plainer without root tabs or aqua soil'); pf.push('open to root tabs (or aqua soil)'); }
  if (plain.length) return res('plainer', plain, [...new Set(pf)]);
  return res('thrives', []);
}

const CARE_INPUT = (care: GrowFeed): Pick<TraitInputs, 'co2' | 'liquid' | 'rootTabs' | 'substrate'> => ({ co2: care === 'co2' ? 'inject' : 'none', liquid: care !== 'low', rootTabs: care !== 'low', substrate: 'sand' });

/** The live verdict ("what a tank will do to this plant"), as a view of `traitFit`. null = no table row: the caller keeps its old rule. */
export function traitOutcome(variant: string, par: number, care: GrowFeed): Outcome | null {
  const t = PLANT_TRAITS[variant]; if (!t) return null;
  const r = traitFit(variant, { par, ...CARE_INPUT(care) }), floor = val(t.light.floor) ?? 0, th = val(t.light.thrive) ?? [0, 400];
  const range = `${rnd(th[0])}${th[1] < 300 ? `-${rnd(th[1])}` : '+'} PAR`;
  if (r.state === 'struggles') {
    const dim = par < floor;
    return dim ? { state: 'struggle', severity: Math.min(1, Math.max(0.35, (floor - par) / Math.max(floor, 1) * 1.5)), why: 'dim', short: 'too dim', text: `This will struggle at ${rnd(par)} PAR: it needs at least ${rnd(floor)}, and thrives at ${range}.` }
      : { state: 'struggle', severity: 0.5, why: 'care', short: /ferts/.test(r.reasons[0]) ? 'needs ferts' : /CO2/.test(r.reasons[0]) ? 'needs CO2' : 'needs care', text: `This will struggle with ${care === 'low' ? 'low-tech care' : care === 'ferts' ? 'ferts only' : 'this care'}: it ${r.reasons[0]}.` };
  }
  if (r.state === 'plainer' || r.state === 'algae') return { state: 'ok', severity: 0, why: par > th[1] ? 'bright' : null, short: par > th[1] ? 'bright for it' : '', text: `Thrives best at ${range}, but will live fine at ${rnd(par)} PAR (${r.reasons[0]}).` };
  return { state: 'thrive', severity: 0, why: null, short: '', text: '' };
}
/** The generator's "does it suit" rule, as a view of `traitFit`. null = it suits (or no table row: the caller keeps its old rule). */
export function traitWhyNot(variant: string, par: number, care: GrowFeed): WhyNot | null | undefined {
  if (!PLANT_TRAITS[variant]) return undefined;
  const r = traitFit(variant, { par, ...CARE_INPUT(care) });
  return r.state === 'struggles' ? { kind: par < (val(PLANT_TRAITS[variant].light.floor) ?? 0) ? 'light' : 'care', text: `${par < (val(PLANT_TRAITS[variant].light.floor) ?? 0) ? 'light level' : 'care level'}: ${r.reasons[0]}` } : null;
}
