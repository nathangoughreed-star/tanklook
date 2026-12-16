// B-20 (R318, 2026-12-06): ONE evaluation of "does this plant suit this tank", read from the unified trait table (data/plantTraits.ts). The gate (`plantFit`) and the live
// verdicts (`outcomeOf`, `whyNot`, `fits`) are views of it while the trait switch is on: the DEFAULT since 2026-12-06 (Nathan: "D4 yes with all your recs", via C35); `?traits=0` in the
// page address, or `__traitsSet(false)` in the console, is the off-ramp, and the old tables answer. They are retired one consumer at a time, each with its before/after comparison
// (research/plants/b20-before-after.md, research/chatgpt/PE1-B20-plant-traits-comparison-2026-12-06.md).
// Rules this table encodes (B-20 / L5 R3, R4): requirement and gain are separate; bright light is never a struggle on its own; liquid-carbon sensitivity, temperature,
// pH and KH are CAUTIONS (never a block, never a hide); the algae state is a plainer-growth note that still fits; root tabs help, they are not required.
import { PLANT_TRAITS, type PlantTraits } from '../data/plantTraits';
import type { FitInputs, FitResult, Outcome, WhyNot } from './plantfit';
import type { GrowFeed } from './types';

let override: boolean | undefined;
/** The plants-trait switch. ON BY DEFAULT since 2026-12-06 (Nathan: "D4 yes with all your recs", via C35). `?traits=0` in the page address is the off-ramp, `__traitsSet(false)` flips it in the console for an old-vs-new comparison. */
export const traitsOn = (): boolean => override ?? !(typeof location !== 'undefined' && /[?&]traits=(0|off|false)(&|$)/.test(location.search));
export const setTraits = (on: boolean | undefined): void => { override = on; };
if (typeof window !== 'undefined') (window as unknown as { __traitsSet: typeof setTraits }).__traitsSet = setTraits;

export const traitsOf = (variant: string): PlantTraits | undefined => PLANT_TRAITS[variant];
const rnd = (n: number) => Math.round(n);
const val = <T>(c: { v: T | null }): T | null => c.v;

export interface TraitInputs extends FitInputs { /** water pH and KH (dKH) when known: outside the plant's range is a caution */ pH?: number; kh?: number }
/** `temp`: how the water temperature sits against the table (R318 correction 1): 'outside' = inside its tolerance but outside the sourced optimum (caps "thrives" at "plainer"); 'beyond' = outside the
 *  tolerance (never "thrives"; "struggles" with an explicit temperature reason, never "harmed": the table records no injury temperature). `tempText` is that reason, `tempDir` which side. */
export interface TraitResult extends FitResult { cautions: string[]; temp?: 'outside' | 'beyond'; tempText?: string; tempDir?: 'warm' | 'cool' }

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
  if (i.par < floor) { bad.push(`needs at least about ${rnd(floor)} PAR (an estimate), this tank gives about ${rnd(i.par)}`); fix.push('brighter light'); }
  if (co2?.need === 'needed' && i.co2 !== 'inject') { bad.push('needs injected CO2'); fix.push('open to CO2'); }
  if (liquid === 'needed' && !i.liquid) { bad.push('needs liquid ferts'); fix.push('open to liquid ferts'); }
  if (root?.need === 'needed' && !rooted) { bad.push('needs root tabs in plain gravel or sand'); fix.push('open to root tabs (or aqua soil)'); }
  if (subs === 'fine' && i.substrate === 'gravel') { bad.push('needs sand, fine gravel or soil to root in'); fix.push('fine substrate'); }
  // temperature (R318 correction 1, 2026-12-15): beyond the sourced tolerance is never "thrives" (a struggle with its own reason); inside it but outside the sourced optimum caps "thrives" at "plainer".
  // No temperature given, or no optimum in the table (carpet): no optimum cap; the tolerance still applies when known.
  let temp: TraitResult['temp'], tempText: string | undefined, tempDir: TraitResult['tempDir'];
  if (T && i.tempF !== undefined) {
    const [tl, th] = T.toleranceF, f = rnd(i.tempF); // the table is in whole deg F, so a tank at 75.2 F (24 C) is judged as 75 F
    if (f < tl || f > th) { temp = 'beyond'; tempDir = f > th ? 'warm' : 'cool'; tempText = `water at ${f} °F is ${tempDir === 'warm' ? 'warmer' : 'cooler'} than the ${tl}-${th} °F it tolerates`; bad.push(tempText); fix.push(tempDir === 'warm' ? 'cooler water' : 'warmer water'); }
    else if (T.optimumF && (f < T.optimumF[0] || f > T.optimumF[1])) { temp = 'outside'; tempDir = f > T.optimumF[1] ? 'warm' : 'cool'; tempText = `best at about ${T.optimumF[0]}-${T.optimumF[1]} °F; it lives fine at ${f} °F`; }
  }
  const resT = (state: TraitResult['state'], reasons: string[], fixes: string[] = []): TraitResult => ({ ...res(state, reasons, fixes), ...(temp ? { temp, tempText, tempDir } : {}) });
  if (bad.length) return resT('struggles', bad, fix);

  const plain: string[] = [], pf: string[] = [];
  if (i.par < thrive[0]) { plain.push(`thrives from about ${rnd(thrive[0])} PAR (an estimate), grows slower and plainer at ${rnd(i.par)}`); pf.push('brighter light'); }
  else if (i.par > thrive[1]) plain.push(`best at about ${rnd(thrive[0])}-${rnd(thrive[1])} PAR (an estimate), a lot of light for it`);
  // algae: a CO2 user under light that outruns the carbon (no CO2 at all) may collect algae. A caution that still fits, never a hide (no page gives a PAR for it: estimate)
  if (algae !== null && carbonSrc === 'co2' && i.co2 === 'none' && i.par > algae) { plain.push(`over about ${rnd(algae)} PAR (an estimate) without CO2 its leaves may collect algae`); pf.push('dim the light', 'open to CO2'); }
  if (co2?.gain === 'large' && i.co2 === 'none') { plain.push('stays sparse and leggy without CO2'); pf.push('open to CO2'); }
  if (root?.need === 'helps' && root.gain === 'large' && !rooted) { plain.push('grows slower and plainer without root tabs or aqua soil'); pf.push('open to root tabs (or aqua soil)'); }
  if (temp === 'outside') { plain.push(tempText!); pf.push(tempDir === 'warm' ? 'cooler water' : 'warmer water'); }
  if (plain.length) return resT('plainer', plain, [...new Set(pf)]);
  return res('thrives', []);
}

const CARE_INPUT = (care: GrowFeed): Pick<TraitInputs, 'co2' | 'liquid' | 'rootTabs' | 'substrate'> => ({ co2: care === 'co2' ? 'inject' : 'none', liquid: care !== 'low', rootTabs: care !== 'low', substrate: 'sand' });

/** The live verdict ("what a tank will do to this plant"), as a view of `traitFit`. null = no table row: the caller keeps its old rule. */
export function traitOutcome(variant: string, par: number, care: GrowFeed, tempF?: number): Outcome | null {
  const t = PLANT_TRAITS[variant]; if (!t) return null;
  const r = traitFit(variant, { par, ...CARE_INPUT(care), tempF }), floor = val(t.light.floor) ?? 0, th = val(t.light.thrive) ?? [0, 400];
  const range = `${rnd(th[0])}${th[1] < 300 ? `-${rnd(th[1])}` : '+'} PAR`;
  if (r.state === 'struggles') {
    const dim = par < floor;
    // too warm / too cold for it (beyond the sourced tolerance): the temperature is the headline, in plain words, and it is a struggle (never "harmed": no injury temperature is recorded)
    if (!dim && r.temp === 'beyond') return { state: 'struggle', severity: 0.5, why: 'care', short: r.tempDir === 'warm' ? 'too warm' : 'too cold', text: `This will struggle: ${r.tempText}.` };
    return dim ? { state: 'struggle', severity: Math.min(1, Math.max(0.35, (floor - par) / Math.max(floor, 1) * 1.5)), why: 'dim', short: 'too dim', text: `This will struggle at ${rnd(par)} PAR: it needs at least about ${rnd(floor)} (an estimate), and thrives at about ${range}.` }
      : { state: 'struggle', severity: 0.5, why: 'care', short: /ferts/.test(r.reasons[0]) ? 'needs ferts' : /CO2/.test(r.reasons[0]) ? 'needs CO2' : 'needs care', text: `This will struggle with ${care === 'low' ? 'low-tech care' : care === 'ferts' ? 'ferts only' : 'this care'}: it ${r.reasons[0]}.` };
  }
  if (r.state === 'plainer' || r.state === 'algae') {
    const bright = par > th[1], tOnly = r.temp === 'outside' && r.reasons.length === 1, tNote = r.temp === 'outside' && !tOnly ? ` Also ${r.tempText}.` : '';
    if (tOnly) return { state: 'ok', severity: 0, why: null, short: '', text: `Thrives ${r.tempText}.` };
    return { state: 'ok', severity: 0, why: bright ? 'bright' : null, short: bright ? 'bright for it' : '', text: (bright ? `Bright for it at ${rnd(par)} PAR: a shade plant (about ${range}, an estimate) may collect algae; floating plants or a dimmer light help.` : `Thrives best at about ${range} (an estimate), but will live fine at ${rnd(par)} PAR (${r.reasons[0]}).`) + tNote };
  }
  return { state: 'thrive', severity: 0, why: null, short: '', text: '' };
}
/** The generator's "does it suit" rule, as a view of `traitFit`. null = it suits (or no table row: the caller keeps its old rule). */
export function traitWhyNot(variant: string, par: number, care: GrowFeed): WhyNot | null | undefined {
  if (!PLANT_TRAITS[variant]) return undefined;
  const r = traitFit(variant, { par, ...CARE_INPUT(care) });
  return r.state === 'struggles' ? { kind: par < (val(PLANT_TRAITS[variant].light.floor) ?? 0) ? 'light' : 'care', text: `${par < (val(PLANT_TRAITS[variant].light.floor) ?? 0) ? 'light level' : 'care level'}: ${r.reasons[0]}` } : null;
}
