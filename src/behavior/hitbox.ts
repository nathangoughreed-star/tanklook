// R208 BH-S5 part 1: fish-to-fish hitbox. Every fish has an oriented body capsule: the axis lies along its heading (yaw, horizontal; pitch is ignored like the
// rest of the map), half length 0.4 x len, radius `rad`. Plain numbers, node-testable. Two fish "overlap" when the gap between their capsules is below zero.
// Piles (cory) and knots (kuhli) may lie touching or crossing on purpose, but never in a near-identical pose (Nathan 2026-11-29: two gudgeons fused on one rock).
import type { V3 } from './shapes';

const D2R = Math.PI / 180;
export interface Cap { x: number; y: number; z: number; yaw: number; len: number; rad: number }
/** The two end points of a capsule's axis. */
export function capEnds(c: Cap): [V3, V3] {
  const h = 0.4 * c.len, dx = Math.cos(c.yaw * D2R) * h, dz = -Math.sin(c.yaw * D2R) * h;
  return [[c.x - dx, c.y, c.z - dz], [c.x + dx, c.y, c.z + dz]];
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Closest points of two segments (Ericson); returns [pointOnA, pointOnB]. */
export function segClosest(p1: V3, q1: V3, p2: V3, q2: V3): [V3, V3] {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s: number, t: number;
  const cl = (v: number) => Math.max(0, Math.min(1, v));
  if (a < 1e-9 && e < 1e-9) { s = 0; t = 0; }
  else if (a < 1e-9) { s = 0; t = cl(f / e); }
  else {
    const c = dot(d1, r);
    if (e < 1e-9) { t = 0; s = cl(-c / a); }
    else {
      const b = dot(d1, d2), den = a * e - b * b;
      s = den > 1e-9 ? cl((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); }
    }
  }
  return [[p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t]];
}
/** Gap between two capsules (negative = they overlap by that much), and the direction from B to A at the closest points. */
export function capGap(a: Cap, b: Cap, out?: V3): number {
  const [p1, q1] = capEnds(a), [p2, q2] = capEnds(b), [ca, cb] = segClosest(p1, q1, p2, q2);
  const dx = ca[0] - cb[0], dy = ca[1] - cb[1], dz = ca[2] - cb[2], d = Math.hypot(dx, dy, dz);
  if (out) { if (d > 1e-6) { out[0] = dx / d; out[1] = dy / d; out[2] = dz / d; } else { const nx = a.x - b.x, nz = a.z - b.z, nl = Math.hypot(nx, nz); out[0] = nl > 1e-6 ? nx / nl : 1; out[1] = 0; out[2] = nl > 1e-6 ? nz / nl : 0; } }
  return d - a.rad - b.rad;
}
/** Near-identical pose: middles within 0.16 body lengths and headings within 25 degrees (either way round). The one thing a pile or knot may not do. */
export function nearIdentical(a: Cap, b: Cap): boolean {
  const m = (((a.yaw - b.yaw) % 180) + 180) % 180, dy = Math.min(m, 180 - m);
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.16 * Math.min(a.len, b.len) && dy < 25;
}
/** How deeply fish A is inside fish B (0 = clear). `pile` = both belong to a pile / knot: capsules may overlap but not in a near-identical pose. */
export function penetration(a: Cap, b: Cap, pile: boolean, out?: V3): number {
  if (pile) { if (!nearIdentical(a, b)) return 0; const d = Math.hypot(a.x - b.x, a.z - b.z); if (out) { const nl = d > 1e-6 ? d : 1; out[0] = d > 1e-6 ? (a.x - b.x) / nl : 1; out[1] = 0; out[2] = d > 1e-6 ? (a.z - b.z) / nl : 0; } return 0.16 * Math.min(a.len, b.len) - d; }
  const gap = capGap(a, b, out);
  return gap < 0 ? -gap : 0;
}
