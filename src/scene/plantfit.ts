// Auto-populate by light and care (lane PG step 4, 2026-10-16). With `layout.fit` set, the starter set keeps only plants
// (corals in a reef) whose light band and care demand fit the tank: the style draws its usual scape, then any plant that
// does not fit is swapped for the most similar one that does (same spot, same relative size), so the layout quality is
// the same either way. Care is the tank's growth feed (low-tech / ferts / CO2 + ferts). Absent `fit` = nothing changes.
import { needOf, NEEDS, RESPONSE, isCoralNeed, isLand, minPar, parRange, type CoralNeed, type Dosing, type PlantNeed } from './lightneeds';
import { brandOf } from '../data/substrateBrands';
import { waterDefaultC } from './tech';
import { traitFit, traitOutcome, traitWhyNot, traitsOf, traitsOn } from './traitFit';
import type { GrowFeed, Item, TankSetup } from './types';

export type FitLight = 'low' | 'medium' | 'high';
export const FIT_LIGHTS: FitLight[] = ['low', 'medium', 'high'];
export const FIT_LABEL: Record<FitLight, { fresh: string; reef: string }> = {
  low: { fresh: 'Low light (about 25 PAR)', reef: 'Soft corals (about 75 PAR)' },
  medium: { fresh: 'Medium light (about 40 PAR)', reef: 'LPS (about 110 PAR)' },
  high: { fresh: 'High light (about 65 PAR)', reef: 'SPS (about 250 PAR)' },
};
/** The PAR each level stands for. */
export const FIT_PAR: Record<'fresh' | 'reef', Record<FitLight, number>> = { fresh: { low: 25, medium: 40, high: 65 }, reef: { low: 75, medium: 110, high: 250 } };
export const CARE_NAME: Record<GrowFeed, string> = { low: 'low-tech', ferts: 'ferts', co2: 'CO2 + ferts' };
const DOSE_MAX: Record<GrowFeed, Dosing> = { low: 'light', ferts: 'regular', co2: 'daily' };
const DOSE = { none: 0, light: 1, regular: 2, daily: 3 } as const;

export interface WhyNot { kind: 'light' | 'care'; text: string }
const rnd = (n: number) => Math.round(n);
/** Why this variant does not suit a tank giving `par` at the plants and the owner's care (null = it suits). */
export function whyNot(variant: string, par: number, care: GrowFeed): WhyNot | null {
  if (traitsOn()) { const w = traitWhyNot(variant, par, care); if (w !== undefined) return w; } // B-20: a view of the one trait evaluation, behind the switch (default off)
  const n = needOf(variant);
  if (!n || isLand(n)) return null;
  const [lo, hi] = parRange(n);
  // shade plants (low band) are kept up to 80 PAR: they go under floaters and canopy, where the light is far less
  const top = !isCoralNeed(n) && (n as PlantNeed).band === 'low' ? Math.max(hi, 80) : hi;
  if (par < lo * 0.85) return { kind: 'light', text: `light level: needs ${rnd(lo)}+ PAR, this tank gives about ${rnd(par)}` };
  if (par > top) return { kind: 'light', text: `light level: too bright above ${rnd(top)} PAR, this tank gives about ${rnd(par)}` };
  if (isCoralNeed(n)) {
    const d = (n as CoralNeed).dosing;
    return DOSE[d] <= DOSE[DOSE_MAX[care]] ? null : { kind: 'care', text: `care level: needs ${d} dosing, more than ${CARE_NAME[care]}` };
  }
  const p = n as PlantNeed;
  if (p.co2 === 'required' && care !== 'co2') return { kind: 'care', text: `care level: needs CO2 injection (your care: ${CARE_NAME[care]})` };
  if (p.ferts === 'required' && care === 'low') return { kind: 'care', text: 'care level: needs regular fertiliser (your care: low-tech)' };
  return null;
}
/** What a tank will do to one plant or coral (lane OC, 2026-10-16). 'thrive' = inside its range; 'ok' = outside it but a hardy
 *  species that lives fine, so only a recommendation; 'struggle' = a real warning. `severity` 0-1 is how hard it struggles (0 unless
 *  it does), `short` is the few-word reason, `text` the sentence for the item panel. */
export interface Outcome { state: 'thrive' | 'ok' | 'struggle'; severity: number; why: 'dim' | 'bright' | 'care' | null; short: string; text: string }
const OK: Outcome = { state: 'thrive', severity: 0, why: null, short: '', text: '' };
const TOO_BRIGHT = 1.4; // a plant takes this much over its range before it counts as struggling (algae, bleaching)
/** B-23 stage 1 (R317): a shade plant (low-light band: anubias, Java fern, crypts, moss; Flowgrow rates anubias "low to high" light) that is only too BRIGHT lives fine. It is a
 *  recommendation ('ok', why 'bright'), not a struggle, so the finish keeps it and no Caution fires. A plant whose sources give a hard bright limit (marimo browns above
 *  50 PAR, RESPONSE.harm.brightPar) still struggles. The borderline light state (B-23 stage 2) is held with LM2. */
const shadeBright = (variant: string, n: NonNullable<(typeof NEEDS)[string]>): boolean => !isCoralNeed(n) && (n as PlantNeed).band === 'low' && RESPONSE[variant]?.harm?.brightPar === undefined;
/** The tank's water temperature in deg F: the owner's set point (Tech target), else the climate's water (tech.waterDefaultC). Only a freshwater plant verdict reads it (R318 correction 1). */
export const waterTempF = (S: TankSetup): number => ((S.tech?.targetC ?? waterDefaultC(S)) * 9) / 5 + 32;
export function outcomeOf(variant: string, par: number, care: GrowFeed, tempF?: number): Outcome {
  // B-20: a view of the one trait evaluation (on by default since 2026-12-06; ?traits=0 is the off-ramp). A plant with a sourced HARD bright limit (marimo, RESPONSE.harm.brightPar) keeps its old rule until the table carries that limit.
  if (traitsOn() && RESPONSE[variant]?.harm?.brightPar === undefined) { const o = traitOutcome(variant, par, care, tempF); if (o) return o; }
  const n = needOf(variant);
  if (!n || isLand(n)) return OK;
  const [lo, hi] = parRange(n), min = minPar(variant);
  const range = `${rnd(lo)}${hi < 300 ? `-${rnd(hi)}` : '+'} PAR`;
  if (par < min) return { state: 'struggle', severity: Math.min(1, Math.max(0.35, (min - par) / Math.max(min, 1) * 1.5)), why: 'dim', short: 'too dim', text: `This will struggle at ${rnd(par)} PAR: it needs at least ${rnd(min)}, and thrives at ${range}.` };
  if (par > hi * TOO_BRIGHT && shadeBright(variant, n)) return { state: 'ok', severity: 0, why: 'bright', short: 'bright for it', text: `Bright for it at ${rnd(par)} PAR: a shade plant that thrives at ${range}. It lives fine here but may collect algae; floating plants or a dimmer light help.` };
  if (par > hi * TOO_BRIGHT) return { state: 'struggle', severity: 0, why: 'bright', short: 'too bright', text: `This will struggle at ${rnd(par)} PAR: too bright, it thrives at ${range}.` };
  if (isCoralNeed(n)) {
    const d = (n as CoralNeed).dosing;
    if (DOSE[d] > DOSE[DOSE_MAX[care]]) return { state: 'struggle', severity: 0, why: 'care', short: `needs ${d} dosing`, text: `This will struggle with ${CARE_NAME[care]}: it needs ${d} dosing.` };
  } else {
    const p = n as PlantNeed;
    if (p.co2 === 'required' && care !== 'co2') return { state: 'struggle', severity: 0.5, why: 'care', short: 'needs CO2', text: `This will struggle without CO2 injection (your care: ${CARE_NAME[care]}).` };
    if (p.ferts === 'required' && care === 'low') return { state: 'struggle', severity: 0.5, why: 'care', short: 'needs ferts', text: 'This will struggle without regular fertiliser (your care: low-tech).' };
  }
  if (par < lo || par > hi) return { state: 'ok', severity: 0, why: null, short: '', text: `Thrives best at ${range}, but will live fine at ${rnd(par)} PAR.` };
  return OK;
}

/** Does this variant fit a tank giving `par` at the plants and the owner's care? Land plants and unknowns always do. */
export const fits = (variant: string, par: number, care: GrowFeed): boolean => !whyNot(variant, par, care);

/** Swap-ins for each variant, most similar first (a shape-alike that fits the light and care, then the safe ones). */
export const SWAP: Record<string, string[]> = {
  stem: ['hornwort', 'anacharis', 'grass', 'balansae', 'sword'], stemred: ['ludwigia', 'rotala', 'hornwort', 'anacharis', 'grass', 'balansae'],
  rotala: ['ludwigia', 'hornwort', 'anacharis', 'grass', 'balansae'], ludwigia: ['stem', 'hornwort', 'anacharis', 'grass', 'balansae'],
  carpet: ['hairgrass', 'sagittaria', 'moss', 'crypt'], hairgrass: ['sagittaria', 'moss', 'crypt'], sagittaria: ['moss', 'crypt', 'hairgrass'],
  sword: ['ozelot', 'crypt', 'balansae', 'grass'], ozelot: ['sword', 'crypt', 'balansae'], lotus: ['sword', 'ozelot', 'crypt'], grass: ['balansae', 'sword', 'crypt'],
  anubias: ['buce', 'crypt', 'moss'], fern: ['anubias', 'buce', 'moss'], buce: ['anubias', 'moss'], crypt: ['balansae', 'anubias', 'moss'], balansae: ['grass', 'crypt', 'sword'],
  redroot: ['frogbit', 'salvinia', 'lettuce'], frogbit: ['salvinia', 'lettuce', 'redroot'], salvinia: ['frogbit', 'lettuce', 'redroot'], lettuce: ['frogbit', 'salvinia', 'redroot'],
  hornwort: ['anacharis', 'grass'], anacharis: ['hornwort', 'grass'], moss: ['anubias', 'crypt'],
  acropora: ['acrofine', 'montipora', 'montiplate', 'hammer', 'torch', 'zoanthid', 'leather', 'mushroom'], acrofine: ['acropora', 'montipora', 'montiplate', 'hammer', 'torch', 'zoanthid', 'leather', 'mushroom'],
  montipora: ['montiplate', 'acrofine', 'hammer', 'torch', 'zoanthid', 'leather', 'mushroom'], montiplate: ['montipora', 'acrofine', 'hammer', 'torch', 'zoanthid', 'leather', 'mushroom'],
  hammer: ['torch', 'anemone', 'zoanthid', 'leather', 'mushroom', 'montipora'], torch: ['hammer', 'anemone', 'zoanthid', 'leather', 'mushroom', 'montipora'], anemone: ['hammer', 'torch', 'leather', 'zoanthid'],
  leather: ['zoanthid', 'seafan', 'mushroom', 'macroalgae', 'hammer'], zoanthid: ['leather', 'mushroom', 'macroalgae', 'hammer'], mushroom: ['zoanthid', 'leather', 'macroalgae'], seafan: ['leather', 'zoanthid', 'macroalgae'], macroalgae: ['mushroom', 'zoanthid', 'leather'],
};

/** The undemanding plants the fit gate falls back on when none of a plant's usual swap-ins fits (tied-on shade plants and floaters). */
const GATE_SAFE = ['anubias', 'fern', 'buce', 'moss', 'frogbit', 'salvinia'];
export interface Lib { [variant: string]: { size: number; min: number; max: number } }
/** The starter items with every plant / coral that does not fit swapped for one that does (none fits: it stays). */
export function fitItems(items: Item[], fit: FitLight, care: GrowFeed, salt: boolean, lib: Lib, gate?: (variant: string, par: number) => boolean): Item[] {
  const par = FIT_PAR[salt ? 'reef' : 'fresh'][fit], swap = new Map<string, string | null>();
  // PG1 (R228): with the plants-menu fit gate on, `gate` (plantFit) decides instead of the care-level rule, so a generated scape only uses plants that fit
  const ok = (v: string) => gate && !salt && RESPONSE[v] ? gate(v, par) : fits(v, par, care);
  const pickFor = (v: string) => {
    if (!swap.has(v)) swap.set(v, ok(v) ? null : [...(SWAP[v] ?? []), ...(gate && !salt ? GATE_SAFE : [])].find(c => ok(c)) ?? null);
    return swap.get(v)!;
  };
  return items.map(it => {
    if (it.kind !== 'plant' && it.kind !== 'coral') return it;
    const to = pickFor(it.variant);
    if (!to) return it;
    const k = it.size / lib[it.variant].size, size = Math.round(Math.min(lib[to].max, Math.max(lib[to].min, lib[to].size * k)));
    const { spread: _s, stems: _t, dens: _d, ...rest } = it;
    return { ...rest, variant: to, size };
  });
}

// ---- The "fits this tank" gate (lane PG1, R228, 2026-11-30). Reads RESPONSE + the plants-menu toggles. Pure and not wired
// to any default yet: filtering stays off until the PAR model check (LM1) reports.
export type FitState = 'thrives' | 'plainer' | 'struggles' | 'algae' | 'harmed';
export type CarbonInput = 'none' | 'liquid' | 'inject';
export type SubstrateInput = 'gravel' | 'sand' | 'soil';
export interface FitInputs {
  /** PAR at the plants */ par: number;
  /** "Open to CO2": none / liquid carbon / injected */ co2: CarbonInput;
  /** "Open to liquid ferts" */ liquid: boolean;
  /** "Open to root tabs" */ rootTabs: boolean;
  substrate: SubstrateInput;
  tempF?: number;
}
export interface FitResult { state: FitState; reasons: string[]; /** what would bring it back to thriving */ fixes: string[] }

export function plantFit(variant: string, i: FitInputs): FitResult {
  if (traitsOn() && traitsOf(variant)) return traitFit(variant, i); // B-20: the one trait evaluation, behind the switch (default off)
  const r = RESPONSE[variant];
  const res = (state: FitState, reasons: string[], fixes: string[] = []): FitResult => ({ state, reasons, fixes });
  if (!r) return res('thrives', []);
  const harmed: string[] = [], harmFix: string[] = [];
  if (r.harm?.liquidCarbon && i.co2 === 'liquid') { harmed.push('liquid carbon harms it'); harmFix.push('turn liquid carbon off (injected CO2 is fine)'); }
  if (r.harm?.warmF !== undefined && i.tempF !== undefined && i.tempF > r.harm.warmF) { harmed.push(`water over ${r.harm.warmF} °F stresses it`); harmFix.push('cooler water'); }
  if (r.harm?.brightPar !== undefined && i.par > r.harm.brightPar) { harmed.push(`over ${r.harm.brightPar} PAR browns it`); harmFix.push('dim the light'); }
  if (harmed.length) return res('harmed', harmed, harmFix);

  const bad: string[] = [], fix: string[] = [];
  // aqua soil feeds the roots itself, so it counts as root tabs
  const rooted = i.rootTabs || i.substrate === 'soil';
  if (i.par < r.floor) { bad.push(`needs at least ${rnd(r.floor)} PAR, this tank gives about ${rnd(i.par)}`); fix.push('brighter light'); }
  if (r.co2 === 'needed' && i.co2 !== 'inject') { bad.push('needs injected CO2'); fix.push('open to CO2'); }
  if (r.liquid === 'needed' && !i.liquid) { bad.push('needs liquid ferts'); fix.push('open to liquid ferts'); }
  if (r.root === 'needed' && !rooted) { bad.push('needs root tabs in plain gravel or sand'); fix.push('open to root tabs (or aqua soil)'); }
  if (r.substrate === 'fine' && i.substrate === 'gravel') { bad.push('needs sand, fine gravel or soil to root in'); fix.push('fine substrate'); }
  if (bad.length) return res('struggles', bad, fix);

  // CO2 users collect algae when the light outruns the carbon: over `algaeOver` PAR with no CO2 at all
  if (r.algaeOver !== undefined && r.carbon === 'co2' && i.co2 === 'none' && i.par > r.algaeOver) {
    return res('algae', [`over ${rnd(r.algaeOver)} PAR without CO2 its leaves collect algae`], ['dim the light', 'open to CO2']);
  }

  const plain: string[] = [], pf: string[] = [];
  if (i.par < r.thrive[0]) { plain.push(`thrives from ${rnd(r.thrive[0])} PAR, grows slower and plainer at ${rnd(i.par)}`); pf.push('brighter light'); }
  else if (i.par > r.thrive[1]) { plain.push(`best at ${rnd(r.thrive[0])}-${rnd(r.thrive[1])} PAR, a lot of light for it`); }
  if (r.carbon === 'co2' && r.co2 === 'helps' && r.gain === 'large' && i.co2 === 'none') { plain.push('stays sparse and leggy without CO2'); pf.push('open to CO2'); }
  if (plain.length) return res('plainer', plain, pf);
  return res('thrives', []);
}
/** Largest grain (mm) still fine enough for a carpet to root in: up to 0.25 in counts as sand / fine gravel (L5 R2, reviewed). */
const FINE_GRAIN_MM = 6.35;
/** The substrate the plants root in, read off the scene (soil / layered = aqua soil, which feeds the roots itself). A product is soil when it is
 *  nutrient-active or pre-fertilized; an inert one is sand / fine gravel up to 0.25 in and gravel above that (aquarium gravel, pea gravel, crushed coral). */
export function substrateOf(s: TankSetup): SubstrateInput {
  const t = s.substrate.type;
  // B-13 (R314): a real product ('sb-...') is read from its own record, not left to fall through to 'gravel' (14 of the 27 were misread)
  const b = brandOf(t);
  if (b) return b.nutrient !== 'inert' ? 'soil' : b.type === 'marine' && b.kind === 'pebble' ? 'gravel' : b.mm[1] <= FINE_GRAIN_MM ? 'sand' : 'gravel';
  if (t === 'soil' || t === 'layered') return 'soil';
  if (t === 'aragonite' || t === 'coral' || t === 'tsand') return 'sand';
  if (t === 'custom') { const g = s.substrate.custom.grains?.[0]?.grain; return g === 'sand' || g === 'mud' ? 'sand' : 'gravel'; }
  return 'gravel';
}
export function fitInputs(s: TankSetup, par: number): FitInputs {
  const o = s.layout.plantOpen ?? {};
  return { par, co2: o.co2 ?? 'none', liquid: !!o.liquid, rootTabs: !!o.tabs, substrate: substrateOf(s), ...(traitsOn() ? { tempF: waterTempF(s) } : {}) }; // the water temperature reaches only the trait table's verdict; the old tables (?traits=0) never saw it
}
/** The gate: thrives and grows-plainer fit; the rest are hidden by "show plants that fit". */
export const gateFits = (s: FitState): boolean => s === 'thrives' || s === 'plainer';

/** One line for the starter-set panel: what was chosen and why. */
export function fitCaption(items: Item[], fit: FitLight, care: GrowFeed, salt: boolean, label: (v: string) => string): string {
  const kinds = [...new Set(items.filter(i => i.kind === (salt ? 'coral' : 'plant') && needOf(i.variant) && !isLand(needOf(i.variant))).map(i => label(i.variant)))];
  const why = salt ? `${FIT_LABEL[fit].reef.split(' (')[0]}, ${CARE_NAME[care]} dosing` : `${fit} light, ${CARE_NAME[care]}`;
  return kinds.length ? `Chosen for ${why}: ${kinds.join(', ')}.` : `Nothing in this set depends on ${why}.`;
}
