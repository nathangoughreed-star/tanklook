// ER2 experiment E1 (fx roombevel; research/programs/env-realism-2/E1-design.md): small REAL bevels on the room's boxes, so a per-pixel
// light (arms roomshader / roomstd) has a normal to catch on every stand, table-top and trim edge, and the edge is a highlight rather
// than a perfectly sharp crease. Geometry only: no shader, no texture. Independent of the shading arm (bevel on / off is its own switch).
// Millimetres are real size (the scene is in mm). Test ranges (Nathan's brief): stand 1-3, table top 2-4, trim 0.5-1.5.
import * as THREE from 'three';

export type BevelRole = 'stand' | 'top' | 'trim';
/** Current bevel radius per role (mm). Mutable on purpose, for the range sweep (`?bevel=stand:3,top:4,trim:1.5`, see parseBevel). */
export const BEVEL_MM: Record<BevelRole, number> = { stand: 2, top: 3, trim: 1 };
export const BEVEL_RANGE: Record<BevelRole, [number, number]> = { stand: [1, 3], top: [2, 4], trim: [0.5, 1.5] };

/** `stand:3,top:4,trim:1.5` -> sets BEVEL_MM (values clamped to the test range). Unknown names and bad numbers are ignored. */
export function parseBevel(q: string | null | undefined) {
  if (!q) return;
  for (const part of q.split(',')) {
    const [k, v] = part.split(':'), r = k as BevelRole, x = Number(v);
    if (r in BEVEL_MM && Number.isFinite(x)) BEVEL_MM[r] = Math.min(BEVEL_RANGE[r][1], Math.max(BEVEL_RANGE[r][0], x));
  }
}
try { parseBevel(new URLSearchParams(globalThis.location?.search ?? '').get('bevel')); } catch { /* no page address */ }

/** Which role a box plays: the caller's hint (skirting = 'trim'), else a thin, wide horizontal slab is a top, anything else stand furniture. */
export function bevelRole(w: number, h: number, d: number, hint?: BevelRole): BevelRole {
  if (hint) return hint;
  return h <= 60 && Math.max(w, d) >= 400 ? 'top' : 'stand'; // a horizontal slab (table top, stand top, shelf); a tall thin leg is stand furniture
}
/** The radius for a box: the role's value, never more than 45 % of the thinnest side (a bevel cannot eat the box). */
export const bevelRadius = (role: BevelRole, w: number, h: number, d: number) => Math.min(BEVEL_MM[role], 0.45 * Math.min(w, h, d));

/**
 * A w x h x d box centred on the origin with every edge and corner rounded by radius r (two segments per quarter turn, smooth normals
 * across the bevel, flat faces unchanged). `hSeg` splits the height evenly between the two bevel rings so tall parts keep the foot / head
 * ramps ER1 bakes. Same attributes as BoxGeometry (position, normal, uv), so the grain / form colouring code needs no change.
 */
export function bevelBox(w: number, h: number, d: number, r: number, hSeg = 1) {
  const sx = 3, sy = Math.max(1, hSeg) + 2, sz = 3, g = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
  const size = [w, h, d], segs = [sx, sy, sz], p = g.attributes.position, n = g.attributes.normal;
  const at = (i: number, k: number) => { // grid index i along axis k -> coordinate: ends, then the two bevel rings, then even interior
    const S = size[k], N = segs[k];
    if (i <= 0) return -S / 2; if (i >= N) return S / 2;
    return -S / 2 + r + (i - 1) / (N - 2) * (S - 2 * r);
  };
  const v = [0, 0, 0], c = [0, 0, 0], nv = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
    for (let k = 0; k < 3; k++) {
      v[k] = at(Math.round((v[k] / size[k] + 0.5) * segs[k]), k);
      const inner = size[k] / 2 - r; c[k] = Math.min(inner, Math.max(-inner, v[k])); nv[k] = v[k] - c[k];
    }
    const len = Math.hypot(nv[0], nv[1], nv[2]) || 1;
    for (let k = 0; k < 3; k++) nv[k] /= len;
    p.setXYZ(i, c[0] + nv[0] * r, c[1] + nv[1] * r, c[2] + nv[2] * r);
    n.setXYZ(i, nv[0], nv[1], nv[2]);
  }
  p.needsUpdate = n.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
