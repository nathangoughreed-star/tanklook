// R253: shape-aware collision for fish (the clipping fix). The old body was ONE horizontal capsule (hitbox.ts: heading only, one radius) and hardscape avoidance and pushout used
// three points on the heading line (centre, snout, tail), so a tall disc-bodied angelfish, a pitched / rolled / bent fish and a thin branch between the sample points were not covered
// (Nathan 2026-12-01: a peacock gudgeon pushed through a rock at a crevice; an angelfish with a driftwood branch through its whole body).
// Here every species has its real silhouette as a few ellipsoids in the body frame (the body, and a flat one for each of the dorsal, anal and tail fins), fractions of its length measured
// from the species' body plan (art/fishgen.ts: depth, thick, fin heights) and card (aspect, rest). The frame is the presented pose: yaw, pitch, roll, bend, as the renderer composes it.
// Plain numbers, no three.js, runs in node. Used by tailSim.ts (avoidance look-ahead and pushout) and by test/behaviorClip.test.ts (the measurement).
import type { Solid, V3 } from './shapes';

const D2R = Math.PI / 180;
/** One ellipsoid of the body, fractions of body length: centre (cx forward, cy up) and semi-axes a (length), b (height), c (width). */
export interface Part { cx: number; cy: number; a: number; b: number; c: number }
// Body frame: x forward (the nose), y up, z to the fish's left; the origin is the card centre (the pose point). `rest` of the card is the height of that point over the lowest edge.
// fins are flat (c = 0.006): the dorsal and anal of an angelfish are tall, thin planes that a branch can cross without touching the body.
export const SHAPES: Record<string, Part[]> = {
  angel: [{ cx: 0.08, cy: 0, a: 0.34, b: 0.20, c: 0.06 }, { cx: 0.0, cy: 0.43, a: 0.20, b: 0.22, c: 0.006 }, { cx: 0.0, cy: -0.43, a: 0.20, b: 0.22, c: 0.006 }, { cx: -0.40, cy: 0, a: 0.10, b: 0.12, c: 0.006 }],
  betta: [{ cx: 0.02, cy: 0, a: 0.36, b: 0.125, c: 0.055 }, { cx: -0.38, cy: 0, a: 0.12, b: 0.19, c: 0.006 }, { cx: -0.03, cy: 0.225, a: 0.12, b: 0.10, c: 0.006 }, { cx: 0.0, cy: -0.245, a: 0.15, b: 0.12, c: 0.006 }],
  peacockgudgeon: [{ cx: 0.03, cy: 0, a: 0.36, b: 0.095, c: 0.048 }, { cx: -0.40, cy: 0, a: 0.10, b: 0.075, c: 0.006 }, { cx: 0.0, cy: 0.125, a: 0.10, b: 0.035, c: 0.006 }, { cx: 0.0, cy: -0.1, a: 0.10, b: 0.022, c: 0.006 }],
  pandacory: [{ cx: 0.03, cy: 0, a: 0.38, b: 0.096, c: 0.11 }, { cx: 0.15, cy: 0.18, a: 0.07, b: 0.085, c: 0.01 }, { cx: -0.43, cy: 0, a: 0.08, b: 0.08, c: 0.01 }],
  kribensis: [{ cx: 0.04, cy: 0, a: 0.38, b: 0.135, c: 0.06 }, { cx: -0.10, cy: 0.18, a: 0.28, b: 0.045, c: 0.006 }, { cx: 0.0, cy: -0.18, a: 0.13, b: 0.05, c: 0.006 }, { cx: -0.42, cy: 0, a: 0.08, b: 0.08, c: 0.006 }],
  kuhli: [{ cx: 0, cy: 0, a: 0.5, b: 0.0425, c: 0.036 }],
};
const DEFAULT_SHAPE: Part[] = [{ cx: 0.04, cy: 0, a: 0.4, b: 0.12, c: 0.07 }];
export const shapeOf = (kind?: string): Part[] => (kind && SHAPES[kind]) || DEFAULT_SHAPE;

/** The pose of a body: position, the three angles (degrees: yaw about y, pitch about z, roll about x, composed Y X Z as the renderer does) and the lateral bend. Rotation matrix cached. */
export interface Xf { x: number; y: number; z: number; len: number; bend: number; m: Float64Array }
export function makeXf(x: number, y: number, z: number, yaw: number, pitch: number, roll: number, bend: number, len: number, o?: Xf): Xf {
  const cy = Math.cos(yaw * D2R), sy = Math.sin(yaw * D2R), cp = Math.cos(pitch * D2R), sp = Math.sin(pitch * D2R), cr = Math.cos(roll * D2R), sr = Math.sin(roll * D2R);
  // R = Ry(yaw) * Rx(roll) * Rz(pitch); columns = the images of local x, y, z
  const m = o?.m ?? new Float64Array(9);
  // Rz: x' = x cp - y sp, y' = x sp + y cp.   Rx: y'' = y' cr - z sr, z'' = y' sr + z cr.   Ry: x''' = x'' cy + z'' sy, z''' = -x'' sy + z'' cy
  // image of local x (1,0,0): Rz -> (cp, sp, 0); Rx -> (cp, sp*cr, sp*sr); Ry -> (cp*cy + sp*sr*sy, sp*cr, -cp*sy + sp*sr*cy)
  m[0] = cp * cy + sp * sr * sy; m[1] = sp * cr; m[2] = -cp * sy + sp * sr * cy;
  // image of local y (0,1,0): Rz -> (-sp, cp, 0); Rx -> (-sp, cp*cr, cp*sr); Ry -> (-sp*cy + cp*sr*sy, cp*cr, sp*sy + cp*sr*cy)
  m[3] = -sp * cy + cp * sr * sy; m[4] = cp * cr; m[5] = sp * sy + cp * sr * cy;
  // image of local z (0,0,1): Rz -> (0,0,1); Rx -> (0, -sr, cr); Ry -> (cr*sy, -sr, cr*cy)
  m[6] = cr * sy; m[7] = -sr; m[8] = cr * cy;
  if (o) { o.x = x; o.y = y; o.z = z; o.len = len; o.bend = bend; return o; }
  return { x, y, z, len, bend, m };
}
const bendZ = (bend: number, u: number) => bend * 0.14 * (1 - (2 * u) * (2 * u));
/** Body-frame point (mm) to world. */
export function toWorldXf(f: Xf, lx: number, ly: number, lz: number, out: V3): V3 {
  const m = f.m, z = lz + bendZ(f.bend, lx / f.len) * f.len;
  out[0] = f.x + m[0] * lx + m[3] * ly + m[6] * z; out[1] = f.y + m[1] * lx + m[4] * ly + m[7] * z; out[2] = f.z + m[2] * lx + m[5] * ly + m[8] * z;
  return out;
}
/** World point to the body frame (the bend taken back out). */
export function toLocalXf(f: Xf, wx: number, wy: number, wz: number, out: V3): V3 {
  const m = f.m, dx = wx - f.x, dy = wy - f.y, dz = wz - f.z, lx = m[0] * dx + m[1] * dy + m[2] * dz;
  out[0] = lx; out[1] = m[3] * dx + m[4] * dy + m[5] * dz; out[2] = m[6] * dx + m[7] * dy + m[8] * dz - bendZ(f.bend, lx / f.len) * f.len;
  return out;
}
/** Approximate signed distance (mm, negative inside) from a body-frame point to one ellipsoid (first-order, exact on the surface). */
export function sdPart(p: Part, len: number, lx: number, ly: number, lz: number): number {
  const sx = p.a * len, sy = p.b * len, sz = p.c * len, qx = (lx - p.cx * len) / sx, qy = (ly - p.cy * len) / sy, qz = lz / sz;
  const k0 = Math.hypot(qx, qy, qz), k1 = Math.hypot(qx / sx, qy / sy, qz / sz);
  if (k1 < 1e-12) return -Math.min(sx, sy, sz);
  return k0 * (k0 - 1) / k1;
}
export const sdBody = (parts: Part[], len: number, lx: number, ly: number, lz: number): number => { let d = 1e9; for (const p of parts) d = Math.min(d, sdPart(p, len, lx, ly, lz)); return d; };
/** Radius of a sphere about the pose point that holds the whole body. */
export const boundOf = (parts: Part[], len: number): number => { let r = 0; for (const p of parts) r = Math.max(r, Math.hypot(Math.abs(p.cx) + p.a, Math.abs(p.cy) + p.b, p.c)); return r * len; };

export interface BodyPoint { l: V3; skin: number; /** true for a point of a fin (dorsal, anal, tail): its tips may brush hardscape, the body may not */ fin: boolean }
const cache = new Map<string, BodyPoint[]>();
/** Points through the whole volume (every part, each at depth layers across its width), on a grid of `step` mm; each with its depth under the skin. The measurement's truth set. */
export function volumePoints(kind: string | undefined, len: number, step: number, coarse = false): BodyPoint[] {
  const key = `${kind}|${len}|${step}|${coarse}`, hit = cache.get(key); if (hit) return hit;
  const parts = shapeOf(kind), out: BodyPoint[] = [];
  for (const p of parts) {
    const sx = p.a * len, sy = p.b * len, sz = p.c * len, nx = Math.max(1, Math.ceil(sx / step)), ny = Math.max(1, Math.ceil(sy / step));
    const zs = sz < 2.5 ? [0] : coarse ? [0] : [0, 0.6 * sz, -0.6 * sz, 0.92 * sz, -0.92 * sz];
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) for (const z of zs) {
      const l: V3 = [p.cx * len + (i / nx) * sx, p.cy * len + (j / ny) * sy, z];
      const d = sdBody(parts, len, l[0], l[1], l[2]);
      if (d <= 0.01) out.push({ l, skin: skinDepth(parts, len, l[0], l[1], l[2]), fin: parts.indexOf(p) > 0 && sdPart(parts[0], len, l[0], l[1], l[2]) > 0 });
    }
  }
  cache.set(key, out); return out;
}
/** A sparse set of points on the hull (perimeter of each part in its plane, the extremes of its width, the body centre), each with a sample margin, for the sim's look-ahead and pushout. */
export function hullPoints(kind: string | undefined, len: number): V3[] {
  const key = `hull|${kind}|${len}`, hit = cache.get(key); if (hit) return hit.map(b => b.l);
  const parts = shapeOf(kind), out: V3[] = [];
  for (const p of parts) {
    const sx = p.a * len, sy = p.b * len, sz = p.c * len, n = p === parts[0] ? 10 : 6;
    for (let k = 0; k < n; k++) { const t = (k / n) * 2 * Math.PI; out.push([p.cx * len + Math.cos(t) * sx, p.cy * len + Math.sin(t) * sy, 0]); }
    if (sz > 2.5) for (const sg of [-1, 1]) { out.push([p.cx * len, p.cy * len, sg * sz]); out.push([p.cx * len + 0.5 * sx, p.cy * len, sg * 0.87 * sz], [p.cx * len - 0.5 * sx, p.cy * len, sg * 0.87 * sz]); }
    out.push([p.cx * len, p.cy * len, 0]);
  }
  const st = Math.max(10, Math.min(22, len * 0.16)), near2 = (0.5 * st) ** 2;
  for (const bp of volumePoints(kind, len, st, true)) { let dup = false; for (const q of out) { const dx = q[0] - bp.l[0], dy = q[1] - bp.l[1], dz = q[2] - bp.l[2]; if (dx * dx + dy * dy + dz * dz < near2) { dup = true; break; } } if (!dup) out.push(bp.l); } // the inside too (a rock that pokes into a fin plane between two rim points is still in the fish), skipping what the rim already covers
  cache.set(key, out.map(l => ({ l, skin: 0, fin: false }))); return out;
}

/** Closest approach of a straight segment (a limb of wood, radius r0..r1) to the body: the segment is taken into the body frame and each ellipsoid grown by the limb radius. Returns the
 *  signed distance (mm, negative = the limb is inside the body) of the worst part, and the world direction to move the body to clear it. Thin branches slip between hull points; this does not. */
const _a: V3 = [0, 0, 0], _b: V3 = [0, 0, 0], _o: V3 = [0, 0, 0];
export function capVsBody(parts: Part[], f: Xf, a: V3, b: V3, r0: number, r1: number, dirOut: V3): number {
  const len = f.len; toLocalXf(f, a[0], a[1], a[2], _a); toLocalXf(f, b[0], b[1], b[2], _b);
  const dx = _b[0] - _a[0], dy = _b[1] - _a[1], dz = _b[2] - _a[2];
  let best = 1e9, bx = 0, by = 0, bz = 0, bi = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], rm = Math.max(r0, r1), sx = p.a * len + rm, sy = p.b * len + rm, sz = p.c * len + rm, cx = p.cx * len, cy = p.cy * len;
    // closest point of the segment to the centre in the stretched space (a point-segment distance in a linear image of the frame)
    const ux = dx / sx, uy = dy / sy, uz = dz / sz, vx = (cx - _a[0]) / sx, vy = (cy - _a[1]) / sy, vz = -_a[2] / sz, uu = ux * ux + uy * uy + uz * uz;
    const t = uu > 1e-12 ? Math.max(0, Math.min(1, (ux * vx + uy * vy + uz * vz) / uu)) : 0;
    const px = _a[0] + dx * t, py = _a[1] + dy * t, pz = _a[2] + dz * t;
    const rt = r0 + (r1 - r0) * t, qx = (px - cx) / (p.a * len + rt), qy = (py - cy) / (p.b * len + rt), qz = pz / (p.c * len + rt);
    const k0 = Math.hypot(qx, qy, qz), k1 = Math.hypot(qx / (p.a * len + rt), qy / (p.b * len + rt), qz / (p.c * len + rt));
    const d = k1 < 1e-12 ? -Math.min(sx, sy, sz) : k0 * (k0 - 1) / k1;
    if (d < best) { best = d; bi = i; bx = qx / (p.a * len + rt); by = qy / (p.b * len + rt); bz = qz / (p.c * len + rt); }
  }
  // the direction the body should move: away from the limb = along the ellipsoid gradient at the closest point, which points from the body toward the limb; the body is pushed the other way
  const gl = Math.hypot(bx, by, bz) || 1, m = f.m, gx = bx / gl, gy = by / gl, gz = bz / gl; void bi;
  dirOut[0] = -(m[0] * gx + m[3] * gy + m[6] * gz); dirOut[1] = -(m[1] * gx + m[4] * gy + m[7] * gz); dirOut[2] = -(m[2] * gx + m[5] * gy + m[8] * gz);
  void _o;
  return best;
}

/** What the guard reads of the world: the affordance map's exact hard distance and normal, its solids (for the limbs) and the tank's own planes. */
export interface GuardMap { hardDist(x: number, y: number, z: number): number; hardNormal(x: number, y: number, z: number): V3; solids: Solid[]; env: { floorAt(x: number, z: number): number; floorSkin?(x: number, z: number): number; max: number[]; min: number[]; waterTop: number } }
export interface Guard {
  /** The worst clearance (mm; negative = inside) of the body, its fins included, at a presented pose, to hardscape, glass, the water line (and the sand when `floor`), and the world direction to move the body to clear it (written to `out`). */
  probe(kind: string | undefined, len: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, bend: number, floor: boolean, out: V3, rest?: boolean, key?: number, thr?: number, tol?: number): number;
}
/** The A/B switch of the measurement: off = the old sim (centre, snout and tail points only). */
export const GUARD: { on: boolean; nomemo?: boolean } = { on: true };
export function makeGuard(map: GuardMap): Guard {
  const memo = new Map<number, { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; bend: number; w: number; d: V3; floor: boolean; rest: boolean; kind: string | undefined; len: number }>();
  const xf = makeXf(0, 0, 0, 0, 0, 0, 0, 1), wo: V3 = [0, 0, 0], dd: V3 = [0, 0, 0], caps = map.solids.filter(s => s.t === 'cap') as Extract<Solid, { t: 'cap' }>[], env = map.env;
  return {
    probe(kind, len, x, y, z, yaw, pitch, roll, bend, floor, out, rest = false, key = -1, thr = 14, tol = 0) {
      if (!GUARD.on) { out[0] = 0; out[1] = 1; out[2] = 0; return 1e9; }

      // a keyed caller (one fish, one slot) that is still far from everything it was last measured against need not measure again: the clearance can only have shrunk by how far every
      // point of the body moved since (its shift plus the angle it turned through at the body's reach), so the old answer minus that is a lower bound, good while it stays over `thr` mm (or the body has hardly moved: under `tol` mm)
      const ce = key >= 0 && !GUARD.nomemo ? memo.get(key) : undefined;
      if (ce && ce.floor === floor && ce.rest === rest && ce.kind === kind && ce.len === len) {
        const R1 = boundOf(shapeOf(kind), len), mv = Math.hypot(x - ce.x, y - ce.y, z - ce.z) + R1 * (Math.abs(yaw - ce.yaw) + Math.abs(pitch - ce.pitch) + Math.abs(roll - ce.roll) + Math.abs(bend - ce.bend) * 8) * D2R, wb = ce.w - mv;
        if (wb > thr || (tol > 0 && mv < tol && wb > 0)) { out[0] = ce.d[0]; out[1] = ce.d[1]; out[2] = ce.d[2]; return wb; }
      }
      makeXf(x, y, z, yaw, pitch, roll, bend, len, xf);
      const parts = shapeOf(kind), pts = hullPoints(kind, len), R0 = boundOf(parts, len);
      // a fish lying on what it rests on: the fins below its belly line (the anal fin) are folded against it, not counted
      const yMin = rest ? -(parts[0].cy + parts[0].b) * len - 0.5 : -1e9;
      let worst = 1e9, wx = 0, wy = 0, wz = 0, plane = -1;
      for (const l of pts) {
        if (l[1] < yMin) continue;
        toWorldXf(xf, l[0], l[1], l[2], wo);
        const px = wo[0], py = wo[1], pz = wo[2];
        const h = map.hardDist(px, py, pz);
        if (h < worst) { worst = h; wx = px; wy = py; wz = pz; plane = -1; }
        // the tank's planes: glass left / right / back / front, the water line, the sand (not for a fish that lives on it)
        let d = px; if (d < worst) { worst = d; plane = 0; }
        d = env.max[0] - px; if (d < worst) { worst = d; plane = 1; }
        d = pz - env.min[2]; if (d < worst) { worst = d; plane = 2; }
        d = -pz; if (d < worst) { worst = d; plane = 3; }
        d = env.waterTop - py; if (d < worst) { worst = d; plane = 4; }
        if (floor) { d = py - (env.floorSkin ?? env.floorAt)(px, pz); if (d < worst) { worst = d; plane = 5; } }
      }
      if (plane >= 0) { out[0] = plane === 0 ? 1 : plane === 1 ? -1 : 0; out[1] = plane === 4 ? -1 : plane === 5 ? 1 : 0; out[2] = plane === 2 ? 1 : plane === 3 ? -1 : 0; }
      else if (worst < 1e8) { const n = map.hardNormal(wx, wy, wz); out[0] = n[0]; out[1] = n[1]; out[2] = n[2]; }
      else { out[0] = 0; out[1] = 1; out[2] = 0; }
      const R = R0;
      for (const s of caps) {
        const b = s.bound; if (Math.hypot(x - b[0], y - b[1], z - b[2]) - b[3] > R) continue;
        const d = capVsBody(parts, xf, s.a, s.b, s.r0, s.r1, dd);
        if (d < worst) { worst = d; out[0] = dd[0]; out[1] = dd[1]; out[2] = dd[2]; }
      }
      const l = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l;
      if (key >= 0) { const e = memo.get(key); if (e) { e.x = x; e.y = y; e.z = z; e.yaw = yaw; e.pitch = pitch; e.roll = roll; e.bend = bend; e.w = worst; e.d[0] = out[0]; e.d[1] = out[1]; e.d[2] = out[2]; e.floor = floor; e.rest = rest; e.kind = kind; e.len = len; } else memo.set(key, { x, y, z, yaw, pitch, roll, bend, w: worst, d: [out[0], out[1], out[2]], floor, rest, kind, len }); }
      return worst;
    },
  };
}

/** The heading (degrees) among `n` evenly spread ones about the current that leaves the most room, and that room (mm): a fish that settles where it does not fit turns to fit (an eel in a crevice, a cichlid at a cave mouth). */
export function bestYaw(g: Guard, kind: string | undefined, len: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, bend: number, floor: boolean, n = 12, rest = false): { yaw: number; w: number } {
  const o: V3 = [0, 0, 0]; let by = yaw, bw = -1e9;
  for (let k = 0; k < n; k++) { const yy = yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (360 / n), w = g.probe(kind, len, x, y, z, yy, pitch, roll, bend, floor, o, rest); if (w > bw + 0.5 || (k === 0 && w > bw)) { bw = w; by = yy; } }
  return { yaw: by, w: bw };
}

/** How far inside the fish a body-frame point is, as the distance it would have to move to leave the body sideways: (1 - normalised radius) x the thinnest semi-axis of the part holding it (a flat fin is about a millimetre: a branch across it is a branch radius deep, not the fin's whole height). */
export function skinDepth(parts: Part[], len: number, lx: number, ly: number, lz: number): number {
  let best = 0;
  for (const p of parts) {
    const sx = p.a * len, sy = p.b * len, sz = p.c * len, k0 = Math.hypot((lx - p.cx * len) / sx, (ly - p.cy * len) / sy, lz / sz);
    if (k0 < 1) best = Math.max(best, (1 - k0) * Math.min(sx, sy, sz));
  }
  return best;
}
