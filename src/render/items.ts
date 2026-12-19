// Meshes for aquascape items (scene/items.ts). Stones, wood and caves are real 3D, shaded per vertex (a top-front-left
// light baked in, like the hood and substrate); plants are real 3D from their `PLANT3D` entry (render/plant3d.ts).
// Each item is ONE mesh, so picking and the selection box are simple. Shapes are cached by (variant, seed, size) and the
// baked colours by turn as well: the scene rebuilds on every drag step.
import { baseShade, embedSink } from './contact';
import { FX } from './fx';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from '../art/paint';
import { BREED, PLANT3D, PLANT_ASPECT, growthOf, isCarpet, isFloat, isVine, type PlantType } from '../art/plants';
import { CARPET_W, LIBRARY, SHELLS, itemDims, itemSink, seatHook, stoneDims, woodLimbs, type Fake, type Limb } from '../scene/items';
import { patchTarget } from '../scene/patch';
import { turnOut, type AnchorProbe, type V3 } from '../scene/anchors';
import { lampHeight } from '../scene/lightout';
import { struggleOf } from '../scene/lightcheck';
import { D2R, clamp, waterY } from '../scene/physics';
import { bowlDims, footprint, shapeOf } from '../scene/shape';
import { clampGround, groundHeight, groundInsideBy } from '../scene/terrain';
import type { Item, Tank, TankSetup } from '../scene/types';
import { ownAtlas, plantAtlas } from './plantAtlas';
import { AQ_MAX } from '../scene/lightout';
import { pl1Gate, pl1Tier } from '../art/plantPL1';
import { artificialGeometry, bendPlant, carpetOnGround, clumpOnGround, dropPlant, growShader, grownView, plant3d, plantGeometry, plantRaycast, revealPlant, unpackGeometry, uploadPlant, type JobOut, type PlantJob } from './plant3d';
import { REEF1, reefShape } from './coral3d';
import { ornamentShape } from './ornament3d';
import { CELL_N, NOISE_N, gritUniforms } from './gritTex';
import { stoneCap } from './stonecap';
import { genRock, isGenRock, shadeK } from './rockgen';
import { WOOD_COLS, hsKey, hsv } from '../scene/hardgen';
import { woodSolid } from './woodsdf';
import type { HardStyle } from '../scene/types';

type R = () => number;
const LIGHT = new THREE.Vector3(-0.35, 1, 0.55).normalize();
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const C = (hex: string) => new THREE.Color(hex);

/** Smooth pseudo-noise from a few random plane waves (enough for stones and bark; no texture needed). */
export function waves(r: R, n = 6) {
  const w = Array.from({ length: n }, () => ({ d: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(1 + r() * 3), ph: r() * 6.28 }));
  return (p: THREE.Vector3) => w.reduce((a, q) => a + Math.sin(p.dot(q.d) + q.ph), 0) / n;
}

/** Set the unlit colour per vertex (stored in 'color'; bake() multiplies the light in). */
export function paint(g: THREE.BufferGeometry, col: (p: THREE.Vector3, i: number) => THREE.Color) {
  const p = g.attributes.position, out = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const c = col(v.fromBufferAttribute(p, i), i); out[i * 3] = c.r; out[i * 3 + 1] = c.g; out[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}
const shade = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k);

/** Flip a geometry inside out (the inner wall of a cave). */
function inward(g: THREE.BufferGeometry) {
  const idx = g.index!;
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); }
  g.computeVertexNormals();
  return g;
}
/** Keep only position, normal, colour and grit, all indexed or all not, so pieces merge. */
export function clean(g: THREE.BufferGeometry, indexed: boolean) {
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aGrit'].includes(k)) g.deleteAttribute(k);
  return indexed ? g : g.index ? g.toNonIndexed() : g;
}

// ---------- Surface grit ----------
// Every solid carries aGrit = (noise coordinates in mm, kind); the shader (GRIT) draws the fine detail per pixel from it:
// grain, pits and cracks on stone, grain, splits and knots on wood. Kinds: 1 river, 2 seiryu / arch, 3 dragon, 4 lava,
// 5 slate, 6 bark (coordinates = along the limb, angle around, radius), 7 terracotta, 8 coconut, 9 end grain, 10 plain wood,
// 11 hard coral (corallite dots), 12 soft coral tissue (polyp fuzz), 13 holey limestone, 14 lace rock; the reef pieces (render/coral3d.ts) set their own.
const GRIT_KIND: Record<string, number> = { river: 1, seiryu: 2, dragon: 3, holey: 13, lace: 14, lava: 4, shale: 5, slate: 5, ledge: 2, tube: 7, coconut: 8, arch: 2, dish: 7, stonedish: 2 };
const gritOffset = (seed: number) => [0.6180339, 0.4142135, 0.7320508].map((k, i) => ((seed * k + i * 0.37) % 1) * 400);
/** aGrit from the vertex positions (shifted per seed so no two pieces share a pattern); left alone if already set. */
export function grit(g: THREE.BufferGeometry, kind: number, seed: number) {
  if (g.attributes.aGrit) return g;
  const p = g.attributes.position, o = gritOffset(seed), a = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { a[i * 4] = p.getX(i) + o[0]; a[i * 4 + 1] = p.getY(i) + o[1]; a[i * 4 + 2] = p.getZ(i) + o[2]; a[i * 4 + 3] = kind; }
  g.setAttribute('aGrit', new THREE.BufferAttribute(a, 4));
  return g;
}

// ---------- Stones ----------
const STONE: Record<string, string[]> = {
  river: ['#8a8378', '#9a9184', '#6e6a64', '#a89f90', '#7c7466', '#5f5c58'],
  seiryu: ['#6f7377', '#7d8084', '#62666b'],
  dragon: ['#8b6b4a', '#7d6248', '#94785a'],
  holey: ['#d3cab4', '#c6bda6', '#dcd3be'], // pale cream limestone
  lace: ['#5e5a54', '#6b665e', '#524f4a'], // dark grey-brown
  lava: ['#5a2f28', '#4a2b26', '#63362b'],
  slate: ['#4c5058', '#55534f', '#4a4d52'],
  shale: ['#34383f', '#3c3c45', '#30343b'], // dark blue-grey; the iron stain is painted over it
  ledge: ['#7e7262', '#8a7d6a', '#736a5e'], // weathered sandstone
};
function stoneShape(variant: string, seed: number, size: number, hs?: HardStyle) {
  if (isGenRock(variant)) return genRock(variant, seed, size, hs); // HG1: render/rockgen.ts
  const r = rng(seed), [l, h, w] = stoneDims(variant, seed, size), base = C(STONE[variant][Math.floor(r() * STONE[variant].length)]);
  if (variant === 'slate' || variant === 'ledge') return slab(r, l, h, w, base, variant === 'ledge');
  const angular = variant !== 'river', crag = variant === 'seiryu';
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, crag ? 3 : 4);
  const nz = waves(r), fine = waves(r, 8), p = g.attributes.position, v = new THREE.Vector3(), cut = -0.55;
  // iron-stained shale: a lump cut by a handful of random planes, so it breaks into flat fractured faces (the planes lean up
  // and out, a few steep, for sloped tops and sheer sides); the cuts shave its reach, so the top and the width are stretched back
  const shale = variant === 'shale', cuts = shale ? Array.from({ length: 14 }, () => ({ n: V(r() - 0.5, r() * 0.9 - 0.1, r() - 0.5).normalize(), d: 0.42 + 0.3 * r() })) : [];
  const top = crag ? 1.25 : shale ? 0.72 : 1, hk = h / (top - cut), dent = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let k = 1 + (variant === 'river' ? 0.06 : shale ? 0.03 : 0.2) * nz(v.clone().multiplyScalar(angular ? 1.7 : 1.1));
    if (shale) { v.multiplyScalar(k * 1.3); for (const c of cuts) { const t = v.dot(c.n); if (t > c.d) v.multiplyScalar(c.d / t); } v.x *= 1.5; v.z *= 1.5; k = 1; }
    if (variant === 'dragon') k -= 0.2 * Math.max(0, fine(v.clone().multiplyScalar(5)) - 0.12); // pits and holes
    if (variant === 'holey') k -= 0.4 * Math.max(0, fine(v.clone().multiplyScalar(3.6)) - 0.02) + 0.12 * Math.max(0, fine(v.clone().multiplyScalar(8)) - 0.2); // big pits and through-holes
    if (variant === 'lace') k -= 0.22 * Math.max(0, fine(v.clone().multiplyScalar(7)) - 0.05) + 0.1 * Math.max(0, fine(v.clone().multiplyScalar(13)) - 0.15); // fine lacy holes
    if (variant === 'lava') k += 0.08 * fine(v.clone().multiplyScalar(9)) - 0.1 * Math.max(0, nz(v.clone().multiplyScalar(14)) - 0.2);
    dent[i] = k;
    v.multiplyScalar(k);
    if (crag) v.y += 0.25 * Math.max(0, v.y); // taller, more upright crags
    p.setXYZ(i, v.x * l / 2, (Math.max(v.y, cut) - cut) * hk, v.z * w / 2);
  }
  if (crag) g.rotateZ((r() - 0.5) * 0.3);
  if (!angular) { g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g); } // smooth normals; others keep flat facets
  g.computeVertexNormals();
  const mot = waves(r, 5), vein = waves(r, 3), ox = waves(r, 4), hue = waves(r, 3);
  return paint(g, (q, i) => {
    let k = 1 + 0.16 * mot(q.clone().multiplyScalar(0.06));
    if (shale) { // flat faces: each takes one tone from its own normal, so a face is a single clean colour; a few are stained dull gold-rust
      const nm = g.attributes.normal, f = new THREE.Vector3(nm.getX(i), nm.getY(i), nm.getZ(i)).multiplyScalar(2.2), tone = 1 + 0.22 * ox(f), st = Math.min(1, Math.max(0, (hue(f.clone().multiplyScalar(1.7)) - 0.14) / 0.12));
      return shade(base, tone).lerp(C('#7e6636').lerp(C('#664630'), Math.min(1, Math.max(0, 0.5 + 2 * ox(f)))), 0.42 * st);
    }
    if (variant === 'dragon' || variant === 'lava' || variant === 'holey' || variant === 'lace') { const lo = variant === 'holey' ? 0.4 : 0.55; k *= lo + (1 - lo) * Math.min(1, Math.max(0, (dent[i] - 0.8) / 0.25)); } // dark crevices
    const c = shade(base, k);
    if (crag && Math.abs(Math.sin(q.y * 0.11 + 4 * vein(q.clone().multiplyScalar(0.02)))) < 0.06) c.lerp(C('#d9dcd8'), 0.55); // calcite veins
    return c;
  });
}
/** Slate: a slab with chipped edges and layered bands. */
function slab(r: R, l: number, h: number, w: number, base: THREE.Color, level = false) {
  const g = new THREE.BoxGeometry(1, 1, 1, level ? 12 : 6, level ? 6 : 3, level ? 10 : 5), nz = waves(r), p = g.attributes.position, v = new THREE.Vector3();
  // a ledge (lane CP, Nathan 2026-10-16): each one draws how worn it is, wv (0 = fractured: flat facets, chipped rim, sharp
  // corners; 1 = weathered: rolled corners and rim, smooth faces), how irregular it is, nv (0.05 = near a clean block), and
  // how much its sides lean and swell, so no two ledges look alike. A ledge keeps a top flat enough to sit on.
  const wv = level ? r() : 0, nv = level ? 0.05 + 0.2 * r() : 0.12, lk = level ? 0.1 + 0.35 * r() : 0;
  const lean = level ? [(r() - 0.5) * lk, (r() - 0.5) * lk, (0.04 + r() * 0.2) * lk * 2, (r() - 0.5) * 0.1, (r() - 0.5) * 0.08] : [0, 0, 0, 0, 0];
  const soft = level ? waves(r, 2) : () => 0, chip = level ? waves(r, 9) : () => 0, coarse = level ? waves(r, 3) : () => 0;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const e = nz(v.clone().multiplyScalar(3.2)), ax = Math.abs(v.x) * 2, az = Math.abs(v.z) * 2, edge = Math.max(ax, az); // 1 at the rim
    const yy = v.y + 0.5, tp = level ? 1 - lean[2] * yy : 1, k = nv;
    let x = v.x * tp * (1 + k * e) + lean[0] * yy * 0.5, z = v.z * tp * (1 + k * nz(v.clone().addScalar(3).multiplyScalar(2.6))) + lean[1] * yy * 0.5;
    let y = yy * (v.y > 0 ? (level ? 1 + 0.04 * soft(v.clone().multiplyScalar(2)) + lean[3] * v.x + lean[4] * v.z : 1 - 0.25 * Math.max(0, edge - 0.6) + 0.06 * e) : 1);
    if (level) {
      const fr = 1 - wv, roll = Math.max(0, edge - 0.7) / 0.3, mid = Math.sin(Math.PI * Math.min(1, Math.max(0, yy)));
      // fractured: a chipped, ragged rim
      if (edge > 0.6 && fr > 0.05) {
        const c = 0.07 * fr * (edge - 0.6) * (chip(v.clone().multiplyScalar(7)) + 0.6 * coarse(v.clone().multiplyScalar(2)));
        x += v.x * c * 2; z += v.z * c * 2;
        if (v.y > 0) y *= 1 - 0.3 * fr * Math.max(0, edge - 0.72) * (0.55 + 0.9 * Math.abs(chip(v.clone().multiplyScalar(5)))) + c * 0.6;
      }
      // weathered: the middle swells, the corners and the top rim roll over
      const corner = ax * az;
      x *= 1 + 0.06 * wv * mid; z *= 1 + 0.06 * wv * mid;
      x *= 1 - 0.2 * wv * corner * corner * corner; z *= 1 - 0.2 * wv * corner * corner * corner;
      if (v.y > 0) { const f = wv * roll * roll; x *= 1 - 0.1 * f; z *= 1 - 0.1 * f; y *= 1 - 0.12 * f; }
    }
    p.setXYZ(i, x * l, y * h, z * w);
  }
  let ng = clean(g, false) as THREE.BufferGeometry;
  if (level && wv > 0.5) { ng.deleteAttribute('normal'); ng.deleteAttribute('uv'); ng = mergeVertices(ng); } // smooth, worn faces
  ng.computeVertexNormals();
  return paint(ng, q => shade(base, 1 + 0.1 * Math.sin(q.y / h * 22 + q.x * 0.01) + 0.06 * Math.sin(q.x * 0.05 + q.z * 0.07)));
}

// ---------- Wood ----------
/** A wood's two colours (main, light) from its swatch (scene/hardgen.ts WOOD_COLS; the first when unset) and shade. */
function woodCols(variant: string, hs?: HardStyle): [string, string] {
  const opts = WOOD_COLS[variant] ?? WOOD_COLS.branch, c = opts[hs?.col != null && hs.col < opts.length ? hs.col : 0].c, k = shadeK(hs);
  return k === 1 ? c : [C(c[0]).multiplyScalar(k).getStyle(), C(c[1]).multiplyScalar(k).getStyle()] as [string, string];
}
/** How deeply each wood is eroded into channels (lane HS): root woods and spider most, smooth manzanita least. */
const WOOD_FLUTE: Record<string, number> = { spider: 0.18, redmoor: 0.2, malaysian: 0.22, mopani: 0.14, manzanita: 0.1, branch: 0.18 };
/** Lumpiness (fraction of the radius) and holes (0..1) of the solid woods (render/woodsdf.ts). */
const WOOD_GNARL: Record<string, number> = { spider: 0.22, redmoor: 0.25, malaysian: 0.4, mopani: 0.3, manzanita: 0.08, branch: 0.18 };
const WOOD_HOLES: Record<string, number> = { spider: 0.45, redmoor: 0.35, malaysian: 0.75, mopani: 0.55, manzanita: 0, branch: 0.3 };
/** Limb radius at t: linear taper, a flared root on thick limbs, and the last 14% rounding off into a worn tip (no flat cut). */
function tipRad(L: Limb, t: number) {
  const flare = L.r0 > 6 ? 1 + 0.3 * Math.pow(1 - t, 4) : 1, e = L.blunt || L.lattice ? 0 : Math.max(0, (t - 0.86) / 0.14);
  return (L.r0 + (L.r1 - L.r0) * t) * flare * (1 - 0.3 * e * e);
}
function limbGeo(r: R, rs: R, L: Limb, cols: [string, string], variant: string, s0: number) {
  const curve = new THREE.CatmullRomCurve3(L.pts.map(p => V(...p))), len = curve.getLength(), TS = Math.max(L.r0 < 2 ? 4 : L.r0 > 6 ? 18 : 8, Math.min(L.r0 < 2 ? 12 : L.r0 > 6 ? 90 : 60, Math.round(len / Math.max(3, L.r0 * 0.55)))), RS = L.r0 > 6 ? 26 : L.r0 > 3 ? 16 : L.r0 < 1.5 ? 5 : 8; // fine twigs (HG1): few segments
  if (L.lattice) return latticeGeo(r, L, cols, s0, curve, len);
  const g = new THREE.TubeGeometry(curve, TS, 1, RS, false), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), knot = r() * 10;
  // knobbly wood (HG1): the radius swells and pinches along the limb, and the section goes oval, by the limb's knob
  const kb = L.knob ?? 0, ph = [r() * 6.28, r() * 6.28, r() * 6.28], fq = [0.9 + r() * 0.6, 2.1 + r(), 0.35 + r() * 0.3];
  // eroded driftwood (lane HS, Nathan's photos 2026-11-28): the section is fluted by deep channels that spiral along the
  // limb (tw, radians per mm), flattened, and dug out by a few hollows; groove[] keeps how deep each vertex sits, for colour
  const FL = L.r0 < 2 ? 0 : (WOOD_FLUTE[variant] ?? 0.2) * Math.min(1, (L.r0 - 2) / 4), nF = 3 + Math.floor(r() * 3), tw = (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.5) / Math.max(4, L.r0 * 3);
  const fph = [r() * 6.28, r() * 6.28], holes = L.r0 < 4 ? [] : Array.from({ length: Math.floor(r() * 3.2) }, () => ({ t: 0.12 + r() * 0.7, a: r() * 6.283, ds: L.r0 * (1.2 + r() * 1.6), d: 0.35 + r() * 0.25 }));
  const groove = new Float32Array(p.count);
  for (let i = 0; i <= TS; i++) {
    const t = i / TS; curve.getPointAt(t, c);
    const u = t * len / Math.max(2, L.r0 * 2.2), lump = kb ? 1 + kb * (0.55 * Math.sin(u * fq[0] + ph[0]) + 0.3 * Math.sin(u * fq[1] + ph[1]) + 0.25 * Math.max(0, Math.sin(u * fq[2] + ph[2])) ** 4) : 1;
    const rad = tipRad(L, t) * (1 + 0.1 * Math.sin(t * 19 + knot)) * lump, sl = t * len, flt = FL * (0.6 + 0.4 * Math.sin(sl * 0.02 + fph[1]));
    for (let j = 0; j <= RS; j++) {
      const k = i * (RS + 1) + j, a = j / RS * 6.283, at = a + tw * sl;
      // channels: narrow, sharp-bottomed grooves between broad rounded ridges (two sets, so they split and merge)
      const ch = Math.max(Math.pow(0.5 + 0.5 * Math.cos(nF * at + fph[0]), 6), 0.6 * Math.pow(0.5 + 0.5 * Math.cos((nF + 2) * at + fph[1] + sl * 0.01), 10));
      let hol = 0;
      for (const h of holes) { const ds = (sl - h.t * len) / h.ds, da = Math.atan2(Math.sin(a - h.a), Math.cos(a - h.a)) / 0.55; hol = Math.max(hol, h.d * Math.exp(-(ds * ds + da * da) * 2)); }
      const dep = flt * ch + hol;
      groove[k] = Math.min(1, dep * 2.2);
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(rad * (1 - dep) * (1 + 0.07 * Math.sin(j * 2.3 + i * 0.7) + (0.3 * kb + 0.5 * FL) * Math.sin(2 * a + ph[2] + u * 0.2))).add(c); p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  const ga = new Float32Array(p.count * 4);
  for (let i = 0; i <= TS; i++) for (let j = 0; j <= RS; j++) ga.set([s0 + i / TS * len, j / RS * Math.PI * 2 + tw * i / TS * len, L.r0 + (L.r1 - L.r0) * i / TS, 6], (i * (RS + 1) + j) * 4);
  g.setAttribute('aGrit', new THREE.BufferAttribute(ga, 4));
  const base = C(cols[L.tone]), light = C(cols[1]), patch = waves(r, 4);
  const deep = base.clone().multiplyScalar(0.42).lerp(C('#3a1608'), 0.25);
  paint(g, (q, i) => {
    const j = i % (RS + 1), grain = 1 + 0.08 * Math.sin(j * 2.9 + knot) + 0.06 * Math.sin(i * 0.37), gv = groove[i] ?? 0;
    const two = variant === 'mopani' || variant === 'malaysian' ? Math.min(1, Math.max(0, patch(q.clone().multiplyScalar(0.025)) * 2.6 + (variant === 'malaysian' ? -0.5 : 0.1))) : Math.max(0, 0.35 - gv) * 0.9 * Math.max(0, patch(q.clone().multiplyScalar(0.03)) + 0.3);
    return base.clone().lerp(light, two).lerp(deep, Math.min(0.85, gv * 0.9)).multiplyScalar(grain);
  });
  const parts = [clean(g, true)];
  const up0 = V(0, 1, 0);
  // the two ends: a broken-off, splintered cut in end grain (a smooth sphere read as a bulb)
  for (const t of [0, 1] as const) {
    const torn = !(L.blunt && t === 0), rad = tipRad(L, t), h = rad * (torn ? 0.45 : 0.3), c0 = curve.getPointAt(t), tan = curve.getTangentAt(t).multiplyScalar(t ? 1 : -1);
    const e = new THREE.CylinderGeometry(rad * 0.82, rad * 1.01, h, RS, 1).translate(0, h / 2, 0), ep = e.attributes.position, ea = new Float32Array(ep.count * 4);
    const ph = knot + t * 4;
    for (let i = 0; i < ep.count; i++) {
      const x = ep.getX(i), y = ep.getY(i), z = ep.getZ(i), top = y > h * 0.99, a = Math.atan2(z, x);
      if (top) { // splintered rim: ragged height and radius by angle, the middle of the cut dished slightly; torn ends spike
        const k = 0.5 + 0.5 * Math.sin(a * 3 + ph) * Math.sin(a * 5 + ph * 2), sp = torn ? Math.pow(Math.max(0, Math.sin(a * 9 + ph) * Math.sin(a * 4 + ph * 3)), 0.8) : 0;
        const dish = Math.hypot(x, z) < 1e-6 ? (torn ? -0.6 : -0.25) * h : 0, rk = torn ? 0.75 + 0.25 * sp : 0.9 + 0.2 * Math.sin(a * 4 + ph);
        ep.setXYZ(i, x * rk, y + h * (0.9 * k + 1.3 * sp) + dish, z * rk);
      }
      ea.set([s0 + 300 + y * 3, a + Math.PI, rad, 6], i * 4);  // end grain as plain grain: the sawn rings (kind 9) read as a cut log
    }
    e.setAttribute('aGrit', new THREE.BufferAttribute(ea, 4));
    e.computeVertexNormals();
    paint(e, q => q.y > h * 0.99 && torn ? base.clone().lerp(light, 0.35) : shade(base, q.y > h * 0.99 ? 0.85 : 1));
    e.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up0, tan)).translate(c0.x, c0.y, c0.z);
    parts.push(clean(e, true));
  }
  // broken-off side branches: short stubs with a dark, ringed end (0-2 on a limb thick enough to show them)
  const n = L.r0 < 2.5 ? 0 : Math.floor(rs() * 2.6), up = V(0, 1, 0);
  for (let k = 0; k < n; k++) {
    const t = 0.15 + rs() * 0.6, c0 = curve.getPointAt(t), tan = curve.getTangentAt(t), rad = L.r0 + (L.r1 - L.r0) * t;
    const b1 = tan.clone().cross(Math.abs(tan.y) < 0.9 ? up : V(1, 0, 0)).normalize(), b2 = tan.clone().cross(b1), a = rs() * Math.PI * 2;
    const dir = b1.multiplyScalar(Math.cos(a)).add(b2.multiplyScalar(Math.sin(a))).addScaledVector(tan, rs() * 0.8).normalize();
    const sr = rad * (0.35 + rs() * 0.2), sl = rad * (1.5 + rs() * 0.9), st = new THREE.CylinderGeometry(sr * 0.8, sr * 1.25, sl, Math.max(8, Math.min(16, RS)), 1).translate(0, sl / 2, 0);
    const sp = st.attributes.position, sa = new Float32Array(sp.count * 4), off = s0 + 500 + k * 97, sph = rs() * 6.28;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), a = Math.atan2(z, x);
      if (y > sl - 0.01) { // torn off: spiky splinters, the middle sunk
        const spk = Math.pow(Math.max(0, Math.sin(a * 7 + sph) * Math.sin(a * 3 + sph * 2)), 0.8), mid = Math.hypot(x, z) < 1e-6;
        sp.setXYZ(i, x * (0.7 + 0.3 * spk), y + sr * (mid ? -0.4 : 0.9 * spk), z * (0.7 + 0.3 * spk));
      }
      sa.set([off + y * 3, a + Math.PI, sr, 6], i * 4);
    }
    st.setAttribute('aGrit', new THREE.BufferAttribute(sa, 4)); st.computeVertexNormals();
    paint(st, q => q.y > sl * 0.95 ? base.clone().lerp(light, 0.35) : shade(base, 1));
    st.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir)).translate(c0.x, c0.y, c0.z);
    parts.push(clean(st, true));
  }
  return mergeGeometries(parts)!;
}
function woodShape(variant: string, seed: number, size: number, hs?: HardStyle, coarse = 1) {
  if (variant in SHELLS) return shellShape(variant, seed, size);
  const r = rng(seed * 13 + 5), rs = rng(seed * 29 + 1), o = gritOffset(seed)[0], cols = woodCols(variant, hs), limbs = woodLimbs(variant, seed, size, hs);
  // the thick parts as one blended, eroded solid (lane HS, render/woodsdf.ts); what is too thin for its grid stays tubes
  const base = C(cols[0]).multiplyScalar(variant === 'mopani' ? 1 : 0.86), solid = woodSolid(limbs, tipRad, { flute: WOOD_FLUTE[variant] ?? 0.2, gnarl: (WOOD_GNARL[variant] ?? 0.2) * (0.5 + hsv(hs, 'gnarl')), holes: (WOOD_HOLES[variant] ?? 0.3) * 2 * hsv(hs, 'holes'), seed, coarse,
    base, light: C(cols[1]).lerp(C('#ecc9a2'), variant === 'mopani' ? 0 : 0.2), ridgeK: variant === 'mopani' ? 0.5 : 1, deep: base.clone().multiplyScalar(0.45).lerp(C('#3c180c'), 0.45), s0: o });
  const tubes = solid.rest.map((L, i) => limbGeo(r, rs, L, cols, variant, o + 50000 + i * 977));
  return mergeGeometries(solid.geo ? [solid.geo, ...tubes] : tubes)!;
}
/** Cholla (HG1): a hollow tube, outer and inner wall, cut through by a staggered lattice of oval holes (the limb's knob
 *  carries the Holes setting), its ends open. */
function latticeGeo(r: R, L: Limb, cols: [string, string], s0: number, curve: THREE.CatmullRomCurve3, len: number) {
  const RS = 36, R0 = L.r0, TS = Math.max(24, Math.min(220, Math.round(len / (R0 * 0.12)))), nh = 6 + Math.floor(r() * 2), sp = 2 * Math.PI * R0 / nh * 1.15;
  const hole = 0.22 + 0.2 * (L.knob ?? 0.5), ph = r();
  const walls: THREE.BufferGeometry[] = [];
  for (const inner of [false, true]) {
    const g = new THREE.TubeGeometry(curve, TS, 1, RS, false), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i <= TS; i++) {
      const t = i / TS; curve.getPointAt(t, c);
      const rad = (R0 + (L.r1 - R0) * t) * (inner ? 0.8 : 1) * (1 + 0.04 * Math.sin(t * 23 + ph * 6));
      for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(rad).add(c); p.setXYZ(k, v.x, v.y, v.z); }
    }
    // keep the quads off the holes: cells on a staggered grid (along x around), an oval hole in each
    const idx = g.index!, keep: number[] = [];
    for (let q = 0; q < TS * RS; q++) {
      const j = Math.floor(q / RS), i = q % RS, s = (j + 0.5) / TS * len / sp + ph, a = (i + 0.5) / RS * nh;
      const row = Math.floor(s), b = a + (row % 2 ? 0.5 : 0), ds = s - row - 0.5, db = b - Math.floor(b) - 0.5;
      if (Math.hypot(ds * 1.0, db * 1.25) < hole && j > 0 && j < TS - 1) continue;
      for (let k = 0; k < 6; k++) keep.push(idx.getX(q * 6 + k));
    }
    if (inner) for (let k = 0; k < keep.length; k += 3) { const a = keep[k + 1]; keep[k + 1] = keep[k + 2]; keep[k + 2] = a; }
    g.setIndex(keep); g.deleteAttribute('uv'); g.computeVertexNormals();
    const ga = new Float32Array(p.count * 4);
    for (let i = 0; i <= TS; i++) for (let j = 0; j <= RS; j++) ga.set([s0 + i / TS * len, j / RS * Math.PI * 2, R0, 10], (i * (RS + 1) + j) * 4);
    g.setAttribute('aGrit', new THREE.BufferAttribute(ga, 4));
    const base = C(cols[0]), light = C(cols[1]);
    paint(g, (q, i) => inner ? shade(base, 0.55) : base.clone().lerp(light, 0.5 + 0.5 * Math.sin(i * 0.37 + q.x * 0.05)));
    walls.push(clean(g, true));
  }
  return mergeGeometries(walls)!;
}
/** The Texture setting rides on the grit kind's fraction (kind +- 0.4; the shader rounds the kind and reads the rest). */
function gritTexture(g: THREE.BufferGeometry, hs?: HardStyle) {
  const tx = (hsv(hs, 'tex') - 0.5) * 0.8, a = g.attributes.aGrit;
  if (!tx || !a) return g;
  for (let i = 0; i < a.count; i++) a.setW(i, Math.round(a.getW(i)) + tx);
  return g;
}

// ---------- Bark shells: cork flat, cork tube, half-log hide ----------
// Lying along x (scene/items.ts SHELLS). Bark outside: thick plates between furrows that run along the length; plain
// wood (a flat, the log) or a dark hollow (the tube) inside; the cut ends in end grain; a flat's long edges broken.
const SHELL_LOOK: Record<string, { bark: [string, string, string]; inner: string; end: string; deep: number; plate: number }> = {
  corkflat: { bark: ['#241911', '#5e4733', '#8f7656'], inner: '#8a6a4a', end: '#9a7a58', deep: 0.045, plate: 9 },
  corktube: { bark: ['#241911', '#5e4733', '#8f7656'], inner: '#3e2c1f', end: '#9a7a58', deep: 0.04, plate: 9 },
  halflog: { bark: ['#2a2019', '#4f3e2e', '#6f5b45'], inner: '#b39670', end: '#bf9f76', deep: 0.025, plate: 6 },
};
function shellShape(variant: string, seed: number, size: number) {
  const r = rng(seed * 19 + 5), { R, arc, t } = SHELLS[variant], L = SHELL_LOOK[variant], s = size, full = arc >= 2 * Math.PI;
  const Ro = R * s, Ri = (R - t) * s, a = Math.min(arc, 2 * Math.PI) / 2, cy = full ? Ro : -Ro * Math.cos(a);
  // rows every ~3 mm round the bark (its plates must not alias into a sawtooth), ~6 mm along it
  const NX = Math.max(16, Math.min(96, Math.round(s / 6))), NT = Math.max(24, Math.min(160, Math.round(arc * Ro / 3)));
  const furrow = waves(r, 7), knob = waves(r, 5), rag = waves(r, 4), wob = waves(r, 4), deep = L.deep * s, pl = L.plate;
  // bark relief 0 (furrow) .. 1 (plate top) on the cylinder: ridged noise, stretched along the length
  const relief = (th: number, x: number) => {
    const q = V(Math.cos(th) * Ro / (pl * 1.8), Math.sin(th) * Ro / (pl * 1.8), x / (pl * 9));
    const f = Math.abs(furrow(q) + 0.45 * furrow(q.clone().multiplyScalar(2.1).addScalar(4)) + 0.2 * furrow(V(q.x * 5, q.y * 5, x / pl)));
    return Math.min(1, Math.max(0, (f - 0.05) / 0.18)) ** 0.6; // flat-topped plates, narrow deep furrows
  };
  // ragged ends (and a flat's long edges): the grid's edges pulled in a little by noise
  const xEnd = (th: number, side: number) => side * s / 2 * (1 - 0.04 * (1 + rag(V(Math.cos(th) * 3, Math.sin(th) * 3, side * 5))));
  const thEdge = (x: number, side: number) => side * a * (1 - 0.05 * (1 + rag(V(x / (s * 0.25), side * 7, 1))));
  const grid = (outer: boolean) => {
    const pos: number[] = [], col: number[] = [], gr: number[] = [], idx: number[] = [];
    const [c0, c1, c2] = L.bark.map(C), inner = C(L.inner), c = new THREE.Color();
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NT; j++) {
      const u = i / NX, v = j / NT, xm = (u - 0.5) * s;
      const th = full ? (v - 0.5) * 2 * Math.PI : thEdge(xm, -1) + (thEdge(xm, 1) - thEdge(xm, -1)) * v;
      const x = xEnd(th, -1) + (xEnd(th, 1) - xEnd(th, -1)) * u;
      const h = relief(th, x), k = 0.5 + 0.5 * knob(V(Math.cos(th) * Ro / 18, Math.sin(th) * Ro / 18, x / 25));
      const rad = outer ? Ro - deep * (1 - h) + deep * 0.12 * h * k : Ri + 0.012 * s * wob(V(Math.cos(th) * 2, Math.sin(th) * 2, x / (s * 0.15)));
      const y = cy + rad * Math.cos(th), z = rad * Math.sin(th);
      pos.push(x, y, z); gr.push(x, y, z, 10);
      if (outer) c.copy(c0).lerp(c1, Math.min(1, h * h * 1.6)).lerp(c2, Math.max(0, Math.min(0.55, (h * (0.4 + k) - 0.55) * 1.6)));
      else c.copy(inner).multiplyScalar(0.9 + 0.2 * k);
      col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NT; j++) { const p0 = i * (NT + 1) + j, p1 = p0 + NT + 1; idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aGrit', new THREE.Float32BufferAttribute(gr, 4)); g.setIndex(idx); g.computeVertexNormals();
    // winding: the outer skin faces away from the axis, the inner one toward it
    const P = g.attributes.position, N = g.attributes.normal, m = (NX >> 1) * (NT + 1) + (NT >> 1);
    if (((P.getY(m) - cy) * N.getY(m) + P.getZ(m) * N.getZ(m) > 0) !== outer) {
      for (let q = 0; q < idx.length; q += 3) [idx[q + 1], idx[q + 2]] = [idx[q + 2], idx[q + 1]];
      g.setIndex(idx); g.computeVertexNormals();
    }
    return { g, pos };
  };
  const o = grid(true), i = grid(false);
  // the rims joining outer and inner skins: the two cut ends (end grain) and a flat's long broken edges
  const rim: number[] = [], rimGr: number[] = [], rimCol: number[] = [], endC = C(L.end);
  const at = (q: number[], k: number) => [q[k * 3], q[k * 3 + 1], q[k * 3 + 2]];
  const strip = (ks: number[], end: boolean) => {
    for (let n = 0; n + 1 < ks.length; n++) {
      const A = at(o.pos, ks[n]), B = at(o.pos, ks[n + 1]), Ci = at(i.pos, ks[n]), Di = at(i.pos, ks[n + 1]), k = end ? 1 : 0.62;
      for (const v of [A, Ci, B, B, Ci, Di, A, B, Ci, B, Di, Ci]) { // both windings: it faces whichever way it is seen
        rim.push(...v); rimGr.push(...(end ? [v[1] - cy, v[2], 0, 9] : [v[0], v[1], v[2], 10])); rimCol.push(endC.r * k, endC.g * k, endC.b * k);
      }
    }
  };
  const ring = (i0: number) => Array.from({ length: NT + 1 }, (_, j) => i0 * (NT + 1) + j);
  strip(ring(0), true); strip(ring(NX), true);
  if (!full) for (const j of [0, NT]) strip(Array.from({ length: NX + 1 }, (_, k) => k * (NT + 1) + j), false);
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rimCol, 3));
  rg.setAttribute('aGrit', new THREE.Float32BufferAttribute(rimGr, 4)); rg.computeVertexNormals();
  return mergeGeometries([o.g.toNonIndexed(), i.g.toNonIndexed(), rg])!;
}

// ---------- Caves ----------
/** A shallow water / feeding dish, lathed: wall, rolled rim, floor, and a clear slightly blue water surface (a darker
 *  ring at the wall where it climbs in a meniscus, a pale line at the rim of the water). Width = s, height 0.2 s. */
function dishShape(variant: string, seed: number, s: number) {
  const r = rng(seed * 5 + 3), stone = variant === 'stonedish', R = s / 2, H = 0.2 * s, wall = Math.max(1.6, 0.045 * s), nz = waves(r, 4);
  const body = stone ? [C('#7d8084'), C('#9a9c9c')] : [C('#c9633c'), C('#e8e0cf')], inner = stone ? C('#8f9296') : C('#efe8d8'), glaze = stone ? C('#8c8f92') : C('#35607a');
  const level = 0.84 * H, floorY = 0.1 * H, parts: THREE.BufferGeometry[] = [];
  const lathe = (pts: [number, number][], col: (q: THREE.Vector3) => THREE.Color, flip: boolean) => {
    let g: THREE.BufferGeometry = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), 48);
    if (flip) g = inward(g); else g.computeVertexNormals();
    return paint(clean(g, true), col);
  };
  const out: [number, number][] = [[0.001, 0], [R * 0.55, 0], [R * 0.8, 0.05 * H], [R * 0.96, 0.4 * H], [R, 0.9 * H], [R * 0.985, H]];
  const rim: [number, number][] = [[R * 0.985, H], [R - wall * 0.5, H * 1.03], [R - wall, H]];
  const inn: [number, number][] = [[R - wall, H], [R - wall * 1.6, 0.8 * H], [R * 0.78, 0.35 * H], [R * 0.5, floorY], [0.001, floorY]];
  parts.push(lathe(out, q => shade(body[0].clone().lerp(body[1], stone ? 0.1 + 0.2 * nz(q.clone().multiplyScalar(0.05)) : Math.max(0, q.y / H - 0.7) * 3), 1 + 0.06 * nz(q.clone().multiplyScalar(0.08))), false));
  parts.push(lathe(rim, () => shade(body[1], 0.95), false));
  parts.push(lathe(inn, q => shade(stone ? inner : glaze.clone().lerp(inner, 0.35), q.y > level ? 1.15 : 0.85), true));
  // the water: a flat disc, clear blue-green over the pale floor, brighter ring at the edge (the meniscus line)
  const rw = R - wall * 1.6 - (H * 0.8 - level) / (0.8 * H - 0.35 * H) * (R - wall * 1.6 - R * 0.78) ;
  const w = new THREE.CircleGeometry(rw, 48).rotateX(-Math.PI / 2).translate(0, level, 0);
  const ring = new THREE.RingGeometry(rw * 0.965, rw, 48).rotateX(-Math.PI / 2).translate(0, level + 0.15, 0);
  parts.push(paint(clean(w, true), q => C('#4a8fa8').lerp(C('#79b6c8'), Math.min(1, Math.hypot(q.x, q.z) / rw) ** 2 * 0.6).multiplyScalar(1 + 0.025 * nz(q.clone().multiplyScalar(0.12)))));
  parts.push(paint(clean(ring, true), () => C('#b8dde8')));
  // glaze and water are smooth (grit kind 0); a stone dish's own body takes the stone grain
  parts.forEach((g, i) => grit(g, stone && i < 3 ? 2 : 0, seed));
  return mergeGeometries(parts)!;
}
/** A rim planter (lane OG2): a box that sits on the glass edge of an open-top tank, hydroton in the top for the houseplant it carries,
 *  and the roots hanging from its bottom down into the water. Width = s, height 0.4 s, depth 0.45 s; the roots run on below y = 0
 *  (0.35 .. 1 s long, so they reach the water from any rim). The box is black, white or terracotta by its seed. */
function planterShape(seed: number, s: number) {
  const r = rng(seed * 13 + 5), [w, h, d] = [s, 0.4 * s, 0.45 * s], wall = Math.max(2, 0.04 * s), nz = waves(r, 5);
  const body = [['#26292c', '#33373a'], ['#dedbd2', '#ece9e0'], ['#b3633a', '#c6764a']][seed % 3].map(C);
  const box = (bw: number, bh: number, bd: number, y: number) => new THREE.BoxGeometry(bw, bh, bd).translate(0, y + bh / 2, 0);
  const parts: THREE.BufferGeometry[] = [];
  parts.push(paint(clean(box(w * 0.96, h * 0.9, d * 0.96, 0), true), q => shade(body[0].clone().lerp(body[1], Math.max(0, q.y / h)), 1 + 0.03 * nz(q.clone().multiplyScalar(0.05)))));
  parts.push(paint(clean(box(w, h * 0.16, d, h * 0.84), true), () => shade(body[1], 0.96)));
  parts.push(paint(clean(box(w - 2 * wall, h * 0.05, d - 2 * wall, h * 0.97), true), q => C('#9a5632').lerp(C('#bf7a46'), 0.5 + 0.5 * nz(q.clone().multiplyScalar(0.3))))); // hydroton (clay pebbles, never soil: it would foul the water), a little proud of the rim
  const N = Math.round(18 + 22 * Math.min(1, s / 260));
  for (let i = 0; i < N; i++) {
    const x = (r() - 0.5) * w * 0.8, z = (r() - 0.5) * d * 0.8, len = s * (0.35 + 0.65 * r()), ph = r() * 6.28, sw = 0.05 + 0.1 * r();
    const pts = Array.from({ length: 6 }, (_, k) => V(x + Math.sin(ph + k * 1.1) * sw * len * k / 5, 2 - len * k / 5, z + Math.cos(ph * 1.3 + k * 0.9) * sw * len * k / 5));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, Math.max(0.5, 0.0075 * s) * (0.7 + 0.6 * r()), 4, false);
    const c = C('#e6dcc2').lerp(C('#c4b38c'), r() * 0.7);
    parts.push(paint(clean(g, true), q => shade(c, 1 - 0.25 * Math.min(1, -q.y / s))));
  }
  parts.forEach(g => grit(g, 0, seed));
  return mergeGeometries(parts)!;
}
function caveShape(variant: string, seed: number, size: number) {
  if (variant === 'dish' || variant === 'stonedish') return dishShape(variant, seed, size);
  if (variant === 'planter') return planterShape(seed, size);
  const r = rng(seed * 7 + 11), s = size;
  if (variant === 'tube') {
    const rad = 0.21 * s, outer = C('#b0603a'), inner = C('#6a3a24'), nz = waves(r, 4);
    const o = new THREE.CylinderGeometry(rad, rad, s, 24, 1, true), i = inward(new THREE.CylinderGeometry(rad * 0.84, rad * 0.84, s, 24, 1, true));
    const parts = [paint(o, q => shade(outer, 1 + 0.08 * nz(q.clone().multiplyScalar(0.05)))), paint(i, () => inner)];
    for (const y of [-s / 2, s / 2]) { const ring = new THREE.RingGeometry(rad * 0.84, rad, 24).rotateX(y > 0 ? -Math.PI / 2 : Math.PI / 2).translate(0, y, 0); parts.push(paint(ring, () => shade(outer, 0.9))); }
    const g = mergeGeometries(parts.map(q => clean(q, true)))!;
    return g.rotateZ(Math.PI / 2).translate(0, rad, 0);
  }
  if (variant === 'coconut') {
    const rad = s / 2, outer = C('#4e3423'), inner = C('#7a5a3a'), fib = waves(r, 5);
    // doorway: a rounded-square opening with a slightly ragged, hand-broken rim. The shell is a (azimuth x elevation) grid whose
    // columns start at the doorway edge instead of the equator, so the rim is one smooth polyline (no triangle sawtooth).
    const N = 120, M = 40, th0 = 0.42, epsTop = 0.58, ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    const edge = (j: number) => { // elevation (rad) of the shell edge at column j (0 = equator)
      const t = ((j / N + 0.5) % 1 - 0.5) * 2 * Math.PI, u = Math.abs(t) / th0;
      if (u >= 1) return 0;
      const rg = 0.03 * Math.sin(t * 17 + ph[0]) + 0.014 * Math.sin(t * 37 + ph[1]) + 0.005 * Math.sin(t * 61 + ph[2]);
      return Math.max(0, epsTop * Math.pow(1 - Math.pow(u, 4), 0.25) + rg * Math.min(1, (1 - u) * 6));
    };
    const half = (k: number, flip: boolean) => {
      const pos: number[] = [], idx: number[] = [];
      for (let j = 0; j <= N; j++) {
        const t = (j % N) / N * Math.PI * 2, h = edge(j);
        for (let i = 0; i <= M; i++) { const e = h + (Math.PI / 2 - h) * i / M; pos.push(rad * k * Math.cos(e) * Math.sin(t), rad * k * Math.sin(e) * 0.92, rad * k * Math.cos(e) * Math.cos(t)); }
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) {
        const a0 = j * (M + 1) + i, b0 = (j + 1) * (M + 1) + i, c0 = b0 + 1, d0 = a0 + 1;
        idx.push(...(flip ? [a0, d0, b0, b0, d0, c0] : [a0, b0, d0, b0, c0, d0]));
      }
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      g = mergeVertices(g); g.computeVertexNormals();
      return g;
    };
    // winding: the outer shell's face normals must point away from the centre; the inner shell takes the opposite
    const facing = (g: THREE.BufferGeometry) => { const p0 = g.attributes.position, n0 = g.attributes.normal, m = Math.floor(p0.count / 3); return p0.getX(m) * n0.getX(m) + p0.getY(m) * n0.getY(m) + p0.getZ(m) * n0.getZ(m) > 0; };
    let o = half(1, false); const fl = !facing(o); if (fl) o = half(1, true);
    const i = half(0.93, !fl);
    // shell thickness: a rim strip along the edge loop of the outer half, joined to the inner half
    const rim: number[] = [];
    for (let j = 0; j < N; j++) {
      const P = (k: number, jj: number) => { const t = (jj % N) / N * Math.PI * 2, h = edge(jj); return [rad * k * Math.cos(h) * Math.sin(t), rad * k * Math.sin(h) * 0.92, rad * k * Math.cos(h) * Math.cos(t)]; };
      const a = P(1, j), b = P(1, j + 1), c = P(0.93, j), d = P(0.93, j + 1);
      rim.push(...a, ...c, ...b, ...b, ...c, ...d, ...a, ...b, ...c, ...b, ...d, ...c); // both windings: faces whichever way the camera sees it
    }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3)); rg.setIndex([...Array(rim.length / 3).keys()]); rg.computeVertexNormals();
    paint(o, q => shade(outer, 1 + 0.14 * Math.sin(Math.atan2(q.z, q.x) * 40 + 3 * fib(q.clone().multiplyScalar(0.05)))));
    paint(i, () => inner);
    paint(rg, () => shade(inner, 0.78));
    return mergeGeometries([o, i, rg])!;
  }
  if (variant in SHELLS) return shellShape(variant, seed, size);
  // arch: half a rough torus standing on its two feet
  const tr = 0.16 * s, R0 = 0.5 * s - tr, g0 = new THREE.TorusGeometry(R0, tr, 9, 30, Math.PI), nz = waves(r), p = g0.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.y, v.x), c = V(Math.cos(a) * R0, Math.sin(a) * R0, 0), d = v.clone().sub(c);
    d.multiplyScalar(1 + 0.25 * nz(v.clone().multiplyScalar(2.2 / s * 3)));
    v.copy(c).add(d.setZ(d.z * 1.4));
    p.setXYZ(i, v.x, Math.max(0, v.y), v.z);
  }
  const g = clean(g0, false), base = C(r() < 0.5 ? STONE.seiryu[0] : '#7d7064'), mot = waves(r, 5);
  g.computeVertexNormals();
  return paint(g, q => shade(base, 1 + 0.16 * mot(q.clone().multiplyScalar(0.05))));
}

// ---------- Plants ----------
// ---------- Grit shader ----------
/** Fragment code: gritK() = how much darker or lighter this pixel of a solid is, from vGrit (see grit()). Detail finer than
 *  about a pixel fades out (px = mm per pixel), so distant pieces do not shimmer. */
const GRIT = `varying vec4 vGrit;
float gHt = 0.0;  // gritK's height field (mm), for gritN
uniform mediump sampler3D gNoiseT;
uniform mediump sampler3D gCellT;
// random numbers from the baked tables (render/gritTex.ts), not hashed here: the D3D compiler inlines every hash, which
// made this the slowest program to link and most of the reef's GPU time (lane SG)
float gH(vec3 id) { return texelFetch(gNoiseT, ivec3(id) & ${NOISE_N - 1}, 0).r; }  // id: whole numbers
// value noise: one trilinear fetch at the lattice cell plus the smoothstepped fraction = the 8-corner smoothstep blend
float gN(vec3 x) { vec3 i = floor(x), f = fract(x); return textureLod(gNoiseT, (i + f * f * (3.0 - 2.0 * f) + 0.5) / ${NOISE_N}.0, 0.0).r; }
float gF(vec3 p) { float a = 0.0, w = 0.5; for (int k = 0; k < 3; k++) { a += w * gN(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); w *= 0.5; } return a / 0.875; }
// distance to the nearest cell border of a jittered grid: zero along a network of cracks
float gEdge(vec3 p) {
  vec3 i = floor(p), f = fract(p); ivec3 c = ivec3(i); float d1 = 8.0, d2 = 8.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(x, y, z), o = texelFetch(gCellT, (c + ivec3(x, y, z)) & ${CELL_N - 1}, 0).rgb;
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return d2 - d1;
}
float gFade(float f, float px) { return 1.0 - smoothstep(0.4, 0.9, px * f); }
// turned off the grid axes, so thresholded spots come out round instead of square (stone and clay only: wood keeps its grain axis)
const mat3 gR = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
// a line where e < w, antialiased, thinning out (instead of shimmering) once it is under a pixel wide
float gLine(float e, float w) { float fw = fwidth(e) + 1e-4; return (1.0 - smoothstep(max(w - fw, 0.0), w + fw, e)) * min(1.0, 2.0 * w / fw); }
// a groove's depth profile where e < w (relief): fades out once it is under ~3 pixels wide, where its slope would
// only step along the line in 2 x 2 pixel blocks (a dotted line)
float gGroove(float e, float w) { return (1.0 - smoothstep(0.0, w, e)) * clamp(w / (3.0 * fwidth(e) + 1e-4) - 0.5, 0.0, 1.0); }
float gStone(vec3 p, float px, float rough, float cracks) {
  float fine = (gF(p * 0.4) - 0.5) * gFade(0.4, px), broad = gF(p * 0.07 + 3.0) - 0.5;
  float nP = gN(p * 0.5 + 5.0), nK = gN(p * 0.18 + 2.0);
  float pit = smoothstep(0.64, 0.8, nP) * gFade(0.5, px), pock = smoothstep(0.68, 0.84, nK);
  float pockH = smoothstep(0.6, 0.9, nK);  // relief: the pit noises themselves, unthresholded (thresholded spots embossed into stamped rims)
  float rd = 1.0 - abs(gN(p * 0.055 + 17.0) * 2.0 - 1.0);  // mid relief (lane HS): ridges and hollows ~1/2 in across
  float k = 1.0 + fine * 0.24 + broad * 0.2 + (rd - 0.5) * 0.1;
  k *= 1.0 - 0.45 * rough * pit;  // pits
  k *= 1.0 - 0.3 * rough * pock;  // bigger pocks
  vec3 q = p * 0.026 + 0.7 * vec3(gN(p * 0.07), gN(p * 0.07 + 3.1), gN(p * 0.07 + 7.7));
  float e = gEdge(q), m = smoothstep(0.5, 0.68, gN(p * 0.02 + 13.0)) * smoothstep(0.3, 0.55, gN(p * 0.06 + 21.0)) * cracks, c = gLine(e, 0.03) * m;
  float lip = (1.0 - smoothstep(0.03, 0.1, e)) * m * gFade(0.12, px);
  gHt = 0.12 * fine + 3.0 * broad + 2.4 * (rd - 0.5) * (0.6 + 0.4 * rough) - rough * (1.4 * (nK - 0.5) + 0.5 * (nP - 0.5) * gFade(0.5, px) + 0.5 * pockH * pockH) - 1.2 * gGroove(e, 0.05) * m;
  return k * (1.0 + 0.1 * lip * (1.0 - c)) * (1.0 - 0.62 * c);
}
float gWood(vec3 g) {
  float s = g.x, th = g.y, r = max(g.z, 0.5);
  float px = length(fwidth(vec3(s, r * cos(th), r * sin(th))));
  // knots: at most one per cell (55 mm along, a third of the way round): dark core, rings, the grain bent around it
  float core = 0.0, ring = 0.0, warp = 0.0, cs = 55.0, i0 = floor(s / cs);
  for (int a = -1; a <= 1; a++) for (int j = 0; j < 3; j++) {
    vec3 id = vec3(i0 + float(a), float(j), 3.0);
    if (gH(id + vec3(41, 9, 0)) > 0.42) continue;
    float sc = (id.x + 0.2 + 0.6 * gH(id + vec3(0, 5, 1))) * cs, tc = (float(j) + gH(id + vec3(17, 3, 2))) * 2.094395;
    float dt = mod(th - tc + 3.14159, 6.28318) - 3.14159, sz = r * (0.22 + 0.3 * gH(id + vec3(63, 1, 4)));
    float dd = length(vec2((s - sc) / (sz * 1.7), dt * r / sz));
    core = max(core, 1.0 - smoothstep(0.5, 0.75, dd));
    ring = max(ring, (1.0 - smoothstep(0.9, 2.4, dd)) * (0.5 + 0.5 * sin(dd * 9.0)));
    warp += exp(-dd * dd * 0.25) * sign(dt) * 0.9 * sz / r;
  }
  float t2 = th + warp;
  vec3 c = vec3(s, r * cos(t2), r * sin(t2));
  float st = (gN(vec3(s * 0.02, c.y * 0.28, c.z * 0.28)) - 0.5) * gFade(0.3, px), wx = gF(vec3(s * 0.006, c.y * 0.15, c.z * 0.15)) - 0.5;
  float gr = gN(vec3(s * 0.012, c.y * 0.18, c.z * 0.18) + 23.0) - 0.5;  // relief only (lane HS): soft ridges along the grain
  float k = 1.0 + st * 0.2    // grain streaks
              + wx * 0.22;    // weathered patches
  float e = abs(gN(vec3(s * 0.009, c.y * 0.28, c.z * 0.28) + 5.0) * 2.0 - 1.0);             // splits along the grain
  float m = smoothstep(0.45, 0.65, gN(vec3(s * 0.011, c.y * 0.05, c.z * 0.05) + 9.0));
  k *= 1.0 - 0.6 * gLine(e, 0.045) * m;
  float fib = abs(gN(vec3(s * 0.01, c.y * 0.32, c.z * 0.32) + 41.0) * 2.0 - 1.0) * (0.4 + 0.9 * gN(vec3(s * 0.004, c.y * 0.06, c.z * 0.06) + 7.0));  // fibres: sharp-bottomed grooves between rounded ridges
  gHt = 0.25 * st + 1.6 * wx + 2.4 * gr * gFade(0.15, px) + 0.9 * (fib - 0.5) * gFade(0.3, px) - 0.9 * gGroove(e, 0.07) * m + 0.9 * core - 0.25 * ring;
  return k * (1.0 - 0.22 * ring - 0.5 * core) * clamp(1.0 + 0.1 * gHt, 0.72, 1.2);  // grooves of the relief darker, ridges lighter (lane HS)
}
float gritK() {
  int t = int(vGrit.w + 0.5); vec3 p = vGrit.xyz; float px = length(fwidth(p)), k = 1.0; vec3 q = gR * p; gHt = 0.0;
  float tx = vGrit.w - float(t);  // the piece's Texture setting (HG1): -0.4 smooth .. 0 its own .. 0.4 rough
  if (t == 15) { p = vec3(p.x, atan(p.z, p.y), length(p.yz)); t = 6; }  // solid wood (woodsdf.ts): (along, u, v) round the limb
  // stones 1-5 share ONE gStone call (roughness and cracks picked first): the D3D compiler inlines each call site, and
  // five copies of its crack search made this program take 10-22 s to link on a first visit (lane E1 / EF1)
  if ((t >= 1 && t <= 5) || t == 13 || t == 14 || t == 16) {
    float rough = t == 1 ? 0.25 : t == 2 ? 0.6 : t == 3 ? 1.1 : t == 4 ? 1.4 : t == 13 ? 1.3 : t == 14 ? 1.6 : t == 16 ? 1.7 : 0.4, cracks = t == 1 ? 0.3 : t == 2 ? 1.0 : t == 3 ? 0.6 : t == 4 ? 0.35 : t == 13 ? 0.15 : t == 14 ? 0.2 : t == 16 ? 0.04 : 0.5;
    k = gStone(q, px, rough * (1.0 + 2.2 * tx), cracks * (1.0 + 1.5 * tx));
    if (t == 5) {  // slate: fissures along the layers over the fine grain
      float e = abs(gN(vec3(p.x * 0.02, p.y * 0.35, p.z * 0.02)) * 2.0 - 1.0), m = smoothstep(0.4, 0.6, gN(p * 0.03 + 4.0));
      k *= 1.0 - 0.55 * gLine(e, 0.05) * m;
    }
  }
  else if (t == 6) {
    k = 1.0 + (gWood(p) - 1.0) * (1.0 + 1.6 * tx);
    if (tx > 0.0) {  // bark: furrows along the grain, deeper the rougher
      float s = p.x, th = p.y, rr = max(p.z, 0.5), e = abs(gN(vec3(s * 0.025, rr * cos(th) * 0.5, rr * sin(th) * 0.5) + 31.0) * 2.0 - 1.0);
      k *= 1.0 - 1.6 * tx * gLine(e, 0.16) * gFade(0.5, px);
      gHt -= 3.0 * tx * gGroove(e, 0.2) * gFade(0.5, px);
    }
  }
  else if (t == 7) k = (1.0 + (gF(q * 0.4) - 0.5) * 0.34 * gFade(0.4, px) + (gF(q * 0.05) - 0.5) * 0.3   // clay grain and firing blotches
                   + 0.18 * smoothstep(0.74, 0.84, gN(q * 0.5 + 9.0)) * gFade(0.5, px))                    // pale grit
                   * (1.0 - 0.4 * smoothstep(0.7, 0.8, gN(q * 0.45 + 2.0)) * gFade(0.45, px));             // pinholes
  else if (t == 8) k = 1.0 + (gN(vec3(p.x * 0.7, p.y * 0.05, p.z * 0.7)) - 0.5) * 0.5 * gFade(0.6, px) + (gF(p * 0.1) - 0.5) * 0.2;
  else if (t == 9) { float d = length(p.xy); k = (0.7 + 0.14 * sin(d * 2.6 + 2.0 * gN(p * 0.4))) * (1.0 - 0.5 * gLine(abs(gN(vec3(atan(p.y, p.x) * 3.0, 0.0, 1.0)) * 2.0 - 1.0), 0.06)); }
  else if (t == 10) k = 1.0 + (gF(p * 0.3) - 0.5) * 0.22 * gFade(0.6, px);
  else if (t == 11) k = (1.0 + (gF(q * 0.08) - 0.5) * 0.2 + (gN(q * 0.45) - 0.5) * 0.18 * gFade(0.45, px))   // hard coral: mottling, corallite cups
                   * (1.0 - 0.3 * smoothstep(0.6, 0.72, gN(q * 0.7 + 3.0)) * gFade(0.7, px));
  else if (t == 12) k = 1.0 + (gF(q * 0.06) - 0.5) * 0.18 + 0.22 * smoothstep(0.55, 0.7, gN(q * 0.6 + 5.0)) * gFade(0.6, px); // soft: pale polyp fuzz
  // relief (lane HS): the same detail as a height field in mm, darker = deeper (pits, cracks, bark furrows, grain);
  // gritN bends the lighting normal by its slope, so the key light picks the detail out instead of it being paint only
  bool own = (t >= 1 && t <= 6) || t == 13 || t == 14 || t == 16;  // stones and wood set gHt themselves
  if (!own) gHt = t == 9 ? 0.0 : (k - 1.0) * (t == 7 ? 0.6 : t >= 11 ? 0.8 : 1.0);
  gHt *= 1.0 + 1.5 * tx;
  return k;
}
// R416 pass 2 (?reef1=2): live rock (kind 16) recoloured per pixel. The vertex colours carry the coralline patches
// (render/coral3d.ts rockGeo1: red-magenta over green-tan, so red/green picks them out) at ~5 mm vertex spacing, which
// read as soft blobs; here their edges break into crust spots and satellite dots ~1-4 mm across, the crust gets its
// grain, and bare rock a mottled green-olive biofilm (photos: research/screens/R416/README.md). Every other kind: c unchanged.
vec3 gritC(vec3 c) {
  if (int(vGrit.w + 0.5) != 16) return c;
  vec3 p = gR * vGrit.xyz; float px = length(fwidth(vGrit.xyz));
  float lum = dot(c, vec3(0.299, 0.587, 0.114)) + 1e-4, w = smoothstep(1.2, 1.9, c.r / max(c.g, 1e-3));
  float fd = gFade(0.3, px), n = 0.65 * (gN(p * 0.3) - 0.5) + 0.35 * (gN(p * 0.75 + 2.0) - 0.5);  // spots ~1.5-3 mm
  float crust = smoothstep(0.45, 0.55, 0.7 * w + 2.0 * n * fd + 0.08);                                      // patch edges in spots, bare holes inside
  float dots = smoothstep(0.7, 0.75, gN(p * 0.8 + 7.0)) * smoothstep(0.02, 0.3, w) * (1.0 - w) * gFade(0.8, px); // satellite dots
  vec3 bare = lum * vec3(1.1, 1.0, 0.8), cor = lum * vec3(1.75, 0.62, 0.95);
  vec3 o = mix(c, bare, clamp(w - crust, 0.0, 1.0));
  o = mix(o, cor, dots * 0.85);
  o *= 1.0 + crust * (gN(p * 0.6 + 3.0) - 0.5) * 0.4 * gFade(0.6, px);                                       // crust grain
  float film = smoothstep(0.42, 0.6, gF(p * 0.09 + 11.0)) * (1.0 - max(crust, dots));
  return mix(o, lum * vec3(0.78, 1.0, 0.6), 0.55 * film);                                                     // biofilm
}
// the normal n bent by the slope of gHt across the screen (Mikkelsen's bump mapping from derivatives, no tangents
// needed); P = the world position in mm. Slopes are capped so sub-pixel noise cannot flip a facet.
vec3 gritN(vec3 n, vec3 P) {
  vec3 dx = dFdx(P), dy = dFdy(P), r1 = cross(dy, n), r2 = cross(n, dx);
  float det = dot(dx, r1), hx = dFdx(gHt), hy = dFdy(gHt);
  vec3 g = sign(det) * (hx * r1 + hy * r2);
  float ad = abs(det), gl = length(g);
  if (gl > 1.4 * ad) g *= 1.4 * ad / gl;
  return normalize(ad * n - g);
}
`;

// ---------- Caches and assembly ----------
/**
 * Hardscape may pass through the glass (Nathan 2026-10-12): whatever lies outside the inner glass surface is not drawn,
 * so a piece pushed into a pane looks cut off by it. One material per tank outline: a clipping plane on each straight run
 * of the footprint (all outlines are convex) and one under the floor; a bowl clips to its sphere in the shader instead,
 * below the opening (its walls flare past the floor disc). Needs the renderer's localClippingEnabled.
 */
const glassMats = new Map<string, THREE.MeshBasicMaterial>();
/** A plant whose base is up at the rim (on a planter, lane OG2): above the glass, so the glass does not cut it and no lid or water level shapes it. `y` = its base above the floor. */
export const rimmed = (T: Tank, y: number) => y >= T.H - 30;
/** How far the houseplants on rim planters stand above the tank's top, mm (0 = none): the framing counts it, so the camera shows the whole garden (vines hang down, so they do not count). */
export function rimHeadroom(S: TankSetup): number {
  const T = S.tank; let top = 0;
  for (const it of S.items) {
    if (!(it.kind === 'plant' && !isVine(it.variant)) || it.lift <= 0) continue;
    const y = groundHeight(S, T, it.x, it.depth) + it.lift;
    if (rimmed(T, y)) top = Math.max(top, y + itemDims(it)[1] - T.H);
  }
  return Math.min(top, T.H);
}
const glassKey = (T: Tank) => `${shapeOf(T)}|${T.L}|${T.D}|${T.H}|${T.sides}|${T.sideLens}|${T.bowMin}|${T.bowlFloor}|${T.bowlTop}|${T.frontBulge}`;
/** The clipping planes and the bowl's sphere cut (a shader patch adding vGlassW) for one tank outline; `vary` alone
 *  declares what the cut needs without cutting (the cap's count passes). */
function glassClip(T: Tank) {
  const bowl = shapeOf(T) === 'bowl', planes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  // keep where -((x - a.x) n.x + (depth - a.d) n.d) >= 0, i.e. insideBy; world z = -depth
  if (!bowl) for (const e of footprint(T).edges) planes.push(new THREE.Plane(new THREE.Vector3(-e.n[0], 0, e.n[1]), e.a[0] * e.n[0] + e.a[1] * e.n[1]));
  const b = bowl ? bowlDims(T) : null;
  const uC = { value: new THREE.Vector3(T.L / 2, b?.c ?? 0, -T.D / 2) }, uR = { value: b?.R ?? 1e9 }, uTop = { value: b?.H ?? 0 };
  const vary = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, { uC, uR, uTop });
    sh.vertexShader = 'varying vec3 vGlassW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vGlassW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vGlassW;\nuniform vec3 uC;\nuniform float uR;\nuniform float uTop;\n' + sh.fragmentShader;
  };
  const patch = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    vary(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (vGlassW.y < uTop && distance(vGlassW, uC) > uR) discard;');
  };
  return { planes, patch, vary };
}
/** The hardscape's grain and algae, and its inside (seen where the glass cuts it open) drawn darker by `k`. */
const solidLook = (k: number) => (sh: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(sh.uniforms, gritUniforms());
  sh.vertexShader = 'attribute vec4 aGrit;\nvarying vec4 vGrit;\nattribute float aNoAlg;\nvarying float vNoAlg;\n' + sh.vertexShader.replace('vGlassW = ', 'vGrit = aGrit; vNoAlg = aNoAlg; vGlassW = ');
  // condition view (lane AL, render/algae.ts): algae keyed to the piece's seeded local position, none on corals
  sh.fragmentShader = 'varying float vNoAlg;\n#define ALG_MASK (1.0 - vNoAlg)\n#define ALG_POS vGrit.xyz\n' + GRIT + sh.fragmentShader
    .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = gritC(diffuseColor.rgb) * gritK();')
    .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n  if (!gl_FrontFacing) gl_FragColor.rgb *= ${k.toFixed(2)};`);
};
/** The solid material's glass clip planes and pre-lighting patch, for a material of its own (the textured 3D backdrop, render/backdrop.ts). */
export function solidParts(T: Tank) {
  const { planes, patch } = glassClip(T), look = solidLook(0.55);
  return { planes, pre: (sh: THREE.WebGLProgramParametersWithUniforms) => { patch(sh); look(sh); } };
}
/**
 * R416 pass 3 (?reef1=3): a tone step for reef pieces after the light, as the plants have (PLANT_TONE): corals (grit 11,
 * 12) get a saturation lift (under a reef light their pigments and fluorescence read rich in the photos, not pastel) with
 * a knee that tames only the most saturated pixels, and an exposure; live rock (16) an exposure only; both darker toward
 * the substrate (the rockwork shades its own base). Values as uniforms of one shared object; `?reeftone=sat:1.3;low:0.7`
 * tries others on a dev page. Off (no flag): the block is not compiled in, the solid shader is the old one.
 */
export const REEFTONE = { sat: 1.3, ks: 0.82, rs: 0.45, coral: 0.95, rock: 0.92, low: 0.68 };
if (import.meta.env?.DEV && typeof location !== 'undefined') for (const kv of (new URLSearchParams(location.search).get('reeftone') ?? '').split(';').filter(Boolean)) { const [k, x] = kv.split(':'); if (k in REEFTONE) (REEFTONE as Record<string, number>)[k] = +x; }
const reefTonePost = (sh: THREE.WebGLProgramParametersWithUniforms) => {
  const f = (x: number) => x.toFixed(3), R = REEFTONE;
  sh.fragmentShader = sh.fragmentShader.replace('if (uMapOn > 0.5 && uSub > 0.5)', `{ int rtK = int(vGrit.w + 0.5);
  if (rtK == 11 || rtK == 12 || rtK == 16) { vec3 rtW = vec3(0.2126, 0.7152, 0.0722); bool rtC = rtK != 16;
    vec3 rtX = rtC ? max(mix(vec3(dot(outgoingLight, rtW)), outgoingLight, ${f(R.sat)}), 0.0) : outgoingLight;
    float rtM = max(rtX.r, max(rtX.g, rtX.b)), rtS = rtM > 1e-4 ? (rtM - min(rtX.r, min(rtX.g, rtX.b))) / rtM : 0.0;
    if (rtS > ${f(R.ks)}) rtX = mix(vec3(dot(rtX, rtW)), rtX, (${f(R.ks)} + (rtS - ${f(R.ks)}) * ${f(R.rs)}) / rtS);
    outgoingLight = rtX * (rtC ? ${f(R.coral)} : ${f(R.rock)}) * mix(${f(R.low)}, 1.0, smoothstep(0.0, 0.55, vAqP.y / max(uWater.y, 1.0))); } }
  if (uMapOn > 0.5 && uSub > 0.5)`);
};
export function solidMaterial(T: Tank) {
  const k = glassKey(T);
  let m = glassMats.get(k);
  if (m) return m;
  const { planes, patch } = glassClip(T), look = solidLook(0.55);
  // both sides drawn: where the glass cuts a piece open its inside shows, darker (a piece crossing the glass is capped
  // over that, `capPasses`; this is what shows where no cap is drawn)
  m = new THREE.MeshBasicMaterial({ vertexColors: true, clippingPlanes: planes, side: THREE.DoubleSide });
  // the lighting pass (render/lighting.ts aqPatch) takes over onBeforeCompile and runs userData.pre first
  const pre = (sh: THREE.WebGLProgramParametersWithUniforms) => { patch(sh); look(sh); };
  m.onBeforeCompile = pre;
  m.customProgramCacheKey = () => REEF1.v3 ? 'glass-clip-rt' : 'glass-clip';
  Object.assign(m.userData, { keep: true, solid: true, pre }, REEF1.v3 ? { post: reefTonePost } : {});
  return remember(glassMats, k, m, 16, x => x.dispose());
}

/**
 * The cut face (Nathan 2026-10-15): through the opening the glass leaves, the camera saw the piece's inside (its back
 * faces), a hollow shell from any angle but head-on. A piece crossing the glass is capped (stencil capping): along each
 * sightline, from where it enters the kept region (the last clipping plane or the bowl's sphere it crosses from outside;
 * `ENTRY`), two passes count the piece's surfaces (back faces +1, front faces -1, no depth test), which leaves the
 * stencil non-zero exactly where that entry point is inside the piece; there the piece's back faces draw the flat cap:
 * lit at the entry point with the glass's outward normal (render/lighting.ts reads vAqP / vAqN, here plain variables set
 * at the top of main()), at its depth (a carpet or the gravel reaching inside stays hidden), clearing the stencil. Each
 * piece's passes run one after the other (renderOrder), after the opaque scene and before the overlays drawn on top.
 * Needs the renderer's stencil buffer (render/viewer.ts sets `capping.on`).
 */
const ENTRY = `
// the sightline camera -> this fragment (at s = 1): where it enters the kept region (s; -1: the camera is inside), and
// the glass's outward normal there; 2 (past the fragment) where the sightline never enters it (it leaves through a pane the
// camera is inside of before it crosses the last one it is outside of: past a corner)
float glassEntry(out vec3 n) {
  float t = -1.0, tOut = 1e9; n = vec3(0.0, 0.0, 1.0);
#if NUM_CLIPPING_PLANES > 0
  // view space, camera at the origin: kept where dot(n, q) + c >= 0 (three's clippingPlanes, q = -vClipPosition)
  vec3 q = -vClipPosition;
  for (int i = 0; i < NUM_CLIPPING_PLANES; i++) {
    vec4 pl = clippingPlanes[i]; float dn = dot(pl.xyz, q);
    if (pl.w < 0.0 && dn > 0.0) { float s = -pl.w / dn; if (s > t) { t = s; n = -pl.xyz * mat3(viewMatrix); } }
    else if (pl.w >= 0.0 && dn < 0.0) tOut = min(tOut, -pl.w / dn);
  }
#endif
  vec3 o = cameraPosition, v = vGlassW - o, oc = o - uC;
  float a = dot(v, v), b = dot(oc, v), c = dot(oc, oc) - uR * uR, disc = b * b - a * c;
  if (c > 0.0 && disc > 0.0) { float s = (-b - sqrt(disc)) / a; if (s > t && o.y + s * v.y < uTop) { t = s; n = o + s * v - uC; } }
  n = normalize(n);
  return t > tOut ? 2.0 : t;
}
`;
const capShader = (sh: THREE.WebGLProgramParametersWithUniforms) => {
  sh.fragmentShader = sh.fragmentShader
    .replace('varying vec3 vAqP; varying vec3 vAqN;', 'varying vec3 vAqP; varying vec3 vAqN;\nuniform mat4 projectionMatrix;\nvec3 aqCapP; vec3 aqCapN;\n#define vAqP aqCapP\n#define vAqN aqCapN')
    .replace('void main() {', `${ENTRY}void main() {
#undef vAqP
#undef vAqN
  aqCapP = vAqP; aqCapN = vAqN;
#define vAqP aqCapP
#define vAqN aqCapN
  gl_FragDepth = gl_FragCoord.z;
  vec3 capN; float capT = glassEntry(capN);
  if (capT > 0.0 && capT <= 1.0) {
    aqCapP = mix(cameraPosition, vGlassW, capT); aqCapN = capN;
    vec4 cp = projectionMatrix * viewMatrix * vec4(aqCapP, 1.0); gl_FragDepth = 0.5 + 0.5 * cp.z / cp.w;
  } else discard; // no glass entry along this sightline (open top, camera inside the piece): nothing to cap, never show the piece's raw back faces`);
};
type CapMats = { front: THREE.MeshBasicMaterial; back: THREE.MeshBasicMaterial; cap: THREE.MeshBasicMaterial };
const capMats = new Map<string, CapMats>();
function capMaterials(T: Tank): CapMats {
  const k = glassKey(T), had = capMats.get(k);
  if (had) return had;
  const { planes, vary } = glassClip(T), look = solidLook(0.75);
  const count = (side: THREE.Side, op: THREE.StencilOp) => {
    // no colour: a blend keeping what is there (the viewer locks the colour mask on, so colorWrite: false would not hold)
    const m = new THREE.MeshBasicMaterial({ clippingPlanes: planes, side, depthWrite: false, depthTest: false,
      blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor,
      stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });
    // not cut at the glass: only what lies before the entry point is left out (past a pane the camera is inside of, the
    // piece still counts)
    m.onBeforeCompile = sh => {
      vary(sh);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', ENTRY + 'void main() {')
        .replace('#include <clipping_planes_fragment>', '{ vec3 capN; if (glassEntry(capN) > 1.0) discard; }');
    };
    m.customProgramCacheKey = () => 'glass-count';
    m.userData.keep = true;
    return m;
  };
  const cap = new THREE.MeshBasicMaterial({ vertexColors: true, clippingPlanes: planes, side: THREE.BackSide,
    stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilZFail: THREE.ZeroStencilOp, stencilZPass: THREE.ZeroStencilOp });
  // the cap draws the piece's far-side back faces, whose vertex colours carry the light baked for THEIR normals (facets of the
  // inside, so the cut face read as a hollow); the cap takes the albedo back out (aBake) and bakes in the light for its own
  // flat face, the glass's outward normal (the same 0.42 + 0.72 (n.L) + 0.08 n.y as bakedShape, LIGHT in the room's frame)
  // the cap is NOT cut at the glass: it is moved to the entry point anyway (capShader), and on a piece through two panes
  // (a front corner) the far side behind the cut lies past the other pane, so a cut cap had no fragment there (hollow)
  const pre = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    vary(sh); look(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', '');
    sh.vertexShader = 'attribute float aBake;\nvarying float vBake;\n' + sh.vertexShader.replace('vGlassW = ', 'vBake = aBake; vGlassW = ');
    sh.fragmentShader = 'varying float vBake;\n' + sh.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>\n  { vec3 Lw = normalize(vec3(${LIGHT.x.toFixed(5)}, ${LIGHT.y.toFixed(5)}, ${LIGHT.z.toFixed(5)})); diffuseColor.rgb *= (0.42 + 0.72 * max(0.0, dot(aqCapN, Lw)) + 0.08 * aqCapN.y) / max(vBake, 0.05); }`);
  };
  cap.onBeforeCompile = pre;
  cap.customProgramCacheKey = () => 'glass-cap';
  Object.assign(cap.userData, { keep: true, solid: true, pre, post: capShader });
  const out = { front: count(THREE.FrontSide, THREE.DecrementWrapStencilOp), back: count(THREE.BackSide, THREE.IncrementWrapStencilOp), cap };
  return remember(capMats, k, out, 16, x => { x.front.dispose(); x.back.dispose(); x.cap.dispose(); });
}
/** Whether pieces crossing the glass are capped: only where the renderer has a stencil buffer (render/viewer.ts). */
export const capping = { on: false };
const _box = new THREE.Box3(), _p = new THREE.Vector3(), _c = new THREE.Vector3();
/** The cap passes for solid piece `m` (placed) if its bounds cross the glass: children of it, never picked or exported.
 *  Each piece's three passes draw together, in an order set by its item `id`: a running count made an incremental build
 *  (one piece rebuilt, numbered last) stack two overlapping capped pieces differently from a full rebuild. */
function capPasses(m: THREE.Mesh, T: Tank, id: number) {
  const g = m.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  m.updateMatrix();
  _box.copy(g.boundingBox!).applyMatrix4(m.matrix);
  const { planes } = glassClip(T), bowl = shapeOf(T) === 'bowl' ? bowlDims(T) : null;
  if (bowl) _c.set(T.L / 2, bowl.c, -T.D / 2);
  let cut = false;
  for (let i = 0; i < 8 && !cut; i++) {
    _p.set(i & 1 ? _box.max.x : _box.min.x, i & 2 ? _box.max.y : _box.min.y, i & 4 ? _box.max.z : _box.min.z);
    cut = planes.some(pl => pl.distanceToPoint(_p) < 0) || (!!bowl && _p.y < bowl.H && _p.distanceTo(_c) > bowl.R);
  }
  if (!cut) return;
  if (!bowl) { // planar glass: the cut face is real geometry (render/stonecap.ts), whatever the renderer's buffers
    const inv = m.matrix.clone().invert(), q = m.quaternion.clone().invert();
    const cap = stoneCap(g, planes.slice(1).map(pl => pl.clone().applyMatrix4(inv)), LIGHT.clone().applyQuaternion(q), V(0, 1, 0).applyQuaternion(q));
    if (cap) { const o = new THREE.Mesh(cap, solidMaterial(T)); o.raycast = () => {}; o.userData.capPass = true; m.add(o); }
    return;
  }
  if (!capping.on) return; // a bowl's sphere cut is still stencil-capped
  const M = capMaterials(T), ro = 6 + (Math.abs(id) % 4000) * 2e-4;
  for (const [mat, r] of [[M.back, ro], [M.front, ro], [M.cap, ro + 1e-4]] as const) {
    const o = new THREE.Mesh(g, mat);
    o.renderOrder = r; o.raycast = () => {};
    Object.assign(o.userData, { capPass: true, nolight: mat !== M.cap });
    m.add(o);
  }
}
/** 3D plants are cut off at the glass the same way (a leaf arching past a pane stops at it), one material per outline;
 *  its shader shows each plant at its own growth (plant3d growShader, lane GR4). */
/** How much of a lamp behind a leaf shines through it (plantMaterial's `post`). */
const LEAF_GLOW = 0.5, LEAF_SHEEN = 0.35;
/** Plant tone (lane ART1, art-direction answer row 2): the leaves are painted at the fish's level but rendered twice as saturated and bright.
 *  EXPOSURE scales the lit leaf, SAT is how much of its colour stays (1 = as painted; the rest goes to its own grey), and a leaf near the
 *  substrate is LOW x as bright as one at the water line (the crown sits in the shade of its own leaves; smooth over the lower 70 % of the water). */
/** (`on` 0 = the block left out. The default is strip D (Nathan 2026-11-26, shown the six strips: "this one looks the best"): the original colours, only darker near the substrate (`low` 0.6). Strip B (`exposure 0.8, ks 0.9, rs 0.5`) is the in-between colour variant. `ks` / `rs`: a soft knee on saturation, above `ks` only `rs` of the excess stays; `kl` / `rl` the same on brightness: the milder variant that tames only the most saturated, brightest pixels.) */
export const PLANT_TONE = { on: 1, exposure: 1, sat: 1, low: 0.6, ks: 9, rs: 1, kl: 9, rl: 1 };
/** Leaf outline feathering (see plantMaterial's `post`): the alpha-to-coverage ramp's width in pixels, centred on the cut-off. */
export const PLANT_EDGE = { on: 1, px: 1.6 };
if (import.meta.env?.DEV) (globalThis as { __plantTone?: typeof PLANT_TONE }).__plantTone = PLANT_TONE; // (the shot scripts try other values: set, then `needsUpdate` on the plant materials)
/** Relief from the painted texture's luminance (plantMaterial's `post`): the bump height in mm per unit luminance, and how strongly the lamps' facing change shows. */
const LEAF_RELIEF = 6.0, LEAF_RELIEF_K = 1.8;
/** Review switch (lane PT): off = the plant shader without the glow and relief (frame-time A/B; set, then `needsUpdate` on the plant materials). */
export const plantFx = { on: true, /** lane PT's glow / relief / sheen block and the above-water haze fade, revived on the right anchor (lane ART1); OFF until Nathan has seen it */ glow: false };
if (import.meta.env?.DEV) (globalThis as { __plantFx?: typeof plantFx }).__plantFx = plantFx; // (the perf A/B reaches it from the page)
// dev pages only: `?plant=sat:0.9;glow:1` sets the plant tone constants and the glow switch at load (the shot scripts use it: a switch the app reads at load is the one that can be shown to work)
if (import.meta.env?.DEV && typeof location !== 'undefined') for (const kv of (new URLSearchParams(location.search).get('plant') ?? '').split(';').filter(Boolean)) {
  const [k, x] = kv.split(':');
  if (k === 'glow') plantFx.glow = x === '1'; else if (k === 'edge') PLANT_EDGE.on = +x; else if (k === 'edgepx') PLANT_EDGE.px = +x; else if (k in PLANT_TONE) (PLANT_TONE as Record<string, number>)[k] = +x;
}
const plantMats = new Map<string, THREE.MeshBasicMaterial>();
function plantMaterial(T: Tank, free = false, ownTex?: string) {
  const k = glassKey(T) + (free ? '|rim' : '') + (ownTex ? '|' + ownTex : '');
  let m = plantMats.get(k);
  if (m) return m;
  const { planes, patch } = glassClip(T);
  // above the rim (lane OG2) only the floor plane stays: leaves and vines spill past the glass and hang down its outside
  // (lane PT: the shared leaf atlas as `map`: a leaf's alpha is its outline; everything else samples a white texel)
  m = new THREE.MeshBasicMaterial({ vertexColors: true, map: ownTex ? ownAtlas(ownTex) : plantAtlas(), // (R182: a type with its own texture, the marimo)
    alphaTest: 0.5, alphaToCoverage: true, clippingPlanes: free ? planes.slice(0, 1) : planes });
  m.onBeforeCompile = sh => { patch(sh); growShader(sh); };
  m.customProgramCacheKey = () => (free ? 'plant-rim' : 'plant-clip') + (plantFx.glow ? '-glow' : '') + `-t${PLANT_TONE.on},${PLANT_TONE.exposure},${PLANT_TONE.sat},${PLANT_TONE.low},${PLANT_TONE.ks},${PLANT_TONE.rs},${PLANT_TONE.kl},${PLANT_TONE.rl}-e${PLANT_EDGE.on},${PLANT_EDGE.px}`;
  // above the water (an emersed stem or sword leaf, lane GR2) there is no water haze: it fades out over the first few
  // mm, so leaves lying at the surface keep theirs
  const post = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    // leaf outline (Nathan 2026-11-26, "why are the edges jagged?"): three's alpha-to-coverage ramp runs from the cut-off
    // up over ONE pixel's alpha change and only inward, so a blade's edge got about one in-between pixel and thin vallisneria
    // read as a staircase. Centred on the cut-off and EDGE_PX pixels wide instead: the 4x multisample coverage then
    // feathers the outline the way it does a mesh edge.
    if (PLANT_EDGE.on) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `{ float peW = max(fwidth(diffuseColor.a), 1e-4);
    diffuseColor.a = clamp((diffuseColor.a - alphaTest) / (${PLANT_EDGE.px.toFixed(2)} * peW) + 0.5, 0.0, 1.0);
    if (diffuseColor.a <= 0.0) discard; }`);
    if (plantFx.glow) sh.fragmentShader = sh.fragmentShader.replace('float aqF = smoothstep(0.0, 0.5, aqWP) * aqPk', '$& * (1.0 - smoothstep(uWater.y + 6.0, uWater.y + 14.0, vAqP.y))');
    // plant tone (lane ART1): last, after the light is shared out (lighting.ts's `outgoingLight /= aqM` rescales a brightly lit leaf back to
    // full strength, so an earlier exposure is undone) and after the water filter: exposure, a pull toward the leaf's own grey, darker low down.
    // (Matched on the light-map test that follows the water step: the one-line `vec3 aqLt = aqLight(); outgoingLight *= aqLt;` anchor the glow below uses no longer exists there.)
    if (PLANT_TONE.on) sh.fragmentShader = sh.fragmentShader.replace('if (uMapOn > 0.5 && uSub > 0.5)', `{ vec3 atW = vec3(0.2126, 0.7152, 0.0722); float atG = dot(outgoingLight, atW);
    vec3 atC = mix(vec3(atG), outgoingLight, ${PLANT_TONE.sat.toFixed(2)});
    float atM = max(atC.r, max(atC.g, atC.b)), atS = atM > 1e-4 ? (atM - min(atC.r, min(atC.g, atC.b))) / atM : 0.0;
    if (atS > ${PLANT_TONE.ks.toFixed(2)}) atC = mix(vec3(dot(atC, atW)), atC, (${PLANT_TONE.ks.toFixed(2)} + (atS - ${PLANT_TONE.ks.toFixed(2)}) * ${PLANT_TONE.rs.toFixed(2)}) / atS);
    float atL = dot(atC, atW);
    if (atL > ${PLANT_TONE.kl.toFixed(2)}) atC *= (${PLANT_TONE.kl.toFixed(2)} + (atL - ${PLANT_TONE.kl.toFixed(2)}) * ${PLANT_TONE.rl.toFixed(2)}) / atL;
    outgoingLight = atC * ${PLANT_TONE.exposure.toFixed(2)}
      * mix(${PLANT_TONE.low.toFixed(2)}, 1.0, smoothstep(0.0, 0.7, vAqP.y / max(uWater.y, 1.0))); }
  if (uMapOn > 0.5 && uSub > 0.5)`);
    // light through the leaf (lane PT step 6): a lamp on the far side of the blade from the eye shines through it, tinted by the
    // leaf's own colour, strongest looking toward the lamp (flat light: one soft key from above, as the fish have).
    // Relief (step 7): the painted texture's light and dark read as height (veins, blisters): the normal is tipped by the
    // screen-space gradient of the texel's luminance and the lamps' facing is redone with it (a flat white texel: no change).
    if (plantFx.glow) sh.fragmentShader = sh.fragmentShader.replace(/outgoingLight \*= aqLt;/, `$&
  {
    vec3 ptN = normalize(vAqN), ptV = normalize(cameraPosition - vAqP);
    vec3 sx = dFdx(vAqP), sy = dFdy(vAqP), r1 = cross(sy, ptN), r2 = cross(ptN, sx);
    float det = dot(sx, r1), ptH = dot(texture2D(map, vMapUv).rgb, vec3(0.3, 0.59, 0.11));
    vec3 gr = sign(det) * (dFdx(ptH) * r1 + dFdy(ptH) * r2), ptB = ptN;
    bool ptRel = dot(gr, gr) > 0.0;
    if (ptRel) ptB = normalize(abs(det) * ptN - ${LEAF_RELIEF.toFixed(2)} * gr);
    float ptT = 0.0, rel = 0.0, wS = 0.0, ptS = 0.0; vec3 ptL = vec3(0.0);
    // wet sheen: dark leaves are the glossy ones (anubias, buce, fern, crypt), pale ones stay matte; the highlight follows the relief normal
    float ptG = smoothstep(0.4, 0.06, ptH);
    if (uMode > 0.5 && uMode < 1.5) {
      ptL = uLCol * (uBright * uNorm * aqCastK); // in a cast shadow the leaf's glow and sheen go too (lane SH1)
      for (int i = 0; i < ${AQ_MAX}; i++) {
        if (i >= uEmN) break;
        vec4 e = uEm[i]; vec3 q = e.w > 0.0 ? vec3(clamp(vAqP.x, e.x - e.w, e.x + e.w), e.y, e.z) : e.xyz;
        vec3 tl = q - vAqP; float d = length(tl); vec3 ld = tl / max(d, 1.0);
        float cone = pow(max(ld.y, 0.0), uBeamM), r = d / uRef, w = cone * (e.w > 0.0 ? 1.0 / (1.0 + r) : 1.0 / (1.0 + r * r));
        ptT += w * max(-dot(ptN, ld), 0.0) * (0.35 + 0.65 * max(dot(-ptV, ld), 0.0));
        ptS += w * pow(max(dot(ptB, normalize(ld + ptV)), 0.0), 48.0);
        if (ptRel) { rel += w * (abs(dot(ptB, ld)) - abs(dot(ptN, ld))); wS += w; }
      }
    } else if (uMode < 0.5) {
      vec3 ld = normalize(vec3(-0.2, 1.0, 0.35)); ptL = vec3(1.0);
      ptT = 0.6 * max(-dot(ptN, ld), 0.0) * (0.35 + 0.65 * max(dot(-ptV, ld), 0.0));
      if (ptRel) { rel = abs(dot(ptB, ld)) - abs(dot(ptN, ld)); wS = 1.0; }
      ptS = 0.6 * pow(max(dot(ptB, normalize(ld + ptV)), 0.0), 48.0);
    }
    if (wS > 1e-4) outgoingLight *= clamp(1.0 + ${LEAF_RELIEF_K.toFixed(2)} * rel / wS, 0.5, 1.7);
    vec3 ptC = diffuseColor.rgb * mix(vec3(1.0), diffuseColor.rgb * 1.8 + 0.05, 0.6);
    outgoingLight += ptC * ptL * (ptT * ${LEAF_GLOW.toFixed(2)}) + ptL * (ptS * ptG * ${LEAF_SHEEN.toFixed(2)});
  }`);
    growShader(sh); // (after the lighting's vAqP: the haze and the light need the grown position)
  };
  Object.assign(m.userData, { cached: true, keep: true, plantClip: true, pre: patch, post });
  return remember(plantMats, k, m, 16, x => x.dispose());
}
/** Artificial plants (lane P4): the glass clip, no growth; plastic gets a highlight (it is glossy), silk a faint sheen. */
function fakeMaterial(T: Tank, mat: 'silk' | 'plastic') {
  const key = `${glassKey(T)}|${mat}`;
  let m = fakeMats.get(key);
  if (m) return m;
  // a highlight toward the eye from above, as bright as the light there: tight and strong on plastic, broad and faint on silk
  const { planes, patch } = glassClip(T), [k, pw] = mat === 'plastic' ? [0.5, 26] : [0.04, 3];
  m = new THREE.MeshBasicMaterial({ vertexColors: true, clippingPlanes: planes });
  const post = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    sh.fragmentShader = sh.fragmentShader.replace('vec3 aqLt = aqLight(); outgoingLight *= aqLt;', `$&
  { vec3 fkN = normalize(vAqN), fkV = normalize(cameraPosition - vAqP);
    float fkS = pow(max(dot(fkN, normalize(fkV + vec3(0.0, 1.2, 0.0))), 0.0), ${pw.toFixed(1)});
    outgoingLight += vec3(${k.toFixed(2)} * fkS * min(dot(aqLt, vec3(0.333)), 1.5)) + uLCol * (uBright * uNorm * aqSpec * ${k.toFixed(2)}); }`);
  };
  m.onBeforeCompile = patch;
  m.customProgramCacheKey = () => `fake-${mat}`;
  Object.assign(m.userData, { keep: true, fake: mat, pre: patch, post });
  return remember(fakeMats, key, m, 16, x => x.dispose());
}
const fakeMats = new Map<string, THREE.MeshBasicMaterial>(), fakes = new Map<string, THREE.BufferGeometry>();
const keepGeo = (g: THREE.BufferGeometry) => { g.userData.keep = true; return g; };
const shapes = new Map<string, THREE.BufferGeometry>(), baked = new Map<string, THREE.BufferGeometry>(), plants = new Map<string, THREE.BufferGeometry>();
/** 3D plants lying over at the surface (per water level), and shown at a growth on the CPU (picking, the USDZ export). */
const PLANTS_MAX = 600, BENT_MAX = 360, bent = new Map<string, THREE.BufferGeometry>(), unbent = new Set<string>(), shown = new Map<string, THREE.BufferGeometry>(), shownCpu = new Map<string, THREE.BufferGeometry>();
function remember<T>(m: Map<string, T>, k: string, v: T, max: number, drop?: (v: T) => void) {
  m.set(k, v);
  if (m.size > max) { const [k0, v0] = m.entries().next().value!; m.delete(k0); drop?.(v0); }
  return v;
}
const dispose = (g: THREE.BufferGeometry) => g.dispose();

/**
 * CI1 (2026-11-29): the driftwood solid (render/woodsdf.ts) takes 0.3-2 s a piece, and the seating passes (tied plants,
 * raised corals, the drop of raised hardscape) build every piece of a scene only to measure where its surface is, which
 * took the scene-generation tests from seconds to minutes. Inside `coarsePlacement` a wood piece is meshed on a grid
 * WOOD_COARSE times coarser (about 1/25 of the samples): the same surface to within a grid step, kept apart in every
 * cache. What is drawn (picking, export, the viewer) never runs inside it and keeps the fine mesh.
 */
const WOOD_COARSE = 3;
let coarse = 0;
const coarseKey = (it: Item) => coarse && it.kind === 'wood' && !(it.variant in SHELLS) ? '|coarse' : '';
export function coarsePlacement<T>(fn: () => T): T { coarse++; try { return fn(); } finally { coarse--; } }
/** R416: which reef look built a coral or live-rock piece (fixed per page load; tests switch it). */
const reefKey = (it: Item) => it.kind === 'coral' || it.variant === 'liverock' ? `|r${REEF1.v3 ? 3 : REEF1.v2 ? 2 : REEF1.on ? 1 : 0}` : '';
function solidShape(it: Item) {
  const k = `${it.variant}|${it.seed}|${it.size}${it.hs ? '|' + hsKey(it.hs) : ''}${coarseKey(it)}${reefKey(it)}`;
  const make = () => noAlgae(it, gritTexture(grit(it.kind === 'coral' || it.variant === 'liverock' ? reefShape(it.variant, it.seed, it.size) : it.kind === 'stone' ? stoneShape(it.variant, it.seed, it.size, it.hs) : it.kind === 'wood' ? woodShape(it.variant, it.seed, it.size, it.hs, coarseKey(it) ? WOOD_COARSE : 1) : it.kind === 'ornament' ? ornamentShape(it.variant, it.seed, it.size) : caveShape(it.variant, it.seed, it.size), GRIT_KIND[it.variant] ?? 2, it.seed), it.hs));
  return shapes.get(k) ?? remember(shapes, k, make(), 150, dispose);
}
/** Corals stay clean in the condition view (lane AL, render/algae.ts): aNoAlg = 1 (absent = 0, algae allowed). */
function noAlgae(it: Item, g: THREE.BufferGeometry) {
  if (it.kind === 'coral') g.setAttribute('aNoAlg', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
  return g;
}
/** A piece's turn: yaw about the vertical, then pitch (tip forward / back), then roll (lean sideways). */
const itemEuler = (it: Item) => new THREE.Euler(it.pitch * D2R, it.yaw * D2R, it.tilt * D2R, 'YXZ');

/**
 * The shape with the light baked in for its turn and lean (the light stays put in the room while the piece turns).
 * userData.rise = how far to raise it so its lowest point, once turned, sits where the unturned shape's base sits (a
 * piece tipped on its side or rolled over rests on the ground instead of sinking into it).
 */
function bakedShape(it: Item) {
  const k = `${it.variant}|${it.seed}|${it.size}|${it.yaw}|${it.pitch}|${it.tilt}|${FX.contact}${it.hs ? '|' + hsKey(it.hs) : ''}${coarseKey(it)}`;
  let g = baked.get(k);
  if (g) return g;
  const src = solidShape(it), q = new THREE.Quaternion().setFromEuler(itemEuler(it)).invert();
  const L = LIGHT.clone().applyQuaternion(q), U = V(0, 1, 0).applyQuaternion(q);
  g = src.clone();
  const n = g.attributes.normal, a = src.attributes.color, out = new Float32Array(n.count * 3), bake = new Float32Array(n.count), nn = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    nn.fromBufferAttribute(n, i);
    const k2 = 0.42 + 0.72 * Math.max(0, nn.dot(L)) + 0.08 * nn.dot(U);
    bake[i] = k2;
    out[i * 3] = a.getX(i) * k2; out[i * 3 + 1] = a.getY(i) * k2; out[i * 3 + 2] = a.getZ(i) * k2;
  }
  if (FX.contact && it.kind !== 'coral') baseShade(g.attributes.position, out, U); // VF4: darker where it meets the ground (render/contact.ts)
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  g.setAttribute('aBake', new THREE.BufferAttribute(bake, 1)); // the baked light's factor per vertex (the glass cap relights: capPasses)
  g.computeBoundingBox(); g.computeBoundingSphere();
  g.userData.rise = riseOf(it);
  g.userData.keep = true;
  return remember(baked, k, g, 400, dispose);
}
/** bakedShape's rise for `it`'s own turn (kept apart: a piece settled on a slope is turned further but not raised). */
const rises = new Map<string, number>();
function riseOf(it: Item) {
  const k = `${it.variant}|${it.seed}|${it.size}|${it.yaw}|${it.pitch}|${it.tilt}${it.hs ? '|' + hsKey(it.hs) : ''}${coarseKey(it)}`, had = rises.get(k);
  if (had != null) return had;
  const pos = solidShape(it).attributes.position, qt = new THREE.Quaternion().setFromEuler(itemEuler(it)), pv = new THREE.Vector3();
  let low0 = Infinity, low = Infinity;
  for (let i = 0; i < pos.count; i++) { pv.fromBufferAttribute(pos, i); low0 = Math.min(low0, pv.y); low = Math.min(low, pv.applyQuaternion(qt).y); }
  if (rises.size > 2000) rises.clear();
  rises.set(k, pos.count ? low0 - low : 0);
  return rises.get(k)!;
}

/** The most a piece is turned to lie along the ground (deg), and the most of its own lean it may have to be (deg). */
const SETTLE_MAX = 35, SETTLE_LEAN = 30;
/**
 * A lying piece of hardscape on the substrate (wood, a flat stone, a cave; not stacked, not stood up) lies along the
 * ground's contour instead of level: the ground at its two ends and two sides (0.4 of its length and width out, along
 * its yaw) tips it by the slope under it, on top of its own pitch and roll, and its middle sits halfway between the
 * ground under its centre and the mean of those four (a log over a mound bridges it, one in a dip sinks a little at the
 * ends). Upright pieces (a tree, a standing stone) stay plumb. dy = how far its base moves from the ground at its centre.
 */
export function settleOn(S: TankSetup, T: Tank, it: Item): { pitch: number; tilt: number; dy: number } {
  const none = { pitch: it.pitch, tilt: it.tilt, dy: 0 };
  if (it.kind === 'plant' || it.kind === 'coral' || it.kind === 'artificial' || it.lift > 0 || Math.abs(it.pitch) > SETTLE_LEAN || Math.abs(it.tilt) > SETTLE_LEAN) return none;
  const [w, h, d] = itemDims(it);
  if (h >= Math.max(w, d)) return none;
  const c = Math.cos(it.yaw * D2R), s = Math.sin(it.yaw * D2R), a = 0.4 * w, b = 0.4 * d;
  const g = (u: number, v: number) => groundHeight(S, T, it.x + u * c + v * s, it.depth + u * s - v * c);
  const x1 = g(a, 0), x0 = g(-a, 0), z1 = g(0, b), z0 = g(0, -b), gc = g(0, 0);
  const deg = (rise: number, run: number) => clamp(Math.round(Math.atan2(rise, run) / D2R), -SETTLE_MAX, SETTLE_MAX);
  // roll (about the piece's own z) raises its +x end; pitch (about its x) lowers its +z end
  return { pitch: it.pitch - deg(z1 - z0, 2 * b), tilt: it.tilt + deg(x1 - x0, 2 * a), dy: Math.round(((x1 + x0 + z1 + z0) / 4 - gc) / 2) };
}

/** What the ground's shape depends on (terrain.ts groundHeight): custom terrain (with pools, cut down to the substrate's
 *  corner depths), else the substrate's corner depths. */
function groundKey(S: TankSetup) {
  const t = S.terrain, b = S.substrate, c = [b.fl, b.fr, b.bl, b.br].join(',');
  if (t?.on && t.h.length) return `t${t.cols},${t.rows},${t.radial ? 'r' : ''}${t.arc ?? ''},${t.h.join(',')}${t.pools?.length ? `|p${t.pools.map(p => [p.x, p.d, p.rx, p.rd, p.bank].join(',')).join(';')}|${c}` : ''}`;
  return `s${b.show ? c : '-'}`;
}
/** How far from a vine's crown (mm, sideways) wood must come for its vines to find it (lane T2). */
const VINE_REACH = 320;
/**
 * The limbs of the wood near a vine (lane T2, on T3's anchors): every limb of a piece with one within VINE_REACH of its
 * crown, placed as the piece's mesh is (turnOut + its rise) and given in the vine's own frame (base at its origin, its
 * yaw undone), to 1 mm. Flat: per limb [n, r0, r1, x, y, z x n]. Empty = nothing to run along.
 */
function vineLimbs(S: TankSetup, T: Tank, it: Item, y: number, c: number, s: number): number[] {
  const out: number[] = [];
  for (const w of S.items) {
    if (w.kind !== 'wood' && !(w.variant in SHELLS)) continue;
    const ls = woodLimbs(w.variant, w.seed, w.size, w.hs);
    if (!ls.length) continue;
    const st = settleOn(S, T, w), wy = groundHeight(S, T, w.x, w.depth) + w.lift - itemSink(w) + st.dy + riseOf(w), turn = { yaw: w.yaw, pitch: st.pitch, tilt: st.tilt };
    const tank = ls.map(l => l.pts.map(p => { const t = turnOut(turn, p); return [w.x + t[0], wy + t[1], w.depth + t[2]] as const; }));
    if (!tank.some(l => l.some(p => Math.hypot(p[0] - it.x, p[2] - it.depth) < VINE_REACH))) continue;
    ls.forEach((l, i) => {
      out.push(l.pts.length, Math.round(l.r0 * 10) / 10, Math.round(l.r1 * 10) / 10);
      for (const p of tank[i]) { const dx = p[0] - it.x, dd = p[2] - it.depth; out.push(Math.round(dx * c + dd * s), Math.round(p[1] - y), Math.round(dx * s - dd * c)); }
    });
  }
  return out;
}
/** What else an item's mesh depends on besides its own data (render/build.ts item key): for a vine, the wood it runs
 *  along (lane T2); '' for everything else. */
export function itemDeps(S: TankSetup, it: Item) {
  const st = S.light.outcomes && it.kind === 'plant' ? struggleBucket(S, it) : 0; // (a struggling plant is drawn pale and stretched: lane OC)
  return (st ? `|S${st}` : '') + vineDeps(S, it) + mossDeps(S, it);
}
function vineDeps(S: TankSetup, it: Item) {
  if (it.kind !== 'plant' || !isVine(it.variant) || it.pitch || it.tilt) return '';
  const y = groundHeight(S, S.tank, it.x, it.depth) + it.lift - itemSink(it), c = Math.cos(it.yaw * D2R), s = Math.sin(it.yaw * D2R), l = vineLimbs(S, S.tank, it, y, c, s);
  return l.length ? `|L${hashNums(l)}` : '';
}
/** Java moss on stone or wood (R182 lane JM step 4): the plant types that drape over what they sit on. */
const DRAPES = new Set(['moss']);
/** How far round its own footprint (R = half its width) a draping plant samples what is under it: its spread when fully grown. */
const HOST_REACH = 2.3;
/** The stone and wood a draping plant may lie on, with where each sits (as vineLimbs places wood). */
function hostPieces(S: TankSetup, T: Tank, it: Item, reach: number) {
  const out: { w: Item; wy: number; at: Item }[] = [];
  for (const w of S.items) {
    if (w.kind !== 'stone' && w.kind !== 'wood') continue;
    const [dl, dw] = itemDims(w);
    if (Math.hypot(w.x - it.x, w.depth - it.depth) > reach + Math.max(dl, dw, w.size)) continue;
    const st = settleOn(S, T, w);
    out.push({ w, wy: groundHeight(S, T, w.x, w.depth) + w.lift - itemSink(w) + st.dy + riseOf(w), at: { ...w, pitch: st.pitch, tilt: st.tilt } });
  }
  return out;
}
const HOST_MAT = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
/**
 * What a draping plant (java moss) lies on, in its own frame (R182 lane JM step 4 pass 2): the stone and wood surface
 * within its reach, as the pieces' own triangles, so it can coat a steep side, not only a top. [nv, nt, then per vertex
 * x, y, z (over its base, mm to 0.1), nx, ny, nz (outward, to 0.01), height over the ground (mm), then per triangle i, j,
 * k]; x along its own x, z along its own z. Empty when it is not lifted onto a piece (nothing solid near its base).
 */
export function mossHost(S: TankSetup, T: Tank, it: Item, y: number, c: number, s: number, h: number): number[] {
  if (!DRAPES.has(it.variant) || it.lift <= 2 || it.pitch || it.tilt) return [];
  const R = h / PLANT_ASPECT[it.variant as PlantType] / 2, ext = R * HOST_REACH, pieces = hostPieces(S, T, it, ext);
  if (!pieces.length) return [];
  const vs: number[] = [], ts: number[] = [], weld = new Map<string, number>(), p = new THREE.Vector3(), nv = new THREE.Vector3(), tri = new THREE.Triangle(), cl = new THREE.Vector3(), O = new THREE.Vector3();
  let near = Infinity;
  for (const { w, wy, at } of pieces) {
    const m = new THREE.Mesh(solidShape(w), HOST_MAT); m.position.set(w.x, wy, -w.depth); m.rotation.copy(itemEuler(at)); m.updateMatrixWorld(true);
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    // each vertex in its own frame (a vertex shared by several faces once: welded at 0.5 mm)
    const loc: THREE.Vector3[] = [], nrm: THREE.Vector3[] = [];
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      const dx = p.x - it.x, dd = -p.z - it.depth;
      loc.push(new THREE.Vector3(dx * c + dd * s, p.y - y, dx * s - dd * c));
      nv.fromBufferAttribute(N, i).applyMatrix3(nm); const nx = nv.x * c - nv.z * s, nz = nv.x * s + nv.z * c; // (world z is -depth)
      nrm.push(new THREE.Vector3(nx, nv.y, nz).normalize());
    }
    const idx = g.index ? (g.index.array as ArrayLike<number>) : Array.from({ length: P.count }, (_, i) => i);
    const id = (i: number) => {
      const q = loc[i], k = `${Math.round(q.x * 2)},${Math.round(q.y * 2)},${Math.round(q.z * 2)}`;
      let j = weld.get(k);
      if (j == null) {
        j = vs.length / 7; weld.set(k, j);
        const wx = it.x + q.x * c + q.z * s, wd = it.depth + q.x * s - q.z * c;
        vs.push(q.x, q.y, q.z, nrm[i].x, nrm[i].y, nrm[i].z, q.y + y - groundHeight(S, T, wx, wd));
      } else { const o = j * 7; vs[o + 3] += nrm[i].x; vs[o + 4] += nrm[i].y; vs[o + 5] += nrm[i].z; } // (normals of a welded vertex averaged)
      return j;
    };
    for (let f = 0; f + 2 < idx.length; f += 3) {
      const a = loc[idx[f]], b = loc[idx[f + 1]], d = loc[idx[f + 2]];
      tri.set(a, b, d); const dn = tri.closestPointToPoint(O, cl).length();
      if (dn > ext) continue; // (out of its reach; a big face counts by its nearest point, not its corners)
      near = Math.min(near, dn);
      const i0 = id(idx[f]), i1 = id(idx[f + 1]), i2 = id(idx[f + 2]);
      if (i0 !== i1 && i1 !== i2 && i0 !== i2) ts.push(i0, i1, i2);
    }
  }
  // on a piece: something solid near its base (tied on the side of a limb, straight under its middle may be air)
  if (!ts.length || near > R * 0.5) return [];
  const out: number[] = [vs.length / 7, ts.length / 3];
  for (let o = 0; o < vs.length; o += 7) {
    const l = Math.hypot(vs[o + 3], vs[o + 4], vs[o + 5]) || 1;
    out.push(Math.round(vs[o] * 10) / 10, Math.round(vs[o + 1] * 10) / 10, Math.round(vs[o + 2] * 10) / 10, Math.round(vs[o + 3] / l * 100) / 100, Math.round(vs[o + 4] / l * 100) / 100, Math.round(vs[o + 5] / l * 100) / 100, Math.round(vs[o + 6]));
  }
  for (const t of ts) out.push(t);
  return out;
}
/** What a draping plant's mesh depends on besides its own data: the pieces near it (their place, turn and size). */
function mossDeps(S: TankSetup, it: Item) {
  if (it.kind !== 'plant' || !DRAPES.has(it.variant) || it.lift <= 2 || it.pitch || it.tilt) return '';
  const R = it.size / PLANT_ASPECT[it.variant as PlantType] / 2, ps = hostPieces(S, S.tank, it, R * HOST_REACH);
  return ps.length ? `|H${hashNums(ps.flatMap(({ w, wy, at }) => [w.id, w.seed, w.size, w.x, w.depth, wy, w.yaw, at.pitch, at.tilt]))}` : '';
}
/** A short hash of a number list (cache keys). */
const hashNums = (a: number[]) => { let h = 0; for (const v of a) h = (Math.imul(h, 31) + Math.round(v * 10)) | 0; return `${a.length}:${h}`; };
/**
 * How a plant item is built (itemMesh, and the idle prebuild, which must land on the same cache keys): its height `h`,
 * cache keys, plantGeometry's arguments, and how it lies over (`bend`: water over its base F, ceiling C). `more` = with
 * what grows past its own growth (a plant that has a growth of its own; the prebuild asks for it ahead of time).
 * Null = nothing to draw (a floater in a dry tank, no room under the lid).
 */
export function plantPlan(S: TankSetup, T: Tank, it: Item, more = it.growth != null) {
  const ground = groundHeight(S, T, it.x, it.depth), y = ground + it.lift - itemSink(it);
  const type = it.variant as PlantType, carpet = isCarpet(type), float = isFloat(type), vine = isVine(type);
  if (float && !S.water.on) return null; // floaters need water
  // built at full growth from its saved size (`h`: as before growth, capped under the lid) and shown at its growth
  const g0 = growthOf(type, it.size), gr = it.growth ?? g0;
  // stops at the lid (the old layouts' rule), to whole mm: a capped plant dragged up or down reuses its build until the
  // room under the lid changes by a mm (lane E2 #10: it rebuilt on every move)
  // (a vine's size is its length, not a height: it runs along the lid instead, lane T2)
  // (a plant standing on a rim planter, lane OG2, is above the glass: no lid over it, no glass to be cut by or to curve along, no water to lie over at)
  const free = !carpet && !float && rimmed(T, y);
  const cap = (s: number) => carpet || float || vine || free ? s : Math.min(s, Math.floor(T.H - y - 15));
  const h = cap(it.size);
  if (h < 15) return null;
  const c = Math.cos(it.yaw * D2R), s = Math.sin(it.yaw * D2R);
  // a vine lifted onto wood or rock: how high it sits over the ground (its trailers hang down to it), to 5 mm
  const drop = vine ? Math.max(0, Math.round(it.lift / 5) * 5) : 0;
  // the wood near it, in its own frame: its vines run along the limbs and across to the next (lane T2; not tipped)
  const limbs = vine && !it.pitch && !it.tilt ? vineLimbs(S, T, it, y, c, s) : [];
  // java moss lifted onto stone or wood: the surface it drapes over, in its own frame (R182 lane JM step 4)
  const host = !carpet && !float && !vine ? mossHost(S, T, it, y, c, s, h) : [];
  // a plant whose own spread reaches the glass: the panes it reaches, in its own frame (plantGeometry sets its stems,
  // crowns or rosettes down inside them), to 4 mm and 3 decimals so a drag reuses a build until it moves that far. Not
  // in a bowl (its spread is kept inside) nor tipped
  const clip: number[] = [], tgt = patchTarget(it, S), span = tgt?.reach ?? it.spread; // R235: a placed patch widens as it grows
  if (span && !carpet && shapeOf(T) !== 'bowl' && !it.pitch && !it.tilt) for (const e of footprint(T).edges) {
    const e0 = -((it.x - e.a[0]) * e.n[0] + (it.depth - e.a[1]) * e.n[1]);
    if (e0 < span / 2 + 4) clip.push(+(c * e.n[0] + s * e.n[1]).toFixed(3), +(s * e.n[0] - c * e.n[1]).toFixed(3), Math.round(e0 / 4) * 4);
  }
  // a carpet hugs the ground under each leaflet: its key carries the spot (rebuilt only while it moves); the rest key on
  // the exact height they are built with (a rounded one let two near-equal plants share the first one's mesh)
  // (a carpet's ground: everything groundHeight reads, lane E2 #2: a terrain or substrate edit left it on the old ground)
  const k = carpet ? `${type}|${it.seed}|${it.size}|${h}|${it.x}|${it.depth}|${it.yaw}|${it.lift}|${T.shape}|${T.L}|${T.D}|${T.H}|${T.sides}|${T.sideLens}|${T.bowMin}|${T.bowlFloor}|${T.bowlTop}|${groundKey(S)}` : `${type}|${it.seed}|${it.size}|${h}|${it.spread ?? ''}|${it.stems ?? ''}|${it.dens ?? ''}|${tgt ? `${tgt.fill}/${tgt.reach}/${tgt.start}/${tgt.wexp}` : ''}|${clip.join(',')}${vine ? `|d${drop}|L${limbs.length ? hashNums(limbs) : ''}` : ''}${host.length ? `|H${hashNums(host.map(v => (Number.isFinite(v) ? v : -9999)))}` : ''}`;
  // near the glass a leaflet is cut down to the width it has room for, so the carpet runs right up to the glass without
  // poking through; a leaflet past the edge line is mirrored back in by as much (keeping the edge thick), and one more
  // than half a leaflet past it is left out
  const EDGE = 8;
  const at = (lx: number, lz: number) => {
    let x = it.x + lx * c + lz * s, d = it.depth + lx * s - lz * c;
    const e = EDGE - groundInsideBy(S, T, x, d);
    if (e > CARPET_W / 2) return null;
    if (e > 0) ({ x, depth: d } = clampGround(S, T, x, d, EDGE + e));
    const dx = x - it.x, dd = d - it.depth;
    return { x: dx * c + dd * s, y: groundHeight(S, T, x, d) - ground, z: dx * s - dd * c, w: Math.min(CARPET_W, 2 * groundInsideBy(S, T, x, d)) };
  };
  // (what grows past g0 is only built once the plant has a growth of its own: a starter set costs what it did)
  // (?pl1 only: the detail it is built at is the species' fixed tier, PL3 (no scene count, so the same tank builds the same whatever order it was made in); ?pl1g=count = the PL2 count gate, ?pl1g=0 = full detail; flag off: no key, no option, nothing changes)
  const det = !plant3d.pl1 ? undefined : plant3d.pl1Gate === 'tier' ? pl1Tier(type, plant3d.pl1Detail) : plant3d.pl1Gate === 'count' ? pl1Gate(S.items.reduce((n, o) => n + (o.kind === 'plant' ? 1 : 0), 0), plant3d.pl1Detail) : plant3d.pl1Detail;
  const sw = `3d${plant3d.sway ? 's' : ''}${more ? '+' : ''}${plant3d.emerse ? '' : 'n'}${plant3d.variety ? 'v' + (plant3d.stemVar === 2 ? '' : plant3d.stemVar) : ''}${plant3d.tex === 'paint' ? '' : plant3d.tex}${det == null ? '' : 'd' + det}|`, kf = sw + (carpet ? `${type}|${it.seed}|${it.size}` : k);
  const args = [type, it.seed, h, { spread: it.spread, stems: it.stems, dens: it.dens, fill: tgt?.fill, reach: tgt?.reach, start: tgt?.start, wexp: tgt?.wexp, clip: clip.length ? clip : undefined, drop: drop || undefined, limbs: limbs.length ? limbs : undefined, host: host.length ? host : undefined, detail: det }, g0, more, it.size] as const;
  let bend: { F: number; C?: number; water: boolean; walls: number[]; ks: string } | undefined;
  const aboveWater = S.water.on && y >= waterY(T, S.water.level) - 2 && PLANT3D[type]?.land; // (a land plant standing above the water, on a rock or wood: nothing to lie over at, lane OG3)
  if (!carpet && !float && !free && !aboveWater) {
    // longer than the water above it: lies over at the surface (`F` over its base, to 2 mm, so a drag reuses it). A
    // plant with no growth of its own keeps the old allowance (tips up to the lid in a full tank, as they always
    // were) and only lies over when it would poke out further than that
    const depth = S.water.on ? waterY(T, S.water.level) - y : T.H - 15 - y, P3 = PLANT3D[type]!;
    let F = Math.round((depth - 3) / 2) * 2;
    if (!more && h <= depth + 14 && !P3.pads && !vine) F = Infinity; // (a vine's h is a length: it may reach the lid) // (a lily's pads always go to the surface)
    // an emerging plant grown on climbs out of the water up to what is over it (lane GR2): the lid or the hood, or
    // over an open tank the light (its fixture, a little under the height it hangs at)
    const C = more && S.water.on && P3.grow.overflow === 'emerge'
      ? Math.round(((S.lid === 'glass' || S.lid === 'mesh' ? T.H - 4 : T.H + lampHeight(S.light, S.lid) - 20) - y) / 2) * 2 : undefined;
    // the panes within its reach, in its own frame (to 2 mm and a degree, so a drag along the glass reuses it): its
    // leaves curve along them instead of being cut off at the glass (Nathan 2026-10-15). Not in a bowl (the glass is
    // a sphere there) nor for a tipped plant: those are still cut off
    const walls: number[] = [];
    if (shapeOf(T) !== 'bowl' && !it.pitch && !it.tilt) for (const e of footprint(T).edges) {
      const d = -((it.x - e.a[0]) * e.n[0] + (it.depth - e.a[1]) * e.n[1]);
      if (d > h + 40) continue;
      // the outward normal in the tank (x, z = -depth), turned into the plant's frame (its yaw)
      const wx = e.n[0], wz = -e.n[1], a = Math.round(Math.atan2(wx * s + wz * c, wx * c - wz * s) / D2R), dd = Math.round(d / 2) * 2;
      let dup = false;
      for (let i = 0; i < walls.length; i += 4) if (walls[i + 3] === a && walls[i + 2] === dd) dup = true;
      if (!dup) walls.push(+Math.cos(a * D2R).toFixed(4), +Math.sin(a * D2R).toFixed(4), dd, a);
    }
    const W = walls.filter((_, i) => i % 4 !== 3);
    if (Number.isFinite(F) || W.length) bend = { F, C, water: S.water.on, walls: W, ks: `${kf}|${F}|${C ?? ''}|${S.water.on ? 'w' : ''}|${walls.filter((_, i) => i % 4 > 1).join(',')}` };
  }
  // a clump on sloping ground (sitting on it, not on a piece): each crown on the ground under it (clumpOnGround)
  const off = !carpet && !float && it.lift <= 2
    ? (lx: number, lz: number) => groundHeight(S, T, it.x + lx * c + lz * s, it.depth + lx * s - lz * c) - ground : undefined;
  // sway in the flow (plant3d SWAY_VERT): the water over its base; none above the rim, in a dry tank or for a floater
  const wet = S.water.on && !free && !float ? Math.max(0, waterY(T, S.water.level) - y) : 0;
  return { type, carpet, float, free, gr, h, k, at, off, kf, ks: sw + k, args, bend, wet };
}

// ---------- Idle prebuild (lane GR4) ----------
// A plant's first growth builds what grows past its own growth (plantGeometry with `more`) and lies it over at the
// water: 65..350 ms on the main thread. prebuildPlants() has a worker build them ahead of time (after a tank loads and
// when the Plants panel opens), one plant at a time, and drops each into the caches itemMesh reads, so the first drag
// finds it there. Without a worker (tests, the single-file build opened from disk) nothing is built ahead.
let worker: Worker | null | undefined, busy = false, jobId = 0;
type Want = { key: string; P: NonNullable<ReturnType<typeof plantPlan>> };
const queue: Want[] = [], inFlight = new Map<number, Want>();
function plantWorker() {
  if (worker !== undefined) return worker;
  try { worker = typeof Worker === 'undefined' ? null : new Worker(new URL('./plantWorker.ts', import.meta.url), { type: 'module' }); } catch { worker = null; }
  if (worker) {
    worker.onmessage = (e: MessageEvent<JobOut>) => { busy = false; landed(e.data); pump(); };
    worker.onerror = () => { worker?.terminate(); worker = null; busy = false; queue.length = 0; inFlight.clear(); /* (a terminated worker never lands them) */ };
  }
  return worker;
}
/** The renderer to send prebuilt plants to the GPU with (set by the UI); without one they upload on their first draw. */
export const prebuildHooks: { renderer: THREE.WebGLRenderer | null } = { renderer: null };
const uploads: [THREE.BufferGeometry, number][] = [];
/** One buffer of a plant to the GPU per slice (a few ms each), between frames. */
function uploadNext() {
  const u = uploads[0], r = prebuildHooks.renderer!;
  const next = u[0].attributes.position ? uploadPlant(r, u[0], u[1]) : -1; // (dropped from the cache meanwhile: nothing to send)
  if (next < 0) uploads.shift(); else u[1] = next;
  if (uploads.length) setTimeout(uploadNext, 0);
}
const toUpload = (g: THREE.BufferGeometry) => { if (prebuildHooks.renderer && uploads.push([g, 0]) === 1) setTimeout(uploadNext, 0); };
/** Is this plant's full growth (with its lying over at the water) built? Then its first growth costs nothing extra. */
export function plantWarm(S: TankSetup, it: Item) {
  const P = it.kind === 'plant' ? plantPlan(S, S.tank, it, true) : null;
  return !P || (plants.has(P.kf) && (!P.carpet || plants.has(P.ks)) && (!P.bend || bent.has(P.bend.ks) || unbent.has(P.bend.ks)));
}
/** Where the prebuild stands (debugging, timings). */
export const prebuildState = () => ({ queued: queue.length, busy, inFlight: [...inFlight.values()].map(w => w.key), worker: !!worker, uploads: uploads.length });
/** Can plants be built ahead (a worker)? Without one a cold plant builds on the main thread on its first growth. */
export const canPrebuild = () => plant3d.gpu && !!plantWorker();
/**
 * Build every plant of the tanks ahead of its first growth, in a worker. `first` = plants of tank S as they are about
 * to be (a drag's next step: their new growth and place), built before the rest, which are left out while it runs. The
 * queue is made afresh (plants since removed drop out); cheap when everything is built: it only looks the plants up.
 */
export function prebuildPlants(tanks: TankSetup | TankSetup[], first?: { S: TankSetup; items: Item[] }) {
  if (!plant3d.gpu || !plantWorker()) return;
  const front: Want[] = [], rest: Want[] = [], seen = new Set([...inFlight.values()].map(w => w.key));
  const all: [TankSetup, Item, boolean][] = first ? first.items.map(it => [first.S, it, true]) : [];
  if (!first) for (const S of ([] as TankSetup[]).concat(tanks)) for (const it of S.items) all.push([S, it, false]);
  for (const [S, it, urgent] of all) {
    if (it.kind !== 'plant' || plantWarm(S, it)) continue;
    const P = plantPlan(S, S.tank, it, true)!, key = `${P.kf}|${P.bend?.ks ?? ''}|${P.carpet ? P.ks : ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    (urgent ? front : rest).push({ key, P });
  }
  queue.length = 0; queue.push(...front, ...rest);
  pump();
}
function pump() {
  if (busy || !worker) return;
  const w = queue.shift();
  if (!w) return;
  const { P } = w;
  if (plants.has(P.kf) && (!P.bend || bent.has(P.bend.ks) || unbent.has(P.bend.ks)) && (!P.carpet || plants.has(P.ks))) return pump(); // (built on the main thread meanwhile)
  busy = true;
  const id = ++jobId;
  inFlight.set(id, w);
  worker.postMessage({ id, args: [...P.args], switches: { ...plant3d }, bend: P.bend && { F: P.bend.F, C: P.bend.C, water: P.bend.water, walls: P.bend.walls }, carpet: P.carpet } satisfies PlantJob);
}
function landed(out: JobOut) {
  const w = inFlight.get(out.id);
  if (!w) return;
  const { P } = w;
  // a carpet: where each leaflet lands is looked up here (the ground), a few ms at a time between frames; the worker
  // then sets it on the ground (12..40 ms in one go on this thread)
  if (out.anchors) { busy = true; spotsFor(P, out.anchors, q => worker?.postMessage({ id: out.id, ground: q } satisfies PlantJob, [q.buffer]), () => inFlight.get(out.id) === w); return; }
  inFlight.delete(out.id);
  const full = plants.get(P.kf) ?? remember(plants, P.kf, unpackGeometry(out.full!), PLANTS_MAX, dropPlant);
  let drawn = full;
  if (out.bent && P.bend && !bent.has(P.bend.ks)) drawn = remember(bent, P.bend.ks, unpackGeometry(out.bent, full), BENT_MAX, dropPlant);
  else if (P.bend && !out.bent) noBend(P.bend.ks);
  if (out.ground && !plants.has(P.ks)) {
    // (sharing the colours, normals and triangles of the built carpet in the cache, as carpetOnGround would)
    const g = unpackGeometry(out.ground, full);
    if (g.userData.grow && full.userData.grow) g.userData.grow = { ...full.userData.grow, anc: (g.userData.grow as { anc: Float32Array }).anc };
    drawn = remember(plants, P.ks, g, PLANTS_MAX, dropPlant);
  }
  toUpload(drawn);
}
/** Each leaflet's spot on the ground (x, y, z, w; NaN = left out), looked up at most ~4 ms at a time. */
function spotsFor(P: Want['P'], a: Float32Array, done: (q: Float32Array) => void, alive: () => boolean = () => true) {
  const n = a.length / 2, q = new Float32Array(n * 4);
  let i = 0;
  const slice = () => {
    for (const t0 = performance.now(); i < n && performance.now() - t0 < 4; i++) {
      const p = P.at(a[i * 2], a[i * 2 + 1]);
      if (p) q.set([p.x, p.y, p.z, p.w], i * 4); else q[i * 4] = NaN;
    }
    if (!alive()) return; // (the worker failed meanwhile: its job was dropped)
    if (i < n) setTimeout(slice, 0); else done(q);
  };
  slice();
}

/** Show expected plant outcomes (lane OC): how hard a plant struggles in this tank's light and care, in steps of 0.2 so a
 *  light nudge does not rebuild every plant (0 = healthy). */
const struggleBucket = (S: TankSetup, it: Item) => Math.round(struggleOf(S, it) * 5);
const REDS = new Set(['stemred', 'rotala', 'ludwigia', 'redroot']), LEGGY = new Set(['stem', 'stemred', 'rotala', 'ludwigia', 'hornwort', 'anacharis', 'sagittaria', 'grass', 'balansae']);
const tinted = new WeakMap<THREE.BufferAttribute | THREE.InterleavedBufferAttribute, Map<string, THREE.BufferAttribute>>();
/** The colours of a plant that struggles (k 0-1): paler, yellower, the reds losing their red; shared per source colours. */
function strugglingColors(c: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, k: number, red: boolean) {
  const key = `${k}${red ? 'r' : ''}`;
  let m = tinted.get(c);
  if (!m) tinted.set(c, m = new Map());
  let a = m.get(key);
  if (a) return a;
  const out = new Float32Array(c.count * 3), w = 0.55 * k;
  for (let i = 0; i < c.count; i++) {
    let r = c.getX(i), g = c.getY(i), b = c.getZ(i);
    if (red) { r *= 1 - 0.4 * k; g *= 1 + 0.2 * k; }
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    out[i * 3] = r + (l * 1.15 + 0.05 - r) * w; out[i * 3 + 1] = g + (l * 1.15 + 0.04 - g) * w; out[i * 3 + 2] = b + (l * 0.6 - b) * w;
  }
  m.set(key, a = new THREE.BufferAttribute(out, 3));
  return a;
}
/** g with its colours replaced (every other attribute and the growth data shared, so it costs one colour buffer per look). */
function withColors(g: THREE.BufferGeometry, c: THREE.BufferAttribute) {
  const t = new THREE.BufferGeometry();
  for (const k of Object.keys(g.attributes)) t.setAttribute(k, g.attributes[k]);
  t.setAttribute('color', c);
  if (g.index) t.setIndex(g.index);
  t.boundingBox = g.boundingBox; t.boundingSphere = g.boundingSphere;
  Object.assign(t.userData, g.userData);
  return t;
}

/** A bend that changes nothing (nothing reaches the water or the glass): remembered so it is not tried again. */
const noBend = (ks: string) => { if (unbent.size > 4000) unbent.clear(); unbent.add(ks); };

/** One placed item as a mesh in tank space (userData.item = its id, userData.plant for plants). Null = no room for it. */
export function itemMesh(S: TankSetup, T: Tank, it: Item): THREE.Mesh | null {
  const ground = groundHeight(S, T, it.x, it.depth), y = ground + it.lift - itemSink(it) - embedSink(it); // embedSink: VF-C2, fx embed
  // hardscape lies along the ground's contour (settleOn): turned by the slope under it, raised only by its own turn's rise
  const st = it.kind === 'plant' ? null : settleOn(S, T, it), at = st && (st.pitch !== it.pitch || st.tilt !== it.tilt) ? { ...it, pitch: st.pitch, tilt: st.tilt } : it;
  let m: THREE.Mesh;
  if (it.kind === 'plant') {
    const P = plantPlan(S, T, it);
    if (!P) return null;
    const { carpet, gr, at } = P;
    let g: THREE.BufferGeometry;
    {
      // full growth, built once per (seed, size, clump); a carpet is then set on the ground (per place)
      const full = plants.get(P.kf) ?? remember(plants, P.kf, plantGeometry(...P.args), PLANTS_MAX, dropPlant);
      let src = full, ks = P.kf;
      if (carpet) { ks = P.ks; src = plants.get(ks) ?? remember(plants, ks, carpetOnGround(full, at), PLANTS_MAX, dropPlant); }
      else if (P.bend) {
        const { F, C, water, walls } = P.bend;
        ks = P.bend.ks;
        src = bent.get(ks) ?? (unbent.has(ks) ? full : (() => { const b = bendPlant(full, F, { ceil: C, water, walls }); if (b === full) noBend(ks); return b === full ? b : remember(bent, ks, b, BENT_MAX, dropPlant); })());
      }
      const cg = P.off && clumpOnGround(src, P.off, P.bend?.F);
      if (cg) { ks = `${ks}|${cg.key}`; src = plants.get(ks) ?? remember(plants, ks, cg.build(), PLANTS_MAX, dropPlant); }
      // the growth: the plant already built, revealed at gr by its material's shader (a slider drag touches no geometry);
      // what the CPU needs of it (picking, the selection box, the USDZ export) is revealed on the CPU when asked
      const kr = `${ks}|${gr}`, from = src;
      if (plant3d.gpu) g = grownView(src, gr, () => shown.get(kr) ?? remember(shown, kr, revealPlant(from, gr), 80));
      else g = shownCpu.get(kr) ?? (() => { const v = revealPlant(src, gr); return v === src ? v : remember(shownCpu, kr, v, 80, dispose); })(); // (review switch: GR3's CPU reveal)
    }
    // expected outcome (lane OC): a plant that will struggle here looks it: paler, and stems leggy and thin, the rest smaller
    const st = S.light.outcomes ? struggleBucket(S, it) / 5 : 0;
    if (st > 0 && g.attributes.color) g = withColors(g, strugglingColors(g.attributes.color, st, REDS.has(it.variant)));
    m = new THREE.Mesh(g, plantMaterial(T, P.free, PLANT3D[P.type]?.ownTex));
    if (g.userData.growth != null) { // a GPU view (one per mesh): how it sways (plant3d SWAY_VERT)
      const flex = P.wet > 0 ? PLANT3D[P.type]?.sway ?? 0 : 0;
      g.setAttribute('aSway', new THREE.InstancedBufferAttribute(Float32Array.of(flex, P.wet, P.h), 3));
      if (flex > 0) m.userData.sway = true;
    }
    if (st > 0 && !isFloat(it.variant)) { const leggy = LEGGY.has(it.variant); m.scale.set(1 - (leggy ? 0.15 : 0.1) * st, 1 + (leggy ? 0.2 : -0.2) * st, 1 - (leggy ? 0.15 : 0.1) * st); }
    if (g.userData.cpu) m.raycast = plantRaycast;
    m.userData.plant = true;
    // a mat (moss) spreads with Time: its patch widens past the size it was planted at, no new plants (lane PR); moss
    // draped on a piece spreads over it in its own build instead (R182 lane JM)
    const mat = BREED[it.variant as PlantType];
    const g0 = growthOf(it.variant as PlantType, it.size);
    if (mat?.mode === 'mat' && it.growth != null && gr > g0 && !(P.args[3] as { host?: number[] }).host) { const k = 1 + (mat.rate - 1) * (gr - g0) / (1 - g0 || 1); m.scale.set(k * m.scale.x, m.scale.y, k * m.scale.z); }
  } else if (it.kind === 'artificial') { // lane P4: a fixed look (no growth, no bending at the surface, no algae)
    const f: Fake = LIBRARY[it.variant]?.fake ?? { mat: 'silk', form: 'stem' }, k = `${it.variant}|${it.seed}|${Math.round(it.size)}`;
    m = new THREE.Mesh(fakes.get(k) ?? remember(fakes, k, keepGeo(artificialGeometry(f.mat, f.form, it.seed, it.size, f.tint)), 300, dispose), fakeMaterial(T, f.mat));
  } else m = new THREE.Mesh(bakedShape(at), solidMaterial(T));
  m.position.set(it.x, it.kind === 'plant' && isFloat(it.variant) ? waterY(T, S.water.level) : y + (st ? st.dy + riseOf(it) : m.geometry.userData.rise ?? 0), -it.depth);
  m.rotation.copy(itemEuler(at));
  // stencil capping counts surfaces along a sightline, so it needs a watertight mesh: only stone is (wood limbs have a
  // seam crack and open joints, caves and bark shells are open shells), and a leaking one paints black blobs through it
  if (it.kind === 'stone') capPasses(m, T, it.id);
  m.userData.item = it.id;
  if (it.kind === 'coral') m.userData.coral = true;
  return m;
}

const PROBE_RAY = new THREE.Raycaster(), PROBE_DOWN = V(0, -1, 0), _o = V(0, 0, 0), _nm = new THREE.Matrix3();
/**
 * The anchors' look straight down onto the solid pieces (scene/anchors.ts): the highest hit on `solids` (matrices up to
 * date; no corals) under (x, depth), from above the room. `T` sets how high the ray starts.
 */
export function solidProbe(T: Tank, solids: THREE.Object3D[]): NonNullable<AnchorProbe['down']> {
  return (x, depth) => {
    PROBE_RAY.set(_o.set(x, T.H * 3 + 1000, -depth), PROBE_DOWN);
    const h = PROBE_RAY.intersectObjects(solids, false)[0];
    if (!h) return null;
    const o = h.object, n = h.face ? h.face.normal.clone().applyMatrix3(_nm.getNormalMatrix(o.matrixWorld)).normalize() : V(0, 1, 0);
    const l = o.worldToLocal(h.point.clone());
    return {
      y: h.point.y, n: [n.x, n.y, -n.z], item: o.userData.item, local: [l.x, l.y, l.z],
      toTank: v => { const w = o.localToWorld(V(...v)); return [w.x, w.y, -w.z]; },
    };
  };
}

/**
 * The anchors' look straight down onto plant leaves (scene/anchors.ts `leaf`): the first leaf surface under (x, depth)
 * whose normal points up at least `up` (its y component: 0.6 = a perch, 0.3 = steep enough for an animal that clings) and
 * that sits at least `clear` mm above the ground there (the carpet and the crowns are the ground's).
 * `plants` = the plant meshes (matrices up to date); they are raycast on what shows at their growth (plantRaycast).
 */
export function leafProbe(T: Tank, plants: THREE.Object3D[], ground: (x: number, depth: number) => number, clear = 8): NonNullable<AnchorProbe['leaf']> {
  const rc = new THREE.Raycaster(), nm = new THREE.Matrix3();
  return (x, depth, up) => {
    rc.set(_o.set(x, T.H * 3 + 1000, -depth), PROBE_DOWN);
    const g = ground(x, depth);
    for (const h of rc.intersectObjects(plants, false)) {
      if (!h.face || h.point.y < g + clear) continue;
      const n = h.face.normal.clone().applyMatrix3(nm.getNormalMatrix(h.object.matrixWorld)).normalize();
      if (n.y < 0) n.negate();
      if (n.y >= up) return { y: h.point.y, n: [n.x, n.y, -n.z] };
    }
    return null;
  };
}

/** How far sideways (mm) a clinger looks for a steep face to take, and the steepest that still counts (|normal.y|). */
export const SIDE_REACH = 150;
const SIDE_STEEP = 0.5, SIDE_RAYS = 16;
/**
 * The anchors' look for something to cling to (anchors `under`) from the point (x, y0, depth): straight up from the ground
 * at what it can hang under (the plant `leaves`: one thin surface, so either face counts, turned to point down; the `solids`:
 * only a true downward face, a ledge's or a roof's), facing down at least `up` (normal -y), clearing the ground by `clear` mm,
 * the one nearest y0; and sideways in 16 directions at the steep faces (|normal.y| <= SIDE_STEEP; solids from outside only)
 * within `reach` mm. The nearer of the two wins. Solids carry their piece's id; a side face carries where it is (`at`).
 */
export function underProbe(leaves: THREE.Object3D[], solids: THREE.Object3D[], ground: (x: number, depth: number) => number, clear = 8): NonNullable<AnchorProbe['under']> {
  const rc = new THREE.Raycaster(), nm = new THREE.Matrix3(), UPV = V(0, 1, 0), dir = V(0, 0, 0);
  const orient = (h: THREE.Intersection, thin: boolean, d: THREE.Vector3) => {
    const n = h.face!.normal.clone().applyMatrix3(nm.getNormalMatrix(h.object.matrixWorld)).normalize();
    if (thin ? n.dot(d) > 0 : false) n.negate();
    return n;
  };
  return (x, depth, y0, up, reach = SIDE_REACH) => {
    const g = ground(x, depth);
    rc.set(_o.set(x, g + 1, -depth), UPV);
    let best: { y: number; n: V3; item?: number; at?: V3 } | null = null;
    for (const set of [leaves, solids]) for (const h of rc.intersectObjects(set, false)) {
      if (!h.face || h.point.y < g + clear) continue;
      const n = h.face.normal.clone().applyMatrix3(nm.getNormalMatrix(h.object.matrixWorld)).normalize();
      if (set === leaves && n.y > 0) n.negate();
      if (-n.y >= up && (!best || Math.abs(h.point.y - y0) < Math.abs(best.y - y0))) best = { y: h.point.y, n: [n.x, n.y, -n.z], ...(set === solids ? { item: h.object.userData.item } : {}) };
    }
    // sideways from the point itself: the nearest steep face; nearer than the underside's vertical gap, it wins
    let gap = best ? Math.abs(best.y - y0) : Infinity, side: typeof best = null;
    const o = new THREE.Vector3(x, y0, -depth);
    rc.far = Math.min(reach, gap);
    for (let k = 0; k < SIDE_RAYS; k++) {
      const a = k / SIDE_RAYS * 2 * Math.PI;
      rc.set(o, dir.set(Math.cos(a), 0, Math.sin(a)));
      for (const set of [leaves, solids]) {
        const h = rc.intersectObjects(set, false)[0];
        if (!h || !h.face || h.point.y < g + clear || h.distance >= rc.far) continue;
        const n = orient(h, set === leaves, dir);
        if (set === solids && n.dot(dir) >= 0) continue; // from inside a solid: no face to cling to
        if (Math.abs(n.y) > SIDE_STEEP) continue;
        rc.far = h.distance;
        side = { y: h.point.y, n: [n.x, n.y, -n.z], at: [h.point.x, h.point.y, -h.point.z], ...(set === solids ? { item: h.object.userData.item } : {}) };
      }
    }
    rc.far = Infinity;
    return side ?? best;
  };
}

/** mm a seated coral's base goes into the rock (it rests on it, never a hair above). */
export const SEAT_SINK = 3;

const BOTH_SIDES = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const _n = V(0, 0, 0);
/**
 * The rock surface a coral planned at height `y` over (x, depth) rests on: with `y` in the water, the first top below
 * it; with `y` inside a rock (a guessed or tipped top), that rock's own top above it. Null = no rock under it. `solids`
 * are see-from-both-sides copies, so the ray finds where it goes into a rock (face up) and out of it (face down).
 */
function restingTop(solids: THREE.Object3D[], x: number, depth: number, y: number): number | null {
  const hits = new THREE.Raycaster(V(x, 1e5, -depth), V(0, -1, 0)).intersectObjects(solids, false);
  let inside = 0, last: number | null = null, below = false;
  for (const h of hits) {
    if (!below && h.point.y < y) { below = true; if (inside > 0) return last; }
    if (_n.copy(h.face!.normal).transformDirection(h.object.matrixWorld).y > 0) {
      if (inside === 0) { if (below) return h.point.y; last = h.point.y; }
      inside++;
    } else inside = Math.max(0, inside - 1);
  }
  return !below && inside > 0 ? last : null;
}

/**
 * Lift (above the ground) that seats a coral of `it`'s size at (x, depth), planned at height `y`, on the rock: the
 * highest resting top (restingTop) under the middle of its foot, SEAT_SINK into it (a top more than a steep slope above
 * the middle's is a wall, skipped); 0 = no rock under it, so the ground.
 * Going by the planned height (not the sky) keeps a coral on its ledge under a higher rock.
 */
export function coralSeat(S: TankSetup, it: Item, solids: THREE.Object3D[], y: number, x = it.x, depth = it.depth): number {
  const r = itemDims(it)[0] * 0.08, g = groundHeight(S, S.tank, x, depth);
  const both = solids.map(o => { const m = new THREE.Mesh((o as THREE.Mesh).geometry, BOTH_SIDES); m.matrixWorld.copy(o.matrixWorld); return m; });
  // the middle of the foot says which rock; the rest raise it on a slope, but a rock face rising past the foot (a higher
  // rock it is tucked under) is a wall, not a seat. With no rock under the middle, the foot hangs from the rock's edge.
  const mid = restingTop(both, x, depth, y), around = [[r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dd]) => restingTop(both, x + dx, depth + dd, y)).filter((t): t is number => t != null);
  const top = mid == null ? Math.max(-Infinity, ...around) : Math.max(mid, ...around.filter(t => t <= mid + 2 * r));
  return top > g ? Math.round(top - g - SEAT_SINK) : 0;
}

/**
 * Seat each raised coral of a fresh layout on the rock it was meant for (coralSeat from its planned base, so not onto a
 * rock stacked higher up): the layouts only guess a rock's top from its box.
 */
export function seatCorals(S: TankSetup) { return coarsePlacement(() => seatCoralsOn(S)); }
function seatCoralsOn(S: TankSetup) {
  const T = S.tank, rocks = S.items.filter(it => it.kind !== 'plant' && it.kind !== 'coral' && it.kind !== 'artificial').map(it => itemMesh(S, T, it)).filter((m): m is THREE.Mesh => !!m);
  for (const m of rocks) m.updateMatrixWorld(true);
  for (const it of S.items) {
    if (it.kind !== 'coral' || it.lift <= 0) continue;
    it.lift = coralSeat(S, it, rocks, groundHeight(S, T, it.x, it.depth) + it.lift);
  }
}
seatHook.corals = seatCorals;
seatHook.firstSight = () => REEF1.v3; // R416 pass 3: the flag's rock shapes differ from the ones a saved scene's corals were seated on

/**
 * HS-DROP (Nathan 2026-11-28): every raised piece of hardscape (not in `hold`) falls straight down until some point of
 * its underside meets another piece or the ground. Its underside and what is under it are sampled on a 5 x 5 grid over
 * its footprint; one touching point stops the fall (no tipping). Lowest pieces first, so a stack comes down together.
 * R273: a piece that comes to rest on other pieces then nests up to 1 in further until it is held under its middle
 * (nestForContact); `nest` = false skips that (tests compare against plain HS-DROP).
 */
export function seatHardscape(S: TankSetup, hold = new Set<number>(), nest = true) { return coarsePlacement(() => seatHardscapeOn(S, hold, nest)); }
function seatHardscapeOn(S: TankSetup, hold: Set<number>, nest: boolean) {
  const T = S.tank, solid = S.items.filter(it => it.kind !== 'plant' && it.kind !== 'coral' && it.kind !== 'artificial');
  const meshes = new Map<number, THREE.Mesh>();
  for (const it of solid) { const m = itemMesh(S, T, it); if (m) { m.updateMatrixWorld(true); meshes.set(it.id, m); } }
  const both = new Map<number, THREE.Mesh>();
  for (const [id, o] of meshes) { const m = new THREE.Mesh(o.geometry, BOTH_SIDES); m.matrixWorld.copy(o.matrixWorld); both.set(id, m); }
  const box = new Map<number, THREE.Box3>([...meshes].map(([id, m]) => [id, new THREE.Box3().setFromObject(m)]));
  const up = new THREE.Raycaster(), N = 5;
  for (const it of solid.filter(q => q.lift > 2 && !hold.has(q.id) && box.has(q.id)).sort((a, b) => box.get(a.id)!.min.y - box.get(b.id)!.min.y)) {
    const b = box.get(it.id)!, self = both.get(it.id)!, others = [...both].filter(([id]) => id !== it.id).map(([, m]) => m);
    let drop = Infinity, onGround = false;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = b.min.x + (b.max.x - b.min.x) * (0.1 + 0.8 * i / (N - 1)), z = b.min.z + (b.max.z - b.min.z) * (0.1 + 0.8 * j / (N - 1));
      up.set(V(x, -1e5, z), V(0, 1, 0));
      const under = up.intersectObject(self, false)[0]?.point.y; if (under == null) continue;
      const g = groundHeight(S, T, x, -z), rock = restingTop(others, x, -z, under + 1) ?? -Infinity, top = Math.max(g, rock);
      if (under - top < drop) { drop = under - top; onGround = g >= rock; }
    }
    if (!Number.isFinite(drop)) continue;
    let d = drop > 2 ? (onGround ? it.lift : Math.min(drop, it.lift)) : 0; // on the floor: lift 0, sunk into the bed like any floor piece
    if (nest && it.lift - d > 2) d += nestForContact(S, b, self, others, d); // R273: still raised, so it rests on rock: settle until it is held
    if (d <= 0) continue;
    it.lift = Math.round(it.lift - d) <= 2 ? 0 : Math.round(it.lift - d);
    self.matrixWorld.premultiply(new THREE.Matrix4().makeTranslation(0, -d, 0));
  }
}

/** R273: a touching underside point is within this of what is under it (0.25 in, as in render/contactScore.ts). */
const TOUCH_GAP = 6.4;
/** R273: the touching points must span at least this share of the underside's plan hull. */
export const MIN_CONTACT_SPREAD = 0.25;
/** R273: the deepest a piece may nest into the pieces under it to get there: a fifth of its height, at most 1 in. */
const MAX_NEST = (h: number) => Math.min(0.2 * h, 25.4);
const hull2 = (p: [number, number][]): [number, number][] => {
  const a = p.slice().sort((u, v) => u[0] - v[0] || u[1] - v[1]); if (a.length < 3) return a;
  const cr = (o: number[], q: number[], r: number[]) => (q[0] - o[0]) * (r[1] - o[1]) - (q[1] - o[1]) * (r[0] - o[0]);
  const lo: [number, number][] = [], up: [number, number][] = [];
  for (const q of a) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = a.length - 1; i >= 0; i--) { const q = a[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
const hullArea = (h: [number, number][]) => { let s = 0; for (let i = 0; i < h.length; i++) { const [x0, y0] = h[i], [x1, y1] = h[(i + 1) % h.length]; s += x0 * y1 - x1 * y0; } return Math.abs(s) / 2; };
const inHull = (h: [number, number][], x: number, y: number) => { if (h.length < 3) return false; let pos = 0, neg = 0; for (let i = 0; i < h.length; i++) { const [x0, y0] = h[i], [x1, y1] = h[(i + 1) % h.length], c = (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0); if (c > 1e-6) pos++; else if (c < -1e-6) neg++; } return !(pos && neg); };

/**
 * R273 (VH, widening R211's HS-DROP): one touching point holds a falling piece, but a rock that rests on a single point or an
 * edge with its middle out over nothing reads as floating (VR0 scoring 12-02: the stacked rocks were the pieces whose
 * centre fell outside their support). So a raised piece that has landed on others settles a little further, nesting into
 * them (rocks are rounded, they sit in each other) until the points that touch surround its middle and span at least
 * MIN_CONTACT_SPREAD of its underside. If that takes more than MAX_NEST it stays where it landed: an arch or a bridge
 * across two rocks is allowed to rest on its ends. Returns the extra drop (mm, 0 = none), after `d0` already dropped.
 * Samples: a 9 x 9 grid over the piece's plan box. Idempotent: once held, the next seat finds nothing more to do.
 */
export function nestForContact(S: TankSetup, b: THREE.Box3, self: THREE.Object3D, others: THREE.Object3D[], d0: number): number {
  const N = 9, up = new THREE.Raycaster(), pts: { x: number; z: number; gap: number }[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = b.min.x + (b.max.x - b.min.x) * (0.05 + 0.9 * i / (N - 1)), z = b.min.z + (b.max.z - b.min.z) * (0.05 + 0.9 * j / (N - 1));
    up.set(V(x, -1e5, z), V(0, 1, 0));
    const u = up.intersectObject(self, false)[0]?.point.y; if (u == null) continue;
    const under = u - d0, g = groundHeight(S, S.tank, x, -z), rock = restingTop(others, x, -z, under + 1) ?? -Infinity;
    pts.push({ x, z, gap: under - Math.max(g, rock) });
  }
  if (pts.length < 3) return 0;
  const all = hullArea(hull2(pts.map(p => [p.x, p.z]))), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  const held = (e: number) => { const t = hull2(pts.filter(p => p.gap - e < TOUCH_GAP).map(p => [p.x, p.z])); return inHull(t, cx, cz) && hullArea(t) >= MIN_CONTACT_SPREAD * all; };
  if (held(0)) return 0;
  const cap = MAX_NEST(b.max.y - b.min.y);
  for (const e of [...new Set(pts.map(p => p.gap - TOUCH_GAP + 0.5).filter(e => e > 0 && e <= cap))].sort((p, q) => p - q)) if (held(e)) return Math.ceil(e);
  return 0;
}
seatHook.hardscape = seatHardscape;
