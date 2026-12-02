// R256: the body wave the renderer draws for a behavior pose, computed from the pose inputs alone: a JS mirror of the vertex shader in src/render/swim.ts (SWIM_VERT tail beat,
// swimRig's und / headWhip / bend). Used by test/behaviorBodyFlex.test.ts and the measuring scripts; not imported by the app (keep in step with swim.ts if its formulas change).
export interface FlexIn { calm?: number; thrust?: number; und?: number; bend?: number; headWhip?: number; headWhipHz?: number; beat?: number; curl?: number; ss?: number }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Lateral offset (body lengths) at body position s (0 nose .. 1 tail) and time T (s) of the beat clock; len in mm sets the beat rate like the shader. */
export function lateral(p: FlexIn, lenMm: number, s: number, T: number, ph = 0.4): number {
  const L = lenMm > 1 ? lenMm : 60, hz = Math.min(3.4, Math.max(1.1, 2.6 * Math.pow(60 / L, 0.35)));
  const thrust = p.thrust ?? -1, calm = p.calm ?? 1, beat = p.beat ?? 1;
  const lo = thrust >= 0 ? 0.55 * (1 - thrust) : 0.32; let e = smooth(lo, 1, s); e *= Math.sqrt(e);
  const ta = thrust >= 0 ? 0.85 + (1.9 - 0.85) * thrust : 1;
  const w = 6.2832 * hz * T * beat + ph - 5 * s;
  let z = calm * 0.055 * ta * 0.89 * e * Math.sin(w);
  if (thrust > 0.5) z -= calm * 0.055 * 0.3 * (thrust - 0.5) * smooth(0.72, 1, 1 - s) * Math.sin(w); // the small head recoil
  if ((p.und ?? 0) > 0) z += p.und! * 0.085 * (0.45 + 0.55 * s) * Math.sin(6.2832 * hz * T * beat + ph - 7.5 * s);
  if (p.headWhip) z += p.headWhip * 0.2 * Math.pow(1 - smooth(0, 0.25, s), 1.5) * Math.sin(6.2832 * (p.headWhipHz ?? 6) * T + ph);
  // the static shape (R258): the circular curl arc about the middle, the S and the turn bend (swimRig); the wave part is what travels
  const ck = (p.curl ?? 0) * 6, cs = s - 0.5; z += Math.abs(ck) > 0.01 ? (1 - Math.cos(ck * cs)) / ck : 0.5 * ck * cs * cs;
  z += (p.ss ?? 0) * Math.sin(6.2832 * s) + bendOff(p, s);
  return z;
}
/** Static bend offset (body lengths) at s from pose.bend. */
export const bendOff = (p: FlexIn, s: number) => (p.bend ?? 0) * Math.pow(Math.max(s, 0), 1.7) * smooth(0, 0.25, s);
export interface Flex { head: number; mid: number; tail: number; /** largest tangent angle between the head and any point aft, degrees */ bendDeg: number; /** rate of head lateral zero crossings (upward), Hz */ headHz: number }
/** Peak (zero-to-peak) lateral offset of head (s = 0.1), mid (0.5) and tail tip (1.0), and the largest nose-to-tail tangent angle across the body, over 2 s of the beat. */
export function flex(p: FlexIn, lenMm: number): Flex {
  const N = 400, out = { head: 0, mid: 0, tail: 0, bendDeg: 0, headHz: 0 }; const hs: number[] = []; const lo = { h: 9, m: 9, t: 9 }, hi = { h: -9, m: -9, t: -9 };
  for (let i = 0; i < N; i++) {
    const T = i * 2 / N, h = lateral(p, lenMm, 0.1, T), m = lateral(p, lenMm, 0.5, T), t = lateral(p, lenMm, 1, T);
    lo.h = Math.min(lo.h, h); hi.h = Math.max(hi.h, h); lo.m = Math.min(lo.m, m); hi.m = Math.max(hi.m, m); lo.t = Math.min(lo.t, t); hi.t = Math.max(hi.t, t);
    const slope = (s: number) => (lateral(p, lenMm, s + 0.03, T) - lateral(p, lenMm, s - 0.03, T)) / 0.06;
    let a = 0; for (let s = 0.2; s <= 0.97; s += 0.1) a = Math.max(a, Math.abs(Math.atan(slope(0.1)) - Math.atan(slope(s))));
    out.bendDeg = Math.max(out.bendDeg, a * 180 / Math.PI);
    hs.push(h);
  }
  const mean = (hi.h + lo.h) / 2; let cross = 0; for (let i = 1; i < hs.length; i++) if (hs[i - 1] < mean && hs[i] >= mean) cross++;
  out.head = (hi.h - lo.h) / 2; out.mid = (hi.m - lo.m) / 2; out.tail = (hi.t - lo.t) / 2; out.headHz = cross / 2; return out;
}
