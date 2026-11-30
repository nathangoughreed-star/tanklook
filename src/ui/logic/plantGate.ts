// Lane P3 (UI2 §7 P3): the "Show only tank-appropriate plants" gate moved out of ui/panels.ts (renderPlantGate). No DOM.
// Advice only: a grayed plant can still be added. Needs a light level and a care level; until both are chosen the toggle
// only says so. `chosen` (the care level) stays ONE parameter: P10 swaps it for experienceOf(area).
import { isSalt } from '../../scene/stockEdit';
import { lightOutCached, wattsOf } from '../../scene/lightout';
import { CARE_NAME, FIT_PAR, gateFits, plantFit, whyNot, type FitInputs, type SubstrateInput } from '../../scene/plantfit';
import { careGate, plantGated } from '../../demand/experience';
import type { TankSetup } from '../../scene/types';

/** Has the owner chosen a care level for the plants? That is the plant GROW tier (layout.careSet), a different thing from the experience
 *  constraint (P10): experience gates which plants are offered, this reads how much care the plants get. */
export const careChosen = (s: TankSetup): boolean => !!s.layout.careSet;
/** P10: when the experience constraint is on, plants rated harder than the planted level are grayed too, with a one-line why. Null = no gate. */
export const experienceGate = (variant: string, planted: 1 | 2 | 3 | null = careGate('planted')): string | null => planted === null ? null : plantGated(variant, planted);

export interface GateView {
  on: boolean;
  /** PAR at the plants (null until a light level or a fixture Power is set). */
  par: number | null;
  salt: boolean;
  /** What is still to choose. */
  missing: string[];
  /** On and nothing missing: the list is being filtered. */
  active: boolean;
  /** Hint line under the toggle ('' = hidden). */
  hint: string;
}
export function gateView(s: TankSetup, chosen: boolean = careChosen(s)): GateView {
  const on = !!s.layout.gatePlants, lo = lightOutCached(s), salt = isSalt(s);
  const par = s.layout.fit ? FIT_PAR[salt ? 'reef' : 'fresh'][s.layout.fit] : lo && wattsOf(s) > 0 ? lo.mean : null;
  const missing = [par == null && 'a light level (Plants fit above, or set the fixture Power in Lighting)', !chosen && 'a care level (Care above)'].filter(Boolean) as string[];
  const active = on && !missing.length;
  const hint = on && missing.length ? `Choose ${missing.join(' and ')} first, then this list can be filtered to what suits the tank.`
    : on ? `Grayed: does not suit ${Math.round(par!)} PAR at ${CARE_NAME[s.grow.feed]} care. They can still be added.` : '';
  return { on, par, salt, missing, active, hint };
}
/** Of these library chips (variant id + whether it is a coral / live rock chip), which the gate grays, each with its
 *  reason. A salt-only chip in a fresh tank is never listed (it is hidden there). */
export function gatedChips(v: GateView, s: TankSetup, chips: { variant: string; salt: boolean }[], planted: 1 | 2 | 3 | null = careGate('planted')): { variant: string; why: string }[] {
  if (!v.active) return [];
  const out: { variant: string; why: string }[] = [];
  for (const c of chips) {
    const w = whyNot(c.variant, v.par!, s.grow.feed), x = experienceGate(c.variant, planted);
    if ((w || x) && !(c.salt && !v.salt)) out.push({ variant: c.variant, why: [w?.text, x].filter(Boolean).join('; ') });
  }
  return out;
}
/** The toggle's edit. */
export function setGate(s: TankSetup, on: boolean): void { if (on) s.layout.gatePlants = true; else delete s.layout.gatePlants; }

// ---- PG1 (R228, 2026-11-30): "Show plants that fit" by light, CO2, liquid ferts and root tabs. Separate from the care-level gate
// above and off by default until the plant-light model check (LM1) is settled. Freshwater plants only (RESPONSE has no corals).
export interface FitView { on: boolean; active: boolean; par: number | null; open: string; hint: string }
/** The substrate the plants root in, read off the scene (soil / layered = aqua soil, which feeds the roots itself). */
export function substrateOf(s: TankSetup): SubstrateInput {
  const t = s.substrate.type;
  if (t === 'soil' || t === 'layered') return 'soil';
  if (t === 'aragonite' || t === 'coral' || t === 'tsand') return 'sand';
  if (t === 'custom') { const g = s.substrate.custom.grains?.[0]?.grain; return g === 'sand' || g === 'mud' ? 'sand' : 'gravel'; }
  return 'gravel';
}
export function fitInputs(s: TankSetup, par: number): FitInputs {
  const o = s.layout.plantOpen ?? {};
  return { par, co2: o.co2 ?? 'none', liquid: !!o.liquid, rootTabs: !!o.tabs, substrate: substrateOf(s) };
}
export function fitView(s: TankSetup): FitView {
  const on = !!s.layout.gateFit, lo = lightOutCached(s), salt = isSalt(s);
  const par = salt ? null : s.layout.fit ? FIT_PAR.fresh[s.layout.fit] : lo && wattsOf(s) > 0 ? lo.mean : null;
  const o = s.layout.plantOpen ?? {};
  const open = [o.co2 === 'inject' ? 'CO2 injection' : o.co2 === 'liquid' ? 'liquid carbon' : '', o.liquid ? 'liquid ferts' : '', o.tabs ? 'root tabs' : ''].filter(Boolean).join(', ') || 'nothing added';
  const active = on && par != null;
  const hint = !on ? '' : salt ? 'Plant fit covers freshwater plants only.' : par == null ? 'Choose a light level (Plants fit above, or set the fixture Power in Lighting) first.'
    : `Grayed: does not do well at ${Math.round(par)} PAR with ${open}. Each says what would bring it back.`;
  return { on, active, par, open, hint };
}
/** Of these freshwater chips, which the fit gate grays, each with its reason and what would help. */
export function gatedFitChips(v: FitView, s: TankSetup, chips: { variant: string; salt: boolean }[]): { variant: string; why: string }[] {
  if (!v.active) return [];
  const out: { variant: string; why: string }[] = [];
  for (const c of chips) {
    if (c.salt) continue;
    const r = plantFit(c.variant, fitInputs(s, v.par!));
    if (!gateFits(r.state)) out.push({ variant: c.variant, why: `${r.reasons.join('; ')}${r.fixes.length ? ` (would help: ${r.fixes.join(', ')})` : ''}` });
  }
  return out;
}
export function setFitGate(s: TankSetup, on: boolean): void { if (on) s.layout.gateFit = true; else delete s.layout.gateFit; }
export function setOpen(s: TankSetup, k: 'co2' | 'liquid' | 'tabs', v: 'liquid' | 'inject' | boolean | null): void {
  const o = { ...(s.layout.plantOpen ?? {}) } as NonNullable<typeof s.layout.plantOpen>;
  if (k === 'co2') { if (v === 'liquid' || v === 'inject') o.co2 = v; else delete o.co2; } else if (v) o[k] = true; else delete o[k];
  if (Object.keys(o).length) s.layout.plantOpen = o; else delete s.layout.plantOpen;
}
