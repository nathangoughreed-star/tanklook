// Driftwood as ONE eroded solid (lane HS, R213; Nathan 2026-11-28 with photos of spider / redmoor / Malaysian wood:
// "I think we can do better on the wood"). The thick limbs of a generated skeleton (scene/hardgen.ts woodLimbs) become a
// signed distance field: capsules along each limb, blended with a smooth minimum so forks melt into each other instead
// of tubes poking through tubes; then eroded: channels that spiral along each limb, lumps, holes dug through the thick
// parts, torn ends. Meshed with surface nets (one vertex per cell the surface crosses, a quad per crossing edge),
// vertices pulled onto the surface and lit by the field's gradient. Colour from how deep a point was eroded and how
// enclosed it sits (crevices and forks dark). Limbs, or the parts of them, thinner than the grid can hold stay tubes
// (render/items.ts limbGeo): the caller gets those back.
import * as THREE from 'three';
import type { Limb } from '../scene/hardgen';

export interface WoodSdfLook {
  flute: number;   // channel depth, fraction of the radius
  gnarl: number;   // lumpiness, fraction of the radius
  holes: number;   // 0 none .. 1 many holes through the thick parts
  seed: number;
  base: THREE.Color; light: THREE.Color; deep: THREE.Color;
  s0: number;      // grain coordinate offset (gritOffset)
  coarse?: number; // grid step multiplier (default 1): placement queries mesh the same solid on a coarser grid
  ridgeK?: number; // how much of the surface is pale worn ridge (1 default; mopani keeps big two-tone zones, less speckle)
}
type V = [number, number, number];
interface Seg { a: V; b: V; ra: number; rb: number; limb: number; s: number; len: number; n: V; bn: V; n1: V; bn1: V; tw: number; nF: number; ph: number; ph2: number; end: number }
interface Hit { d: number; groove: number; s: number; ang: number; r: number; limb: number; gs: number; gc: number; gn: number; gr: number }

// ---------- small vector and noise helpers (no allocation in the inner loop) ----------
function hash3(x: number, y: number, z: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
/** Value noise 0..1, smooth. */
export function noise3(x: number, y: number, z: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(hash3(xi, yi, zi, s), hash3(xi + 1, yi, zi, s), u), l(hash3(xi, yi + 1, zi, s), hash3(xi + 1, yi + 1, zi, s), u), v),
    l(l(hash3(xi, yi, zi + 1, s), hash3(xi + 1, yi, zi + 1, s), u), l(hash3(xi, yi + 1, zi + 1, s), hash3(xi + 1, yi + 1, zi + 1, s), u), v), w);
}

/**
 * Builds the solid from the limbs whose radius the grid can hold. `radAt(L, t)` = the limb's radius (same as the tubes).
 * Returns the mesh (position, normal, color, aGrit; indexed) and the thin remainders to draw as tubes.
 */
export function woodSolid(limbs: Limb[], radAt: (L: Limb, t: number) => number, look: WoodSdfLook): { geo: THREE.BufferGeometry | null; rest: Limb[]; ms: number; field?: (x: number, y: number, z: number) => number; box?: [V, V] } {
  const t0 = performance.now();
  // grid step: about 1/200 of the piece, never finer than 0.7 mm or coarser than 2.4 mm
  let lo: V = [1e9, 1e9, 1e9], hi: V = [-1e9, -1e9, -1e9];
  for (const L of limbs) for (const p of L.pts) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
  const ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  let h = Math.min(2.4, Math.max(0.7, ext / 200)) * (look.coarse ?? 1);
  const RMIN = 1.5 * h;
  const segs: Seg[] = [], rest: Limb[] = [];
  const r = (i: number) => hash3(i, 7, 3, look.seed);
  limbs.forEach((L, li) => {
    if (L.lattice || radAt(L, 0) < RMIN * 1.6) { rest.push(L); return; }
    const curve = new THREE.CatmullRomCurve3(L.pts.map(p => new THREE.Vector3(...p))), len = curve.getLength();
    const N = Math.max(6, Math.min(120, Math.round(len / Math.max(2, radAt(L, 0) * 0.45))));
    const fr = curve.computeFrenetFrames(N, false);
    // where the limb gets too thin for the grid: the rest of it is a tube
    let tc = 1;
    for (let i = 0; i <= N; i++) if (radAt(L, i / N) < RMIN) { tc = Math.max(0.05, (i - 1) / N); break; }
    const nF = Math.max(3, Math.min(13, Math.round(6.283 * radAt(L, 0) / 17 + r(li) * 2))),  // channel width about constant (~17 mm), so a big trunk gets many fine channels, not a few huge terraces
       tw = (r(li + 50) < 0.5 ? -1 : 1) * (0.25 + r(li + 90) * 0.5) / Math.max(4, L.r0 * 3), ph = r(li + 130) * 6.28, ph2 = r(li + 170) * 6.28;
    const iEnd = Math.ceil(tc * N);
    for (let i = 0; i < iEnd; i++) {
      const ta = i / N, tb = Math.min(tc, (i + 1) / N), pa = curve.getPointAt(ta), pb = curve.getPointAt(tb);
      segs.push({ a: [pa.x, pa.y, pa.z], b: [pb.x, pb.y, pb.z], ra: radAt(L, ta), rb: radAt(L, tb), limb: li, s: ta * len, len: (tb - ta) * len,
        n: [fr.normals[i].x, fr.normals[i].y, fr.normals[i].z], bn: [fr.binormals[i].x, fr.binormals[i].y, fr.binormals[i].z], n1: [fr.normals[i + 1].x, fr.normals[i + 1].y, fr.normals[i + 1].z], bn1: [fr.binormals[i + 1].x, fr.binormals[i + 1].y, fr.binormals[i + 1].z], tw, nF, ph, ph2,
        end: tc >= 1 && i === iEnd - 1 ? 1 : 0 });
    }
    if (tc < 1) { // the thin rest, overlapping a little back into the solid
      const t1 = Math.max(0, tc - 0.04), pts: [number, number, number][] = [];
      for (let k = 0; k <= 6; k++) { const q = curve.getPointAt(Math.min(1, t1 + (1 - t1) * k / 6)); pts.push([q.x, q.y, q.z]); }
      rest.push({ pts, r0: radAt(L, t1), r1: L.r1, tone: L.tone, blunt: L.blunt });
    }
  });
  if (!segs.length) return { geo: null, rest, ms: performance.now() - t0 };
  // each limb that ends thick: its end point, direction and frame (for the torn cut)
  const ends: ({ p: V; t: V; n: V; bn: V; r: number; ph: number; ph2: number } | undefined)[] = [];
  for (const s of segs) if (s.end) { const tx = s.b[0] - s.a[0], ty = s.b[1] - s.a[1], tz = s.b[2] - s.a[2], tl = Math.hypot(tx, ty, tz) || 1; ends[s.limb] = { p: s.b, t: [tx / tl, ty / tl, tz / tl], n: s.n1, bn: s.bn1, r: s.rb, ph: s.ph, ph2: s.ph2 }; }

  // bounds of the solid part, and a hash grid of segments (cell CS) so each sample only looks at its neighbours
  lo = [1e9, 1e9, 1e9]; hi = [-1e9, -1e9, -1e9];
  let rmax = 0;
  for (const s of segs) { const m = Math.max(s.ra, s.rb); rmax = Math.max(rmax, m); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], s.a[a] - m, s.b[a] - m); hi[a] = Math.max(hi[a], s.a[a] + m, s.b[a] + m); } }
  const pad = 3 * h + rmax * 0.3;
  for (let a = 0; a < 3; a++) { lo[a] -= pad; hi[a] += pad; }
  // cap the grid at ~3.5 M samples
  while (((hi[0] - lo[0]) / h) * ((hi[1] - lo[1]) / h) * ((hi[2] - lo[2]) / h) > 3.5e6) h *= 1.1;
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const CS = Math.max(8, rmax * 1.2), cx = Math.ceil((hi[0] - lo[0]) / CS) + 1, cy = Math.ceil((hi[1] - lo[1]) / CS) + 1, cz = Math.ceil((hi[2] - lo[2]) / CS) + 1;
  const cells: number[][] = Array.from({ length: cx * cy * cz }, () => []);
  segs.forEach((s, si) => {
    const m = Math.max(s.ra, s.rb) * 2.2 + 3 * h;  // wide enough that a limb left out of a cell weighs < 1 % in the union
    const a0 = [0, 1, 2].map(a => Math.max(0, Math.floor((Math.min(s.a[a], s.b[a]) - m - lo[a]) / CS))), a1 = [0, 1, 2].map(a => Math.min([cx, cy, cz][a] - 1, Math.floor((Math.max(s.a[a], s.b[a]) + m - lo[a]) / CS)));
    for (let z = a0[2]; z <= a1[2]; z++) for (let y = a0[1]; y <= a1[1]; y++) for (let x = a0[0]; x <= a1[0]; x++) cells[(z * cy + y) * cx + x].push(si);
  });
  const FAR = 4 * h;
  // noise scales for the lumps and holes, fixed per piece from its thickest limbs
  const NS = Math.max(6, rmax * 0.9), HS = Math.max(6, rmax * 0.7);
  const hit: Hit = { d: 0, groove: 0, s: 0, ang: 0, r: 0, limb: 0, gs: 0, gc: 0, gn: 0, gr: 0 };
  const per = new Float64Array(limbs.length).fill(1e9), perSeg = new Int32Array(limbs.length), perT = new Float64Array(limbs.length);
  const touched: number[] = []; let nearEnd = false;
  /** The field at (x, y, z); fills `hit` (nearest limb's grain coordinates, groove depth 0..1). */
  function field(x: number, y: number, z: number, full: boolean): number {
    const ci = Math.floor((x - lo[0]) / CS), cj = Math.floor((y - lo[1]) / CS), ck = Math.floor((z - lo[2]) / CS);
    if (ci < 0 || cj < 0 || ck < 0 || ci >= cx || cj >= cy || ck >= cz) return FAR;
    const list = cells[(ck * cy + cj) * cx + ci];
    if (!list.length) return FAR;
    touched.length = 0;
    for (const si of list) {
      const s = segs[si], ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], ez = s.b[2] - s.a[2], px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2];
      const ll = ex * ex + ey * ey + ez * ez, t = ll > 0 ? Math.min(1, Math.max(0, (px * ex + py * ey + pz * ez) / ll)) : 0;
      const qx = px - ex * t, qy = py - ey * t, qz = pz - ez * t, d = Math.sqrt(qx * qx + qy * qy + qz * qz) - (s.ra + (s.rb - s.ra) * t);
      if (per[s.limb] > 1e8) touched.push(s.limb);
      if (d < per[s.limb]) { per[s.limb] = d; perSeg[s.limb] = si; perT[s.limb] = t; }
    }
    // Each limb's own distance first (erosion and torn end applied per limb), then an order-free smooth union over the
    // limbs (exponential soft minimum with a blend width that varies smoothly): the field is continuous, so the mesh has
    // no grid-aligned steps (an order-dependent union jumped at hash-cell borders)
    let bd = 1e9;
    for (const li of touched) bd = Math.min(bd, per[li]);
    let ws = 0, wr = 0;
    for (const li of touched) { const s = segs[perSeg[li]], t = perT[li], w = Math.exp(-(per[li] - bd) / 3); ws += w; wr += w * (s.ra + (s.rb - s.ra) * t); }
    const k = Math.max(0.6, Math.min(5, 0.1 * wr / ws));  // tighter blend: forks join without filling the gaps between limbs
    let sum = 0, gw = 0, gv = 0, hw = -1, as = 0, ac = 0, an = 0, ar = 0;
    for (const li of touched) {
      const s = segs[perSeg[li]], t = perT[li], rl = s.ra + (s.rb - s.ra) * t;
      let di = per[li];
      if (di - bd > 6 * k + rl * 0.5) continue;
      let groove = 0, ang = 0;
      const sl = s.s + t * s.len;
      if (full) {
        const px = x - (s.a[0] + (s.b[0] - s.a[0]) * t), py = y - (s.a[1] + (s.b[1] - s.a[1]) * t), pz = z - (s.a[2] + (s.b[2] - s.a[2]) * t);
        // the frame blended along the segment, so the channels run on without a step at each joint
        const u0 = 1 - t;
        ang = Math.atan2(px * (s.bn[0] * u0 + s.bn1[0] * t) + py * (s.bn[1] * u0 + s.bn1[1] * t) + pz * (s.bn[2] * u0 + s.bn1[2] * t), px * (s.n[0] * u0 + s.n1[0] * t) + py * (s.n[1] * u0 + s.n1[1] * t) + pz * (s.n[2] * u0 + s.n1[2] * t));
        const at = ang + s.tw * sl;
        const aw = at + (0.6 * Math.sin(sl * 0.025 + s.ph2) + 0.3 * Math.sin(sl * 0.06 + s.ph)) / s.nF, ch = Math.pow(0.5 + 0.5 * Math.cos(s.nF * aw + s.ph), 3 + 3 * (0.5 + 0.5 * Math.sin(sl * 0.02 + s.ph2)));  // one family of channels that wander along the limb (a second family crossed it into a brick pattern)
        const fl = look.flute * (0.6 + 0.4 * Math.sin(sl * 0.02 + s.ph2));
        const dep = rl * fl / (1 + rl / 12);  // shallower on fat limbs: a channel is a few mm deep, not a third of a 60 mm radius
        // channels come and go (HS2: regular grooves read as machined): their depth follows a slow noise, so they fade out, deepen, stop
        const cv = Math.min(1, Math.max(0, (noise3(x / 11, y / 11, z / 11, look.seed + 21) - 0.28) * 2.6));
        di += dep * ch * cv;
        // grain-aligned creases (HS2): thin cracks and ridges that run ALONG the limb (long in the limb's direction, short round it),
        // two scales, so the surface reads as worn fibres and splits and not as bumps. cos / sin keep it continuous round the limb.
        { const cx = Math.cos(ang) * rl, cy = Math.sin(ang) * rl, k0 = 0.5 + 0.5 * Math.min(1, rl / 12);
          const g1 = 1 - Math.abs(2 * noise3(sl / 46, cx / 3.4, cy / 3.4, look.seed + 41) - 1), g2 = 1 - Math.abs(2 * noise3(sl / 17 + 5, cx / 1.7, cy / 1.7, look.seed + 43) - 1);
          di += k0 * (1.6 * Math.pow(g1, 4) + 0.7 * Math.pow(g2, 4));
          groove = Math.max(groove, k0 * 0.5 * Math.pow(g1, 6)); }
        // the colour takes a wider, softer version of the channel (a thin line aliases into dashes on the mesh grid)
        groove = (dep / rl) * (1 + rl / 22) * 2.2 * Math.pow(0.5 + 0.5 * Math.cos(s.nF * aw + s.ph), 1.6) * cv;
      }
      // torn end: the whole limb is cut by a ragged plane across its far end (splinters standing up), whichever of its
      // segments is nearest (applying it only when the end segment was nearest made the field jump)
      const ce = ends[li];
      if (ce && full) {
        const ox = x - ce.p[0], oy = y - ce.p[1], oz = z - ce.p[2], along = ox * ce.t[0] + oy * ce.t[1] + oz * ce.t[2];
        { const ub = ox * ce.bn[0] + oy * ce.bn[1] + oz * ce.bn[2], un = ox * ce.n[0] + oy * ce.n[1] + oz * ce.n[2], ea = Math.atan2(ub, un), rad = Math.hypot(ub, un);
          // splinters by angle round the end, faded to nothing at the axis (where the angle is undefined and would jump)
          const spk = Math.pow(Math.max(0, Math.sin(ea * 7 + ce.ph) * Math.sin(ea * 3 + ce.ph2)), 0.8) * Math.min(1, rad / (0.6 * ce.r));
          di = Math.max(di, along - ce.r * (0.1 + 1.1 * spk) - Math.max(0, Math.hypot(ox, oy, oz) - 2.5 * ce.r) * 4); }  // only near the end: an endless plane sliced through limbs curling back
      }
      const w = Math.exp(-(di - bd) / k);
      sum += w; gw += w; gv += w * groove;
      as += w * sl; ac += w * Math.cos(ang) * rl; an += w * Math.sin(ang) * rl; ar += w * rl;
      if (w > hw) { hw = w; hit.s = sl + li * 977; hit.ang = ang; hit.r = rl; hit.limb = li; }
    }
    nearEnd = false;
    for (const li of touched) { per[li] = 1e9; const ce = ends[li]; if (ce && Math.hypot(x - ce.p[0], y - ce.p[1], z - ce.p[2]) < 3.2 * ce.r + 2 * h) nearEnd = true; }  // the torn cut only acts within ~2.5 r of the end
    let d = bd - k * Math.log(sum);
    if (full) hit.groove = gw > 0 ? gv / gw : 0;
    if (full && sum > 0) { hit.gs = as / sum; hit.gc = ac / sum; hit.gn = an / sum; hit.gr = ar / sum; }  // smooth blends for the grain (the nearest limb's values jump between limbs, and the jump got interpolated across triangles as bands)
    const rl = wr / ws;  // the blended radius (smooth; hit.r jumps between limbs)
    // lumps and gnarls
    d -= Math.min(rl, 14) * look.gnarl * (noise3(x / NS, y / NS, z / NS, look.seed) - 0.5);
    // scooped hollows and pits on the thick parts (eroded pockets, the dark spots of the photos): a smooth ramp, no step
    if (rl > 9) {
      const pq = noise3(x / 16, y / 16, z / 16, look.seed + 31), pr = Math.min(1, (rl - 9) / 10), ph = Math.min(1, Math.max(0, (pq - 0.72) * 5));  // few, broad, deeper pockets in the thickest parts
      d += ph * pr * (3 + 0.25 * Math.min(rl, 30));
      if (full && ph > 0) hit.groove = Math.max(hit.groove, ph * pr * 0.9);
    }  // one noise scale per piece: a scale that varied with the radius warped the noise into cliffs
    // holes dug through the thick parts (and hollows where they open to the surface)
    if (look.holes > 0) {  // fewer and fewer on thinner limbs, none under ~4 mm (a smooth rise: an on / off step would tear the mesh)
      const sc = HS, n = noise3(x / sc, y / sc, z / sc, look.seed + 11), thr = 0.82 - 0.14 * look.holes + Math.max(0, 7 - rl) * 0.06;
      const cut = (n - thr) * sc * 3;  // subtract the hole region (n > thr): always applied, a gate on n made the field jump
      if (full && n > thr - 0.08) hit.groove = Math.max(hit.groove, Math.min(1, (n - thr + 0.08) * 8));
      d = Math.max(d, cut);
    }
    return d;
  }

  // sample the grid (cheap pass: no erosion far from the surface)
  const G = new Float32Array(nx * ny * nz);
  // blocks of 2x2x2 voxels: one cheap sample at the block's corner; far from the surface (more than the block's diagonal
  // plus the erosion the cheap pass leaves out) the whole block takes that value, only blocks near the surface sample each voxel
  for (let kb = 0; kb < nz; kb += 2) for (let jb = 0; jb < ny; jb += 2) for (let ib = 0; ib < nx; ib += 2) {
    const dc = field(lo[0] + ib * h, lo[1] + jb * h, lo[2] + kb * h, false), T = (nearEnd ? rmax * 0.6 : 12 * look.flute) + 4 * h;
    const far = Math.abs(dc) > T;
    for (let k = kb; k < Math.min(nz, kb + 2); k++) for (let j = jb; j < Math.min(ny, jb + 2); j++) for (let i = ib; i < Math.min(nx, ib + 2); i++) {
      let d = dc;
      if (!far) {
        const x = lo[0] + i * h, y = lo[1] + j * h, z = lo[2] + k * h;
        d = field(x, y, z, false);
        if (Math.abs(d) < (nearEnd ? rmax * 0.6 : 12 * look.flute) + 2.5 * h) d = field(x, y, z, true);
      }
      G[(k * ny + j) * nx + i] = d;
    }
  }
  // surface nets: a vertex per cell the surface crosses, at the mean of its edge crossings
  const cid = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), pos: number[] = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { const v = G[((k + (c >> 2)) * ny + j + ((c >> 1) & 1)) * nx + i + (c & 1)]; cv[c] = v; if (v < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
    }
    cid[(k * (ny - 1) + j) * (nx - 1) + i] = pos.length / 3;
    pos.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  const idx: number[] = [], C = (i: number, j: number, k: number) => cid[(k * (ny - 1) + j) * (nx - 1) + i];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const g0 = G[(k * ny + j) * nx + i] < 0;
    // x edge (i,j,k)-(i+1,j,k): the four cells round it
    if (i < nx - 1 && (G[(k * ny + j) * nx + i + 1] < 0) !== g0) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), g0);
    if (j < ny - 1 && (G[(k * ny + j + 1) * nx + i] < 0) !== g0) quad(C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1), g0);
    if (k < nz - 1 && (G[((k + 1) * ny + j) * nx + i] < 0) !== g0) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), g0);
  }
  function quad(a: number, b: number, c: number, d: number, flip: boolean) {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
  }
  // pull each vertex onto the surface, normal from the field's gradient, colour and grain from the nearest limb
  const nv = pos.length / 3, P = new Float32Array(pos), Nn = new Float32Array(nv * 3), col = new Float32Array(nv * 3), gr = new Float32Array(nv * 4);
  const e = h * 0.5, q = new THREE.Color(), AO = Math.max(3, 2.5 * h);
  for (let v = 0; v < nv; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    let gx = 0, gy = 0, gz = 0;
    for (let it = 0; it < 2; it++) {
      gx = field(x + e, y, z, true) - field(x - e, y, z, true); gy = field(x, y + e, z, true) - field(x, y - e, z, true); gz = field(x, y, z + e, true) - field(x, y, z - e, true);
      const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
      const d = field(x, y, z, true);
      if (Math.abs(d) > h) break;
      x -= gx * d; y -= gy * d; z -= gz * d;
    }
    field(x, y, z, true);
    const groove = Math.min(1, hit.groove);
    // enclosure: how far the surface lets you out along the normal (forks, crevices and holes come out dark)
    const open = Math.min(1, Math.max(0, field(x + gx * AO, y + gy * AO, z + gz * AO, true) / AO));
    P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; Nn[v * 3] = gx; Nn[v * 3 + 1] = gy; Nn[v * 3 + 2] = gz;
    // colour (Nathan's photos 2026-11-28): warm mid body, pale worn ridges (where no channel was cut, patchy), dark red-brown
    // channels / hollows. Three scales of patchiness so big faces do not read as one flat colour.
    const patch = noise3(x * 0.03, y * 0.03, z * 0.03, look.seed + 5), fine = noise3(x * 0.2, y * 0.2, z * 0.2, look.seed + 6), mid = noise3(x * 0.08, y * 0.08, z * 0.08, look.seed + 7);
    const ridge = Math.max(0, 1 - groove * 2.2) * Math.min(1, Math.max(0, (patch * 0.5 + fine * 0.3 + mid * 0.2) - 0.38) * 2.4) * (look.ridgeK ?? 1);
    q.copy(look.base).multiplyScalar(0.9 + 0.2 * mid).lerp(look.light, Math.min(1, ridge * 1.15)).lerp(look.deep, Math.min(0.9, groove * 0.95 + (1 - open) * 0.35)).multiplyScalar(0.8 + 0.2 * open);
    col[v * 3] = q.r; col[v * 3 + 1] = q.g; col[v * 3 + 2] = q.b;
    gr[v * 4] = look.s0 + hit.gs; gr[v * 4 + 1] = hit.gc; gr[v * 4 + 2] = hit.gn; gr[v * 4 + 3] = 15;  // kind 15: the shader takes the angle per pixel
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aGrit', new THREE.BufferAttribute(gr, 4));
  g.setIndex(idx);
  return { geo: g, rest, ms: performance.now() - t0, field: (x: number, y: number, z: number) => field(x, y, z, true), box: [lo, hi] as [V, V] };
}
