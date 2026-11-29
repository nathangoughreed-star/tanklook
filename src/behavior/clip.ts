// R208 BH: authored clips (canned animations) for discrete moves that physics-by-steering does badly: burying in the sand, coming out, later a startle dart, a landing on a perch, a
// pleco letting go and reattaching. A clip is a handful of keyframed channels over u = 0..1; the sim plays it over `dur` seconds on top of the body (it still owns position, collision
// and the surface it works from), so the move looks designed and the fish explicitly leaves the surface only while the clip says so (Nathan 2026-11-28: no lazy clipping through the bed).
export type Keys = [number, number][];
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Value of a keyframed channel at u (smoothstep between keys, held at the ends). */
export function sampleKeys(k: Keys, u: number): number {
  if (u <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (u <= k[i][0]) { const [u0, v0] = k[i - 1], [u1, v1] = k[i]; return v0 + (v1 - v0) * smooth((u - u0) / (u1 - u0 || 1)); }
  return k[k.length - 1][1];
}
export interface Clip {
  /** Seconds forward (exit: backward over 0.6 of it). */
  dur: number;
  /** Body-centre height over the surface in body lengths. */
  y: Keys;
  /** Pitch, degrees (negative = nose down). */
  pitch: Keys;
  /** Whole-body wave strength 0..1. */
  und: Keys;
  /** Body lengths travelled forward over the whole clip (spent while u < 0.7). */
  fwd: number;
}
/** A kuhli going into the sand: nose down and digging with a strong wave, sliding under, turning up so the head ends just out of the bed, tail under. */
export const BURY: Clip = {
  // Nathan 2026-11-29: "they bury themselves super quick". No timed source found (web search for kuhli burrowing speed turned up only that they burrow and emerge at night); the dive is about 1.4 s
  // from first nose-down to head out, the exit 0.85 s (0.6 of it): a loach wriggles under in a second or two. Tune against Nathan's eye.
  dur: 1.4, fwd: 0.2,
  y: [[0, 0.044], [0.3, -0.1], [0.7, -0.1], [1, -0.09]],
  pitch: [[0, 0], [0.3, -35], [0.55, -10], [0.7, 0], [1, 25]],
  und: [[0, 0.5], [0.3, 1], [0.7, 0.7], [1, 0]],
};
