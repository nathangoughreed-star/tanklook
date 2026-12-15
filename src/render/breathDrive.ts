// AX1 (R328) M3: idle breathing for fish that carry mouth / gill anatomy (userData.moA). Until now nothing drove gape / oper / throat in a normal tank (only the ?scene=mouth1 review page did).
// Flag `?breathe=1` (or __breatheSet(true)), DEFAULT OFF. Off = mouthDraw reads the pose fields exactly as before (parity test: test/breathDrive.test.ts). On = the buccal-opercular pump is mixed in with MAX(), so any
// real pose input (strike, threat, a review page) always wins over the idle pump.
// RR-AX-1 (gh#7, research/bio/ventilation-rate-amplitude.md, 2026-12-06): numbers are still ESTIMATED PARAMETERS (the answer found no measured adult rates or amplitudes for these taxa), now with its recommendations applied:
// Q10 1.7 (was 2), rate ceiling 2.5 Hz (was 2.0, danio-class fish), cover lag exactly 0.25 cycle, per-group amplitude centres, and a continuously integrated phase (phase += 2 pi f dt) so a temperature or
// activity change never makes the cycle jump. `?breathe=est` / __breatheLegacy(true) keeps the pre-RR-AX-1 placeholders for matched A/B strips.
// Waveform: the mouth opens first (suction) while the throat swells, the cover opens a quarter cycle later (the two-pump order).
export const BREATHE = { on: false, legacy: false, tempC: 25, now: () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 };
if (typeof location !== 'undefined') { const q = new URLSearchParams(location.search).get('breathe'); BREATHE.on = q === '1' || q === 'est'; BREATHE.legacy = q === 'est'; }
if (typeof window !== 'undefined') { const W = window as unknown as { __breatheSet?: (on: boolean) => void; __breatheT?: (s: number | null) => void; __breatheLegacy?: (on: boolean) => void }; W.__breatheSet = on => { BREATHE.on = on; }; W.__breatheLegacy = on => { BREATHE.legacy = on; }; W.__breatheT = s => { BREATHE.now = s == null ? () => performance.now() / 1000 : () => s; }; } // __breatheT(seconds) freezes the clock (stills); null releases it

/** Amplitude centres (gape, cover lift, throat; fractions of the rig maxima) by group, RR-AX-1 "parameters we can use". Keyed by the anatomy art key (userData.moArt); estimated parameters, not biology. */
const AMP: Record<string, [number, number, number]> = {
  oscarb: [0.14, 0.30, 0.25], kribensisb: [0.14, 0.30, 0.25],                                        // cichlids (oscar row)
  bronzecoryb: [0.10, 0.30, 0.25], clownloachb: [0.10, 0.30, 0.25],                                  // benthic: cover and throat do the work (cory row)
  bettab: [0.10, 0.25, 0.20], dwarfgouramib: [0.10, 0.25, 0.20],                                     // labyrinth (betta row)
  neonb: [0.10, 0.25, 0.20], daniob: [0.10, 0.25, 0.20], blackskirtb: [0.10, 0.25, 0.20], guppyb: [0.10, 0.25, 0.20], clownkillib: [0.10, 0.25, 0.20], platyb: [0.10, 0.25, 0.20], mollyb: [0.10, 0.25, 0.20], cherrybarbb: [0.10, 0.25, 0.20], tigerbarbb: [0.10, 0.25, 0.20], harlequinb: [0.10, 0.25, 0.20], whitecloudb: [0.10, 0.25, 0.20], gouramib: [0.10, 0.25, 0.20], // small characin / cyprinid / livebearer / killifish (neon row)
};
/** RV3 (R379 ask 3, Nathan: "gill pump looks good, tone down the mouth movement, I noticed especially on the oscar"): the gape (mouth) centre is scaled by this in the ?breathe=1 variant; the cover lift and throat are untouched. `?breathe=est` (legacy) keeps the old values. */
export const MOUTH_TONE = 0.45;
const AMP_DEFAULT: [number, number, number] = [0.14, 0.30, 0.25]; // no group row (blue tang, pea puffer): the old placeholder

let seq = 0;
/** Advances this fish's pump phase to the current clock (phase += 2 pi f dt with this call's rate) and returns it. Cheap (no sine); a fish drawn at zero detail weight still calls it every draw, so its phase
 *  is bit-identical to the one a fully drawn fish would have, whatever its rate (temperature, resting) did meanwhile (AX2 run 3, ChatGPT review 7487313740). Per-fish state on userData: brPh (rad), brT (clock at the last call). */
export function breathPhase(ud: Record<string, unknown>): number {
  const now = BREATHE.now();
  let ph = ud.brPh as number | undefined, t0 = ud.brT as number | undefined;
  if (ph === undefined) ph = ((++seq * 0.618034) % 1) * 6.2832;
  if (t0 === undefined) { t0 = now; ud.brT = now; ud.brPh = ph; }
  if (now !== t0) {
    const L = Math.max(15, (ud.moTl as number | undefined) ?? 100), rest = ((ud.breath as number | undefined) ?? 0) > 0, old = BREATHE.legacy;
    const hz = Math.min(old ? 2 : 2.5, Math.max(0.7, 1.9 * Math.pow(60 / L, 0.25))) * Math.pow(old ? 2 : 1.7, (BREATHE.tempC - 25) / 10) * (rest ? 0.9 : 1);
    ph += 6.2832 * hz * (now - t0); ud.brPh = ph; ud.brT = now; // integrated phase: a change in hz changes the slope, never the value
  }
  return ph;
}
/** Writes the idle-pump channels (gape, oper, throat) for one fish into out[0..2]. */
export function breathChannels(ud: Record<string, unknown>, out: number[]) {
  const now = BREATHE.now(), rest = ((ud.breath as number | undefined) ?? 0) > 0, old = BREATHE.legacy;
  if (ud.brN === now && ud.brK === BREATHE.tempC + (old ? 1e4 : 0) && ud.brA === (ud.moArt ?? '') && ud.brR === rest) { const m = ud.brO as number[]; out[0] = m[0]; out[1] = m[1]; out[2] = m[2]; return; } // same clock tick, same inputs (a fish's later meshes in this frame): the same answer
  const ph = breathPhase(ud);
  const k = old ? AMP_DEFAULT : AMP[(ud.moArt as string | undefined) ?? ''] ?? AMP_DEFAULT, a = rest ? 1.25 : 1;
  out[0] = k[0] * (old ? 1 : MOUTH_TONE) * a * (0.5 + 0.5 * Math.sin(ph)); out[1] = k[1] * a * (0.5 + 0.5 * Math.sin(ph - (old ? 1.6 : Math.PI / 2))); out[2] = k[2] * a * (0.5 + 0.5 * Math.sin(ph));
  ud.brN = now; ud.brK = BREATHE.tempC + (old ? 1e4 : 0); ud.brA = ud.moArt ?? ''; ud.brR = rest; const m = (ud.brO ??= [0, 0, 0]) as number[]; m[0] = out[0]; m[1] = out[1]; m[2] = out[2];
}
