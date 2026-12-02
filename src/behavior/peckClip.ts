// R247: a fish picking food off a surface, as an authored bout (Nathan 2026-12-01: the kribensis pitched its whole body about its centre over and over, "like a plastic toy"; "a pecking fish wouldnt
// tilt back up between pecks. It would grab a bite, back up an inch or so, then come back again, still facing the target (mostly) the whole time, with some natural variance"; and later: the
// peck must make real contact, "fast peck, slower withdrawal back, maybe a pause before next peck"). So the bout is: SETTLE head-down on the patch (front body flexed down by the shader's head
// dip, a few degrees nose-down, held for the whole bout); then repeat BITE cycles, each = a fast strike in (0.12-0.2 s) until the snout is ON the surface, a short grab, a slower eased withdrawal
// of about an inch (2-3x the strike), then a random pause (0.3-2 s); then leave. No tilt-up / tilt-down cycle and no rigid rotation about the centre. Every bite varies: back-off distance,
// strike speed, approach angle, where on the patch it bites, pause. See research/behavior/rotation.md.
const sm = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** The feeding posture held for the whole bout: head dip in body lengths and nose-down degrees (a bite adds `GRAB_DIP` / `GRAB_PITCH` x grab). */
export const POSTURE = { dip: 0.09, pitch: -7 }, GRAB_DIP = 0.05, GRAB_PITCH = -3;
/** Per-bite variance, drawn when a bite starts. back: back-off distance, mm (0.5-1.5 in = 12.7-38 mm, kept to a fraction of the body for tiny fish); yaw: approach angle, degrees; side: lateral offset of the bite point in body lengths;
 *  strike / hold / out: seconds in, on the surface, and back (out is 2-3x strike); pause: seconds to the next bite. */
export interface Bite { back: number; yaw: number; side: number; strike: number; hold: number; out: number; pause: number }
export function newBite(rnd: () => number, len: number): Bite {
  const strike = 0.12 + 0.08 * rnd();
  return { back: Math.min(12.7 + 25.4 * rnd(), 0.55 * len), yaw: (rnd() - 0.5) * 8, side: (rnd() - 0.5) * 0.14, strike, hold: 0.05 + 0.1 * rnd(), out: strike * (2 + rnd()), pause: 0.3 + 1.7 * rnd() * rnd() + 0.2 * rnd() };
}
export const biteDur = (b: Bite) => b.strike + b.hold + b.out;
export interface BiteOut { lunge: number; grab: number; mouth: number }
/** The bite at time t (seconds since it started). lunge 0 = backed off, 1 = snout on the surface; grab: extra dip at contact; mouth 0..1 (snaps open as it arrives, closes on the way back). */
export function sampleBite(t: number, b: Bite): BiteOut {
  const tIn = b.strike, tOut0 = b.strike + b.hold;
  const lunge = t < tIn ? sm(t / tIn) : t < tOut0 ? 1 : 1 - sm((t - tOut0) / b.out);
  const grab = t < tIn ? sm(t / tIn) ** 2 : t < tOut0 ? 1 : Math.max(0, 1 - (t - tOut0) / (0.5 * b.out));
  const mouth = t < 0.6 * tIn ? 0 : t < tOut0 + 0.25 * b.out ? Math.min(1, (t - 0.6 * tIn) / (0.4 * tIn)) : Math.max(0, 1 - (t - tOut0 - 0.25 * b.out) / (0.2 * b.out));
  return { lunge, grab, mouth };
}
