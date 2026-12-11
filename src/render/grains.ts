// 3D grains (lane T1, 2026-10-16; Nathan: coarse grounds read flat, a painted tile). Coarse grounds get real stones or
// bark chips through the shared scatter tool: one packed layer sunk into the top surface (the painted tile underneath,
// darkened, reads as the shadowed gaps between them) and a row pressed against each pane, so the cross-section seen
// through the glass is stones in profile. Fine grounds (sand, mud, soil, clay) stay a painted surface.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from '../art/paint';
import { blendOrder, grainShape } from '../scene/blend';
import { GRAIN_LOOK, SUBSTRATES, blendWeights, blendZone, grain3D, shadesOf } from '../art/placeholder';
import { waterY } from '../scene/physics';
import { footprint } from '../scene/shape';
import type { BlendGrain, Tank, TankSetup } from '../scene/types';
import { FX } from './fx';
import { gapMatchOn, grainCap, GRAIN_CAP } from '../scene/gapmatchFlag';
import { insideIn, scatter, type GroundAt, type ScatterKind } from './scatter';

/** How a ground's grains look in 3D: chips (bark) or stones, diameter range (mm), roundness 0-1, colours, flecked,
 *  darker when wet (terrestrial grounds only); `at`: the share of the floor it covers at a point (a blend's patches;
 *  absent = everywhere). */
export interface GrainLook {
  shape: 'stone' | 'chip'; size: [number, number]; round: number; colors: string[]; speckle: boolean; wet: boolean; at?: (x: number, d: number) => number;
  /** Grain editor (Nathan 2026-11-28; scene/blend.ts grainShape): 0-1 each; absent = from `round` (the presets). */
  sphere?: number; angular?: number; rough?: number; opacity?: number;
}
/** The ground's 3D grains, one look per layer, none for a ground drawn as a surface only. Presets: bark and the gravel
 *  kinds; custom: its gravel and pebbles, a blend's on the patches the ground shader paints them on (sand and mud stay
 *  painted). Sizes from the tile art (radius px x mm per px). */
export function grainLooks(sub: TankSetup['substrate']): GrainLook[] {
  if (sub.type === 'bark') return [{ shape: 'chip', size: [10, 22], round: 0.3, colors: SUBSTRATES.bark.shades, speckle: false, wet: true }];
  if (sub.type === 'custom') {
    const b = sub.custom, look = (bg: BlendGrain, at?: GrainLook['at']): GrainLook => {
      const G = GRAIN_LOOK[bg.grain], sh = grainShape(bg);
      return { shape: 'stone', size: sh.size ?? [G.size[0] * 2, G.size[1] * 2], round: G.round, colors: colorRange(bg.color, sh.color2), speckle: sh.opacity > 0.9, wet: false, at,
        sphere: sh.sphere, angular: sh.angular, rough: sh.rough, opacity: sh.opacity };
    };
    if (b.grains.length === 1) return grain3D(b.grains[0].grain) ? [look(b.grains[0])] : [];
    // one ratio per grain (art/placeholder `blendWeights`), the same the ground shader paints; each 3D grain's stones keep where it is
    const z = blendZone(b), out: GrainLook[] = [], ord = blendOrder(b);
    ord.forEach((g, k) => { if (grain3D(g.grain)) out.push(look(g, (x, d) => cover(blendWeights(b, x, d, z)[k]))); });
    return out;
  }
  const t = SUBSTRATES[sub.type];
  if (t.kind !== 'pebble') return [];
  const mmPx = t.tile * 2 / 512; // tile px -> mm
  return [{ shape: 'stone', size: [t.size[0] * 2 * mmPx, t.size[1] * 2 * mmPx], round: t.round ?? 0.8, colors: t.shades, speckle: !!t.speckle, wet: !!t.terra,
    rough: sb2().n || t.gloss == null ? undefined : Math.min(0.95, Math.max(0.2, 1 - 0.9 * t.gloss)) }]; // SB3: a coated (dyed) gravel shines, natural stone is dull
}
/** Ten colours across a grain's range: `color` to `color2`, each a touch lighter or darker; no `color2` = shades of `color`. */
function colorRange(color: string, color2: string | null): string[] {
  if (!color2) return shadesOf(color, 10, rng(5));
  const r = rng(5), a = new THREE.Color(color), b = new THREE.Color(color2);
  return Array.from({ length: 10 }, (_, i) => '#' + a.clone().lerp(b, (i + r() * 0.8) / 9.8).offsetHSL(0, 0, (r() - 0.5) * 0.06).getHexString());
}
/** A grain look's shape, filled in from `round` where the editor left it (presets: rounder = smoother and less angular). */
const shapeOf = (g: GrainLook) => ({ sphere: g.sphere ?? 0.6, angular: g.angular ?? Math.max(0, 0.9 - g.round) * 0.8, rough: g.rough ?? 0.55, opacity: g.opacity ?? 1 });
/**
 * SB3: calm, correlated mineral colour (Nathan's assessment: high-contrast random colours read chaotic). A natural palette keeps its
 * tones sorted light to dark, pulled 45 % toward their mean (real gravel is mostly one family of tones), plus a few accent grains
 * (the palest, the darkest, the most coloured) at full strength. A multi-hue product (mixed colour gravel) is left alone: its colours are true.
 */
interface Pal { body: THREE.Color[]; accent: THREE.Color[] }
function calmPal(colors: string[], k = 1): Pal {
  const cs = colors.map(c => new THREE.Color(c).multiplyScalar(k)), hsl = cs.map(c => c.getHSL({ h: 0, s: 0, l: 0 }));
  const hues = hsl.filter(h => h.s > 0.35).map(h => h.h), multi = hues.length > 3 && Math.max(...hues) - Math.min(...hues) > 0.2;
  if (sb2().n || multi) return { body: cs.slice().sort((a, b) => a.getHSL({ h: 0, s: 0, l: 0 }).l - b.getHSL({ h: 0, s: 0, l: 0 }).l), accent: [] };
  const mean = new THREE.Color(0, 0, 0); for (const c of cs) mean.add(c); mean.multiplyScalar(1 / cs.length);
  const idx = cs.map((_, i) => i).sort((a, b) => hsl[a].l - hsl[b].l);
  const acc = new Set([idx[0], idx[idx.length - 1], cs.map((_, i) => i).sort((a, b) => hsl[b].s - hsl[a].s)[0]]);
  return { body: idx.filter(i => !acc.has(i) || cs.length < 5).map(i => cs[i].clone().lerp(mean, 0.45)), accent: cs.length < 5 ? [] : [...acc].map(i => cs[i]) };
}
/** One grain's colour: from the tone at its place (`n`, 0-1 noise: neighbours share a tone), a little scatter, a few accents, a faint hue drift. */
function pickPal(p: Pal, n: number, r: () => number): THREE.Color {
  const c = p.accent.length && r() < 0.06 ? p.accent[Math.floor(r() * p.accent.length)] : p.body[Math.max(0, Math.min(p.body.length - 1, Math.floor((n + (r() - 0.5) * 0.45) * p.body.length)))];
  return sb2().n ? c.clone() : c.clone().offsetHSL((r() - 0.5) * 0.016, (r() - 0.5) * 0.06, 0);
}
/** The same palette as a weighted flat list for the scatter tool (it picks at random): the body, with the accents about 6 %. */
const flatPal = (p: Pal): THREE.Color[] => p.accent.length ? [...p.body, ...p.body, ...p.body, ...p.body, ...p.accent] : p.body;
/** Stones to keep so that a share `r` of the floor is covered (the layer is 1.25 stone-covers thick, so chance covers
 *  1 - exp(-K p): keeping r of them would show well over r of the floor as stone). */
const COVER_K = 1.6;
const cover = (r: number) => Math.min(1, -Math.log(1 - Math.min(r, 0.999)) / COVER_K);
/** GB2: how mixed a multi-grain blend is, 0-1 (0 for anything else): the size sorting and knots of the ground effects fade out with it. */
/** Shuffle: a blend's seed moves its stones' random draws too (0 = the original draws). */
const blendSeed = (S: TankSetup) => (S.substrate.type === 'custom' ? (S.substrate.custom.seed ?? 0) * 101 : 0);
export const blendMixed = (S: TankSetup) => (S.substrate.type === 'custom' && S.substrate.custom.grains.length > 1 ? S.substrate.custom.mix : 0);
/** The ground's coarsest 3D grain, or null for a ground drawn as a surface only. */
export function grainLook(sub: TankSetup['substrate']): GrainLook | null {
  const gs = grainLooks(sub); return gs.length ? gs.reduce((a, g) => (g.size[1] > a.size[1] ? g : a)) : null;
}
/** Whether a blend has painted-only patches (sand or mud) beside its 3D stones. */
export const grainPatchy = (sub: TankSetup['substrate']) => sub.type === 'custom' && sub.custom.grains.length > 1 && !sub.custom.grains.every(g => grain3D(g.grain));
/** About how far the grains rise above the painted ground (mm): leaf litter lies on them. */
export const grainTop = (g: GrainLook | null) => (g ? (g.size[0] + g.size[1]) / 2 * (g.shape === 'chip' ? 0.15 : solidGrain(g) ? 0.7 : 0.22) : 0);
/** Grains packed as solid bodies (packedGrains), not strewn: big ones (5/16 in and up) and round ones (marbles), where overlaps and gaps show. */
export const solidGrain = (g: GrainLook) => g.shape === 'stone' && ((g.size[0] + g.size[1]) / 2 >= 8 || (g.sphere ?? 0) >= 0.85);

const grainGeo = new Map<string, THREE.BufferGeometry[]>();
/**
 * Ten stone shapes (grain editor, Nathan 2026-11-28: the six lumpy balls read cartoony). A subdivided icosahedron, then:
 * proportions from `sphere` (1 = a ball, every axis equal; lower = flatter and longer, each shape its own ratio); three broad
 * lumps and a ripple, fewer the rounder; `angular` cuts it with 7-11 random planes (a broken stone's flat faces and edges)
 * and turns its normals flat-faced; colour mottled per vertex (flecks for natural stone). Box-projected UVs for the surface
 * grain texture (no seam, no pinched pole). Long axis = x, diameter 1. Non-indexed (each face its own corners).
 */
export function stoneGeos(round: number, speckle: boolean, detail: number, sphere = 0.6, angular = Math.max(0, 0.9 - round) * 0.8) {
  const q = (v: number) => Math.round(v * 10) / 10, sp = q(sphere), an = q(angular);
  const key = `s${round}${speckle}${detail}|${sp}|${an}`; let gs = grainGeo.get(key); if (gs) return gs;
  const r = rng(91), irr = 1 - sp; // irregularity: none for a ball (glass marbles are all alike)
  const dt = an > 0.25 ? Math.max(detail, 1) : detail; // facets need corners to cut
  gs = Array.from({ length: 10 }, () => {
    const g0 = new THREE.IcosahedronGeometry(0.5, dt); g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
    const g = mergeVertices(g0), p = g.attributes.position, lump = irr * (0.5 * (1 - round) + 0.22) + 0.015 * (1 - an);
    const bumps = Array.from({ length: 3 }, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize()), ph = r() * 9;
    const sy = 1 - irr * (0.12 + 0.7 * r() ** 1.6), sz = 1 - irr * (0.05 + 0.5 * r() ** 1.6); // SB2: mostly fairly round, the odd flat or long one // flat (y) and narrow (z) against its length
    const planes = Array.from({ length: 6 + Math.floor(r() * 4) }, () => ({ n: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), d: 0.2 + r() * 0.17 })); // deep cuts: big flat faces
    const v = new THREE.Vector3(), col: number[] = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      let k = 1; for (const bp of bumps) k += lump * 0.5 * Math.max(0, v.dot(bp)) ** 2 - lump * 0.12;
      k += lump * 0.15 * Math.sin(v.x * 7 + ph) * Math.sin(v.y * 6 + ph * 2) * Math.sin(v.z * 8);
      let rad = 0.5 * k;
      if (an > 0) { let cut = rad; for (const pl of planes) { const c = v.dot(pl.n); if (c > 0.05) cut = Math.min(cut, pl.d / c); } rad += (Math.max(cut, rad * 0.4) - rad) * an; }
      p.setXYZ(i, v.x * rad, v.y * rad * sy, v.z * rad * sz);
      const m = 0.9 + r() * 0.14 + (speckle && r() < 0.12 ? (r() < 0.5 ? -0.3 : 0.25) : 0); col.push(m, m, m);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const smooth = g.toNonIndexed(), flat = smooth.clone(); flat.computeVertexNormals();
    const ns = smooth.attributes.normal, nf = flat.attributes.normal, pp = smooth.attributes.position, uv = new Float32Array(pp.count * 2), w = Math.min(1, Math.max(0, (an - 0.25) / 0.45)); // facets shade flat only once really angular (a 20-face grain shaded flat reads as a die)
    const a = new THREE.Vector3(), b = new THREE.Vector3(), rv = new THREE.Vector3(), ofs = [r(), r(), r(), r()];
    for (let i = 0; i < pp.count; i++) {
      a.fromBufferAttribute(ns, i); b.fromBufferAttribute(nf, i); a.lerp(b, w).normalize();
      // SB2: a round grain shades like a rounded one: its normals lean toward the ellipsoid's (position over radii squared), not the 20 flat-ish faces'
      if (w < 1) { rv.set(pp.getX(i), pp.getY(i) / (sy * sy), pp.getZ(i) / (sz * sz)).normalize(); a.lerp(rv, 0.7 * (1 - w)).normalize(); }
      ns.setXYZ(i, a.x, a.y, a.z);
      // box projection by the face's own normal (its three corners share it)
      const f = i - (i % 3); b.fromBufferAttribute(nf, f);
      const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z), x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
      const [u0, v0] = ax >= ay && ax >= az ? [z, y] : ay >= az ? [x, z] : [x, y];
      uv[i * 2] = u0 * 1.6 + ofs[0]; uv[i * 2 + 1] = v0 * 1.6 + ofs[1];
    }
    smooth.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    smooth.translate(0, sy * 0.25, 0); // its middle a quarter of its height up: lift 0 sinks it about halfway
    smooth.userData.sy = sy; smooth.userData.sz = sz; // the packer (packedGrains) sizes its contacts from them
    smooth.userData.keep = true; return smooth;
  });
  grainGeo.set(key, gs); return gs;
}
const grainTexs = new Map<string, THREE.CanvasTexture>();
/**
 * A stone's surface (grain editor): a tileable grey near 1 that the stone's colours multiply. Always a soft mottle and a
 * few mineral flecks; `rough` adds fine light and dark speckle and small pits (a granular, unpolished face). Glass
 * (`clear`): a plain face with faint swirls only. Quantized to fifths, so at most 12 textures.
 */
function grainTex(rough: number, clear: boolean, mineral = sb2().m ?? 0.4) {
  const rq = Math.round(rough * 5) / 5, mq = clear ? 0 : Math.round(mineral * 4) / 4, key = `${rq}${clear}${mq}`; let t = grainTexs.get(key); if (t) return t;
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!, r = rng(131 + rq * 10);
  x.fillStyle = clear ? '#f4f4f4' : '#e6e6e6'; x.fillRect(0, 0, N, N);
  const dot = (px: number, py: number, rad: number, fill: string) => { x.fillStyle = fill; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.beginPath(); x.arc(px + ox, py + oy, rad, 0, Math.PI * 2); x.fill(); } };
  // soft mottle: big faint blotches
  for (let i = 0; i < (clear ? 6 : 26); i++) dot(r() * N, r() * N, 8 + r() * 22, r() < 0.5 ? `rgba(0,0,0,${(0.03 + r() * 0.04) * (1 + 4 * mq)})` : `rgba(255,255,255,${(0.03 + r() * 0.05) * (1 + 3 * mq)})`);
  // SB2 mineral look (mq 0 = as before): a grain's own mottling, a few quartz veins and dark / pale inclusions, so one stone is not one flat colour
  if (!clear && mq > 0) {
    for (let i = 0; i < Math.round(mq * 8); i++) { // veins: thin lines across the tile, wrapped so it tiles
      const y0 = r() * N, x0 = r() * N, l = 30 + r() * 70, dy = (r() - 0.5) * 50; x.strokeStyle = r() < 0.7 ? `rgba(255,252,240,${0.25 + 0.4 * mq})` : `rgba(30,22,16,${0.25 + 0.35 * mq})`; x.lineWidth = 0.7 + r() * 1.8 * mq;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.beginPath(); x.moveTo(x0 + ox, y0 + oy); x.lineTo(x0 + l + ox, y0 + dy + oy); x.stroke(); }
    }
    for (let i = 0; i < Math.round(mq * 30); i++) dot(r() * N, r() * N, 2 + r() * 5, r() < 0.5 ? `rgba(25,20,15,${0.2 + 0.3 * mq})` : `rgba(255,250,235,${0.2 + 0.3 * mq})`);
  }
  if (!clear) {
    for (let i = 0; i < 10; i++) dot(r() * N, r() * N, 1 + r() * 2.2, r() < 0.5 ? `rgba(20,16,12,${0.25 + r() * 0.3})` : `rgba(255,252,245,${0.3 + r() * 0.3})`); // mineral flecks
    const n = Math.round(rq * 1600);
    for (let i = 0; i < n; i++) dot(r() * N, r() * N, 0.5 + r() * 0.7, r() < 0.55 ? `rgba(0,0,0,${0.12 + 0.3 * r() * rq})` : `rgba(255,255,255,${0.1 + 0.25 * r() * rq})`); // grit
    for (let i = 0; i < Math.round(rq * 70); i++) dot(r() * N, r() * N, 0.8 + r() * 1.3, `rgba(0,0,0,${0.3 + 0.3 * r()})`); // pits
  }
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.keep = true;
  grainTexs.set(key, t); return t;
}
/** Six bark chips: a jittered slab, thinner toward its edges (an angular chunk, thinner than wide), the cut sides and
 *  the under face darker than the top; long axis = x, length 1. Planar UVs for the fibre texture along the length. */
function chipGeos() {
  let gs = grainGeo.get('chip'); if (gs) return gs;
  const r = rng(93);
  gs = Array.from({ length: 6 }, () => {
    const w = 0.5 + r() * 0.35, h = 0.16 + r() * 0.12, g0 = new THREE.BoxGeometry(1, h, w, 3, 1, 2);
    g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
    const g = mergeVertices(g0, 1e-4), p = g.attributes.position, uv = new Float32Array(p.count * 2), col: number[] = [], off = r();
    const jit = new Map<string, number[]>(); // a corner of the outline moves the same on both faces
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${x.toFixed(3)},${z.toFixed(3)}`;
      if (!jit.has(k)) jit.set(k, [(r() - 0.5) * 0.18, (r() - 0.5) * 0.18 * w, (r() - 0.5) * 0.06]);
      const [jx, jz, jy] = jit.get(k)!, edge = Math.max(Math.abs(x) * 2, Math.abs(z) / w * 2);
      p.setXYZ(i, x + jx, y * (1 - 0.35 * edge) + jy + (y > 0 ? (r() - 0.5) * 0.03 : 0), z + jz);
      uv[i * 2] = x * 0.9 + off; uv[i * 2 + 1] = z * 0.9;
      const m = (y > 0 ? 1 : 0.7) * (0.9 + r() * 0.15); col.push(m, m, m);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals(); g.translate(0, h * 0.2, 0); g.userData.keep = true; return g;
  });
  grainGeo.set('chip', gs); return gs;
}
let fibreTex: THREE.CanvasTexture | undefined;
/** Bark fibre: fine light and dark streaks along the length on a light grey (each chip's colour tints it). */
function barkFibre() {
  if (fibreTex) return fibreTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, r = rng(97);
  x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) {
    const y = r() * 128, l = 20 + r() * 100, x0 = r() * 128, dy1 = (r() - 0.5) * 3;
    x.strokeStyle = r() < 0.55 ? `rgba(40,30,25,${0.2 + r() * 0.25})` : `rgba(255,245,235,${0.12 + r() * 0.2})`; x.lineWidth = 0.6 + r() * 1.6;
    for (const oy of [-128, 0, 128]) for (const ox of [-128, 0, 128]) { x.beginPath(); x.moveTo(x0 + ox, y + oy); x.lineTo(x0 + l + ox, y + oy + dy1); x.stroke(); }
  }
  fibreTex = new THREE.CanvasTexture(c); fibreTex.wrapS = fibreTex.wrapT = THREE.RepeatWrapping; fibreTex.colorSpace = THREE.SRGBColorSpace; fibreTex.userData.keep = true;
  return fibreTex;
}
const grainMat = new Map<string, THREE.MeshBasicMaterial>();
const glassMats = new Map<THREE.Material, THREE.MeshBasicMaterial>();
/** A grain's shape for the glass row: its colours times a fixed soft light baked in (lit from above, the faces toward
 *  either pane a little, darker toward the rim), so an unlit stone still reads round, not as a flat coin. */
/** SB2 experiment knob (window.__SB2, tests only): o = old shading, f / b = glass-row detail of the front / back row (0 = 20 faces, 1 = 80), r = back row on (0 / 1), all = emit every row x detail tagged for visibility A/B. */
export const sb2 = (): { n?: number; o?: number; f?: number; b?: number; r?: number; k?: number; m?: number; all?: number } => (globalThis as { __SB2?: object }).__SB2 ?? {};
/** SB3: the grey the painted ground is dimmed to under 3D grains (the gaps between them): lighter than SB2's 0x4d so the gaps read as shaded stone, not black. */
export const gapShade = () => (sb2().n ? 0x4d4d4d : 0x707070);
/** QA23 (?gapmatch): how dark the gaps are against the stones' mean colour (the stones are drawn at 0.8 of their palette, lit from above; a gap sits in the shade of its neighbours). */
export const GAP_K = 0.42;
/** QA23 (?gapmatch): the colour of the ground under the 3D grains, the mean of the grains' palette (the same calm palette the stones are drawn from, at the same 0.8) times GAP_K; null = flag off or no 3D grains. */
export function gapMatchColour(sub: TankSetup['substrate']): THREE.Color | null {
  if (!gapMatchOn()) return null;
  const gs = grainLooks(sub); if (!gs.length) return null;
  const m = new THREE.Color(0, 0, 0); let n = 0;
  for (const g of gs) for (const c of calmPal(g.colors, g.shape === 'chip' ? 1 : 0.8).body) { m.add(c); n++; }
  return n ? m.multiplyScalar(GAP_K / n) : null;
}
const glassGeos = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(), glassGeosOld = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
function glassGeo(g: THREE.BufferGeometry) {
  const old = !!sb2().o, cache = old ? glassGeosOld : glassGeos;
  let b = cache.get(g); if (b) return b;
  b = g.clone(); const n = b.attributes.normal, c = b.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const k = (old ? 0.42 : 0.55) + (old ? 0.45 : 0.38) * Math.max(0, n.getY(i)) + 0.28 * Math.abs(n.getZ(i)) - 0.12 * Math.max(0, -n.getY(i));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  b.userData.keep = true; cache.set(g, b); return b;
}
const glassMat = (m: THREE.MeshBasicMaterial) => { let g = glassMats.get(m); if (!g) { g = m.clone(); g.userData.keep = true; g.userData.pane = true; delete g.userData.aq; /* clone() copies userData but not onBeforeCompile: a copied aq flag leaves it unlit */ glassMats.set(m, g); } return g; };
export function grainKinds(g: GrainLook, close = false): ScatterKind[] {
  if (g.shape === 'chip') {
    let mat = grainMat.get('chip');
    if (!mat) { mat = new THREE.MeshBasicMaterial({ vertexColors: true, map: barkFibre() }); mat.userData.keep = true; grainMat.set('chip', mat); }
    return chipGeos().map(geo => ({ geo, mat: mat!, weight: 1, size: g.size, reach: 0.5 }));
  }
  // small grains (gravel, under 8 mm): 20 triangles each, not 80 (18k stones in a 20-gal made it 2-3 ms)
  const sh = shapeOf(g), geos = stoneGeos(g.round, g.speckle, (g.size[0] + g.size[1]) / 2 < 8 && !close ? 0 : 1, sh.sphere, sh.angular), mat = stoneMat(sh.rough, sh.opacity);
  return geos.map(geo => ({ geo, mat, weight: 1, size: g.size, reach: 0.5 }));
}
/**
 * A stone material (grain editor): the surface texture for its roughness; a highlight that sharpens and brightens the
 * smoother the stone (polished and glass stones shine, rough ones none). Below full opacity the stone is shaded as glass,
 * in step with how clear it is: deeper colour, bright through its middle (light passing through) and dark toward the edge
 * where it reflects, with a thin bright rim. Opaque and lit: a dithered see-through (alphaHash) read as frosted speckle.
 * Added to the lit shader (render/lighting.ts aqPatch) through its `post` hook.
 */
function stoneMat(rough: number, opacity: number) {
  const rq = Math.round(rough * 10) / 10, oq = Math.round(opacity * 20) / 20, clear = oq < 0.95, key = `stone${rq}|${oq}|${sb2().m ?? 0.4}`;
  let m = grainMat.get(key); if (m) return m;
  m = new THREE.MeshBasicMaterial({ vertexColors: true, map: grainTex(rq, clear) });
  const gloss = (1 - rq) ** 2 * (clear ? 1.1 : 0.45), shin = (8 + (1 - rq) * 70).toFixed(1), gc = clear ? Math.min(1, (1 - oq) / 0.7) : 0;
  m.userData.keep = true; m.userData.ng = key;
  if (gloss > 0.01 || clear) m.userData.post = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    sh.fragmentShader = sh.fragmentShader.replace(/#include <opaque_fragment>(?![\s\S]*#include <opaque_fragment>)/,
      `{ vec3 gV = normalize(cameraPosition - vAqP), gN = normalize(vAqN), gH = normalize(normalize(vec3(-0.2, 1.0, 0.35)) + gV);
  float gL = min(dot(aqLt, vec3(0.333)), 1.5), gFace = abs(dot(gN, gV)), gF = pow(1.0 - gFace, 3.0);
  vec3 gY = vec3(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)));
  outgoingLight = mix(outgoingLight, max(mix(gY, outgoingLight, 1.4), 0.0) * (0.35 + 0.95 * pow(gFace, 1.6)), ${gc.toFixed(3)});
  outgoingLight += vec3(${gloss.toFixed(3)} * pow(max(dot(gN, gH), 0.0), ${shin}) + ${(0.3 * gc).toFixed(3)} * gF) * gL; }
#include <opaque_fragment>`);
  };
  grainMat.set(key, m); return m;
}
/** Grains in the top layer: enough to cover the floor about once, sunk in (stones about halfway, chips a little), packed
 *  (a pile grid of a third of a grain), each coloured from the ground's shades; darker under water if terrestrial. */
export const grainMeshes = (S: TankSetup, T: Tank, ground: GroundAt) => cachedGrains('top', S, T, () => {
  const gs = grainLooks(S.substrate);
  return gs.some(solidGrain) ? packedGrains(S, T, ground, gs) : gs.flatMap((g, i) => topGrains(S, T, ground, g, i));
});
/**
 * Solid grains (Nathan 2026-11-28: marbles 'should act and pack like solid spheres', and black holes showed between big
 * grains): every 3D grain of the ground dropped one at a time onto the bed, settling on the ground or on the grains already
 * there as round bodies (sphere on sphere contact, never through), at the lowest of eight nearby spots (it rolls into a
 * hollow). The bed starts 0.4 of a grain below the painted ground and fills to about a grain above it: two layers, so a gap in
 * the top layer shows the grains under it, not the painted ground. A blend's grains are packed together (each point picks a
 * grain by its share there; sand and mud patches stay paint). A spatial hash keeps it near linear: 30k grains at most.
 */
function packedGrains(S: TankSetup, T: Tank, ground: GroundAt, looks: GrainLook[]): THREE.InstancedMesh[] {
  const r = rng(29 + blendSeed(S)), inBy = insideIn(T), area = footprint(T).area, { L, D } = T;
  const kinds = looks.map(g => grainKinds(g)), pals = looks.map(g => calmPal(g.colors, 0.8)), tone = valueNoise(41 + blendSeed(S));
  const wy = S.water.on ? waterY(T, S.water.level) : -Infinity;
  const big = Math.max(...looks.map(g => g.size[1])), mean = looks.reduce((a, g) => a + (g.size[0] + g.size[1]) / 2, 0) / looks.length;
  // per placed grain: plan position, centre height, contact radius
  const MAX = grainCap(), X = new Float32Array(MAX), Dp = new Float32Array(MAX), Y = new Float32Array(MAX), R = new Float32Array(MAX);
  const C = Math.max(4, big), NX = Math.ceil(L / C) + 2, NZ = Math.ceil(D / C) + 2, grid: number[][] = Array.from({ length: NX * NZ }, () => []);
  const cellOf = (x: number, d: number) => (Math.floor(x / C) + 1) * NZ + Math.floor(d / C) + 1;
  const rest = (x: number, d: number, rc: number, hh: number, base: number) => {
    let y = base + hh; const i0 = Math.floor(x / C) + 1, j0 = Math.floor(d / C) + 1;
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const cell = grid[i * NZ + j]; if (!cell) continue;
      for (const k of cell) { const dx = X[k] - x, dd = Dp[k] - d, rr = R[k] + rc, p2 = dx * dx + dd * dd; if (p2 < rr * rr) y = Math.max(y, Y[k] + Math.sqrt(rr * rr - p2)); }
    }
    return y;
  };
  const per: number[][][] = kinds.map(ks => ks.map(() => [])), tint: number[][][] = kinds.map(ks => ks.map(() => []));
  const q = new THREE.Quaternion(), qa = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), mx = new THREE.Matrix4(), col = new THREE.Color();
  const tries = Math.round(2 * 3 * area * 0.85 / (Math.PI * (mean * 0.45) ** 2));
  let n = 0, miss = 0; // `miss`: drops in a row that found the bed full; past a few hundred, it is full everywhere
  for (let t = 0; t < tries && n < MAX && miss < 600; t++) {
    const x0 = r() * L, d0 = r() * D;
    // which grain lands here: by each one's share at this point (a blend), the rest is a sand or mud patch
    const w = looks.map(g => (g.at ? g.at(x0, d0) : 1)), tw = w.reduce((a, b) => a + b, 0), u = r() * Math.max(1, tw);
    let li = -1; for (let k = 0, acc = 0; k < w.length; k++) { acc += w[k]; if (u < acc) { li = k; break; } }
    const yaw = r() * Math.PI * 2, tilt = (r() - 0.5) * 0.4, tiltA = r() * Math.PI * 2, ki = Math.floor(r() * 10), su = r(), pc = r(), sh = r();
    if (li < 0) continue;
    const g = looks[li], K = kinds[li][ki % kinds[li].length], size = g.size[0] + su * (g.size[1] - g.size[0]);
    const sy = K.geo.userData.sy ?? 1, sz = K.geo.userData.sz ?? 1, hh = 0.5 * sy * size, rc = 0.5 * size * (1 + sy + sz) / 3;
    // settle: the lowest of eight spots within a grain's width (rolling into the hollow between its neighbours)
    let bx = 0, bd = 0, by = Infinity, bg = 0;
    for (let c = 0; c < 8; c++) {
      const x = x0 + (c ? (r() - 0.5) * rc * 2 : 0), d = d0 + (c ? (r() - 0.5) * rc * 2 : 0);
      if (inBy(x, d) < rc * 0.9) continue; // clear of the glass
      const gy = ground(x, d)[1], y = rest(x, d, rc, hh, gy - 0.4 * size);
      if (y < by) { by = y; bx = x; bd = d; bg = gy; }
    }
    if (by === Infinity || by - hh > bg + 0.5 * size) { miss++; continue; } // the bed is full here (two layers: the second rests on the first)
    miss = 0;
    X[n] = bx; Dp[n] = bd; Y[n] = by; R[n] = rc; grid[cellOf(bx, bd)]?.push(n); n++;
    qa.setFromAxisAngle(up, yaw); ax.set(Math.cos(tiltA), 0, Math.sin(tiltA)); q.setFromAxisAngle(ax, tilt).multiply(qa);
    pos.set(bx, by - sy * 0.25 * size, -bd); scl.set(size, size, size); // the geometry's middle is a quarter of its height up
    for (const v of mx.compose(pos, q, scl).elements) per[li][ki % kinds[li].length].push(v);
    const p = pals[li], k = (0.85 + sh * 0.3) * (g.wet && by < wy ? 0.55 : 1);
    col.copy(pickPal(p, tone(bx / 55, bd / 55), r)).multiplyScalar(k); void pc; tint[li][ki % kinds[li].length].push(col.r, col.g, col.b);
  }
  const out: THREE.InstancedMesh[] = [];
  kinds.forEach((ks, li) => ks.forEach((K, i) => {
    if (!per[li][i].length) return;
    const m = new THREE.InstancedMesh(K.geo, K.mat, per[li][i].length / 16);
    m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(per[li][i]), 16);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(tint[li][i]), 3);
    m.computeBoundingSphere(); m.userData.scatter = true; m.userData.grains = true; m.renderOrder = -1; out.push(m);
  }));
  return out;
}
function topGrains(S: TankSetup, T: Tank, ground: GroundAt, g: GrainLook, layer: number, area = footprint(T).area): THREE.InstancedMesh[] {
  const mean = (g.size[0] + g.size[1]) / 2, foot = Math.PI * (mean / 2) ** 2 * (g.shape === 'chip' ? 0.55 : 0.8);
  const wy = g.wet && S.water.on ? waterY(T, S.water.level) : -Infinity, chip = g.shape === 'chip', count = Math.min(grainCap(), Math.round(1.6 * area / foot)); // 1.6 covers (was 1.25): fewer painted gaps showing
  // a blend's layer: points over the floor kept by its share there (a few spare for the ones scatter turns down)
  let at: [number, number][] | undefined;
  if (g.at) {
    // VF3 (fx ground): thinned by a clumping field, so the stones gather in dense knots with sparse fringes (not an even
    // pepper), more near hardscape and on slopes; the same number of tries, so about as many stones in all
    // GB2: the knots fade out as the blend's Mixed rises (none at 100 %). GB3: the points are plain random draws, only kept
    // to the same number in every 4-point cell of the floor (no big clumps or gaps, no lattice or rows: Nathan 11-18 found
    // the even grid uncanny), each kept by the grain's share at random
    const loose = 1 - blendMixed(S), cl = FX.ground && loose > 0.01 ? clumpField(S, ground) : null, K = cl ? 1 + 0.7 * loose : 1;
    const r = rng(23 + layer + blendSeed(S)), n = Math.round(count * 1.15 * K * T.L * T.D / area), per = 4, cs = Math.sqrt(per * T.L * T.D / Math.max(1, n)), nx = Math.max(1, Math.ceil(T.L / cs)), nz = Math.max(1, Math.ceil(T.D / cs));
    at = [];
    for (let j = 0; j < nz && at.length < count * 1.2; j++) for (let i = 0; i < nx && at.length < count * 1.2; i++) for (let q = 0; q < per; q++) {
      const x = (i + r()) * T.L / nx, d = (j + r()) * T.D / nz, f = cl ? 1 + loose * (cl(x, d) - 1) : 1;
      if (r() < g.at(x, d) * f / K) at.push([x, d]);
    }
  }
  const out = scatter(T, ground, {
    seed: 11 + layer + blendSeed(S), count, at, kinds: grainKinds(g), lift: [0, 0], pile: 0, tilt: chip ? 0.35 : 0.5,
    slope: 0.35, clump: 0, liftK: chip ? [-0.05, 0.05] : [-0.18, 0], pileK: chip ? 0.12 : 0.18, cell: Math.max(1, mean / 3),
    // stones a shade under their tile colours: lit from above, their tops came out near white
    palette: flatPal(calmPal(g.colors, chip ? 1 : 0.8)), shade: y => (y < wy ? 0.55 : 1),
    ...(FX.mix && !chip ? { sortAt: sortField(S, ground, layer, 1 - blendMixed(S)), vary: true } : FX.mix ? { vary: true } : {}), // VF-C2
  });
  // drawn before the ground (renderOrder): the depth test then skips the ground's shading under them (fill was the cost)
  for (const m of out) { m.userData.grains = true; m.renderOrder = -1; }
  return out;
}
/** Grains pressed against the inside of each pane, from the tank floor up to the ground: the cross-section seen through
 *  the glass (stones long side along it, chips on edge at a slant). Not in a bowl (its glass curves away from the floor). */
export const glassGrains = (S: TankSetup, T: Tank, groundY: (x: number, d: number) => number) => cachedGrains('glass', S, T, () => grainLooks(S.substrate).flatMap((g, i) => paneGrains(S, T, groundY, g, i)));
function paneGrains(S: TankSetup, T: Tank, groundY: (x: number, d: number) => number, g: GrainLook, layer: number): THREE.InstancedMesh[] {
  const kinds = grainKinds(g, true), kinds0 = grainKinds(g, false), r = rng(17 + layer + blendSeed(S)), mean = (g.size[0] + g.size[1]) / 2, chip = g.shape === 'chip';
  const per: THREE.Matrix4[][] = kinds.map(() => []), tint: THREE.Color[][] = kinds.map(() => []), rowOf: number[][] = kinds.map(() => []), SB = sb2();
  const pal = calmPal(g.colors), tone = valueNoise(43 + layer), wy = g.wet && S.water.on ? waterY(T, S.water.level) : -Infinity;
  const q = new THREE.Quaternion(), qa = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3();
  const inBy = insideIn(T), solid = solidGrain(g);
  /**
   * Solid grains (marbles, pebbles) against a pane: discs dropped into the pane's plane, each resting on the floor or on the
   * ones under it (never overlapping, Nathan 2026-11-28), the lowest of six nearby spots, up to the ground's edge; each grain
   * touches the glass. Buckets along the pane keep it near linear.
   */
  const packPane = (e: ReturnType<typeof footprint>['edges'][number], avg: number) => {
    const yaw = Math.atan2(-(e.b[1] - e.a[1]), e.b[0] - e.a[0]), W = Math.max(4, g.size[1]), NB = Math.ceil(e.len / W) + 2;
    const B: number[][] = Array.from({ length: NB }, () => []), Sx: number[] = [], Yc: number[] = [], Rr: number[] = [];
    const tries = Math.min(20000, Math.round(3 * e.len * avg / (Math.PI * (mean * 0.45) ** 2)));
    for (let i = 0; i < tries; i++) {
      const s0 = r() * e.len, size = g.size[0] + r() * (g.size[1] - g.size[0]), ki = Math.floor(r() * kinds.length), c = pal, k = 0.85 + r() * 0.3, a = r() * Math.PI * 2;
      const K = kinds[ki], sy = K.geo.userData.sy ?? 1, sz = K.geo.userData.sz ?? 1, hh = 0.5 * sy * size, rc = 0.5 * size * (1 + sy + sz) / 3;
      let bs = 0, by = Infinity;
      for (let cc = 0; cc < 6; cc++) {
        const sp = s0 + (cc ? (r() - 0.5) * rc * 2 : 0); if (sp < rc || sp > e.len - rc) continue;
        let y = hh; const b0 = Math.floor(sp / W) + 1;
        for (let bi = b0 - 1; bi <= b0 + 1; bi++) for (const j of B[bi] ?? []) { const dx = Sx[j] - sp, rr = Rr[j] + rc; if (dx * dx < rr * rr) y = Math.max(y, Yc[j] + Math.sqrt(rr * rr - dx * dx)); }
        if (y < by) { by = y; bs = sp; }
      }
      if (by === Infinity) continue;
      const t = bs / e.len, px = e.a[0] + (e.b[0] - e.a[0]) * t, pd = e.a[1] + (e.b[1] - e.a[1]) * t, top = groundY(px, pd);
      if (by > top - 0.15 * size) continue; // up to the ground's edge (the top layer takes over there)
      const inset = rc + 0.4, x = px - e.n[0] * inset, d = pd - e.n[1] * inset;
      if (inBy(x, d) < inset - 0.5) continue; // a corner: the other pane is too near
      if (g.at && r() >= g.at(px, pd)) continue; // a blend: only on this grain's patches
      Sx.push(bs); Yc.push(by); Rr.push(rc); B[Math.floor(bs / W) + 1].push(Sx.length - 1);
      qa.setFromAxisAngle(up, yaw + a);
      per[ki].push(new THREE.Matrix4().compose(new THREE.Vector3(x, by - sy * 0.25 * size, -d), qa, new THREE.Vector3(size, size, size)));
      tint[ki].push(pickPal(c, tone((px + pd) / 55, by / 45), r).multiplyScalar(k * 1.3 * (by < wy ? 0.55 : 1) * (FX.ground ? 0.7 + 0.3 * Math.min(1, by / (top || 1)) : 1))); rowOf[ki].push(0);
    }
  };
  /** SB2: a backing behind the back row (a strip of the grains' mean colour, darkened), so the gaps show stone-coloured shade, not the near-black ground. One instance, so the cache hands it out like the grains. */
  const backs: THREE.InstancedMesh[] = [];
  const backing = (e: ReturnType<typeof footprint>['edges'][number]) => {
    const N = Math.max(2, Math.ceil(e.len / 40)), off = mean * 1.9 + 0.4, pos: number[] = [], ix: number[] = [], mean3 = new THREE.Color(0, 0, 0);
    for (const c of pal.body) mean3.add(c); mean3.multiplyScalar((SB.n ? 0.5 : 0.8) / pal.body.length);
    for (let i = 0; i <= N; i++) {
      const t = i / N, px = e.a[0] + (e.b[0] - e.a[0]) * t, pd = e.a[1] + (e.b[1] - e.a[1]) * t, x = px - e.n[0] * off, d = pd - e.n[1] * off;
      pos.push(x, 0, -d, x, Math.max(1, groundY(px, pd) - mean * 0.3), -d); if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); geo.userData.keep = true;
    const mat = new THREE.MeshBasicMaterial({ color: mean3, side: THREE.DoubleSide }); mat.userData.keep = true;
    const m = new THREE.InstancedMesh(geo, glassMat(mat), 1); m.setMatrixAt(0, new THREE.Matrix4()); m.computeBoundingSphere(); m.userData.scatter = true; m.userData.grains = true; m.renderOrder = -2; backs.push(m);
  };
  for (const e of footprint(T).edges) {
    if (!solid && SB.k !== 0 && !chip) backing(e);
    const yaw = Math.atan2(-(e.b[1] - e.a[1]), e.b[0] - e.a[0]); // world angle of the pane (z = -depth)
    const avg = (groundY(e.a[0], e.a[1]) + groundY(e.b[0], e.b[1]) + groundY((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2)) / 3;
    if (solid) { packPane(e, avg); continue; }
    const n0 = Math.min(20000, Math.round((FX.ground ? 1.5 : 1.3) * e.len * avg / (mean * mean * (chip ? 0.35 : 0.6))));
    // SB2: two rows. The first row's gaps showed the dark ground behind the glass (black voids, stones hung in nothing); a second,
    // thinner row sits one grain deeper and a shade darker, so a gap shows more stones in shadow, as in a real packed bed.
    for (const back of SB.r === 0 ? [false] : [true, false]) for (let i = 0, n = Math.round(n0 * (back ? (SB.n ? 0.5 : 0.75) : 1)); i < n; i++) {
      const t = r(), size = g.size[0] + r() * (g.size[1] - g.size[0]), ki = Math.floor(r() * kinds.length), c = pal;
      const yy = r(), a = (r() - 0.5) * 0.6, tl = r() - 0.5, k = 0.85 + r() * 0.3;
      const px = e.a[0] + (e.b[0] - e.a[0]) * t, pd = e.a[1] + (e.b[1] - e.a[1]) * t, top = groundY(px, pd);
      // up to the surface, meeting the top layer (the painted surface stops short of the glass: render/build.ts `clipIn`)
      const under = size * (chip ? 0.25 : 0.35);
      if (top < under + size * 0.15) continue;
      const inset = size * (chip ? 0.2 : 0.36) + 0.4 + (back ? size * 0.8 : 0), x = px - e.n[0] * inset, d = pd - e.n[1] * inset;
      if (inBy(x, d) < inset - 0.5) continue; // a corner: the other pane is too near
      if (g.at && r() >= g.at(px, pd)) continue; // a blend: only on this grain's patches
      // VF3 (fx ground): packed tighter toward the floor and darker there, as gravel pressed against glass looks
      const y = Math.min(top - under * 0.45, size * 0.15 + (FX.ground ? yy ** 1.6 : yy) * top); // SB2: up into the top layer's sunk stones, so no line where the two meet
      qa.setFromAxisAngle(up, yaw + a); ax.set(1, 0, 0).applyQuaternion(qa);
      q.setFromAxisAngle(ax, chip ? Math.PI / 2 * (0.6 + 0.8 * Math.abs(tl)) * Math.sign(tl || 1) : tl * 0.6).multiply(qa);
      per[ki].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, -d), q, new THREE.Vector3(size, size, size)));
      tint[ki].push(pickPal(c, tone((px + pd) / 55, y / 45), r).multiplyScalar(k * 1.3 * (back ? (SB.o ? 0.78 : 0.88) : 1) * (y < wy ? 0.55 : 1) * (FX.ground ? (SB.o ? 0.7 : SB.n ? 0.8 : 0.9) + (SB.o ? 0.3 : SB.n ? 0.2 : 0.1) * Math.min(1, y / (top || 1)) : 1))); rowOf[ki].push(back ? 1 : 0);
    }
  }
  // rows x detail: production = the front row at SB.f (default 1), the back row at SB.b (default 0); `all` emits every pair, tagged, for visibility A/B
  const combos: [number, number][] = SB.all ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0, SB.f ?? 0], [1, SB.b ?? 0]]; // measured (SB2, GPU ms on the 20-gal): the 80-face front row costs +3.1 ms, the back row at 20 faces +0.5
  return [...backs, ...combos.flatMap(([row, det]) => kinds.flatMap((K0, i) => {
    const K = det ? K0 : kinds0[i], idx = per[i].map((_, j) => j).filter(j => rowOf[i][j] === row);
    if (!idx.length) return [];
    const m = new THREE.InstancedMesh(K.geo, K.mat, idx.length);
    idx.forEach((j, n) => { m.setMatrixAt(n, per[i][j]); m.setColorAt(n, tint[i][j]); });
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.userData.scatter = true; m.userData.grains = true; m.renderOrder = -1; m.userData.sb2 = `${row}${det}`;
    // lit like the top grains (Nathan 2026-10-16: with the room dark the cross-section must be darker than the top, and
    // follow the exposure, not sit at a fixed shade); the baked soft shade keeps the stones round side-on, and the
    // material is its own, as the lit shader is set up per material
    m.material = glassMat(K.mat as THREE.MeshBasicMaterial); m.geometry = glassGeo(K.geo);
    return [m];
  }))];
}

/** Grains made for a ground are kept (6 grounds) and handed out again as new meshes over the same arrays: the tank
 *  rebuilds its ground for edits that do not move it (a light, the litter), and 30k grains took tens of ms. The key
 *  is everything the ground's shape and look depend on (scene/terrain.ts Ground, the tank, the water line). */
interface GrainSnap { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; m: Float32Array; c: Float32Array | null; nolight: boolean; order: number }
const grainCache = new Map<string, GrainSnap[]>();
function cachedGrains(tag: string, S: TankSetup, T: Tank, make: () => THREE.InstancedMesh[]): THREE.InstancedMesh[] {
  const key = tag + JSON.stringify(sb2()) + (grainCap() !== GRAIN_CAP ? 'cap' + grainCap() : '') + (FX.mix ? 'm' : '') + (FX.ground ? 'g' : '') + JSON.stringify([{ ...S.substrate, litter: null }, S.terrain, S.layout.id, S.layout.seed, S.backdrop, S.render?.bgSides, T, S.water.on, S.water.level]);
  let snap = grainCache.get(key);
  if (snap) { grainCache.delete(key); grainCache.set(key, snap); } // most recent last
  else {
    const ms = make();
    snap = ms.map(m => ({ geo: m.geometry, mat: m.material, m: m.instanceMatrix.array as Float32Array, c: (m.instanceColor?.array as Float32Array) ?? null, nolight: !!m.userData.nolight, order: m.renderOrder }));
    grainCache.set(key, snap); if (grainCache.size > 6) grainCache.delete(grainCache.keys().next().value!);
    return ms;
  }
  return snap.map(g => {
    const m = new THREE.InstancedMesh(g.geo, g.mat, g.m.length / 16);
    m.instanceMatrix = new THREE.InstancedBufferAttribute(g.m, 16); if (g.c) m.instanceColor = new THREE.InstancedBufferAttribute(g.c, 3);
    m.computeBoundingSphere(); m.userData.scatter = true; m.userData.grains = true; m.renderOrder = g.order; if (g.nolight) m.userData.nolight = true;
    return m;
  });
}

// ---------- VF3: substrate variation (lane VF-C, 2026-11-11; fx `ground`) ----------

/** Seeded smooth value noise, 0..1, at unit cell size. */
function valueNoise(seed: number) {
  const sd = seed * 12.9898, hs = (a: number, b: number) => { const t = Math.sin(a * 127.1 + b * 311.7 + sd) * 43758.5453; return t - Math.floor(t); };
  return (x: number, z: number) => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz);
    return (hs(ix, iz) * (1 - u) + hs(ix + 1, iz) * u) * (1 - w) + (hs(ix, iz + 1) * (1 - u) + hs(ix + 1, iz + 1) * u) * w;
  };
}
/**
 * The ground's broad colour patches: a factor per colour channel at floor-plan point (x, depth), from low-frequency
 * world-space noise (patches about 6-10 in across, a finer 3 in octave on top): a few % lighter or darker and a touch
 * warmer or cooler, so a plain sand bed is not one flat colour. Null while fx `ground` is off. Build time only (the
 * ground's vertex colours, render/build.ts addSubstrate).
 */
export function groundTint(S: TankSetup): ((x: number, d: number) => [number, number, number]) | null {
  if (!FX.ground) return null;
  const a = valueNoise((S.layout.seed ?? 1) + 31), b = valueNoise((S.layout.seed ?? 1) + 57), c = valueNoise((S.layout.seed ?? 1) + 83);
  return (x, d) => {
    const lum = 0.65 * (a(x / 220, d / 220) - 0.5) + 0.35 * (b(x / 75 + 4, d / 75 + 9) - 0.5), warm = c(x / 300 + 2, d / 300 + 5) - 0.5;
    const k = 1 + 0.26 * lum; // about +-9 %
    return [k * (1 + 0.05 * warm), k, k * (1 - 0.07 * warm)];
  };
}
/**
 * How strongly the blend's 3D flecks gather at (x, depth), mean about 1: knots about 1-2 in across inside drifts about
 * 5 in across, raised on slopes, nearly empty between knots. Nothing here depends on the items (Nathan 2026-11-12):
 * the ground is not rebuilt when a piece is dragged (render/build.ts patchTank), so a gathering near the hardscape stayed
 * where the piece had been. The extra grains at a piece's foot are in the contact part (render/contact.ts), which is.
 */
function clumpField(S: TankSetup, ground: GroundAt) {
  const big = valueNoise((S.layout.seed ?? 1) + 101), knot = valueNoise((S.layout.seed ?? 1) + 113);
  return (x: number, d: number) => {
    const drift = big(x / 130, d / 130), k = knot(x / 38 + 3, d / 38 + 7);
    const e = 6, gx = ground(x + e, d)[1] - ground(x - e, d)[1], gd = ground(x, d + e)[1] - ground(x, d - e)[1], slope = Math.min(1, Math.hypot(gx, gd) / (2 * e) * 2);
    const v = 3 * Math.max(0, drift - 0.3) * 2.2 * Math.max(0, k - 0.2) * 2.4 + 0.6 * slope;
    return Math.min(2.6, v);
  };
}

// ---------- VF-C2: size sorting (fx `mix`) ----------

/**
 * Where a ground's coarse grains lie (0 = fine .. 1 = coarse), for scatter's `sortAt`: coarse in the hollows (the ground
 * lower than its surroundings 45 mm out, where grains roll and settle) and in broad patches, fine on the humps and in
 * the open flats. Depends on the ground and the seed only (not on the items: the ground is not rebuilt on a drag). The
 * coarse grains by a piece's foot are in render/contact.ts.
 */
function sortField(S: TankSetup, ground: GroundAt, layer: number, loose = 1) {
  const n = valueNoise((S.layout.seed ?? 1) + 131 + layer * 7), R = 45;
  return (x: number, d: number) => {
    const h = ground(x, d)[1];
    const mean = (ground(x - R, d)[1] + ground(x + R, d)[1] + ground(x, d - R)[1] + ground(x, d + R)[1]) / 4;
    const hollow = Math.max(-1, Math.min(1, (mean - h) / 7));
    return Math.max(0, Math.min(1, 0.3 + loose * (1.1 * (n(x / 110, d / 110) - 0.5) + 0.45 * hollow))); // GB2: sorting fades out with the blend's Mixed
  };
}

(globalThis as { __SB2tex?: unknown }).__SB2tex = grainTex; // SB2 test hook (GPU A/B swaps the texture)
