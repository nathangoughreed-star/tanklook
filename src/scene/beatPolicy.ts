// LO2 (R327): active-gait tail-beat policy for the LIVE sim (scene/swimSim.ts), a sub-flag of the B-34 experiment: `?beatpolicy` (default OFF; behavior/params.ts beatPolicyCfg).
// Source: research/bio/tail-beat-speed.md (RR-LO-1, gh#8). The answer says the all-speed Bainbridge inversion of beatSpeed.ts is NOT supported (the fit holds above ~5 Hz and for 4-30 cm fish only),
// so this replaces it with a power law in the ACTIVE window only: f = f_ref (u / u_ref)^b, u_ref = 1 BL/s, f_ref = the renderer's nominal rate (beatSpeed.nominalHz, an explicit estimate, not biology).
// Every number below (window edges, b 0.5-1.0, a_pp 0.08-0.25 BL, the per-class windows) is an engineering SENSITIVITY CASE, not measured biology.
// The renderer's beat clock integrates the multiplier (render/roam.ts beatT += dt * beat), so the wave phase is 2 pi (x/lambda - integral f dt), never absolute time times a changing f: no phase reset on speed changes.
import { BEAT_EXEMPT, nominalHz } from './beatSpeed';

/** b = frequency exponent (answer sweep 0.5-1.0); aPP = peak-to-peak tail excursion in body lengths for active cruise (answer sweep 0.08-0.25), or null = keep the rig's own amplitude. */
export interface BeatPolicyCfg { b: number; aPP: number | null }
export const BEAT_POLICY_DEFAULT: BeatPolicyCfg = { b: 0.75, aPP: null };
/** The rig's own peak-to-peak tail excursion at calm = 1 for a swimSim fish: 2 x 0.055 x 0.89 body lengths (render/swim.ts SWIM_VERT, mirrored in behavior/bodyFlex.ts lateral()). */
export const A_PP_RIG = 2 * 0.055 * 0.89;

/** bcf = body-caudal swimmer (full policy); mixed = fins do the routine work, the tail is recruited at speed (labriform, tetraodontiform); anguil = full-body wave; fin = left exempt as in BEAT_EXEMPT (beat stays 1). */
export type GaitClass = 'bcf' | 'mixed' | 'anguil' | 'fin';
/** Refined from the binary BEAT_EXEMPT: labriform (angelfish, discus) and tetraodontiform (puffers, boxfish) recruit the tail only at speed; eels keep a speed-linked full-body wave; clown knife (ribbon fin) and every other existing exempt entry stay exempt pending review; poeciliids are NOT exempt. */
const CLASS: Record<string, GaitClass> = { angel: 'mixed', flameangel: 'mixed', discus: 'mixed', peapuffer: 'mixed', greenspotpuffer: 'mixed', boxfish: 'mixed', kuhli: 'anguil', snowflakemoray: 'anguil' };
export const gaitClass = (kind: string | undefined): GaitClass => CLASS[kind ?? ''] ?? (BEAT_EXEMPT.has(kind ?? '') ? 'fin' : 'bcf');

/** Active window in BL/s: full policy from `lo` to `hi`; below `lo` it fades to the nominal rate over `blend`; above `hi` the multiplier holds its edge value (no extrapolation). Estimates. */
/** uref = the speed (BL/s) at which the multiplier is 1: 1 BL/s for swimmers; for `mixed` fish it is the recruitment speed, because below it the fins carry the work and the tail keeps its nominal rate. */
export const WINDOW: Record<Exclude<GaitClass, 'fin'>, { lo: number; hi: number; blend: number; uref: number }> = {
  bcf: { lo: 0.8, hi: 3, blend: 0.6, uref: 1 },       // answer: "only u about 0.8-3 BL/s and active propulsion, blend outside"
  mixed: { lo: 2.5, hi: 4, blend: 1.0, uref: 2.5 },     // tail recruited at speed (puffer study: above ~3 BL/s; not transferred as a number, a screening case)
  anguil: { lo: 0.5, hi: 2, blend: 0.3, uref: 1 },    // eel study speed range 0.5-2 L/s
};
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 = outside the active window (legacy nominal rate), 1 = inside. u = water-relative speed in BL/s. */
export const activeWeight = (cls: Exclude<GaitClass, 'fin'>, u: number): number => { const w = WINDOW[cls]; return smooth(w.lo - w.blend, w.lo, u); };
/** Beat-clock multiplier (1 = the renderer's nominal rate at u_ref 1 BL/s): (clamp(u, lo, hi) / uref)^b blended in by the window weight. Floored at the nominal rate: the answer has no slow-regime data, so no slower-than-nominal beat is claimed below u_ref (also keeps the multiplier monotone, no dip while a fish cruises at 0.8-1 BL/s). */
export const policyBeat = (cls: Exclude<GaitClass, 'fin'>, u: number, b: number): number => { const w = WINDOW[cls], uc = Math.min(w.hi, Math.max(w.lo, u)); return 1 + activeWeight(cls, u) * Math.max(0, Math.pow(uc / w.uref, b) - 1); };
/** Multiplier on the pose's `calm` (the wave amplitude) so cruise peak-to-peak becomes cfg.aPP; 1 when aPP is null or outside the active window. */
export const policyAmp = (cls: Exclude<GaitClass, 'fin'>, u: number, aPP: number | null): number => aPP === null ? 1 : 1 + activeWeight(cls, u) * (aPP / A_PP_RIG - 1);

/** RV3 (R379 ask 2, Nathan: "the 5.6 beats per sec should be reserved for maximal bursts"): re-shapes a beat multiplier m (1 = nominal; mMax = the largest value the rule can give, reached only at its top speed) with a convex curve, so ordinary
 *  swimming sits well below the top and the top is unchanged, then holds the absolute rate at HZ_TOP (5.6 Hz). Applies only inside the flag-on variants (?beatspeed, ?beatpolicy); the default path never calls it. Estimated parameters, not biology. */
/** The speed axis is also stretched (the rule sees 0.6 x the real speed), so its top is reached at about 1.7x the old speed: ordinary swimming sits near nominal and 5.6 Hz needs a real burst. */
export const HZ_TOP = 5.6, TONE_EXP = 2.2, TONE_U = 0.6;
export const toneBeat = (m: number, mMax: number, lenMm: number): number => {
  const top = Math.max(1.0001, mMax), t = m <= 1 ? m : 1 + Math.pow(Math.min(m, top) - 1, TONE_EXP) * Math.pow(top - 1, 1 - TONE_EXP);
  return Math.min(t, HZ_TOP / nominalHz(lenMm));
};
