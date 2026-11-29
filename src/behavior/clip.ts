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
  /** Seconds, start to end. Always played forward (an exit is its own clip, never the entry backwards: a loach does not swim tail-first out of the sand). */
  dur: number;
  /** Body-centre height over the surface in body lengths. */
  y: Keys;
  /** Pitch, degrees (negative = nose down). */
  pitch: Keys;
  /** Whole-body wave strength 0..1. */
  und: Keys;
  /** Body lengths travelled forward, spread evenly over `fwdU` = [from u, to u]. */
  fwd: number; fwdU: [number, number];
  /** Mouth working 0..1 (the `breath` channel). Optional. */
  mouth?: Keys;
}
/** A kuhli going into the sand: pushes its nose down and in with a strong wave, the body following down the same hole (tail last, still wriggling above the bed), sliding under, then turning up so only the head ends out of the bed, tail under. */
export const BURY: Clip = {
  dur: 1.4, fwd: 0.35, fwdU: [0.1, 0.6],
  y: [[0, 0.044], [0.12, 0.03], [0.35, -0.1], [0.75, -0.11], [1, -0.12]],
  pitch: [[0, 0], [0.12, -30], [0.35, -40], [0.55, -15], [0.75, 0], [1, 28]],
  und: [[0, 0.4], [0.12, 0.9], [0.5, 1], [0.75, 0.7], [1, 0]],
  mouth: [[0, 0], [0.1, 0.8], [0.6, 0.8], [0.75, 0]],
};
/** Coming out: from the buried pose (head out, tail under) the head pushes on forward and up, the wave comes back, the body slides out head first and settles on the bed. */
export const UNBURY: Clip = {
  dur: 0.85, fwd: 0.9, fwdU: [0.1, 0.9],
  y: [[0, -0.12], [0.45, -0.04], [1, 0.044]],
  pitch: [[0, 28], [0.4, 14], [1, 0]],
  und: [[0, 0], [0.25, 0.8], [1, 0.6]],
};
