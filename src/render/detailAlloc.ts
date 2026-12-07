// AX1 (R332) fish detail by size: DEFAULT OFF (`?detail=1`, read at page load). Design: research/programs/fish-detail-allocation.md.
// Physical size and anatomy decide which articulations a fish CAN have (tier); the projected size on screen decides how much of each is drawn (weight 0..1, a smoothstep ramp, so nothing pops).
// Only AX1's own synthesised channels are scaled (idle pump, strike, pectoral flare, barbel sweep). The sim's real pose input (gape / oper / protr / throat, calm, dig) is never touched.
// EVERY NUMBER BELOW IS AN ESTIMATED PLACEHOLDER until RR-AX-7 (research/programs/requests) is answered. Flag off: no code path runs, nothing is read or written.
// AX2 run 2 (PX2 cost model, 2026-12-07): the first build only scaled amplitudes (every hook still ran for every mesh, +20-27 us per fish per frame, no saving). Now (1) the projected size and the four weights are computed ONCE per fish per render call
// (cached on userData by renderer.info.render.frame + renderer + camera; later meshes of the fish only copy 4 numbers) and (2) a hook whose weight is exactly 0 is SKIPPED (`skip(cap)`): its channel is 0 anyway, and the ramps (smoothstep over the smoothed px) mean nothing is ever held and jumped.
import * as THREE from 'three';

export const DETAIL = { on: false, forcePx: null as number | null, now: () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 };
if (typeof location !== 'undefined') DETAIL.on = new URLSearchParams(location.search).get('detail') === '1';
if (typeof window !== 'undefined') { const W = window as unknown as { __detailSet?: (on: boolean) => void; __detailPx?: (px: number | null) => void }; W.__detailSet = on => { DETAIL.on = on; }; W.__detailPx = px => { DETAIL.forcePx = px; }; }

/** Per capability: the smallest adult length (mm, species.json `tl`) that has it at all, and the body-length pixels where it starts (lo) and is fully drawn (hi). PLACEHOLDERS. */
export const CAPS = {
  gill: { tl: 0, lo: 18, hi: 45 },   // gill cover and throat pump (breathe)
  pec: { tl: 25, lo: 14, hi: 40 },   // pectoral brake / turn / reverse flare (finart)
  lips: { tl: 40, lo: 25, hi: 70 },  // barbel sweep (lips)
  jaw: { tl: 64, lo: 30, hi: 80 },   // jaw gape and protrusion of a strike (strike); the mouth itself is already gated at 64 mm (mouthAnatomy MOUTH_MIN_TL)
};
export type Cap = keyof typeof CAPS;
/** Time constant (s) of the per-fish smoothing of the projected size, so a zoom or a fish swimming away never steps a weight. PLACEHOLDER. */
export const PX_TAU = 0.25;

/** This frame's weights for the fish being drawn (1 when the flag is off or the size is unknown). Read by finDraw, lipDraw and mouthDraw right after `detailPrep`. */
export const DK: Record<Cap, number> = { gill: 1, pec: 1, lips: 1, jaw: 1 };
export const dk = (c: Cap) => (DETAIL.on ? DK[c] : 1);
/** True when the allocation is on and this fish draws capability c at exactly zero weight: the hook may skip all work for it (its output would be 0). Always false with the flag off. */
export const skip = (c: Cap) => DETAIL.on && DK[c] === 0;
/** Counters for tests and PX2: full = projected-size computations, hit = cache hits (later meshes of the same fish in the same render call). */
export const DSTAT = { full: 0, hit: 0 };
const CAP_KEYS = Object.keys(CAPS) as Cap[];

export const smooth01 = (lo: number, hi: number, x: number) => { const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
/** Pure: the weight of one capability for a fish of adult length tl (mm) drawn px pixels long (0 when the fish is too small to have it at all). */
export const weight = (c: Cap, tl: number, px: number) => (tl >= CAPS[c].tl ? smooth01(CAPS[c].lo, CAPS[c].hi, px) : 0);
/** Pure: pixels of body length at distance d (world units) for a perspective camera (vertical fov deg) or an orthographic one (view height h world units), drawing buffer height H px. */
export const projPx = (len: number, d: number, fovDeg: number, H: number) => (len * H) / (2 * Math.max(1e-6, d) * Math.tan((fovDeg * Math.PI) / 360));
export const projPxOrtho = (len: number, viewH: number, H: number) => (len * H) / Math.max(1e-6, viewH);

const P = new THREE.Vector3(), VP = new THREE.Vector4();
/** Called once per mesh draw from swim.ts hookCalm (only when DETAIL.on), before the uniforms are written. Updates the fish's smoothed px and the shared weights DK. */
export function detailPrep(root: THREE.Object3D, renderer: unknown, camera: unknown) {
  const ud = root.userData as Record<string, unknown>;
  const fr = (renderer as { info?: { render?: { frame?: number } } } | undefined)?.info?.render?.frame;
  if (fr !== undefined && DETAIL.forcePx === null && ud.dpxF === fr && ud.dpxR === renderer && ud.dpxC === camera) { const w = ud.dpxW as number[]; for (let i = 0; i < 4; i++) DK[CAP_KEYS[i]] = w[i]; DSTAT.hit++; return; } // same fish, same render call: the weights are the same
  DSTAT.full++;
  const sp = (ud.roam as { spec?: { len?: number } } | undefined)?.spec, tl = (ud.moTl as number | undefined) ?? 100;
  let px = DETAIL.forcePx;
  const r = renderer as THREE.WebGLRenderer | undefined, c = camera as THREE.Camera | undefined;
  if (px === null && sp?.len && r && c && r.getViewport) {
    r.getViewport(VP); const H = VP.w * r.getPixelRatio();
    if ((c as THREE.PerspectiveCamera).isPerspectiveCamera) { root.getWorldPosition(P); px = projPx(sp.len, P.distanceTo(c.position), (c as THREE.PerspectiveCamera).fov, H); }
    else if ((c as THREE.OrthographicCamera).isOrthographicCamera) { const o = c as THREE.OrthographicCamera; px = projPxOrtho(sp.len, (o.top - o.bottom) / o.zoom, H); }
  }
  if (px === null) { for (const k of CAP_KEYS) DK[k] = 1; ud.dpxF = undefined; return; } // unknown size: draw everything, as main (nothing cached)
  const t = DETAIL.now(), t0 = ud.dpxT as number | undefined, s0 = ud.dpxS as number | undefined;
  const s = s0 === undefined || t0 === undefined || t < t0 || DETAIL.forcePx !== null ? px : px + (s0 - px) * Math.exp(-(t - t0) / PX_TAU);
  if (t0 === undefined || t !== t0) { ud.dpxT = t; ud.dpxS = s; } // one smoothing step per clock tick, not per mesh
  const use = (ud.dpxS as number | undefined) ?? s; ud.dpx = use;
  let w = ud.dpxW as number[] | undefined; if (!w) ud.dpxW = w = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) DK[CAP_KEYS[i]] = w[i] = weight(CAP_KEYS[i], tl, use);
  if (fr !== undefined) { ud.dpxF = fr; ud.dpxR = renderer; ud.dpxC = camera; }
}
