// LO1 / R327 (L4-R3, BACKLOG row 34 follow-up): a glidier shape for burst-and-coast schoolers, behind a flag, default OFF.
// Off: nothing here is read, the sim is bit-identical (test/glideStyle.test.ts). On (`?glide` in the URL, or `window.__glide = true` before the tank builds):
//   1. every burst-and-coast style (fishBehavior.ts STYLE) kicks less often and glides longer: rate x GLIDE_RATE, tau x GLIDE_TAU (tau capped);
//      the sim works the peak out from the cruise speed (swimSim.ts, "the peak that averages to the cruise speed over a pulse"), so mean speed is unchanged by construction;
//   2. the nine schoolers L4 D4 found swimming steadily get the SLOWER-like style (rummynose first: Calovi et al. 2018 is a study of its burst-and-coast).
// Basis: research/sprint-2026-12-04/L4-fish-behavior.md D5 / 5.3 (b): match the SHAPE of the one measured source (glide decay about 0.8 s, distance per kick about 2.3 BL),
// not its arousal; Nathan asked for calm. Hatchetfish stay steady (surface fish, fin-driven, in BEAT_EXEMPT's spirit); recorded in research/programs/locomotion.md.
import type { SwimmerSpec } from './swimTypes';
type StyleSpec = NonNullable<SwimmerSpec['style']>;

export const glideTune = { rate: 0.5, tau: 5, tauMax: 2, gain: 1.6 };   // tests / sweeps may change these; the app never does
let override: boolean | null = null;
export const setGlide = (on: boolean | null) => { override = on; };
export const glideOn = (): boolean => override ?? ((typeof window !== 'undefined' && (window as unknown as { __glide?: boolean }).__glide === true) || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('glide')));
if (typeof window !== 'undefined') (window as unknown as { __glideSet?: (on: boolean | null) => void }).__glideSet = setGlide;

/** Species L4 D4 found missing from STYLE (hatchet left out on purpose). */
export const GLIDE_ADD: Record<string, StyleSpec> = Object.fromEntries(
  ['rummynose', 'blackskirt', 'tigerbarb', 'bleedingheart', 'blackneon', 'silverdollar', 'denison', 'balashark', 'chromis']
    .map(k => [k, { rate: 1.1, tau: 0.45, turn: 14, mix: [0.45, 0.3, 0.25] } as StyleSpec]));

export const glideShape = (s: StyleSpec): StyleSpec => ({ ...s, rate: +(s.rate * glideTune.rate).toFixed(3), tau: +Math.min(glideTune.tauMax, s.tau * glideTune.tau).toFixed(3) });
/** The style the sim should use for a fish: unchanged when the flag is off. */
export const styleWithGlide = (kind: string | undefined, s: StyleSpec | undefined, on: boolean = glideOn()): StyleSpec | undefined =>
  !on ? s : s ? glideShape(s) : kind && GLIDE_ADD[kind] ? glideShape(GLIDE_ADD[kind]) : undefined;
