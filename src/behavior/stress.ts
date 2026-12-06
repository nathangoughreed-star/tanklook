// BV1 (R326, L4-R7): behavior shows the stocking verdict. A stocked tank's fullness (the same `percent` the fullness tile and verdict show: scene/stocking.ts) becomes a
// 0..1 STRESS level that nudges the mind: less security (more hiding, tighter company), less display. Behind `?stress` (default OFF; `__bhStress(true)`, and
// `__bhStressLevel(k|null)` to force a level for a strip). EVERY NUMBER HERE IS AN ESTIMATED PLACEHOLDER (no source yet; RR-BV-5 asks for the evidence on crowding and boldness).
// Stress 0 changes nothing: the multipliers below are exactly 1 and every draw happens in the same order, so flag off = main (parity test: test/behaviorStress.test.ts).
export const STRESS_FROM = 75, STRESS_FULL = 150; // % fullness: stress starts at the verdict's ideal limit (IDEAL_MAX 75), full at 150 % (well past 'overstocked' = over 100)
export const STRESS_FX = { security: 0.3, hide: 1, follow: 0.5, explore: 0.3, display: 0.6 }; // estimated: security target -0.3 k; hide score x(1+k); follow x(1+0.5k); explore x(1-0.3k); display / court chance x(1-0.6k)
export const stressOf = (percent: number): number => (Number.isFinite(percent) ? Math.max(0, Math.min(1, (percent - STRESS_FROM) / (STRESS_FULL - STRESS_FROM))) : 1);
let K = 0;
/** The level the sims of this tank read (set when the sim is built). */
export const stressNow = (): number => K;
export const setStress = (k: number) => { K = k; };
