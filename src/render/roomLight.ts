// Room realism (plan RR, prompts/plan-RR-room-realism.md): the room outside the water.
// RR2 (fx roomcontact): contact shadows in the room, all in ONE mesh (one draw call): the stand on the floor, the stand
// and tank against a close wall, the seam where the tank sits on the stand, and the wall meeting the floor. Each is a
// soft rectangle (an inner core at full strength, two feather rings out to zero) in vertex alpha: no texture, no shader.
// Built when the scene is built from the stand's real bounding box, so product stands, frames and tables all fit.
// RR1 (fx roomlight) has no geometry: it is the room's light level and the tank's spill (lighting.ts setLightUniforms).
import * as THREE from 'three';

/** Strengths (0..1 darkening at the core) and feathers (mm), tuned on photo-60t beside Nathan's photo. */
export const RR_CONTACT = {
  floor: 0.6, floorFeather: 90,      // the stand on the floor
  wall: 0.42, wallReach: 160,        // the stand / tank against the wall, fading out by about this gap (mm)
  seam: 0.55, seamFeather: 22,       // the tank on the stand top
  corner: 0.22, cornerW: 110,        // the wall meeting the floor (a long soft strip on the floor)
};

/** Half the room's width along the wall (build.ts ROOM_HALF): the end walls stand here. */
const ROOM_HALF = 2500;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Collects soft rectangles into one geometry. */
class SoftRects {
  pos: number[] = []; col: number[] = []; idx: number[] = [];
  /**
   * A soft rectangle centred on c, spanning +-a along u and +-b along v (unit vectors), feathered by f past the edge.
   * `vk` (optional) scales the strength by the position along v, -1..1 (a shadow darker at its foot).
   */
  add(c: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, a: number, b: number, f: number, A: number, vk?: (t: number) => number) {
    if (A <= 0.005 || a <= 0 || b <= 0) return;
    const fu = f, fv = f;
    const su = [-a - fu, -a - 0.4 * fu, -a, a, a + 0.4 * fu, a + fu], sv = [-b - fv, -b - 0.4 * fv, -b, b, b + 0.4 * fv, b + fv];
    const w = [0, 0.4, 1, 1, 0.4, 0], n0 = this.pos.length / 3, p = new THREE.Vector3();
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      p.copy(c).addScaledVector(u, su[i]).addScaledVector(v, sv[j]);
      this.pos.push(p.x, p.y, p.z);
      this.col.push(0, 0, 0, A * w[i] * w[j] * (vk ? vk(Math.max(-1, Math.min(1, sv[j] / b))) : 1));
    }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const q = n0 + j * 6 + i;
      this.idx.push(q, q + 1, q + 7, q, q + 7, q + 6);
    }
  }
  /**
   * SH1: a soft polygon (a ring of world xz points, convex or nearly so): full strength A inside the ring shrunk by `inset`,
   * feathering to zero f past the shrunk edge (same profile as `add`), each vertex moved straight out from the centroid.
   */
  addRing(y: number, ring: [number, number][], inset: number, f: number, A: number) {
    const n = ring.length;
    if (A <= 0.005 || n < 3) return;
    let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x / n; cz += z / n; }
    const base = this.pos.length / 3, off = [-inset, 0.4 * f - inset, f - inset], w = [1, 0.4, 0];
    this.pos.push(cx, y, cz); this.col.push(0, 0, 0, A);
    for (let k = 0; k < 3; k++) for (const [x, z] of ring) {
      const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1, o = Math.max(off[k], -l * 0.9);
      this.pos.push(x + dx / l * o, y, z + dz / l * o); this.col.push(0, 0, 0, A * w[k]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = base + 1 + i, b = base + 1 + j;
      this.idx.push(base, a, b);
      for (let k = 0; k < 3; k++) { const o = k * n; if (k < 2) this.idx.push(a + o, b + o, b + o + n, a + o, b + o + n, a + o + n); }
    }
  }
  mesh() {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.name = 'roomContact'; m.renderOrder = 1; m.userData.nolight = true; m.userData.room = true; // AR hides the room by userData.room
    return m;
  }
}

export interface RoomContactIn {
  /** The stand's bounding box (world), or null with no stand. */
  stand: THREE.Box3 | null;
  /** Tank footprint and height (outer glass): x 0..L, z -D..0, bottom y0, top y1 (the rim, or the hood's top). */
  L: number; D: number; y0: number; y1: number;
  floorY: number;
  /** The wall: which side and its plane (world: back = z, left / right = x), or null with no wall. A corner wall gets no wall shadow. */
  wall: { side: 'back' | 'left' | 'right' | 'corner'; back: number; left: number; right: number } | null;
  /** The floor is drawn. */
  floor: boolean;
  /** SH1: the real outlines in world xz when not a rectangle (a round table, a bowl, a hexagon...): the stand's footprint and the tank's. Absent or rectangular = the box path. */
  standRing?: [number, number][] | null; tankRing?: [number, number][] | null;
}

/** True when a ring is (to within a hair) its own axis-aligned bounding box. */
function isRect(r: [number, number][]) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, A = 0;
  r.forEach(([x, z], i) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); const [u, v] = r[(i + 1) % r.length]; A += x * v - u * z; });
  const box = (x1 - x0) * (z1 - z0);
  return box > 0 && Math.abs(Math.abs(A) / 2 - box) < box * 0.003;
}

/** One mesh with every room contact shadow, or null when there is nothing to shade. */
export function roomContact(r: RoomContactIn): THREE.Mesh | null {
  const K = RR_CONTACT, s = new SoftRects(), up = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
  const st = r.stand && !r.stand.isEmpty() ? r.stand : null;
  // the stand on the floor: its footprint, a little inside the edge so the shadow peeks out softly all round
  if (st && r.floor) {
    const cx = (st.min.x + st.max.x) / 2, cz = (st.min.z + st.max.z) / 2, a = (st.max.x - st.min.x) / 2, b = (st.max.z - st.min.z) / 2;
    if (r.standRing && !isRect(r.standRing)) s.addRing(r.floorY + 0.6, r.standRing, 10, K.floorFeather, K.floor);
    else s.add(V(cx, r.floorY + 0.6, cz), X, Z, a - 10, b - 10, K.floorFeather, K.floor);
  }
  // the tank on the stand top: a dark seam round its base (shows on the overhang and reads as weight)
  if (st && Math.abs(st.max.y - r.y0) < 40 && r.tankRing && !isRect(r.tankRing)) s.addRing(st.max.y + 0.4, r.tankRing, 4, K.seamFeather, K.seam);
  else if (st && Math.abs(st.max.y - r.y0) < 40) s.add(V(r.L / 2, st.max.y + 0.4, -r.D / 2), X, Z, r.L / 2 - 4, r.D / 2 - 4, K.seamFeather, K.seam);
  if (r.wall && r.wall.side !== 'corner') {
    // what stands against the wall: the stand and the tank, floor to top
    const x0 = Math.min(0, st?.min.x ?? 0), x1 = Math.max(r.L, st?.max.x ?? r.L), z0 = Math.min(-r.D, st?.min.z ?? -r.D), z1 = Math.max(0, st?.max.z ?? 0);
    const bot = st ? st.min.y : r.y0, top = r.y1, h = (top - bot) / 2, my = (bot + top) / 2;
    const w = r.wall, foot = (t: number) => 1 - 0.35 * (t + 1) / 2; // a little darker at the foot
    if (w.side === 'back') {
      const gap = Math.max(1, (z0 - w.back)), k = K.wall * Math.exp(-gap / K.wallReach);
      s.add(V((x0 + x1) / 2, my, w.back + 0.6), X, up, (x1 - x0) / 2 - 15, h - 15, 40 + gap * 0.8, k, foot);
      if (r.floor) s.add(V(r.L / 2, r.floorY + 0.7, w.back), X, Z, ROOM_HALF, 1, K.cornerW, K.corner); // the half behind the wall is hidden by it
    } else {
      const sx = w.side === 'right' ? 1 : -1, wx = w.side === 'right' ? w.right : w.left, edge = w.side === 'right' ? x1 : x0;
      const gap = Math.max(1, Math.abs(wx - edge)), k = K.wall * Math.exp(-gap / K.wallReach);
      s.add(V(wx - sx * 0.6, my, (z0 + z1) / 2), Z, up, (z1 - z0) / 2 - 15, h - 15, 40 + gap * 0.8, k, foot);
      if (r.floor) s.add(V(wx, r.floorY + 0.7, -r.D / 2), Z, X, ROOM_HALF, 1, K.cornerW, K.corner);
    }
  }
  return s.mesh();
}
