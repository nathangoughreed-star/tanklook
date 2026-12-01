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
/** Channels a clip may key, and how fast the body eases to a key (per second): that easing is also the blend in. A channel a clip leaves out is left to the sim (policy: a clip overrides only what it lists). */
export const CLIP_RATES = { pitch: 8, roll: 4, und: 8, curl: 2, ss: 2, dip: 4, bend: 8, calm: 8, fan: 8, flare: 14 } as const;
export type ClipChannel = keyof typeof CLIP_RATES;
export interface Clip {
  /** Seconds, start to end. Always played forward (an exit is its own clip, never the entry backwards: a loach does not swim tail-first out of the sand). */
  dur: number;
  /** Body-centre height over the surface in body lengths. Leave out to keep the sim's own height (the clip may not leave the surface). */
  y?: Keys;
  /** Pitch, degrees (negative = nose down); roll, degrees. */
  pitch?: Keys; roll?: Keys;
  /** Whole-body wave strength 0..1; U / C curl and S shape (body lengths); head dip; turn bend. */
  und?: Keys; curl?: Keys; ss?: Keys; dip?: Keys; bend?: Keys;
  /** Tail-beat strength (tail swimmers; 1 = the usual beat) and pectoral fan 0..1. */
  calm?: Keys; fan?: Keys;
  /** R208 S5: dorsal / anal fin flare 0..1 (shader uFlare) */
  flare?: Keys;
  /** Body lengths travelled forward, spread evenly over `fwdU` = [from u, to u]. */
  fwd: number; fwdU: [number, number];
  /** Mouth working 0..1 (the `breath` channel), set directly. */
  mouth?: Keys;
}
/** The part of a sim's agent a clip drives (any sim: kuhli, tail swimmers, crawler); optional channels the body does not have are skipped. */
export interface ClipBody { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; und?: number; curl?: number; ss?: number; dip?: number; bend?: number; calm?: number; fan?: number; flare?: number; mouth?: number }
const D2R = Math.PI / 180;
/** The shared clip player: advance clip C from time u0 by dt (or hold at u0 when `held`, for scrubbing), write its channels into the body, spend its forward travel, and return the new u (1 = done).
 *  `surfaceY` is the surface under the body (mm) and `len` its length (mm). The sim keeps position safety: call its collision push after this. */
export function playClip(a: ClipBody, dt: number, C: Clip, u0: number, surfaceY: number, len: number, held = false): number {
  const u = held ? u0 : Math.min(1, u0 + dt / C.dur);
  if (!held && u0 >= C.fwdU[0] && u0 < C.fwdU[1]) { const c = C.fwd * len / ((C.fwdU[1] - C.fwdU[0]) * C.dur); a.x += Math.cos(a.yaw * D2R) * c * dt; a.z += -Math.sin(a.yaw * D2R) * c * dt; }
  if (C.y) a.y += (surfaceY + sampleKeys(C.y, u) * len - a.y) * Math.min(1, dt * 14);
  for (const ch of Object.keys(CLIP_RATES) as ClipChannel[]) { const keys = C[ch]; if (!keys) continue; const cur = (a[ch] as number | undefined) ?? 0; (a as unknown as Record<string, number>)[ch] = cur + (sampleKeys(keys, u) - cur) * Math.min(1, dt * CLIP_RATES[ch]); }
  if (C.mouth) a.mouth = sampleKeys(C.mouth, u); else if (a.mouth) a.mouth = 0;
  return u;
}
/** A kuhli going into the sand: pushes its nose down and in with a strong wave, the body following down the same hole (tail last, still wriggling above the bed), sliding under, then turning up so only the head ends out of the bed, tail under. */
export const BURY: Clip = {
  dur: 0.7, fwd: 0.35, fwdU: [0.1, 0.6], // R246: an escape, full speed (was 1.4 s)
  y: [[0, 0.044], [0.12, 0.03], [0.35, -0.1], [0.75, -0.11], [1, -0.12]],
  pitch: [[0, 0], [0.12, -30], [0.35, -40], [0.55, -15], [0.75, 0], [1, 28]],
  roll: [[0, 0]], dip: [[0, 0]], curl: [[0, 0.06]], ss: [[0, 0]],
  und: [[0, 0.4], [0.12, 0.9], [0.5, 1], [0.75, 0.7], [1, 0]],
  mouth: [[0, 0], [0.1, 0.8], [0.6, 0.8], [0.75, 0]],
};
/** Coming out: from the buried pose (head out, tail under) the head pushes on forward and up, the wave comes back, the body slides out head first and settles on the bed. */
export const UNBURY: Clip = {
  dur: 0.85, fwd: 0.9, fwdU: [0.1, 0.9],
  y: [[0, -0.12], [0.45, -0.04], [1, 0.044]],
  pitch: [[0, 28], [0.4, 14], [1, 0]],
  roll: [[0, 0]], dip: [[0, 0]], curl: [[0, 0.06]], ss: [[0, 0]],
  und: [[0, 0], [0.25, 0.8], [1, 0.6]],
};
