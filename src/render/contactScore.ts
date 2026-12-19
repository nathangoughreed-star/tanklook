// VH (R273): contact-footprint scoring of rocks, wood and caves. DIAGNOSTIC only: it reads a built tank and reports where each piece's
// underside actually meets the ground or another piece; nothing here moves anything. Run it off the frame loop (on demand / after generation).
// For every solid piece it takes the underside vertices (lowest quarter by height), finds the support under each one (the drawn sand surface
// or a ray onto another piece) and records:
//   contact  = share of the underside footprint (0.5 in cells in plan) that touches (gap under 0.25 in; buried below the ground counts)
//   hull     = plan area of the convex hull of the touching points, as a share of the plan hull of the whole underside ("support spread")
//   minor    = narrowest span of the touching points (in), 0 when they are on a line or a point
//   comIn    = whether the piece's plan centre of mass (vertex centroid) lies inside the contact hull (information only; no solver uses it)
//   near     = plan centroid of the points that are close but not touching (0.25 to 1 in), where a gap opens
// An arch or a bridge scores low and that is allowed: the score is a measurement, not a rule (Nathan 2026-12-02).
import * as THREE from 'three';
import type { Item, TankSetup } from '../scene/types';

const IN = 25.4, TOUCH = 6.4, NEAR = 25.4, CELL = 12.7;

export interface PieceScore {
  id: number; kind: string; variant: string; lift: number; size: number;
  under: number; touching: number; contact: number; hull: number; hullIn2: number; minor: number; comIn: boolean;
  onGround: number; onPieces: number;               // share of touching points that rest on the ground / on other pieces
  touchAt: [number, number, number] | null;         // plan centroid of touching points (x, y, z mm)
  nearAt: [number, number, number] | null;
  gapMin: number; gapMedian: number;                // mm, over the underside points (negative = buried)
}
export interface ScoreOpts { kinds?: string[]; maxPts?: number }

/** Convex hull of plan points (monotone chain); returns the hull in order. */
function hull2(p: [number, number][]): [number, number][] {
  const a = p.slice().sort((u, v) => u[0] - v[0] || u[1] - v[1]); if (a.length < 3) return a;
  const cr = (o: number[], q: number[], r: number[]) => (q[0] - o[0]) * (r[1] - o[1]) - (q[1] - o[1]) * (r[0] - o[0]);
  const lo: [number, number][] = [], up: [number, number][] = [];
  for (const q of a) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of a.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const area = (h: [number, number][]) => { let s = 0; for (let i = 0; i < h.length; i++) { const [x0, y0] = h[i], [x1, y1] = h[(i + 1) % h.length]; s += x0 * y1 - x1 * y0; } return Math.abs(s) / 2; };
const inside = (h: [number, number][], x: number, y: number) => { if (h.length < 3) return false; let pos = 0, neg = 0; for (let i = 0; i < h.length; i++) { const [x0, y0] = h[i], [x1, y1] = h[(i + 1) % h.length], c = (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0); if (c > 0) pos++; else if (c < 0) neg++; } return !(pos && neg); };
/** Narrowest width of a hull (min over its edges of the farthest point's distance from that edge line). */
function minorSpan(h: [number, number][]): number {
  if (h.length < 3) return 0; let best = Infinity;
  for (let i = 0; i < h.length; i++) {
    const [x0, y0] = h[i], [x1, y1] = h[(i + 1) % h.length], L = Math.hypot(x1 - x0, y1 - y0) || 1; let far = 0;
    for (const [x, y] of h) far = Math.max(far, Math.abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / L);
    best = Math.min(best, far);
  }
  return best;
}

/** Score every solid piece of a built tank. `vp` is the viewer's current build (scene, itemMeshes, S). */
export function scoreContacts(vp: { S: TankSetup; scene: THREE.Object3D; itemMeshes: THREE.Mesh[] }, o: ScoreOpts = {}): PieceScore[] {
  const kinds = new Set(o.kinds ?? ['stone', 'wood', 'cave']), maxPts = o.maxPts ?? 400;
  const byId = new Map<number, Item>(vp.S.items.map(i => [i.id, i]));
  const surf = vp.scene.userData.groundSurfY as ((x: number, d: number) => number) | undefined;
  if (!surf) return [];
  const items = vp.itemMeshes.filter(m => { const k = byId.get(m.userData.item)?.kind; return !!k && k !== 'plant' && k !== 'artificial' && (k !== 'coral' || kinds.has('coral')); });
  vp.scene.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3(), out: PieceScore[] = [];
  for (const m of items) {
    const it = byId.get(m.userData.item)!; if (!kinds.has(it.kind)) continue;
    const p = m.geometry.attributes.position, ws: [number, number, number][] = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); ws.push([v.x, v.y, v.z]); }
    ws.sort((a, b) => a[1] - b[1]);
    const h = ws[ws.length - 1][1] - ws[0][1], lowCut = ws[0][1] + Math.max(15, 0.25 * h);
    let low = ws.filter(q => q[1] <= lowCut); const step = Math.max(1, Math.floor(low.length / maxPts)); low = low.filter((_, i) => i % step === 0);
    const others = items.filter(q => q !== m);
    const gaps: number[] = [], touch: { x: number; z: number; y: number; rock: boolean }[] = [], near: { x: number; z: number; y: number }[] = [], cells = new Set<string>(), tcells = new Set<string>();
    for (const [x, y, z] of low) {
      const gg = y - surf(x, -z);
      rc.set(new THREE.Vector3(x, y + 0.5, z), down); const hit = rc.intersectObjects(others, false)[0], gr = hit ? y - hit.point.y : Infinity;
      const gap = Math.min(gg, gr), key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
      gaps.push(gap); cells.add(key);
      if (gap < TOUCH) { touch.push({ x, z, y, rock: gr < gg }); tcells.add(key); } else if (gap < NEAR) near.push({ x, z, y });
    }
    gaps.sort((a, b) => a - b);
    const all = hull2(low.map(q => [q[0], q[2]] as [number, number])), th = hull2(touch.map(q => [q.x, q.z] as [number, number]));
    const cx = ws.reduce((s, q) => s + q[0], 0) / ws.length, cz = ws.reduce((s, q) => s + q[2], 0) / ws.length;
    const avg = (a: { x: number; y: number; z: number }[]): [number, number, number] | null => a.length ? [a.reduce((s, q) => s + q.x, 0) / a.length, a.reduce((s, q) => s + q.y, 0) / a.length, a.reduce((s, q) => s + q.z, 0) / a.length] : null;
    out.push({
      id: it.id, kind: it.kind, variant: it.variant, lift: it.lift, size: it.size, under: cells.size, touching: tcells.size, contact: cells.size ? tcells.size / cells.size : 0,
      hull: area(all) > 1 ? area(th) / area(all) : 0, hullIn2: area(th) / (IN * IN), minor: minorSpan(th) / IN, comIn: inside(th, cx, cz),
      onGround: touch.length ? touch.filter(q => !q.rock).length / touch.length : 0, onPieces: touch.length ? touch.filter(q => q.rock).length / touch.length : 0,
      touchAt: avg(touch), nearAt: avg(near), gapMin: gaps[0] ?? 0, gapMedian: gaps[Math.floor(gaps.length / 2)] ?? 0,
    });
  }
  return out;
}

/** Debug overlay: a point cloud over each piece's underside, green = touching, yellow = within 1 in, red = further. Pass null to clear. */
export function showContactOverlay(vp: { scene: THREE.Object3D; itemMeshes: THREE.Mesh[]; S: TankSetup }, on: boolean) {
  const old = vp.scene.getObjectByName('contactOverlay'); if (old) { old.removeFromParent(); (old as THREE.Points).geometry?.dispose(); }
  if (!on) return;
  const surf = vp.scene.userData.groundSurfY as (x: number, d: number) => number, byId = new Map(vp.S.items.map(i => [i.id, i]));
  const items = vp.itemMeshes.filter(m => { const k = byId.get(m.userData.item)?.kind; return k === 'stone' || k === 'wood' || k === 'cave'; });
  const pos: number[] = [], col: number[] = [], v = new THREE.Vector3(), rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  for (const m of items) {
    const p = m.geometry.attributes.position, ws: number[][] = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); ws.push([v.x, v.y, v.z]); }
    const lo = Math.min(...ws.map(q => q[1])), hi = Math.max(...ws.map(q => q[1])), cut = lo + Math.max(15, 0.25 * (hi - lo));
    const low = ws.filter(q => q[1] <= cut), step = Math.max(1, Math.floor(low.length / 250)), others = items.filter(q => q !== m);
    low.forEach(([x, y, z], i) => {
      if (i % step) return;
      rc.set(new THREE.Vector3(x, y + 0.5, z), down); const hit = rc.intersectObjects(others, false)[0], gap = Math.min(y - surf(x, -z), hit ? y - hit.point.y : Infinity);
      pos.push(x, y, z); const c = gap < TOUCH ? [0.1, 1, 0.2] : gap < NEAR ? [1, 0.9, 0.1] : [1, 0.1, 0.1]; col.push(...c);
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 5, vertexColors: true, depthTest: false, sizeAttenuation: true })); pts.name = 'contactOverlay'; pts.renderOrder = 999;
  vp.scene.add(pts);
}
