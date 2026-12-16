// 3D plants: one generator for every species, driven by `PLANT3D` in art/plants.ts. A leaf is a curved sheet along a
// centreline (rise from the vertical, arch toward the ground by the tip, twist about the midrib, a cupped or ridged
// cross-section, rippled edges), built twice so the upper side and the paler underside each face their own way.
// Leaves are set out by the plant's form: a rosette from one crown, a creeping rhizome, upright stems with leaf
// pairs, or a carpet of leaflets. Colour is per vertex (edge to midrib, tip tint, underside) with the form shading
// baked in (leaves facing up lighter, the inside and the base of the plant darker); the water lighting (aqPatch)
// then lights it as it lights the cards. Base at y = 0, height = the item's size (carpet: width = size).
//
// Growth (lane GR1, 2026-10-15): the plant is built once at full growth. The plant as it was before growth existed
// (the same random draws, so every saved plant keeps its look) is the part shown at its own growth `g0`; below that
// its leaves and stems shrink away and thin out, above it extra leaves, stems, side shoots, crowns or leaflets (their
// own random stream) come in. revealPlant() shows it at a growth (positions only), bendPlant() lays whatever is longer
// than the water above it over along the surface.
//
// Emersed growth (lane GR2, 2026-10-15): an 'emerge' plant that has a growth of its own also gets an emersed twin of
// every leaf (stiffer, rounder, darker; hidden until bent), and bendPlant() lets it climb on past the water line up to
// the lid or the light, upright, showing the emersed twin of each leaf above the water and the submersed one below.
// A lily (tiger lotus) gets pads on long stalks, shown only with water, stretched or shortened to lie on the surface.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from '../art/paint';
import { PLANT_ASPECT, PLANT3D, growthLen, growthOf, type Leaf3D, type PlantType } from '../art/plants';
import { CARPET_H, MAX_STEMS } from '../scene/items';
import { taperTube } from './fish3d';
import { leafAlgaeShader } from './algae';
import { JET_REACH, JET_SPREAD, MAX_JETS, strongest, type FlowJet } from '../scene/flow';
import { FX, onFx } from './fx';
import { withPL1 } from '../art/plantPL1';
import { roundStalkOn, roundStalkV1, stalkDims, stalkDia } from '../scene/roundstalkFlag';
import { whorlTexOn } from '../scene/whorltexFlag';
import { WHITE_UV, cellIndex, rectUV, strapAlong, texOf } from '../art/plantTex';
import MARIMO_TEX from '../data/plantart/marimo.json';
/** The marimo's own texture (R182, scripts/marimo-skin.py): the skin's rect, the fringe cards', the share of a card below the ball's outline, its width / height. */
const MARIMO = MARIMO_TEX as unknown as { skin: [number, number, number, number]; cards: [number, number, number, number][]; base: number; aspect: number };
import JMOSS_TEX from '../data/plantart/javamoss.json';
type Rect4 = [number, number, number, number];
/** Java moss's own texture (R182 lane JM, scripts/javamoss-skin.py): the mat tile's rect, the edge cards' (with the share
 *  below the cushion's outline and their width / height), the single strands' (each with its root in uv, hanging or not,
 *  and its length as a share of the longest). */
const JMOSS = JMOSS_TEX as unknown as { mat: Rect4; mats: Rect4[]; matCover: number[]; edges: Rect4[]; edgeBase: number; edgeAspect: number; strands: { rect: Rect4; root: [number, number]; hang: boolean; len: number }[] };

/** Switches for review sheets: sway (off = every leaf rigid), emerse (off = no emersed
 *  twins: emerging plants lie over at the surface as in GR1), gpu (off = revealPlant on the CPU every growth step, as
 *  before lane GR4: the A/B timings), variety (lane VF-B: the `variety` fx switch, render/fx.ts; kept here so the
 *  worker gets it with the other switches). `tex` (lane PT): the painted leaf textures: 'paint' = the texture's own colour (the
 *  vertex colour is white, carrying only the form shading, tint and jitter), 'lum' = the texture's light and dark over
 *  the species' own vertex colours (the default since 2026-11-26: Nathan, 'too pale': the sheets' own greens are pale lime;
 *  lum keeps the approved species palette and the painted detail), 'off' = vertex colours alone, as before the textures. */
export const plant3d = { sway: true, emerse: true, gpu: true, variety: FX.variety, tex: 'lum' as 'paint' | 'lum' | 'off', stemVar: 2, pl1: '', pl1Detail: 0.4, pl1Gate: 'tier' as 'tier' | 'count' | 'off', /** PL4 (R356): ?roundstalk, a petiole leaf's bare stalk as a round tube */ roundStalk: roundStalkOn(), /** PL9 (R331): ?whorltex, hornwort / anacharis stems as crossed texture cards from the painted whorl strips */ whorlTex: whorlTexOn() };
// (VP2: how strongly neighbouring stems differ, 2 = shipped (Nathan's pick), 1 = the first cut, 0 = off; the dev server takes ?vp2=N for the A/B strips)
if (import.meta.env?.DEV && typeof location !== 'undefined') { const q = Number(new URLSearchParams(location.search).get('vp2')); if (Number.isFinite(q) && new URLSearchParams(location.search).has('vp2')) plant3d.stemVar = q; }
/** 'lum' mode: no channel of the texture's mean counts as darker than this share of its luminance (see the leaf colours). */
const LUM_FLOOR = 0.6;
/** Leaf sheets that keep their own painted colour under 'lum' (Nathan 2026-11-26, picked from strips: the crypts' painted
 *  reds and browns, the approved species greens for the rest). */
const PAINT_OWN = new Set(['crypt', 'lotus']);
onFx(fx => { plant3d.variety = fx.variety; });
// (lane PL1, R331: ?pl1=all or ?pl1=lotus,lettuce turns on the texture-free plant fixes in art/plantPL1.ts; off = every plant as before)
if (typeof location !== 'undefined') { const q = new URLSearchParams(location.search); plant3d.pl1 = q.get('pl1') ?? ''; if (q.has('pl1d')) plant3d.pl1Detail = Math.max(0, Math.min(1, +(q.get('pl1d') ?? '') || 0)); if (import.meta.env?.DEV || import.meta.env?.VITE_GB_HANDLE) { const g = q.get('pl1g'); if (g === '0') plant3d.pl1Gate = 'off'; else if (g === 'count') plant3d.pl1Gate = 'count'; } } // (?pl1g=0 and ?pl1g=count are benchmark CONTROLS (PX4): read only by dev and VITE_GB_HANDLE harness builds, never by a production build, where ?pl1 is always the deterministic tiers) // (PL2: ?pl1d=0..1, default 0.4, how many of the fix's extra stems / crowns / mesh rows are built)

// Variety (lane VF-B, plan VF stage VF2, 2026-11-11): with the `variety` switch on, each plant and leaf differs a little
// more from its neighbours, from random streams of its own (the plant's existing draws are untouched, so with the switch
// off every plant is built exactly as before). Per plant: its top up to 7 % above or below its size (the size stays
// the planting's average; never above a plant capped under the lid), a brightness / warmth / saturation cast. Per crown of a rosette clump: its own height and a lean of its own (outward
// from the clump, plus a random turn), and the crowns drawn in on one side (asymmetry, only ever inward, so the
// footprint and the glass clip hold). Per leaf: a little length, heading and colour jitter. Build time only.
/** One plant's variety draws (null = the switch is off). */
interface Var { rv: R; hy: number; kb: number; warm: number; sat: number }
function varietyOf(seed: number): Var | null {
  if (!plant3d.variety) return null;
  const rv = rng(seed * 5153 + 61);
  return { rv, hy: 0.93 + rv() * 0.14, kb: 0.9 + rv() * 0.16, warm: (rv() - 0.5) * 0.12, sat: rv() * 0.14 };
}
/** Per-leaf colour jitter for a Sheets: each leaf (one grid call) its own brightness, warmth and a little grey. */
function leafJit(q: R) {
  return (col: number[], from: number) => {
    const b = 0.88 + q() * 0.22, w = (q() - 0.5) * 0.1, s = q() * 0.12, m = [b * (1 + w), b * (1 + w / 2), b * (1 - w)];
    for (let i = from; i < col.length; i += 3) {
      const y = 0.3 * col[i] + 0.59 * col[i + 1] + 0.11 * col[i + 2];
      for (let k = 0; k < 3; k++) col[i + k] = (col[i + k] + (y - col[i + k]) * s) * m[k];
    }
  };
}
/** The plant's own cast (after tint): grey it a little toward its luminance by `sat`. */
function greyed(g: THREE.BufferGeometry, s: number) {
  if (s <= 0) return;
  const c = g.attributes.color;
  for (let i = 0; i < c.count; i++) { const r = c.getX(i), gg = c.getY(i), b = c.getZ(i), y = 0.3 * r + 0.59 * gg + 0.11 * b; c.setXYZ(i, r + (y - r) * s, gg + (y - gg) * s, b + (y - b) * s); }
}

type R = () => number;
const MAX_LEAFLETS = 3000;
/** Vines (lane T2): how far a vine looks for wood to run along (mm), and how far it reaches across to the next limb. */
const VINE_FIND = 320, VINE_LINK = 110;
/** Most rosettes a floater with its own spread builds (one that fills a big tank at the most density). */
const FLOAT_MAX = 1000;
/** Where a carpet's leaflet `i` (its anchor at lx, lz) lands on the ground (null = left out). */
type Spot = (lx: number, lz: number, i: number) => { x: number; y: number; z: number; w: number } | null;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (r: R, [a, b]: [number, number]) => lerp(a, b, r());

/**
 * Growth tags: every vertex shows from growth `a` (hidden below), full from `a + w`, in between pulled toward its
 * anchor `anc` (a leaf's base: it grows in; or its own point on the midrib / stem: it gets longer). `pc` = the piece it
 * rides on (a leaf or stem whose centreline can lie over at the surface; -1 = none), `par` = where along that piece
 * (index into its centreline), `apar` = the anchor's place on it.
 */
interface Tag { a: number; w: number; anc: THREE.Vector3; pc: number; par: number; apar: number; em?: number }
const TAGS = ['anc', 'gr', 'pc', 'par', 'apar', 'em'] as const;
/** Form tags (lane GR2): 0 always, 1 the submersed leaf of a pair, 2 its emersed twin, 3 a lily pad (with water only). */
const SUB = 1, EMERSED = 2, PAD = 3;
/** A growth tag no slider reaches: hidden. */
const HIDE = 99;
/** Points along a stem's centreline (where it can bend over at the surface). */
const SEG = 40;
/** A leaf's growth: appears at `a`, full at `a + w`; `ext` = grows longer from its base (straps) instead of growing in;
 *  `on` = rides on a stem (its piece, its place there) instead of being a piece of its own. */
interface LeafTag { a: number; w: number; ext?: boolean; on?: { pc: number; par: number }; em?: number; anc?: THREE.Vector3 }
const SHOWN: LeafTag = { a: -1, w: 1e-3 };
/** A climbing vine's leaves face this way: toward the viewer, a little up (lane T2). */
const FACE = new THREE.Vector3(0, 0.35, 1).normalize();
/** Shown from a, full by `by`: w cut so a + w stays at or under `by` (a plant's own part is full at its own growth). */
const fullBy = (a: number, w: number, by: number) => { a = Math.min(a, by - 0.005); return { a, w: Math.max(1e-4, Math.min(w, (by - a) * 0.999)) }; };

/** Vertices of one plant before merging: positions, base colours, triangles, growth tags. */
class Sheets {
  pos: number[] = []; col: number[] = []; uv: number[] = []; idx: number[] = [];
  anc: number[] = []; gr: number[] = []; pc: number[] = []; par: number[] = []; apar: number[] = []; em: number[] = [];
  /** Variety (lane VF-B): each grid's colours from vertex `from` on jittered as one leaf. */
  jit?: (col: number[], from: number) => void;
  /** R369: vertices this sheet holds beyond what the flat stalk strips would have given (the round tubes minus the strip rows they replace). A leaf's look and droop hash on `vertices - adj`, so they do not depend on the stalk style; owner / anchor arrays keep the real count. */
  adj = 0;
  constructor(public pieces: number[][]) {}
  /** A grid of rows x cols points (row-major), with the base colour per point; front = as given, back = reversed. */
  grid(p: THREE.Vector3[], c: THREE.Color[], rows: number, cols: number, back: THREE.Color[] | undefined, tg: Tag[], pb?: THREE.Vector3[], uv?: { f: number[]; b: number[] }) {
    const c0 = this.col.length;
    this.sides(p, c, rows, cols, back, tg, pb, uv);
    this.jit?.(this.col, c0);
  }
  /** PL4: a tapered round tube (diameter d0 at the first point to d1 at the last, `R` sides, `N` rings) through the centreline `pts`, merged into this sheet's own arrays. `tg(s, centre)` tags each ring (s = 0 base .. 1 tip). */
  tube(pts: THREE.Vector3[], d0: number, d1: number, col: THREE.Color, N: number, R: number, tg: (s: number, c: THREE.Vector3) => Tag, dia?: (s: number) => number, colAt?: (s: number) => THREE.Color) {
    const curve = new THREE.CatmullRomCurve3(pts), o = this.pos.length / 3, c = new THREE.Vector3(), d = new THREE.Vector3(), n1 = new THREE.Vector3(), n2 = new THREE.Vector3();
    for (let k = 0; k <= N; k++) {
      const s = k / N; curve.getPoint(s, c); curve.getTangent(s, d);
      if (k === 0) { const a = Math.abs(d.x) < 0.6 ? V(1, 0, 0) : V(0, 0, 1); n1.crossVectors(d, a).normalize(); } else n1.addScaledVector(d, -n1.dot(d)).normalize(); // (parallel transport: no twist along the stalk)
      n2.crossVectors(d, n1);
      const rad = (dia ? dia(s) : d0 + (d1 - d0) * s) / 2, t = tg(s, c), cc = colAt ? colAt(s) : col;
      for (let j = 0; j < R; j++) {
        const a = (j / R) * Math.PI * 2, ca = Math.cos(a) * rad, sa = Math.sin(a) * rad;
        this.pos.push(c.x + n1.x * ca + n2.x * sa, c.y + n1.y * ca + n2.y * sa, c.z + n1.z * ca + n2.z * sa); this.col.push(cc.r, cc.g, cc.b); this.uv.push(WHITE_UV[0], WHITE_UV[1]);
        this.anc.push(t.anc.x, t.anc.y, t.anc.z); this.gr.push(t.a, t.w); this.pc.push(t.pc); this.par.push(t.par); this.apar.push(t.apar); this.em.push(t.em ?? 0);
      }
    }
    for (let k = 0; k < N; k++) for (let j = 0; j < R; j++) {
      const a = o + k * R + j, a1 = o + k * R + (j + 1) % R, b = a + R, b1 = a1 + R;
      this.idx.push(a, a1, b, a1, b1, b);
    }
  }
  private sides(p: THREE.Vector3[], c: THREE.Color[], rows: number, cols: number, back: THREE.Color[] | undefined, tg: Tag[], pb?: THREE.Vector3[], uv?: { f: number[]; b: number[] }) {
    for (const side of back ? [0, 1] : [0]) {
      const o = this.pos.length / 3;
      (side && pb ? pb : p).forEach((v, i) => {
        const k = side ? back![i] : c[i], t = tg[i];
        this.pos.push(v.x, v.y, v.z); this.col.push(k.r, k.g, k.b);
        if (uv) { const a = side ? uv.b : uv.f; this.uv.push(a[i * 2], a[i * 2 + 1]); } else this.uv.push(WHITE_UV[0], WHITE_UV[1]);
        this.anc.push(t.anc.x, t.anc.y, t.anc.z); this.gr.push(t.a, t.w); this.pc.push(t.pc); this.par.push(t.par); this.apar.push(t.apar); this.em.push(t.em ?? 0);
      });
      for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) {
        const a = o + i * cols + j, b = a + cols;
        if (side) this.idx.push(a, a + 1, b, a + 1, b + 1, b); else this.idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    setTags(g, this.anc, this.gr, this.pc, this.par, this.apar, this.em);
    return g;
  }
}
function setTags(g: THREE.BufferGeometry, anc: ArrayLike<number>, gr: ArrayLike<number>, pc: ArrayLike<number>, par: ArrayLike<number>, apar: ArrayLike<number>, em: ArrayLike<number>) {
  g.setAttribute('anc', new THREE.Float32BufferAttribute(anc as number[], 3));
  g.setAttribute('gr', new THREE.Float32BufferAttribute(gr as number[], 2));
  g.setAttribute('pc', new THREE.Float32BufferAttribute(pc as number[], 1));
  g.setAttribute('par', new THREE.Float32BufferAttribute(par as number[], 1));
  g.setAttribute('apar', new THREE.Float32BufferAttribute(apar as number[], 1));
  g.setAttribute('em', new THREE.Float32BufferAttribute(em as number[], 1));
}
/** Every vertex of g gets the tag fn(vertex index) gives. */
function tagEach(g: THREE.BufferGeometry, fn: (i: number) => Tag) {
  const n = g.attributes.position.count, anc = new Float32Array(n * 3), gr = new Float32Array(n * 2), pc = new Float32Array(n), par = new Float32Array(n), apar = new Float32Array(n), em = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = fn(i);
    anc[i * 3] = t.anc.x; anc[i * 3 + 1] = t.anc.y; anc[i * 3 + 2] = t.anc.z; gr[i * 2] = t.a; gr[i * 2 + 1] = t.w; pc[i] = t.pc; par[i] = t.par; apar[i] = t.apar; em[i] = t.em ?? 0;
  }
  setTags(g, anc, gr, pc, par, apar, em);
  return g;
}
/** Every vertex of g samples the atlas's white texel (stalks, tubes, cores: they keep their vertex colours; mergeGeometries needs every part to have uv). */
function whiteUV(g: THREE.BufferGeometry) {
  const n = g.attributes.position.count, a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a[i * 2] = WHITE_UV[0]; a[i * 2 + 1] = WHITE_UV[1]; }
  g.setAttribute('uv', new THREE.BufferAttribute(a, 2));
  return g;
}
const tagAll = (g: THREE.BufferGeometry, a: number, w: number, anc: THREE.Vector3) => tagEach(g, () => ({ a, w, anc, pc: -1, par: 0, apar: 0 }));

/** How a leaf gives to the water: leans `k` toward the current (cx, cz) by the tip, plus an S-wobble of `wob` sideways. */
interface Bend { cx: number; cz: number; k: number; wob: number; ph: number }
const STIFF: Bend = { cx: 0, cz: 0, k: 0, wob: 0, ph: 0 };

/**
 * One leaf from `base`, heading `yaw` (0 = +x, toward the viewer = +pi/2), length L. `rise` / `arch` / `twist` / `bright`
 * are this leaf's draws; the colour pair is picked by the caller. `tag` = when it grows. Returns the blade's tip.
 */
function leaf(out: Sheets, f: Leaf3D, stalkCol: string, base: THREE.Vector3, yaw: number, L: number, rise: number, twist: number, cols: [string, string], bright: number, r: R, bend: Bend = STIFF, tag: LeafTag = SHOWN, face?: THREE.Vector3) {
  // across the blade: evenly spaced, plus two columns hugging the middle when there is a midrib line
  const us = Array.from({ length: f.seg[1] }, (_, j) => (j / (f.seg[1] - 1)) * 2 - 1);
  if (f.rib) us.splice(us.length >> 1, 1, -0.07, 0, 0.07);
  // rows: a few up the bare stalk (a narrow strip in the stalk colour), then the blade
  const NS = f.seg[0], NP = f.pet > 0 ? 3 : 0, NC = us.length, rows = NP + NS + 1, W = L * f.wid, SW = Math.max(0.6, W * 0.07 * (f.stalkW ?? 1));
  // PL4 (?roundstalk): the bare stalk is a round tube (real petiole: ~3/16 in across at the base of a 12 in sword leaf, 2/3 of that under the blade); the sheet's stalk rows are left out and the blade starts at the tube's width
  const round = NP > 0 && plant3d.roundStalk, v1 = roundStalkV1();
  // PL6: taper from a base diameter set by the leaf's size down to the blade's own first-row width (D1), a smooth blend; roundStalkV1 keeps the PL4 tube
  const wB = W * Math.sin(Math.PI * (1 / NS) ** f.prof[0]) ** f.prof[1], sd = round ? stalkDims(L, W, f.stalkW ?? 1, wB) : { d0: 0, d1: 0 };
  const D0 = !round ? 0 : v1 ? Math.max(0.5, Math.min(L * 0.016 * (f.stalkW ?? 1), W * 0.5)) : sd.d0, D1 = !round ? 0 : v1 ? D0 * 0.67 : sd.d1;
  const rib = f.rib ? new THREE.Color(f.rib) : null, stalk = new THREE.Color(stalkCol), pts: THREE.Vector3[] = [], pbs: THREE.Vector3[] = [], cs: THREE.Color[] = [], bs: THREE.Color[] = [];
  const edge = new THREE.Color(cols[0]), mid = new THREE.Color(cols[1]), under = new THREE.Color(f.under), tip = f.tip ? new THREE.Color(f.tip[0]) : null;
  const hx = Math.cos(yaw), hz = Math.sin(yaw), ph = r() * 6.28;
  // a painted leaf texture (lane PT): the leaf's cell (no random draw: the look index of its colour pair, else a hash of
  // where it sits in the buffer) or, for a strap, the atlas column for its length
  const tx = f.tex && plant3d.tex !== 'off' ? texOf(f.tex) : undefined, lum = plant3d.tex === 'lum' && !PAINT_OWN.has(f.tex!);
  const cell = tx?.kind === 'leaf' ? tx.cells[cellIndex(f.cols.indexOf(cols), out.pos.length / 3 - out.adj, tx.cells.length)] : undefined, strap = tx?.kind === 'strap' ? strapAlong(f.strapMm ? { ...tx, baseMm: f.strapMm[0], tipMm: f.strapMm[1] } : tx, L) : undefined;
  const v0 = tx?.kind === 'leaf' ? tx.v0 : 0, mu = cell?.mu ?? (tx?.kind === 'strap' ? tx.mean : [1, 1, 1]), mn = cell?.mn ?? mu, uvF: number[] = [], uvB: number[] = [];
  // leaf character (painted types only, no random draw: hashes of the leaf's place in the buffer): its own droop, and an age (older = a little yellower and darker)
  const hz1 = (k: number) => { const x = Math.sin((out.pos.length / 3 - out.adj + 1) * k) * 43758.5453; return x - Math.floor(x); };
  const archK = tx ? 0.7 + 0.6 * hz1(12.9898) : 1, age = tx && !f.rect ? hz1(78.233) ** 2 : 0;
  // spots (optional): soft round blobs at (along, across), round on the leaf itself (across scaled by the width)
  const spot = f.spots ? new THREE.Color(f.spots.col) : null, blobs = f.spots ? Array.from({ length: Math.round(between(r, f.spots.n)) }, () => [0.08 + r() * 0.85, (r() - 0.5) * 1.6, 0.6 + r() * 0.4]) : [];
  const spotAt = (s: number, u: number) => {
    let k = 0;
    for (const [s0, u0, a] of blobs) k += a * Math.exp(-(((s - s0) / f.spots!.r) ** 2 + ((u - u0) * f.wid / 2 / f.spots!.r) ** 2));
    return Math.min(1, k);
  };
  const dir = (t: number) => {
    const a = rise + archK * f.arch * t ** 1.5, w = bend.wob * Math.sin(t * Math.PI * 1.6 + bend.ph) * t;
    return V(Math.sin(a) * hx + bend.cx * bend.k * t ** 1.5 - hz * w, Math.cos(a), Math.sin(a) * hz + bend.cz * bend.k * t ** 1.5 + hx * w).normalize();
  };
  // a heart colour up from the base, a net of veins (lane T2: bromeliad, fittonia); no random draws
  const heart = f.heart ? new THREE.Color(f.heart[0]) : null, vein = f.veins ? new THREE.Color(f.veins.col) : null;
  const veinAt = (s: number, u: number) => {
    const Vn = f.veins!, au = Math.abs(u), lw = Vn.w / 2;
    // the midrib, side veins sweeping out toward the tip, and a finer cross net between them
    const mid = au < 0.09 ? 1 : 0, side = Math.abs(((s * Vn.n - au * 0.7) % 1 + 1) % 1 - 0.5) > 0.5 - lw ? 1 : 0;
    const net = Math.abs(((au * Vn.n * 0.9 + s * Vn.n * 0.35) % 1) - 0.5) > 0.5 - lw * 0.6 ? 0.45 : 0;
    return s < 0.02 || s > 0.97 || au > 0.92 ? 0 : Math.max(mid, side, net);
  };
  const rowsAt: { c: THREE.Vector3; d: THREE.Vector3; side: THREE.Vector3; up: THREE.Vector3; s: number; i: number }[] = [];
  // a round blade (lane PL2, f.disc): its own frame, tipped up from level more for the inner leaves (small rise), rolled by the twist
  const DK = f.disc, tiltD = DK ? DK.tilt[0] + (DK.tilt[1] - DK.tilt[0]) * Math.max(0, 1 - rise / 1.25) : 0, RD = DK ? L * (1 - f.pet) * 0.5 * f.wid : 0;
  const fwdD = DK ? V(Math.cos(tiltD) * hx, Math.sin(tiltD), Math.cos(tiltD) * hz) : null, sideD = fwdD ? V(-hz, 0, hx).applyAxisAngle(fwdD, twist) : null, upD = fwdD ? new THREE.Vector3().crossVectors(sideD!, fwdD).normalize() : null;
  const c = base.clone(), line: number[] = [], tg: Tag[] = [], own = tag.on ? -1 : out.pieces.length, b0 = base.clone();
  // a strap gets longer: each row shows once the leaf has grown past it, the last stretch tapering in as it comes
  const e = Math.max(1e-4, tag.w * 0.15);
  const em = tag.em ?? 0, tagAt = (i: number, t: number, at: THREE.Vector3): Tag => tag.on ? { a: tag.a, w: tag.w, anc: tag.anc ?? b0, pc: tag.on.pc, par: tag.on.par, apar: tag.on.par, em }
    : tag.ext ? { a: tag.a + (tag.w - e) * t, w: e, anc: at.clone(), pc: own, par: i, apar: i, em }
      : { a: tag.a, w: tag.w, anc: tag.anc ?? b0, pc: own, par: i, apar: 0, em };
  let tPrev = 0;
  for (let i = 0; i < rows; i++) {
    const blade = i >= NP, s = blade ? (i - NP) / NS : 0, t = blade ? f.pet + (1 - f.pet) * s : f.pet * i / NP;
    if (!DK || i <= NP) for (let q = 0; q < 3; q++) c.addScaledVector(dir(tPrev + (t - tPrev) * (q + 0.5) / 3), L * (t - tPrev) / 3); // walk the centreline (a disc stops at the stalk's end)
    tPrev = t;
    line.push(c.x, c.y, c.z);
    const rowTag = tagAt(i, t, c);
    const d = dir(t);
    // across the blade: horizontal and square to the heading, turned about the midrib by the twist
    // (`face`, lane T2: the blade's upper side turned toward it, e.g. a climber's leaf held flat against its wall)
    const fx = face ? new THREE.Vector3().crossVectors(d, face) : null, side0 = fx && fx.lengthSq() > 0.01 ? fx.normalize() : V(-hz, 0, hx), side = side0.addScaledVector(d, -side0.dot(d)).normalize().applyAxisAngle(d, twist * s), up = new THREE.Vector3().crossVectors(side, d).normalize();
    const w = !blade ? SW : s >= 1 ? (f.rect ? W : 0) : Math.max(NP ? (round ? D1 : SW) : 0, W * Math.sin(Math.PI * Math.max(1e-3, s) ** f.prof[0]) ** f.prof[1]);
    for (let j = 0; j < NC; j++) {
      const u = us[j];
      const lift = blade ? f.fold * u * u * w / 2 + f.wave[0] * W * Math.abs(u) * Math.sin(s * Math.PI * f.wave[1] + ph + u) + (f.ridge ? f.ridge[1] * W * Math.sin(f.ridge[0] * Math.PI * u) * Math.sin(Math.PI * s) ** 0.7 : 0) : 0;
      let at = c.clone().addScaledVector(side, u * w / 2).addScaledVector(up, lift);
      // a disc: ring `s` of radius s x RD round the stalk's end, `phi` from the heading, the sinus wedge left open behind
      const phi = DK ? u * (Math.PI - DK.sinus) : 0, rD = DK && blade ? RD * s * (1 + 0.035 * Math.cos(phi * DK!.ruffle * 0.5)) : 0;
      if (DK && blade) at = c.clone().addScaledVector(fwdD!, rD * Math.cos(phi)).addScaledVector(sideD!, rD * Math.sin(phi)).addScaledVector(upD!, RD * (f.fold * s * s + f.wave[0] * s ** 1.5 * Math.sin(phi * DK.ruffle + ph)));
      // a thick (fleshy) leaf, lane CP: the upper side bulges up and the underside down, meeting at the rim
      if (blade && f.thick) { const th = f.thick * w / 2 * Math.max(0, 1 - u * u); pts.push(at.clone().addScaledVector(up, th)); pbs.push(at.addScaledVector(up, -th)); } else { pts.push(at); pbs.push(at); }
      tg.push(rowTag);
      if (tx) {
        const x = (u + 1) / 2;
        if (cell) { const y = blade ? v0 + (1 - v0) * s : v0 * i / NP, xx = blade ? x : 0.5; rectUV(cell.up, xx, y, uvF); rectUV(cell.un, xx, y, uvB); }
        else if (strap) { const v = blade ? strap.v(s * L) : 0; rectUV(strap.rect, x, v, uvF); rectUV(strap.rect, x, v, uvB); }
      } else { uvF.push(WHITE_UV[0], WHITE_UV[1]); uvB.push(WHITE_UV[0], WHITE_UV[1]); }
      const k = blade ? edge.clone().lerp(mid, DK ? (1 - s) ** 1.5 : (1 - Math.abs(u)) ** 1.5) : stalk.clone();
      if (blade && rib && u === 0 && s > 0.02 && s < 0.9) k.lerp(rib, 0.55);
      if (blade && tip && s > 1 - f.tip![1]) k.lerp(tip, ((s - 1 + f.tip![1]) / f.tip![1]) ** 1.5);
      if (blade && spot) k.lerp(spot, 0.85 * (DK ? spotAt(0.5 + 0.5 * s * Math.cos(phi), s * Math.sin(phi)) : spotAt(s, u)));
      if (blade && heart && s < f.heart![1]) k.lerp(heart, (1 - s / f.heart![1]) ** 1.3);
      if (blade && vein) k.lerp(vein, 0.9 * veinAt(s, u));
      cs.push(k.multiplyScalar(bright)); bs.push(blade ? under.clone().lerp(k, 0.3).multiplyScalar(bright) : k);
      if (tx) {
        // the texture carries the colour: white (only the brightness draw), or the species' colour over the texture's own mean.
        // (Sheets.grid's first side has its front face turned DOWN, so from above it is the second side that shows: the upper
        // texture goes on that one and the underside's on the first. Plants without a texture are left as they always were.)
        // (lum: divided by the texture's mean per channel, each floored at LUM_FLOOR of the mean's luminance: a leaf's blue
        // mean is tiny, and dividing by it lifted every pale texel to bright blue glints; Nathan 2026-11-26)
        const ku = cs.pop()!.clone(), kb = bs.pop()!.clone(), cap = (x: number, m: number, M: number[]) => Math.min(4, x / Math.max(m, LUM_FLOOR * (0.2126 * M[0] + 0.7152 * M[1] + 0.0722 * M[2])));
        // ambient occlusion by hand: a leaf is darker where it springs from the crown (the other leaves shade it), full by ~45 % of the blade
        const ao = f.rect ? 1 : blade ? 0.6 + 0.4 * Math.min(1, s / 0.45) ** 0.8 : 0.55;
        ku.multiplyScalar(ao); kb.multiplyScalar(ao);
        const ag = new THREE.Color(1 - 0.16 * age, 1 - 0.1 * age, 1 - 0.3 * age); ku.multiply(ag); kb.multiply(ag);
        if (lum) { cs.push(kb.setRGB(cap(kb.r, mn[0], mn), cap(kb.g, mn[1], mn), cap(kb.b, mn[2], mn))); bs.push(ku.setRGB(cap(ku.r, mu[0], mu), cap(ku.g, mu[1], mu), cap(ku.b, mu[2], mu))); } else { cs.push(new THREE.Color(bright * ao, bright * ao, bright * ao).multiply(ag)); bs.push(new THREE.Color(bright * ao, bright * ao, bright * ao).multiply(ag)); }
      }
    }
    if (blade && f.pinnae) rowsAt.push({ c: c.clone(), d, side: side.clone(), up: up.clone(), s, i });
  }
  // a compound frond (lane T2): pairs of leaflets along the rachis, riding on it (they lie over and grow with it)
  if (f.pinnae) {
    const Pn = f.pinnae, np = Math.round(between(r, Pn.n)), on = tag.on ?? { pc: own, par: 0 };
    for (let k = 0; k < np; k++) {
      const sk = (k + 0.6) / (np + 0.2), j = Math.min(rowsAt.length - 2, Math.floor(sk * (rowsAt.length - 1))), R0 = rowsAt[j], R1 = rowsAt[j + 1], q = sk * (rowsAt.length - 1) - j;
      const at = R0.c.clone().lerp(R1.c, q), d = R0.d.clone().lerp(R1.d, q).normalize(), side = R0.side.clone().lerp(R1.side, q).normalize(), up = R0.up.clone().lerp(R1.up, q).normalize();
      const Lp = L * between(r, Pn.leaf.len) * Math.sin(Math.PI * Math.max(0.03, sk) ** Pn.prof[0]) ** Pn.prof[1];
      if (Lp < 0.6) continue;
      for (const sg of [-1, 1]) {
        // off the rachis toward the tip, tipped up a little (the frond's leaflets lie nearly in its plane)
        const v = side.clone().multiplyScalar(sg * Math.sin(Pn.ang)).addScaledVector(d, Math.cos(Pn.ang)).addScaledVector(up, 0.25).normalize();
        const pt: LeafTag = { a: tag.a, w: tag.w, em: tag.em, anc: tag.anc ?? b0, on: { pc: on.pc, par: tag.on ? on.par : R0.i + q } };
        leaf(out, Pn.leaf, stalkCol, at, Math.atan2(v.z, v.x), Lp, Math.acos(Math.max(-1, Math.min(1, v.y))), (r() - 0.5) * 0.3, Pn.leaf.cols[Math.floor(r() * Pn.leaf.cols.length)], bright * (0.92 + r() * 0.16), r, STIFF, pt);
      }
    }
  }
  if (!tag.on) out.pieces.push(line);
  if (round) {
    // the stalk: a tube through the same centreline (rows 0..NP), tagged like the sheet rows it replaces; then drop those rows (the blade's first row sits where the tube ends)
    const sc = stalk.clone().multiplyScalar(bright), cut = NP * NC, ctr = Array.from({ length: NP + 1 }, (_, i) => V(line[i * 3], line[i * 3 + 1], line[i * 3 + 2]));
    const nv0 = out.pos.length / 3;
    if (v1) out.tube(ctr, D0, D1, sc, NP * 2, 5, (s, at) => tagAt(s * NP, f.pet * s, at));
    else {
      // top colour = the blade's base colour (centre column), the crown a little paler and greener, as a real petiole is
      // PL10: a blade that shows its painted texture as it is (crypt: no 'lum' divide) is the texture's own mean colour, not the colour pair, so the stalk takes the atlas cell's mean (x its age tint)
      const ownTex = tx && cell && !lum;
      const top = (ownTex ? new THREE.Color().setRGB(mu[0], mu[1], mu[2]).multiply(new THREE.Color(1 - 0.16 * age, 1 - 0.1 * age, 1 - 0.3 * age)).multiplyScalar(bright * 0.62) : mid.clone().multiplyScalar(bright * (tx ? 0.62 : 1))), low = top.clone().lerp(new THREE.Color(0.4, 0.7, 0.3), 0.1).multiplyScalar(1.12); // (a painted blade is darker than its colour pair: the tube samples white)
      // R369: the tube (same 8 rings: a leaf's look and droop hash on the vertex count before it, so more rings would move every leaf after it) runs on through the blade's first three segments, narrowing to a thin point along the midrib (not for a disc, whose centreline stops at the stalk's end), so a stalk seen edge-on tapers into the leaf instead of ending square beside it
      const run = DK ? 0 : Math.min(3, NS - 1), nSeg = NP + run, sB = NP / nSeg;
      for (let k = 1; k <= run; k++) ctr.push(V(line[(NP + k) * 3], line[(NP + k) * 3 + 1], line[(NP + k) * 3 + 2]));
      const u = (s: number) => Math.min(1, s / sB), rowT = (i: number) => i <= NP ? f.pet * i / NP : f.pet + (1 - f.pet) * (i - NP) / NS;
      out.tube(ctr, D0, D1, sc, 8, 6, (s, at) => tagAt(Math.min(s * nSeg, nSeg), rowT(s * nSeg), at), s => s <= sB ? stalkDia(D0, D1, u(s)) : D1 * (1 - 0.85 * (s - sB) / (1 - sB)), s => low.clone().lerp(top, u(s) * u(s) * (3 - 2 * u(s))));
    }
    out.adj += out.pos.length / 3 - nv0 - cut * 2; // (the tube's vertices less the strip rows left out, front and back)
    pts.splice(0, cut); pbs.splice(0, cut); cs.splice(0, cut); bs.splice(0, cut); tg.splice(0, cut); uvF.splice(0, cut * 2); uvB.splice(0, cut * 2);
    out.grid(pts, cs, rows - NP, NC, bs, tg, f.thick ? pbs : undefined, tx ? { f: uvB, b: uvF } : { f: uvF, b: uvB });
    return c;
  }
  out.grid(pts, cs, rows, NC, bs, tg, f.thick ? pbs : undefined, tx ? { f: uvB, b: uvF } : { f: uvF, b: uvB });
  return c;
}

/** A stalk or rhizome: a tapered tube through the points, flat colour; `ring(s, centre)` tags each ring (s = 0 base .. 1
 *  tip), else it is always shown. */
function tube(pts: THREE.Vector3[], r: number, col: string, N = Math.max(4, pts.length * 2), R = 4, ring?: (s: number, centre: THREE.Vector3) => Tag) {
  const curve = new THREE.CatmullRomCurve3(pts), g = taperTube(curve, r, N, R);
  const k = new THREE.Color(col), a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  whiteUV(g);
  const tags = new Map<number, Tag>();
  return tagEach(g, i => {
    const j = Math.floor(i / (R + 1));
    let t = tags.get(j);
    if (!t) { const s = j / N; t = ring ? ring(s, curve.getPoint(s)) : { a: -1, w: 1e-3, anc: pts[0], pc: -1, par: 0, apar: 0 }; tags.set(j, t); }
    return t;
  });
}

/** Form shading: leaves facing up lighter, the base and the middle of the plant darker (`h` = height, `rad` = reach). */
function shade(g: THREE.BufferGeometry, h: number, rad: number) {
  g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const ny = n.getY(i), y = p.getY(i) / h, out = Math.hypot(p.getX(i), p.getZ(i)) / rad;
    const k = (0.72 + 0.3 * Math.max(0, ny) - 0.12 * Math.max(0, -ny)) * (0.62 + 0.38 * Math.min(1, Math.max(y * 1.6, out)));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
}

/** One plant's colour cast: brighter or darker by k, warmer (yellower, + warm) or cooler (bluer, - warm). */
function tint(g: THREE.BufferGeometry, k: number, warm: number) {
  const c = g.attributes.color, m = [k * (1 + warm), k * (1 + warm / 2), k * (1 - warm)];
  for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * m[0], c.getY(i) * m[1], c.getZ(i) * m[2]);
}

/** A clump's own spread (mm across the circle its stems or crowns start in) and count; absent = the species' own, drawn
 *  from the seed (Nathan 2026-10-14: "5 stems over 12 inches" or "10 stems in 4 inches"). */
export interface Clump {
  /** PL2 gate: the ?pl1 detail this plant is built at (plant3d.pl1Detail scaled by the scene's plant count, items.ts); unset = plant3d.pl1Detail. */
  detail?: number;
  spread?: number; stems?: number;
  /** R235: what a placed patch grows into by growth 1: its stem / crown count and the circle (mm) it spreads over (scene/patch.ts patchTarget). */
  fill?: number; reach?: number;
  /** R235: growth at which the extra stems / crowns start, and the exponent of the width's progress (scene/patch.ts, data/plant-patch.json timeline). */
  start?: number; wexp?: number;
  /** A floater's density: times the species' own rosettes per area (absent = 1). */
  dens?: number;
  /** Vines (lane T2): how high its base sits over the ground, mm (trailers hang down to it). */
  drop?: number;
  /** Vines (lane T2): the limbs of the wood near it, in its own frame: per limb [n, r0, r1, x, y, z x n] (its vines run
   *  along them; render/items.ts vineLimbs). */
  limbs?: number[];
  /** Draping plants (java moss on stone or wood, R182 lane JM): the stone / wood surface near it, in its own frame:
   *  [nv, nt, per vertex x y z nx ny nz height-over-ground, per triangle i j k] (render/items.ts mossHost). */
  host?: number[];
  /** The glass within its own spread, in its own frame: [nx, nz, e] per pane, a point (x, z) is inside by
   *  e - (x nx + z nz) mm. Stems, crowns and rosettes are only set down inside (a spread may reach past the glass). */
  clip?: number[];
}

/** The spread and count a clump has when it has none of its own: the seed's draws, as plantGeometry makes them. */
export function clumpAuto(type: PlantType, seed: number, h: number) {
  const P = PLANT3D[type], r = rng(seed * 7919 + 13);
  if (!P) return { spread: h / PLANT_ASPECT[type], stems: 1 };
  const n0 = Math.round(between(r, P.n)), c0 = Math.round(between(r, P.crowns ?? [1, 1]));
  return { spread: Math.round(h / PLANT_ASPECT[type] * P.spread), stems: P.form === 'stem' || P.form === 'vine' ? n0 : c0 };
}

/** What the growth tags need besides the vertices: the pieces' centrelines and the plant's current. */
export interface GrowData {
  anc: Float32Array; gr: Float32Array; pc: Float32Array; par: Float32Array; apar: Float32Array;
  pieces: Float32Array[]; cx: number; cz: number; sway: number;
  /** Pieces that start on another one (a side shoot on its stem): [piece, parent piece, place on the parent]. */
  links: number[][];
  /** Form tags (lane GR2) when the plant has any: per vertex SUB / EMERSED / PAD (0 = always); `gr0` = the growth tags
   *  as built (in `gr` the emersed twins and the pads are hidden until bendPlant shows them). */
  em?: Float32Array; gr0?: Float32Array;
  /** How much algae the plant takes (lane LA): 1 a slow grower .. 0 a fast one (its species' speed). */
  alg?: number;
  /** An 'emerge' plant: it may climb past the water line (bendPlant with room above it). */
  emerge?: boolean;
  /** Rosette leaves and their emersed twins: [twin's piece, leaf's piece]. */
  twin?: number[][];
  /** Lily pad stalks (pieces), stretched to the surface. */
  pads?: number[];
  /** Emersed stiffness as a length, mm (a piece this long out of the water droops its tip by about 1 rad). */
  stiff?: number;
  /** Radius (mm) of the curve a drooping emersed piece levels out on as it comes down onto the water. */
  land?: number;
  /** Bent (lane GR2): per vertex the growth from which a SUB / EMERSED pair shows its emersed twin. */
  cut?: Float32Array;
  /** With form tags: the triangles that can show at some growth (`idx`) and their vertices (`live`), so a reveal skips
   *  the form that never shows (a stem leaf's twin under the water, every twin while the plant is not bent). */
  idx?: Uint32Array; live?: Uint32Array;
}
/** The triangles of `index` with a corner that can show (never(v) false), and the vertices they use. */
function liveOf(index: ArrayLike<number>, n: number, never: (v: number) => boolean) {
  const idx: number[] = [], used = new Uint8Array(n);
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t], b = index[t + 1], c = index[t + 2];
    if (never(a) && never(b) && never(c)) continue;
    idx.push(a, b, c); used[a] = used[b] = used[c] = 1;
  }
  const live: number[] = [];
  for (let v = 0; v < n; v++) if (used[v]) live.push(v);
  return { idx: Uint32Array.from(idx), live: Uint32Array.from(live) };
}
/** Move the tag attributes into userData.grow (CPU only: they never go to the GPU). */
function keepTags(g: THREE.BufferGeometry, pieces: number[][], cx: number, cz: number, sway: number, links: number[][], extra: Partial<GrowData> = {}) {
  const A = (k: string) => (g.attributes[k].array as Float32Array);
  const G: GrowData = { anc: A('anc'), gr: A('gr'), pc: A('pc'), par: A('par'), apar: A('apar'), pieces: pieces.map(p => Float32Array.from(p)), cx, cz, sway, links, ...extra };
  // twins and pads hidden until bendPlant decides (a plant with none keeps no form tags)
  const em = A('em');
  if (em.some(e => e > 0)) {
    G.em = em; G.gr0 = Float32Array.from(G.gr);
    for (let v = 0; v < em.length; v++) if (em[v] >= EMERSED) G.gr[v * 2] = HIDE;
    Object.assign(G, liveOf(g.index!.array, em.length, v => em[v] >= EMERSED));
  }
  for (const k of TAGS) g.deleteAttribute(k);
  g.userData.grow = G;
}
/** Scale a part and its anchors (BufferGeometry.scale moves positions and normals only). */
function scalePart(g: THREE.BufferGeometry, sx: number, sy: number, sz: number) {
  g.scale(sx, sy, sz);
  const a = g.attributes.anc;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * sx, a.getY(i) * sy, a.getZ(i) * sz);
}

/**
 * The plant's geometry at full growth, base at y = 0; the part shown at growth `g0` (default: the growth whose size is h)
 * is the plant as built before growth existed, its tallest point at h. A carpet is a patch h wide on flat ground, built
 * once per (seed, size); carpetOnGround() then sets each leaflet on the ground under it (cheap, so it can run every drag
 * step). revealPlant() shows it at a growth. `more` = false leaves out everything past g0 (a plant nobody has grown: a
 * starter set or an older file costs what it did before growth). `size` = its saved size when h is less (capped under the
 * lid): what grows past g0 is sized from that.
 */
export function plantGeometry(type: PlantType, seed: number, h: number, clump: Clump = {}, g0 = growthOf(type, h), more = true, size = h) {
  const P = withPL1(type, PLANT3D[type]!, plant3d.pl1, clump.detail ?? plant3d.pl1Detail), r = rng(seed * 7919 + 13), pieces: number[][] = [], links: number[][] = [], out = new Sheets(pieces), extra: THREE.BufferGeometry[] = [];
  // growth beyond the plant's own part: its own random stream, drawn after everything else, so the part stays as it was
  const re = rng(seed * 6007 + 29), ex = new Sheets(pieces), exTubes: THREE.BufferGeometry[] = [];
  const Gr = P.grow, lg = Math.log(Math.max(1.0001, Gr.more)), size0 = growthLen(type, g0);
  /** Is (x, z) at least m mm inside the glass (clump.clip)? */
  const inTank = (x: number, z: number, m = 0) => { const c = clump.clip; if (c) for (let i = 0; i < c.length; i += 3) if (c[i + 2] - (x * c[i] + z * c[i + 1]) < m) return false; return true; };
  /** A point at distance k(q) * R in direction a(q) (q's draws), drawn again until it is inside the glass (no clip, or
   *  inside at once: exactly the draws it always made). */
  const inside = (q: R, R: number, k: (t: number) => number, a = (_t: number) => q() * 6.28) => {
    let x = 0, z = 0;
    for (let t = 0; t < 40; t++) { const an = a(t), d = k(t) * R; x = Math.cos(an) * d; z = Math.sin(an) * d; if (inTank(x, z, 3)) break; if (t === 39) x = z = 0; }
    return V(x, 0, z);
  };
  /** Growth at which the i-th of the n0 own leaves / stems shows (they thin out below g0 at the species' rate). */
  const own = (i: number, n0: number) => Math.max(-0.3, g0 + Math.log((i + 1) / n0) / lg);
  /** Extra ones past n0: how many by growth 1, and when the j-th comes in. */
  const extras = (n0: number, cap: number) => !more ? 0 : Math.max(0, Math.min(cap, Math.round(n0 * Gr.more ** (1 - g0))) - n0);
  const extraAt = (j: number, n0: number) => Math.min(0.97, Math.max(g0 + 0.04, g0 + Math.log((n0 + j + 1) / n0) / lg));
  /** R235: a placed patch growing into its limit (clump.fill): the j-th of m extras comes in steadily over the growth range from g0 to ~0.95 (Nathan: gradual, not all near 1). */
  const steady = (j: number, m: number) => { const s0 = Math.min(0.9, Math.max(g0 + 0.04, clump.start ?? 0)); return Math.min(0.95, s0 + (0.95 - s0) * (j + 0.5) / Math.max(1, m)); };
  /** How far the width has come by growth a0: progress to the power of the species' exponent. */
  const wu = (a0: number) => Math.max(0, (a0 - g0) / Math.max(0.05, 1 - g0)) ** (clump.wexp ?? 1);
  /** How much longer than the plant's own part something that grows in at growth a is. */
  const longer = (a: number) => Math.min(P.cap ?? Infinity, growthLen(type, Math.min(1, a)) / size0 * size / h); // (cap: lane PP, fittonia stays compact)
  // this plant's own build: leaf width, length, rise, droop, stalk thickness, leaf pairs and tint drawn round the
  // species' values (a triangular spread, most plants near the middle; own random stream, so the layout stays)
  const rt = rng(seed * 7907 + 3), tri = (a: number) => 1 + a * (rt() + rt() - 1);
  const kRise = tri(0.2), kStalk = tri(0.25), kNodes = tri(0.15), kTint = tri(0.06), warm = (rt() - 0.5) * 0.16, f: Leaf3D = { ...P.leaf,
    wid: P.leaf.wid * tri(0.18), len: P.leaf.len.map(v => v * tri(0.12)) as [number, number], rise: P.leaf.rise.map(v => v * kRise) as [number, number], arch: P.leaf.arch * tri(0.3) };
  const Wc = h / PLANT_ASPECT[type];
  const draws = (q: R, ff = f) => ({ pick: () => ff.cols[Math.floor(q() * ff.cols.length)], twist: () => (q() - 0.5) * 2 * ff.twist, bright: () => 0.9 + q() * 0.2 });
  const { pick, twist, bright } = draws(r), X = draws(re);
  // emersed twins (lane GR2): only for an 'emerge' plant with a growth of its own, own random stream and own sheets (so
  // the plant's own part, its scale and its pieces stay exactly as they were)
  const E = more && plant3d.emerse && Gr.overflow === 'emerge' && P.emersed ? P.emersed : null, rq = rng(seed * 3571 + 41), es = new Sheets(pieces), twins: number[][] = [], padPieces: number[] = [];
  const fe: Leaf3D = E ? { ...f, ...E, len: f.len.map(v => v * (E.k ?? 1)) as [number, number] } : f, Q = draws(rq, fe);
  // variety (lane VF-B): its own streams (plant / crowns / leaves: Vy.rv; leaf colours: one per set of sheets; the leaves
  // grown on past g0: rvx), so the plant's own part looks the same whatever grows on
  const Vy = varietyOf(seed), rvx = rng(seed * 5153 + 65);
  if (Vy) { out.jit = leafJit(rng(seed * 5153 + 62)); ex.jit = leafJit(rng(seed * 5153 + 63)); es.jit = leafJit(rng(seed * 5153 + 64)); }
  const cast = (g: THREE.BufferGeometry) => { tint(g, kTint * (Vy?.kb ?? 1), warm + (Vy?.warm ?? 0)); if (Vy) greyed(g, Vy.sat); };
  const emTag = <T extends LeafTag>(t: T): T => (E ? { ...t, em: SUB } : t);
  // the water's give: one current direction for the whole plant (mostly along the tank, as a filter's flow runs), each
  // leaf leaning into it by its own amount, longer leaves more (own random stream: the leaf layout stays as it was)
  const rs = rng(seed * 104729 + 71), cur = (rs() < 0.5 ? 0 : Math.PI) + (rs() - 0.5) * 1.2, cx = Math.cos(cur), cz = Math.sin(cur);
  // how much current reaches this plant: anywhere from none (straight up) to a strong lean, all equally likely
  // (Nathan 2026-10-14: the red stems all bent about the same)
  const sway = plant3d.sway ? P.sway * 1.3 * rng(seed * 15485863 + 5)() : 0;
  const bend = (len = 1): Bend => ({ cx, cz, k: sway * (0.5 + rs()) * len, wob: sway * 0.5 * (rs() - 0.5) * 2 * len, ph: rs() * 6.28 });
  const done = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.keep = true; keepTags(g, pieces, cx, cz, sway, links, { alg: Gr.speed === 'slow' ? 1 : Gr.speed === 'medium' ? 0.5 : 0, emerge: !!E, twin: twins, pads: padPieces, stiff: E ? (E.stiff ?? 220) * kStalk ** (2 / 3) : undefined, land: E?.land }); return g; };
  if (P.form === 'carpet' || P.form === 'float') {
    // a patch grows wider: a leaflet (rosette) at `rho` of the way to the patch's own edge shows once the patch has grown
    // that wide; past the edge, more of them out to the width at growth 1
    const reach = (rho: number) => g0 + Math.log(Math.max(0.02, rho)) / Math.log(Gr.len[1] / Gr.len[0]);
    const grown = more ? Math.max(1, Gr.len[1] / size0) : 1, rad = h / 2;
    if (P.form === 'carpet') {
      // leaflets over a disc with a ragged edge, lower toward it; past MAX_LEAFLETS a big patch gets bigger leaflets instead of more
      const want = Math.PI * rad * rad / 1000 * between(r, P.n), n = Math.round(Math.min(want, MAX_LEAFLETS)), grow = Math.sqrt(want / n), lobes = [r() * 6.28, r() * 6.28, r() * 6.28];
      const edgeAt = (a: number) => rad * (0.82 + 0.06 * Math.sin(3 * a + lobes[0]) + 0.05 * Math.sin(5 * a + lobes[1]) + 0.04 * Math.sin(8 * a + lobes[2]));
      const anchors: number[] = [], owner: number[] = [];
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, edge = edgeAt(a);
        const d = Math.sqrt(r()) * edge, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 1 - (d / edge) ** 3;
        const y = CARPET_H * k * (0.35 + 0.65 * r() ** 0.7), L = between(r, f.len) * grow, v0 = out.pos.length / 3;
        const t = reach(d / edge);
        leaf(out, f, P.stalk, V(x, Math.max(0, y - L * 0.5), z), r() * 6.28, L, between(r, f.rise), twist(), pick(), bright() * (0.8 + 0.2 * k), r, bend(0.5), { ...fullBy(t - 0.04, 0.04, g0), on: { pc: -1, par: 0 } });
        anchors.push(x, z);
        for (let v = v0; v < out.pos.length / 3; v++) owner.push(i);
      }
      // more leaflets out to the patch at growth 1 (same density, a ring round the patch)
      const wantX = Math.PI * rad * rad * (grown * grown - 1) / 1000 * between(re, P.n), m = Math.round(Math.min(wantX, MAX_LEAFLETS)), growX = Math.sqrt(Math.max(1, wantX / Math.max(1, m)));
      for (let i = 0; i < m; i++) {
        const a = re() * Math.PI * 2, edge = edgeAt(a), rho = Math.sqrt(1 + re() * (grown * grown - 1)), d = rho * edge, x = Math.cos(a) * d, z = Math.sin(a) * d;
        const k = Math.max(0.15, 1 - (rho / grown) ** 3) * 0.7, y = CARPET_H * k * (0.35 + 0.65 * re() ** 0.7), L = between(re, f.len) * growX, v0 = out.pos.length / 3;
        leaf(out, f, P.stalk, V(x, Math.max(0, y - L * 0.5), z), re() * 6.28, L, between(re, f.rise), X.twist(), X.pick(), X.bright() * (0.8 + 0.2 * k), re, bend(0.5), { ...fullBy(Math.max(g0 + 1e-3, reach(rho) - 0.04), 0.04, 1), on: { pc: -1, par: 0 } });
        anchors.push(x, z);
        for (let v = v0; v < out.pos.length / 3; v++) owner.push(n + i);
      }
      const g = out.geometry();
      shade(g, CARPET_H, 1e9);
      cast(g);
      Object.assign(g.userData, { anchors: Float32Array.from(anchors), owner: Uint32Array.from(owner) });
      return done(g);
    }
    // y = 0 is the water surface: rosettes lie on it over a disc h wide (salvinia-like chains are rosettes too, just
    // more oval leaves), roots hang under each one
    const F = P.float!, n = Math.round(Math.min(600, Math.PI * rad * rad / 1000 * between(r, F.per) * (clump.dens ?? 1)));
    const rosette = (q: R, D: ReturnType<typeof draws>, c: THREE.Vector3, t: { a: number; w: number }, into: THREE.BufferGeometry[]) => {
      const k = Math.round(between(q, F.leaves)), y0 = q() * 6.28, on = { ...t, on: { pc: -1, par: 0 } };
      for (let j = 0; j < k; j++) leaf(out, f, P.stalk, c, y0 + j * 6.28 / k + (q() - 0.5) * 0.4, between(q, f.len), between(q, f.rise), D.twist(), D.pick(), D.bright(), q, STIFF, on);
      for (let j = 0, m = Math.round(between(q, F.roots)); j < m; j++) {
        // a thin root that wanders a little on the way down
        const L = between(q, F.rootLen), dx = (q() - 0.5) * L * 0.5, dz = (q() - 0.5) * L * 0.5, wx = (q() - 0.5) * L * 0.15, wz = (q() - 0.5) * L * 0.15;
        into.push(tagAll(tube([0, 0.25, 0.5, 0.75, 1].map(s => V(c.x + dx * s * s + wx * Math.sin(s * 6), -L * s, c.z + dz * s * s + wz * Math.sin(s * 5))), 0.25, P.stalk, 6, 3), t.a, t.w, c));
      }
    };
    if (clump.spread) {
      // its own spread (Nathan 2026-10-15: "the same as regular plants"): rosettes over the whole circle at the species'
      // density times its own, the patch reaching out from the first one as it grows and over all of it by growth 1.
      // Only those inside the glass are built (the circle may reach past it); past FLOAT_MAX the first ones drawn
      const R1 = clump.spread / 2, lk = Math.log(Gr.len[1] / Gr.len[0]), at = (d: number) => 1 + Math.log(Math.max(1e-3, d / R1)) / lk;
      const rp = rng(seed * 4513 + 17), want = Math.round(Math.min(2e5, Math.PI * R1 * R1 / 1000 * between(rp, F.per) * (clump.dens ?? 1))), m0 = f.len[0] * 0.4;
      rosette(r, { pick, twist, bright }, V(0, 0.6, 0), fullBy(-0.06, 0.05, 1), extra); // (just planted = this one)
      for (let i = 1, built = 1; i < want && built < FLOAT_MAX; i++) {
        const a = rp() * 6.28, d = Math.sqrt(rp()) * R1, x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (!inTank(x, z, m0)) continue;
        rosette(r, { pick, twist, bright }, V(x, 0.6, z), fullBy(at(d) - 0.05, 0.05, 1), extra); built++;
      }
      const leaves = out.geometry();
      shade(leaves, 2, 1e9);
      cast(leaves);
      return done(mergeGeometries([leaves, ...extra.map(e => { e.computeVertexNormals(); return e; })])!);
    }
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, rho = Math.sqrt(r()), d = rho * rad * 0.92, c = V(Math.cos(a) * d, 0.6, Math.sin(a) * d);
      // (the first one is there from the start: just planted = one rosette, lane GR2)
      rosette(r, { pick, twist, bright }, c, fullBy(i === 0 ? Math.min(-0.01, reach(rho) - 0.05) : reach(rho) - 0.05, 0.05, g0), extra);
    }
    // more rosettes out to the patch at growth 1
    const m = Math.round(Math.min(400, Math.PI * rad * rad * (grown * grown - 1) / 1000 * between(re, F.per)));
    for (let i = 0; i < m; i++) {
      const a = re() * 6.28, rho = Math.sqrt(1 + re() * (grown * grown - 1)), d = rho * rad * 0.92, c = V(Math.cos(a) * d, 0.6, Math.sin(a) * d);
      rosette(re, X, c, fullBy(Math.max(g0 + 1e-3, reach(rho) - 0.05), 0.05, 1), exTubes);
    }
    const leaves = out.geometry();
    shade(leaves, 2, 1e9);
    cast(leaves);
    return done(mergeGeometries([leaves, ...extra.map(e => { e.computeVertexNormals(); return e; }), ...exTubes.map(e => { e.computeVertexNormals(); return e; })])!);
  }
  if (P.form === 'stem') {
    // upright stems, leaf pairs crossing at each node, the top ones smaller and more upright
    const n0 = Math.round(between(r, P.n)), n = clump.stems ? Math.min(MAX_STEMS, Math.round(clump.stems)) : n0, nodes = Math.round((P.nodes ?? 20) * kNodes);
    const base = clump.spread ? clump.spread / 2 : Wc * P.spread / 2, rad = Math.max(0.8, h * (P.stemK ?? 0.006) * kStalk), e = 0.03;
    // a pair of leaves at each node, or a whorl of them (lane T2: hornwort, anacharis)
    const WT = plant3d.whorlTex && P.whorlTex ? P.whorlTex : null;
    const whorl = P.whorl ? Array.from({ length: P.whorl }, (_, j) => j * 2 * Math.PI / P.whorl!) : [0, Math.PI];
    /**
     * One stem along at(t) (t = 0 base .. 1 top) with `nn` leaf pairs; T(t) = the growth at which it has grown up to t
     * (a stem gets longer from its base); its leaves grow in from there (the newest, at the tip, still small), full by
     * `by`. q / D: the random stream for its leaves.
     */
    const stem = (at: (t: number) => THREE.Vector3, nn: number, T: (t: number) => number, by: number, q: R, D: ReturnType<typeof draws>, into: Sheets, tubes: THREE.BufferGeometry[], r0 = rad, rings?: number, on?: { pc: number; par: number }) => {
      const pc = pieces.length, line: number[] = [];
      if (on) links.push([pc, on.pc, on.par]);
      for (let j = 0; j <= SEG; j++) { const p = at(j / SEG); line.push(p.x, p.y, p.z); }
      pieces.push(line);
      tubes.push(tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), r0, P.stalk, rings, undefined, (s, c) => ({ ...fullBy(T(s) - e, e, by), anc: c, pc, par: s * SEG, apar: s * SEG })));
      let rot = q() * 6.28;
      for (let i = 1; i <= nn; i++) {
        const t = (i + q() * 0.4) / (nn + 0.4), up = 1 - t, L = h * between(q, f.len) * (1 - 0.6 * t ** 2);
        rot += Math.PI / 2 + (q() - 0.5) * 0.4;
        const tc = P.top && t > P.top.from ? P.top.cols[Math.floor(q() * P.top.cols.length)] : null;
        const rise = lerp(f.rise[0], f.rise[1], up ** 0.5) * (0.85 + q() * 0.3), cols = tc ?? D.pick(), br = D.bright();
        const tag: LeafTag = emTag({ ...fullBy(T(t) - e, e + 0.1, by), on: { pc, par: t * SEG } });
        if (t < (P.leafFrom ?? 0)) continue; // a bare cane below its tuft (bamboo)
        if (!WT) for (const o of whorl) leaf(into, f, P.stalk, at(t), rot + o, L, rise, D.twist(), cols, br, q, bend(0.4), tag);
        // the emersed pair: held up stiffly along the stem (no sway: bend() would take draws from the plant's own stream)
        if (E) {
          const re2 = lerp(fe.rise[0], fe.rise[1], up ** 0.5) * (0.85 + rq() * 0.3), ce = Q.pick(), be = Q.bright();
          for (const o of whorl) leaf(es, fe, P.stalk, at(t), rot + o, L * (E.k ?? 1), re2, Q.twist(), ce, be, rq, STIFF, { ...tag, em: EMERSED });
        }
      }
      // PL9 (?whorltex): the whorls as crossed cards cut from the painted strip: pieces along the stem (one strip tile long), each a
      // flat rectangle standing on the stem at 60 degrees from the next, riding on the stem like a leaf at its base
      if (WT) {
        const tx = texOf(WT.tex), len = Array.from({ length: 13 }, (_, j) => at(j / 12)).reduce((a, p, j, ar) => a + (j ? p.distanceTo(ar[j - 1]) : 0), 0);
        if (tx?.kind === 'strap') {
          const K = Math.max(1, Math.round(len / tx.midMm));
          for (let i = 0; i < K; i++) {
            const t0 = i / K, p0 = at(t0), p1 = at((i + 1) / K), v = p1.clone().sub(p0), Lc = v.length() * (i === K - 1 ? 1 : 1.04);
            if (Lc < 1) continue;
            const fc: Leaf3D = { ...f, tex: WT.tex, len: [1, 1], wid: WT.w / Lc, prof: [1, 0], rise: [0, 0], arch: 0, twist: 0, fold: 0, wave: [0, 0], pet: 0, seg: [3, 2], rib: undefined, spots: undefined, tip: undefined, heart: undefined, veins: undefined, thick: undefined, pinnae: undefined, disc: undefined, ridge: undefined, rect: true, strapMm: [i === 0 ? tx.baseMm : 0.01, i === K - 1 ? tx.tipMm : 0.01] };
            const tg: LeafTag = emTag({ ...fullBy(T(t0) - e, e + 0.1, by), on: { pc, par: t0 * SEG } }), yaw = Math.atan2(v.z, v.x), ri = Math.acos(Math.max(-1, Math.min(1, v.y / v.length())));
            for (let k = 0; k < 3; k++) { const ph = rot + k * Math.PI / 3 + i * 0.5; leaf(into, fc, P.stalk, p0, yaw, Lc, ri, 0, f.cols[(i + k) % f.cols.length], 1, q, STIFF, tg, V(Math.cos(ph), 0, Math.sin(ph))); }
          }
        }
      }
      return pc;
    };
    /** A stem's path: from b, leaning by `lean` by the top and into the current. */
    const path = (b: THREE.Vector3, top: number, lean: THREE.Vector3, sb: Bend, out0 = V(0, 0, 0)) => {
      const side = V(-cz, 0, cx);
      return (t: number) => b.clone().addScaledVector(lean, t * t).addScaledVector(out0, Math.sqrt(t)).add(V(cx, 0, cz).multiplyScalar(sb.k * top * 0.45 * t * t))
        .addScaledVector(side, sb.wob * top * 0.15 * Math.sin(t * Math.PI * 1.3 + sb.ph) * t).setY(b.y + top * t);
    };
    // the plant's own stems: a cutting (the lower third) shows from when the stem comes in, the rest grows up by g0
    // variety (VP2, V06): neighbouring stems differ in height (never above the plant's own top), lean and spacing (pulled
    // toward a few loose groups); placement only, its own random stream (null = off, so every plant is built as before)
    const sv = plant3d.stemVar, Vs = Vy && sv > 0 ? rng(seed * 5153 + 67) : null, groups = Vs ? [0, 1, 2].map(() => inside(Vs, base, () => Math.sqrt(Vs()))) : [];
    const spread = (b: THREE.Vector3, top: number, lean: THREE.Vector3) => {
      if (!Vs) return top;
      b.lerp(groups[Math.floor(Vs() * 3)], Math.min(0.9, (0.25 + 0.25 * Vs()) * sv));
      lean.multiplyScalar(1 + 1.3 * sv * Vs());
      return top * (1 - Math.min(0.7, 0.28 * sv) * (1 - Vs() ** 0.6));
    };
    const CUT = 0.35, own0: { at: (t: number) => THREE.Vector3; top: number; T: (t: number) => number; pc: number }[] = [];
    for (let s = 0; s < n; s++) {
      const b = inside(r, base, () => Math.sqrt(r()));
      let top = h * (0.75 + 0.25 * r()); const lean = V((r() - 0.5) * Wc * 0.4 * (P.lean ?? 1), 0, (r() - 0.5) * Wc * 0.4 * (P.lean ?? 1));
      top = spread(b, top, lean);
      // (a stem comes in as a cutting no earlier than growth 0: just planted = a few short cuttings)
      const at = path(b, top, lean, bend()), a0 = Math.min(Math.max(-0.02, own(s, n)), g0 - 0.06);
      const T = (t: number) => t <= CUT ? a0 : a0 + (t - CUT) / (1 - CUT) * (g0 - 0.02 - a0);
      own0.push({ at, top, T, pc: stem(at, nodes, T, g0, r, { pick, twist, bright }, out, extra) });
    }
    // more stems come up in the clump (a little wider as it grows, unless it has its own spread) and grow taller;
    // and side shoots off every stem, from low on it, curving up beside it
    const all = [...own0];
    // (an emerging clump, lane GR2, Nathan 2026-10-15: thinner and wider, so its stems out of the water read one by one)
    const em = Gr.overflow === 'emerge', thin = em ? 0.6 : 1, wider = em ? 2 : 0.4;
    for (let j = 0, m = clump.fill && more ? Math.max(0, Math.min(60, Math.round(clump.fill)) - n) : Math.min(Math.round(extras(n, 60) * thin), 60 - n); j < m; j++) {
      const a0 = clump.fill && more ? steady(j, m) : extraAt(Math.round(j / thin), n), up = Math.min(0.25, 0.99 - a0), k = longer(a0 + up);
      const b = inside(re, base * (clump.spread ? (clump.reach ? 1 + (clump.reach / clump.spread - 1) * wu(a0) : 1) : 1 + wider * (a0 - g0) / Math.max(0.05, 1 - g0)), () => Math.sqrt(re())), top0 = h * (0.75 + 0.25 * re()) * k, lean = V((re() - 0.5) * Wc * 0.4 * (P.lean ?? 1), 0, (re() - 0.5) * Wc * 0.4 * (P.lean ?? 1)), top = spread(b, top0, lean);
      // a new stem grows to its full length within a quarter of the growth scale (stem plants grow fast)
      const at = path(b, top, lean, bend()), T = (t: number) => a0 + t * up;
      all.push({ at, top, T, pc: stem(at, Math.round(nodes * Math.min(2, k)), T, 1, re, X, ex, exTubes, rad, Math.round(12 * Math.min(3, k))) }); // more rings: smooth where it lies over
    }
    if (more && g0 < 0.95) for (const p of all) for (let i = 0, k = Math.floor((Gr.shoots ?? 0) * (0.5 + re())); i < k; i++) {
      const tb = 0.15 + re() * 0.45, a0 = Math.max(p.T(tb) + 0.03, g0 + 0.04, g0 + (1 - g0) * (0.15 + 0.75 * re()));
      if (a0 > 0.95) continue;
      const up = Math.min(0.25, 0.99 - a0), len = p.top * (1 - tb) * (0.6 + 0.5 * re()) * longer(a0 + up) / longer(g0), yaw = re() * 6.28;
      const at = path(p.at(tb), len, V((re() - 0.5) * Wc * 0.3, 0, (re() - 0.5) * Wc * 0.3), bend(), V(Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(Math.min(len * 0.25, Wc * 0.3)));
      stem(at, Math.max(3, Math.round(nodes * Math.min(1.5, len / Math.max(1, p.top)))), t => a0 + t * up, 1, re, X, ex, exTubes, rad * 0.7, Math.round(12 * Math.min(3, Math.max(1, len / h))), { pc: p.pc, par: tb * SEG }); // rides on its stem
    }
  } else if (P.form === 'vine') {
    // vines from a crown (lane T2), in mm: h = the longest vine's length at g0 (not a height). Climbers rise up behind the
    // crown in a fan, leaning back toward the wall (where the glass turns them up along it, bendPlant), wandering, their
    // leaves held out toward the viewer; trailers arch up, come down and run along the ground (off what the plant sits
    // on: clump.drop mm over the ground, they hang down to it first). A vine gets longer from its base at the species'
    // rate (the point s mm along it shows at gAt(s)); more vines come up as it grows
    const Vn = P.vine!, n0 = Math.round(between(r, P.n)), n = clump.stems ? Math.min(MAX_STEMS, Math.round(clump.stems)) : n0;
    const lk = Math.log(Gr.len[1] / Gr.len[0]), base = clump.spread ? clump.spread / 2 : Math.max(6, Wc * P.spread / 2), drop = Math.max(0, clump.drop ?? 0);
    const r0 = Vn.thick * kStalk, e = 0.03;
    // the wood near it (lane T2, on T3's anchors: clump.limbs, in its own frame): a smooth curve per limb, as the
    // renderer bends it, with its radius foot to tip
    const LB: { c: THREE.CatmullRomCurve3; len: number; r0: number; r1: number }[] = [];
    for (let i = 0, L = clump.limbs ?? []; i < L.length;) {
      const k = L[i], r0l = L[i + 1], r1l = L[i + 2], ps = Array.from({ length: k }, (_, j) => V(L[i + 3 + j * 3], L[i + 4 + j * 3], L[i + 5 + j * 3]));
      i += 3 + k * 3;
      if (k < 2) continue;
      const cv = new THREE.CatmullRomCurve3(ps);
      LB.push({ c: cv, len: cv.getLength(), r0: r0l, r1: r1l });
    }
    /** The nearest point of each limb to p (its place u 0..1 and the distance), skipping limb `not`. */
    const nearOn = (p: THREE.Vector3, not = -1) => LB.map((l, li) => {
      let bu = 0, bd = Infinity;
      if (li !== not) for (let j = 0, N = Math.max(8, Math.ceil(l.len / 10)); j <= N; j++) { const d = l.c.getPointAt(j / N).distanceTo(p); if (d < bd) { bd = d; bu = j / N; } }
      return { li, u: bu, d: bd };
    }).sort((a, b) => a.d - b.d);
    /**
     * A vine's way along the wood from b, every `step` mm, up to L1 mm: up and over onto the nearest limb (one of the
     * closest three), along it toward its tip (round it, `wrap` mm a turn, or along its top, wobbling), and at the end
     * across to the next limb within reach (linking the wood), up to three limbs. Null = no wood in reach.
     */
    const route = (q: R, b: THREE.Vector3, L1: number): THREE.Vector3[] | null => {
      const step = Math.max(4, Math.min(12, L1 / 120)), cand = nearOn(b).filter(c => c.d < Math.min(VINE_FIND, L1 * 0.6)).slice(0, 3);
      if (!cand.length) return null;
      const out: THREE.Vector3[] = [b.clone()], push = (v: THREE.Vector3) => { if (v.distanceTo(out[out.length - 1]) >= step * 0.5) out.push(v); };
      /** From the last point to e: rising first, then over (a sag across when it does not climb). */
      const reach = (e: THREE.Vector3) => {
        const a = out[out.length - 1].clone(), D = a.distanceTo(e), N = Math.max(2, Math.ceil(D / step)), up = e.y > a.y + 10;
        for (let j = 1; j <= N; j++) {
          const t = j / N, v = a.clone().lerp(e, up ? Math.sqrt(t) * 0.35 + t * 0.65 : t);
          if (up) v.y = a.y + (e.y - a.y) * Math.min(1, t * 1.25); else v.y -= 0.18 * D * Math.sin(Math.PI * t);
          push(v);
        }
      };
      let { li, u } = cand[Math.floor(q() * cand.length)], used = 0, run = 0, th = q() * 6.28;
      const wob = q() * 6.28, wrap = Vn.wrap ?? 0;
      for (let hop = 0; hop < 3 && run < L1; hop++) {
        const l = LB[li], dir = (1 - u) * l.len > 60 || u < 0.5 ? 1 : -1;
        const onAt = (uu: number, s: number) => {
          const c = l.c.getPointAt(uu), t = l.c.getTangentAt(uu), rr = lerp(l.r0, l.r1, uu) + Vn.thick + 0.6;
          const n0 = V(0, 1, 0).addScaledVector(t, -t.y);
          if (n0.lengthSq() < 1e-4) n0.set(1, 0, 0).addScaledVector(t, -t.x);
          n0.normalize().applyAxisAngle(t, wrap > 0 ? th + s * 6.2832 / wrap : 0.9 * Math.sin(s / 70 + wob));
          return c.addScaledVector(n0, rr);
        };
        reach(onAt(u, 0));
        for (let s = step; ; s += step) {
          const uu = u + dir * s / l.len;
          if (uu < 0 || uu > 1) break;
          push(onAt(uu, s));
          run = (out.length - 1) * step;
          if (run >= L1) break;
        }
        used++;
        // the next limb within reach of where this one ends
        const end = out[out.length - 1], nx = nearOn(end, li).find(c => c.d < VINE_LINK && c.d > 1);
        if (!nx) break;
        th += 1.3; ({ li, u } = nx);
      }
      return used ? out : null;
    };
    /** One vine from b, L1 mm long at full growth; `o` = a branch: its climbing angle or its heading, the piece it rides on. */
    const vine = (q: R, D: ReturnType<typeof draws>, into: Sheets, tubes: THREE.BufferGeometry[], b: THREE.Vector3, L1: number, gAt: (s: number) => number, climbs: boolean, o: { fan?: number; yaw?: number; on?: [number, number]; route?: THREE.Vector3[] } = {}) => {
      // the path, every ~8 mm: heading (yaw in the ground plane) and elevation, walked from the crown
      const step = Math.max(4, Math.min(12, L1 / 120)), m = Math.max(4, Math.ceil(L1 / step)), pts: THREE.Vector3[] = [b.clone()];
      const fan = o.fan ?? (q() - 0.5) * 2 * Vn.fan, ramp = o.fan == null ? 120 : 1, ph = q() * 6.28, ph2 = q() * 6.28, wv = Vn.wander * (0.6 + 0.8 * q());
      let yaw = o.yaw ?? (Vn.out != null && drop > 2 ? Vn.out + (q() - 0.5) * 2 * Vn.fan : q() * 6.28), el = climbs ? 1.45 : o.yaw != null ? 0.25 : 0.75 + q() * 0.5, lying = o.yaw != null && b.y <= -drop + 3, hung = false, off = o.yaw != null ? 1e9 : 0;
      const reachOut = Vn.out != null && drop > 2 ? 30 + q() * 25 : 30 + q() * 50; // (lifted: how far out it runs before it hangs over the edge; a rim vine runs out over the glass)
      // along the wood (lane T2, T3's anchors): its route first, then on from the end as a trailer, hanging down to the ground
      const way = o.route ?? null;
      if (way) { off = 1e9; const t = way[way.length - 1].clone().sub(way[Math.max(0, way.length - 2)]); yaw = Math.atan2(t.z, t.x); el = 0; }
      const p = b.clone();
      for (let i = 1; i <= m; i++) {
        const s = i * step;
        if (way && i < way.length) { p.copy(way[i]); pts.push(p.clone()); continue; }
        let dx: number, dy: number, dz: number;
        if (climbs) {
          // up a plane tilted back by `back`, fanned out sideways and wandering
          const a = fan * Math.min(1, s / ramp) + wv * Math.sin(s / 140 + ph) * 0.6;
          dx = Math.sin(a); dy = Math.cos(a) * Math.cos(Vn.back); dz = -Math.cos(a) * Math.sin(Vn.back) + 0.15 * Math.sin(s / 90 + ph2);
        } else {
          yaw += wv * Math.sin(s / 110 + ph) * step / 110 + (q() - 0.5) * 0.05;
          if (o.yaw == null) off = Math.hypot(p.x - b.x, p.z - b.z);
          const floor = -drop + 1.5;
          if (lying) el = 0.02 * Math.sin(s / 60 + ph2);
          else if (drop > 2 && !hung && off < reachOut) el = Math.max(0, el - step / 60); // out along what it sits on
          else if ((drop > 2 || way) && p.y > floor + 20) { hung = true; el = Math.max(-1.45, el - step / 25); } // over the edge: down
          else { el = Math.max(-0.9, el - step / 45); if (p.y + Math.sin(el) * step <= floor) { lying = true; el = 0; } }
          dx = Math.cos(yaw) * Math.cos(el); dy = Math.sin(el); dz = Math.sin(yaw) * Math.cos(el);
        }
        p.add(V(dx, dy, dz).normalize().multiplyScalar(step));
        if (!climbs && p.y < -drop + 1.5) p.y = -drop + 1.5;
        pts.push(p.clone());
      }
      const pc = pieces.length, line: number[] = [], M = pts.length - 1;
      for (const v of pts) line.push(v.x, v.y, v.z);
      pieces.push(line);
      if (o.on) links.push([pc, o.on[0], o.on[1]]);
      const at =(s: number) => { const t = Math.max(0, Math.min(M, s / step)), j = Math.min(M - 1, Math.floor(t)); return pts[j].clone().lerp(pts[j + 1], t - j); };
      const nc = way ? M : Math.max(6, Math.round(M / 3)), ctl = Array.from({ length: nc + 1 }, (_, i) => at(L1 * i / nc));
      tubes.push(tube(ctl, r0, P.stalk, Math.max(8, M), 4, (s, cc) => ({ ...fullBy(gAt(s * L1) - e, e, 1), anc: cc, pc, par: s * M, apar: s * M })));
      // leaves every `node` mm, alternate sides; the older ones (near the base) larger, held out toward the viewer on a
      // climber, up off the ground on a trailer
      let side = q() < 0.5 ? 1 : -1;
      for (let s = Vn.node * (0.4 + 0.6 * q()); s < L1 - 4; s += Vn.node * (0.75 + 0.5 * q())) {
        side = -side;
        const j = Math.min(M - 1, Math.floor(s / step)), tan = pts[j + 1].clone().sub(pts[j]).normalize(), hy = Math.atan2(tan.z, tan.x);
        const age = 1 - s / L1, Lf = between(q, f.len) * (0.55 + 0.45 * Math.sqrt(age)) * (climbs ? 1 : 0.9);
        // (a climber's leaf: out to its side and a little forward, hanging a little, its face to the viewer)
        // (a vine running steeply up the wood holds its leaves out like a climber, lane T2)
        const up = climbs || (!!way && Math.abs(tan.y) > 0.55);
        const yawL = up ? (side > 0 ? 0.35 : Math.PI - 0.35) + (q() - 0.5) * 0.5 : hy + side * (1 + 0.5 * q());
        const rise = up ? 1.45 + 0.5 * q() : lerp(f.rise[0], f.rise[1], q()), a = gAt(s);
        leaf(into, f, P.stalk, at(s), yawL, Lf, rise, D.twist(), D.pick(), D.bright(), q, STIFF, { ...fullBy(a, 0.08, Math.max(a + 0.01, 1)), on: { pc, par: s / step } }, up ? FACE : undefined);
      }
      // branches, once grown on (from the plant's growth stream): off a point along it, out to one side, getting longer
      // at the species' rate from when they start
      if (more && g0 < 0.95) for (let k = 0, nb = Math.floor((Vn.branch ?? 0) * (0.5 + re())); k < nb; k++) {
        const sb = L1 * (0.12 + 0.6 * re()), a0 = Math.max(gAt(sb) + 0.06, g0 + 0.03);
        if (a0 > 0.92) continue;
        const L0 = 20, Lb = Math.min((L1 - sb) * 0.9, L0 * Math.exp(lk * (1 - a0))), j = Math.min(M - 1, Math.floor(sb / step)), tan = pts[j + 1].clone().sub(pts[j]);
        if (Lb < 30) continue;
        const sg = re() < 0.5 ? -1 : 1;
        vine(re, X, ex, exTubes, at(sb), Lb, s => a0 + Math.max(0, Math.log(Math.max(1e-3, s / L0)) / lk), climbs,
          climbs ? { fan: Math.max(-1.3, Math.min(1.3, fan + sg * (0.45 + 0.5 * re()))), on: [pc, sb / step] } : { yaw: Math.atan2(tan.z, tan.x) + sg * (0.5 + 0.6 * re()), on: [pc, sb / step] });
      }
    };
    /** Vine lengths (fraction of the longest), and how many climb. */
    for (let i = 0; i < n; i++) {
      const fi = i === 0 ? 1 : 0.45 + 0.55 * r(), Li = h * fi, climbs = r() < Vn.climb, b = inside(r, base, () => Math.sqrt(r()));
      // grown on it keeps getting longer at the species' rate; a plant nobody has grown stops at its own length
      const L1 = more ? Li * Math.exp(lk * (1 - g0)) : Li, a0 = own(i, n);
      // (with wood in reach, a share of them run along it instead: no extra draws without wood)
      const way = LB.length && r() < (Vn.follow ?? 0.6) ? route(r, b, L1) : null;
      vine(r, { pick, twist, bright }, out, extra, b, L1, s => Math.max(a0, g0 + Math.log(Math.max(1e-3, s / Li)) / lk), climbs && !way, way ? { route: way } : {});
    }
    for (let j = 0, m = extras(n, 24); j < m; j++) {
      const a0 = extraAt(j, n), L0 = Math.max(30, h * 0.12), L1 = L0 * Math.exp(lk * (1 - a0)), climbs = re() < Vn.climb;
      const b = inside(re, base * (1 + 0.6 * (a0 - g0) / Math.max(0.05, 1 - g0)), () => Math.sqrt(re()));
      const way = LB.length && re() < (Vn.follow ?? 0.6) ? route(re, b, L1) : null;
      vine(re, X, ex, exTubes, b, L1, s => a0 + Math.max(0, Math.log(Math.max(1e-3, s / L0)) / lk), climbs && !way, way ? { route: way } : {});
    }
  } else if (P.form === 'ball') {
    // marimo (R182). Pass 4 (Nathan 2026-11-26, after three procedural coats: "lol still quite bad ... maybe the chatgpt
    // sheet for a skin on a lumpy ball model with you adding fuzz"): its own texture from a ChatGPT sheet
    // (scripts/marimo-skin.py -> public/art/plants/marimo.webp). The core is a lumpy ball wearing the velvet tile, baked to
    // the sphere's uv by triplanar projection (no seam, no pinch at the poles); the fuzz is fringe cards cut from the
    // sheet's loose filaments, standing all over the ball along its normal, their solid velvet foot sunk into the skin.
    // Vertex colours only shade (light from above, dark creases and underside). Growth: the ball shrinks toward where it rests.
    const R = Wc / 2, c = h / 2, ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    const ns = Math.floor(r() * 1e6), hsh = (i: number, j: number, k: number) => { let t = (i * 374761393 + j * 668265263 + k * 2147483647 + ns * 974634) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967295 * 2 - 1; };
    const vnoise = (x: number, y: number, z: number) => {
      const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, sm = (t: number) => t * t * (3 - 2 * t), a = sm(u), b = sm(v), e = sm(w);
      const l = (p: number, q: number, t: number) => p + (q - p) * t;
      return l(l(l(hsh(i, j, k), hsh(i + 1, j, k), a), l(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), a), b), l(l(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), a), l(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), a), b), e);
    };
    /** Broad tufts, -1 .. 1 (the relief; the texture carries the fine detail). */
    const tuft = (x: number, y: number, z: number) => 0.65 * vnoise(x * 4, y * 4, z * 4) + 0.35 * vnoise(x * 9 + 7, y * 9, z * 9);
    const lumpK = (x: number, y: number, z: number) => 1 + 0.05 * Math.sin(2.1 * x + 1.3 * y + ph[0]) * Math.sin(1.7 * z - 0.9 * y + ph[1]) + 0.03 * Math.sin(3.3 * x - 2.7 * z + ph[2]) + 0.06 * tuft(x, y, z);
    const cy = c * 0.94; // its centre: the bottom ~6 % of the ball pressed flat where it rests
    const at = (x: number, y: number, z: number) => { const k = lumpK(x, y, z); return V(x * R * k, Math.max(0, cy + y * c * k), z * R * k); };
    const nrmAt = (x: number, y: number, z: number) => V(x / R, y / c, z / R).normalize();
    /** Shade at a point: lit from above, dark underneath, the creases between tufts darker. */
    const shadeAt = (y: number, tf: number) => (0.5 + 0.72 * Math.min(1, (0.5 + 0.5 * y) * 1.35)) * (tf < 0 ? 1 + 0.75 * tf : 1 + 0.15 * tf);
    const B = V(0, 0, 0), small: LeafTag = g0 < 0.02 ? SHOWN : { a: -0.82 * g0, w: 1.82 * g0 * 0.999 };
    const T = MARIMO, sk = T.skin;
    const core = new THREE.SphereGeometry(1, 72, 48), cp = core.attributes.position, cu = core.attributes.uv, ca = new Float32Array(cp.count * 3);
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), p = at(x, y, z), k = Math.max(0.2, shadeAt(y, tuft(x, y, z)));
      cp.setXYZ(i, p.x, p.y, p.z);
      cu.setXY(i, sk[0] + (sk[2] - sk[0]) * cu.getX(i), sk[1] + (sk[3] - sk[1]) * cu.getY(i));
      ca[i * 3] = k; ca[i * 3 + 1] = k; ca[i * 3 + 2] = k;
    }
    core.computeVertexNormals();
    core.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    // the fringe cards: a quad 2 wide x 3 high, double-sided, leaning a little and curving over toward one side
    const card = (q: R, x: number, y: number, z: number, tag: LeafTag, into: Sheets) => {
      const base = at(x, y, z);
      if (base.y < c * 0.05) return;
      const nr = nrmAt(x, y, z), tf = tuft(x, y, z);
      const Hc = R * (0.13 + 0.1 * q()) * (1 + 0.25 * tf), Wd = Hc * T.aspect, yaw = q() * 6.28;
      // a tangent frame: side across the card, lean = the way its top curves
      const t0 = Math.abs(nr.y) < 0.9 ? V(0, 1, 0).cross(nr).normalize() : V(1, 0, 0).cross(nr).normalize(), t1 = nr.clone().cross(t0);
      const side = t0.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(t1, Math.sin(yaw)), lean = nr.clone().cross(side).multiplyScalar((q() - 0.5) * 0.5);
      const foot = base.clone().addScaledVector(nr, -Hc * T.base * 1.15), rect = T.cards[Math.floor(q() * T.cards.length)], flip = q() < 0.5;
      const pts: THREE.Vector3[] = [], cols: THREE.Color[] = [], uf: number[] = [], tg: Tag[] = [];
      const kb = Math.max(0.25, shadeAt(y, tf)) * (0.62 + 0.16 * q()); // (darker than the skin: the filaments' sheet colour is the lit tips)
      for (let row = 0; row < 3; row++) {
        const s = row / 2, up = nr.clone().multiplyScalar(Hc * s).addScaledVector(lean, Hc * s * s);
        for (let col = 0; col < 2; col++) {
          pts.push(foot.clone().add(up).addScaledVector(side, (col - 0.5) * Wd));
          cols.push(new THREE.Color(kb, kb, kb));
          rectUV(rect, flip ? 1 - col : col, s, uf);
          tg.push({ a: tag.a, w: tag.w, anc: B, pc: -1, par: 0, apar: 0 });
        }
      }
      into.grid(pts, cols, 3, 2, cols, tg, undefined, { f: uf, b: uf });
    };
    const area = 4 * Math.PI * ((R * R * 2 + c * c) / 3), n = Math.round(Math.min(MAX_LEAFLETS, area / 1000 * between(r, P.n)));
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n + (r() - 0.5) * 0.6 / n, s = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + (r() - 0.5) * 0.5;
      card(r, Math.cos(a) * s, y, Math.sin(a) * s, small, out);
    }
    // grown on past g0: the fuzz thickens (its own stream)
    for (let j = 0, m = extras(n, 2 * n); j < m; j++) {
      const y = 2 * re() - 1, s = Math.sqrt(1 - y * y), a = re() * 6.28;
      card(re, Math.cos(a) * s, y, Math.sin(a) * s, fullBy(extraAt(j, n), 0.08, 1), ex);
    }
    extra.push(tagAll(core, small.a, small.w, B));
  } else if (P.form === 'tangle' && clump.host) {
    // java moss tied onto stone or wood (R182 lane JM step 4; Nathan: "another way if it was attached to an object and
    // growing on it where it spreads more like ivy rather than a ball"; the look: research/moss-model-proposal.md,
    // "Java moss look, checked against photos", B1-B4: the host's shape inflated by a shaggy coat, thicker on top, thin
    // underneath, strands trailing off). Pass 2: clump.host is the piece's own surface near it (triangles with normals,
    // render/items.ts mossHost), so the coat follows a steep side down, not only a top. The surface is split to the
    // texture's cell size; each part's distance from the tie-on spot is measured along the surface (it creeps over the
    // piece, never jumps a gap). The same core + sparser shells as the cushion (density falls off evenly toward the
    // tips), each lifted off the surface along its normal by its share of the coat's thickness, thinning to nothing at
    // the coat's ragged rim and near the ground. The mat tile is projected along the surface's main axis, each triangle
    // cut on the tile lines (no triangle straddles a copy). Edge cards stand on its top and rim; where it reaches a side
    // or an underside strands hang off. Growth: it spreads out from where it was tied on (each part shows by its
    // distance, growing up out of the surface); grown on past g0 it reaches further (to K times its own patch). Built in mm.
    const J = JMOSS, HG = clump.host, nv0 = HG[0], nt0 = HG[1];
    const R0 = Wc / 2, K = more ? 1 + 1.2 * (1 - g0) : 1, RF = R0 * K, ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28];
    const rimK = (a: number) => 0.86 + 0.07 * Math.sin(2 * a + ph[0]) + 0.05 * Math.sin(3 * a + ph[1]) + 0.03 * Math.sin(7 * a + ph[2]);
    const Ht = Math.min(32, Math.max(10, h * 0.42)); // coat thickness when tied on (photos: 0.5-1.5 in; grown on it thickens, the late shells below)
    const TS = 45, nC = Math.max(4, Math.ceil(TS / (R0 / 7))), cell = TS / nC, NS = 6, maxE = cell * 1.2; // TS: one copy of the mat tile, mm
    // the surface, split till no edge near its reach is longer than maxE (an edge split once for both its triangles: no cracks)
    const PS: THREE.Vector3[] = [], NN: THREE.Vector3[] = [], HGd: number[] = [];
    for (let i = 0; i < nv0; i++) { const o = 2 + i * 7; PS.push(V(HG[o], HG[o + 1], HG[o + 2])); NN.push(V(HG[o + 3], HG[o + 4], HG[o + 5]).normalize()); HGd.push(HG[o + 6]); }
    const reach = RF * 1.1 + maxE;
    let TR: number[] = [];
    /** How near a triangle comes to the tie-on spot (a big face may pass close with all its corners out of reach). */
    const TRI = new THREE.Triangle(), CL = new THREE.Vector3(), O0 = V(0, 0, 0), triD = (a: number, b: number, c: number) => { TRI.set(PS[a], PS[b], PS[c]); return TRI.closestPointToPoint(O0, CL).length(); };
    for (let f = 0; f < nt0; f++) { const o = 2 + nv0 * 7 + f * 3; if (triD(HG[o], HG[o + 1], HG[o + 2]) < reach + 2 * maxE) TR.push(HG[o], HG[o + 1], HG[o + 2]); }
    const ek = (a: number, b: number) => (a < b ? a * 1048576 + b : b * 1048576 + a);
    for (let pass = 0; pass < 10; pass++) {
      const mid = new Map<number, number>();
      for (let f = 0; f < TR.length; f += 3) for (let e = 0, near = triD(TR[f], TR[f + 1], TR[f + 2]) < reach; e < 3 && near; e++) {
        const a = TR[f + e], b = TR[f + (e + 1) % 3];
        if (PS[a].distanceTo(PS[b]) > maxE && !mid.has(ek(a, b))) {
          mid.set(ek(a, b), PS.length); PS.push(PS[a].clone().lerp(PS[b], 0.5)); NN.push(NN[a].clone().add(NN[b]).normalize()); HGd.push((HGd[a] + HGd[b]) / 2);
        }
      }
      if (!mid.size) break;
      const nx: number[] = [];
      for (let f = 0; f < TR.length; f += 3) {
        let t = [TR[f], TR[f + 1], TR[f + 2]], m = [0, 1, 2].map(e => mid.get(ek(t[e], t[(e + 1) % 3])));
        const nm = m.filter(v => v != null).length, rot = () => { t = [t[1], t[2], t[0]]; m = [m[1], m[2], m[0]]; };
        if (!nm) { nx.push(...t); continue; }
        if (nm === 1) while (m[0] == null) rot();
        if (nm === 2) while (m[2] != null) rot();
        const [a, b, c] = t, [ab, bc, ca] = m as number[];
        if (nm === 1) nx.push(a, ab, c, ab, b, c);
        else if (nm === 2) nx.push(a, ab, bc, ab, b, bc, a, bc, c);
        else nx.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      }
      TR = nx;
    }
    // distance from the tie-on spot along the surface (Dijkstra over the edges). Down a steep side counts for half (it
    // creeps down a rock face or round under a limb, like ivy, further than across), up for a little more
    const cost = (i: number, j: number) => { const L = PS[i].distanceTo(PS[j]), dy = (PS[j].y - PS[i].y) / Math.max(1e-6, L); return L * (dy < 0 ? 1 + 0.5 * dy : 1 + 0.3 * dy); };
    const nV = PS.length, G = new Float64Array(nV).fill(Infinity), adj: number[][] = Array.from({ length: nV }, () => []);
    for (let f = 0; f < TR.length; f += 3) for (let e = 0; e < 3; e++) { const a = TR[f + e], b = TR[f + (e + 1) % 3]; adj[a].push(b); adj[b].push(a); }
    const heap: [number, number][] = [], push = (d: number, i: number) => { heap.push([d, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= d) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, q = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    let i0 = -1; for (let i = 0; i < nV; i++) { if (!adj[i].length) continue; if (i0 < 0 || PS[i].length() < PS[i0].length()) i0 = i; if (PS[i].length() < maxE * 1.5) { G[i] = PS[i].length(); push(G[i], i); } }
    if (!heap.length && i0 >= 0) { G[i0] = PS[i0].length(); push(G[i0], i0); }
    while (heap.length) { const [d, i] = pop(); if (d > G[i]) continue; for (const j of adj[i]) { const dj = d + cost(i, j); if (dj < G[j]) { G[j] = dj; push(dj, j); } } }
    const rimAt = (i: number) => rimK(Math.atan2(PS[i].z, PS[i].x)) * RF;
    const lumps = (p: THREE.Vector3) => 0.5 + 0.5 * Math.sin(p.x * 7.3 / R0 + ph[1]) * Math.sin(p.z * 6.1 / R0 + ph[2]) * Math.sin((p.x + p.y + p.z) * 3.7 / R0 + ph[3]);
    // the coat's thickness at each vertex: full near the tie-on spot, nothing at its rim; thick on top, thin underneath
    // (B1), and thinning out over the last stretch to the ground (no cliff)
    // (the taper: full over the inner 60 %, easing to nothing at the rim, B1/B2: the piece coated, only its edge thin)
    const prof = (t: number) => (t <= 0.6 ? 1 : t >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * (t - 0.6) / 0.4));
    const TH = PS.map((p, i) => {
      const t = Math.min(1, G[i] / rimAt(i)), n = NN[i], u = Math.min(1, Math.max(0, (n.y + 0.6) / 0.9));
      return Ht * prof(t) * (0.3 + 0.7 * u * u * (3 - 2 * u)) * Math.min(1, Math.max(0, HGd[i] / (Ht * 0.8))) * (0.75 + 0.25 * lumps(p));
    });
    const shade = (k: number, p: THREE.Vector3, n: THREE.Vector3) => (0.5 + 0.85 * k) * (0.88 + 0.24 * lumps(p.clone().multiplyScalar(1.7))) * (0.7 + 0.3 * Math.max(0, n.y));
    // growth: each part shows by its distance from the tie-on spot (own patch by g0, the rest by growth 1), out of the surface
    const wG = Math.max(0.06, 0.15 * g0);
    const tagAt = (d: number, anc: THREE.Vector3): LeafTag => ({ anc, w: wG, a: d <= R0 ? -0.5 * wG + (d / R0) * (g0 - wG) : g0 + Math.min(1, (d - R0) / Math.max(1, RF - R0)) * (0.97 - g0) - 0.5 * wG });
    // the shells: each vertex lifted along its normal by its share of the thickness; per triangle the tile projected
    // along its main axis and cut on its rim and the tile lines. A corner: [x, y, z, u, v, shade, anchor x, y, z, distance, past its rim by]
    type CV = number[];
    const cut = (pl: CV[], k: number, c: number, below: boolean) => {
      const o: CV[] = [];
      for (let i = 0; i < pl.length; i++) {
        const A = pl[i], B = pl[(i + 1) % pl.length], ia = below ? A[k] <= c : A[k] >= c, ib = below ? B[k] <= c : B[k] >= c;
        if (ia) o.push(A);
        if (ia !== ib) { const t = (c - A[k]) / (B[k] - A[k]); o.push(A.map((v, j) => v + (B[j] - v) * t)); }
      }
      return o;
    };
    const cp: number[] = [], cu: number[] = [], cc: number[] = [], ctag: LeafTag[] = [], fn = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    // grown on past g0 it thickens (old growth, B1/B4: a deep shaggy coat): NL more sparse shells outside, each showing
    // later (lateA), so the coat gets deeper with age as well as wider
    const NL = more ? 3 : 0;
    for (let li = 0; li <= NS + NL; li++) {
      const sv = Math.min(1, li / NS), fh = li > NS ? 1 + 0.22 * (li - NS) : 0.25 + 0.75 * sv, d = 1 - (li - 0.5) / NS, lateA = li > NS ? g0 + ((li - NS) / NL) * (0.85 - g0) : -Infinity;
      const lv = li === 0 ? 0 : J.matCover.reduce((m, c, k) => (k && Math.abs(c - d) < Math.abs(J.matCover[m] - d) ? k : m), 1), mt = J.mats[lv];
      const ou = li ? r() : 0, ov = li ? r() : 0, kL = 0.7 + 0.35 * sv, wp = [r() * 6.28, r() * 6.28];
      const rimL = (i: number) => { const a = Math.atan2(PS[i].z, PS[i].x); return rimAt(i) * (0.8 + 0.2 * sv) * (li ? 1 + 0.05 * Math.sin(4 * a + wp[0]) + 0.03 * Math.sin(7 * a + wp[1]) : 1); }; // (the denser the shell, the shorter it reaches: only the sparse ones reach the rim; each its own wobble: no contour lines)
      const RL = PS.map((_, i) => rimL(i)), lift = PS.map((_, i) => TH[i] * fh * prof(G[i] / RL[i]) / Math.max(0.05, prof(G[i] / rimAt(i))) * (G[i] < RL[i] ? 1 : 0) + 0.6);
      for (let f = 0; f < TR.length; f += 3) {
        const t = [TR[f], TR[f + 1], TR[f + 2]];
        if (t.every(i => G[i] >= RL[i])) continue;
        if (li < 2 && !t.every(i => TH[i] > Ht * 0.35)) continue; // (the solid core and the densest shell stay inside: only see-through shells reach the coat's edge)
        const L3 = t.map(i => PS[i].clone().addScaledVector(NN[i], lift[i])); e1.subVectors(L3[1], L3[0]); e2.subVectors(L3[2], L3[0]); fn.crossVectors(e1, e2); // (the shell's own slope: where it rises off the rock at its rim the tile must not stretch)
        const ax = Math.abs(fn.x) > Math.abs(fn.y) && Math.abs(fn.x) > Math.abs(fn.z) ? 0 : Math.abs(fn.y) >= Math.abs(fn.z) ? 1 : 2;
        let polys: CV[][] = [t.map((i, k) => {
          const p = L3[k], [pu, pv] = ax === 0 ? [p.z, p.y] : ax === 1 ? [p.x, p.z] : [p.x, p.y];
          const sh = shade(Math.min(1, (lift[i] - 0.6) / Ht * 1.15), p, NN[i]) * kL;
          return [p.x, p.y, p.z, pu / TS + ou, pv / TS + ov, sh, PS[i].x, PS[i].y, PS[i].z, G[i], G[i] - RL[i]];
        })];
        polys = polys.map(pl => cut(pl, 10, 0, true)).filter(pl => pl.length >= 3); // (cut on the shell's rim, not at a triangle edge)
        for (const k of [3, 4]) {
          if (!polys.length) break;
          const vals = polys.flat().map(q => q[k]), lo = Math.floor(Math.min(...vals)), hi = Math.ceil(Math.max(...vals));
          for (let c = lo + 1; c < hi; c++) polys = polys.flatMap(pl => [cut(pl, k, c, true), cut(pl, k, c, false)]).filter(pl => pl.length >= 3);
        }
        for (const pl of polys) {
          const fu = Math.floor(pl.reduce((s, q) => s + q[3], 0) / pl.length), fv = Math.floor(pl.reduce((s, q) => s + q[4], 0) / pl.length);
          for (let k = 1; k + 1 < pl.length; k++) for (const q of [pl[0], pl[k], pl[k + 1]]) {
            const u = Math.min(1, Math.max(0, q[3] - fu)), w = Math.min(1, Math.max(0, q[4] - fv));
            cp.push(q[0], q[1], q[2]); cu.push(mt[0] + (mt[2] - mt[0]) * u, mt[1] + (mt[3] - mt[1]) * w); cc.push(q[5], q[5], q[5]);
            const tg = tagAt(q[9], V(q[6], q[7], q[8])); if (lateA > tg.a) tg.a = lateA; ctag.push(tg);
          }
        }
      }
    }
    const core = new THREE.BufferGeometry();
    core.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    core.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2));
    core.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    core.setIndex(Array.from({ length: cp.length / 3 }, (_, i) => i));
    core.computeVertexNormals();
    /** A card strip from `foot` along `up` (bending by `lean`), `wd` wide across `side`, rect bottom to top (or top to
     *  bottom: `down`, a hanging strand rooted at its rect's top). */
    const strip = (into: Sheets, foot: THREE.Vector3, up: THREE.Vector3, side: THREE.Vector3, lean: THREE.Vector3, wd: number, rc: Rect4, kb: number, tag: LeafTag, flip: boolean, rows = 2, down = false) => {
      const pts: THREE.Vector3[] = [], cols: THREE.Color[] = [], uf: number[] = [], tg: Tag[] = [], rect: Rect4 = down ? [rc[0], rc[3], rc[2], rc[1]] : rc;
      for (let row = 0; row <= rows; row++) {
        const s = row / rows, at = foot.clone().addScaledVector(up, s).addScaledVector(lean, s * s), k = kb * (0.8 + 0.25 * s);
        for (let col = 0; col < 2; col++) {
          pts.push(at.clone().addScaledVector(side, (col - 0.5) * wd)); cols.push(new THREE.Color(k, k, k));
          rectUV(rect, flip ? 1 - col : col, s, uf);
          tg.push({ a: tag.a, w: tag.w, anc: tag.anc ?? foot, pc: -1, par: 0, apar: 0 });
        }
      }
      into.grid(pts, cols, rows + 1, 2, cols, tg, undefined, { f: uf, b: uf });
    };
    /** Which way is "out" from the coat at vertex i: its normal's level part (or away from the tie-on spot). */
    const outOf = (i: number) => { const n = NN[i], o = V(n.x, 0, n.z); return o.lengthSq() > 0.04 ? o.normalize() : V(PS[i].x || 1, 0, PS[i].z).normalize(); };
    /** An edge card standing on the coat at vertex i, along the surface's normal, tipped outward by `tilt`. */
    const edge = (q: R, i: number, Hk: number, tilt: number, into: Sheets) => {
      const n = NN[i], out = outOf(i), base = PS[i].clone().addScaledVector(n, TH[i] * 0.9);
      const Hc = Ht * Hk * (0.75 + 0.5 * q()), t = tilt * (0.7 + 0.6 * q());
      const upv = n.clone().multiplyScalar(Math.cos(t)).addScaledVector(out, Math.sin(t)).normalize().multiplyScalar(Hc);
      const yaw = q() * 6.28, side = V(Math.cos(yaw), 0, Math.sin(yaw)).projectOnPlane(upv.clone().normalize()).normalize();
      const foot = base.addScaledVector(upv, -J.edgeBase * 1.4), kb = shade(0.8, PS[i], n) * (0.78 + 0.2 * q());
      strip(into, foot, upv, side, out.clone().multiplyScalar(Hc * 0.25 * q()), Hc * J.edgeAspect, J.edges[Math.floor(q() * J.edges.length)], kb, tagAt(G[i], PS[i]), q() < 0.5);
    };
    const HANG = J.strands.filter(s => s.hang).length ? J.strands.filter(s => s.hang) : J.strands;
    /** A strand hanging off the coat at vertex i (a side, an underside, the rim): out a little, then down (B3). */
    const hang = (q: R, i: number, into: Sheets) => {
      const st = HANG[Math.floor(q() * HANG.length)], rc = st.rect, out = outOf(i).applyAxisAngle(V(0, 1, 0), (q() - 0.5) * 0.7);
      const L = R0 * (0.4 + 0.6 * q()) * (0.7 + 0.3 * K) * (0.6 + 0.4 * st.len), aspect = (rc[2] - rc[0]) / (rc[3] - rc[1]);
      const upv = out.clone().multiplyScalar(0.35).add(V(0, -1, 0)).normalize().multiplyScalar(L), lean = out.clone().multiplyScalar(-L * 0.15 * q());
      const side = out.clone().cross(V(0, 1, 0)).normalize().applyAxisAngle(V(0, -1, 0), (q() - 0.5) * 1.2);
      const ru = (st.root[0] - rc[0]) / (rc[2] - rc[0]), W = L * aspect, root = PS[i].clone().addScaledVector(NN[i], TH[i] * 0.4);
      strip(into, root.clone().addScaledVector(side, (0.5 - ru) * W), upv, side, lean, W, rc, 0.75 + 0.2 * q(), tagAt(G[i], PS[i]), false, 4, true);
    };
    // the cards and strands, by where they stand: the rim on a top gets ragged edge cards; the rim on a side and any
    // underside the coat reaches get hanging strands (not near the ground: they would lie in the sand); the top, short cards
    const rimTop: number[] = [], rimSide: number[] = [], under: number[] = [], top: number[] = [];
    for (let i = 0; i < nV; i++) {
      if (!adj[i].length) continue;
      const e = rimAt(i), g = G[i], ny = NN[i].y;
      if (!(g <= e)) continue;
      if (g > e * 0.82) { if (ny > 0.55) rimTop.push(i); else if (HGd[i] > Ht) rimSide.push(i); }
      else if (ny < -0.35 && HGd[i] > Ht) under.push(i);
      else if (ny > 0.55) top.push(i);
    }
    const cw = Ht * 0.9 * J.edgeAspect, M = Math.round(2 * Math.PI * RF * 0.85 / (cw * 0.3)), all = rimTop.length + rimSide.length;
    const pick = (l: number[]) => l[Math.floor(r() * l.length)];
    for (let k = 0; k < M && all; k++) { if (r() * all < rimTop.length) edge(r, pick(rimTop), 1.1, 0.5, out); else { const i = pick(rimSide); hang(r, i, out); if (r() < 0.5) hang(r, i, out); } }
    for (let k = 0, m = Math.round(under.length * 0.15); k < m; k++) hang(r, pick(under), out);
    const nTop = Math.round(Math.PI * RF * RF * 0.6 / (cw * cw) * 2 * between(r, P.n) / 300);
    for (let k = 0; k < nTop && top.length; k++) edge(r, pick(top), 0.6, 0.2, out);
    extra.push(tagEach(core, i => { const t = ctag[i]; return { a: t.a, w: t.w, anc: t.anc!, pc: -1, par: 0, apar: 0 }; }));
  } else if (P.form === 'tangle') {
    // java moss, alone (R182 lane JM step 3; the look: research/moss-model-proposal.md, "Java moss look, checked against
    // photos"). Its own texture from a ChatGPT sheet (scripts/javamoss-skin.py -> public/art/plants/javamoss.webp); the
    // marimo showed hand-made hairs read as fake. No core ball: a low slumped cushion (a height field: flat top, soft
    // ragged rim) wearing the mat tile at its true scale (each triangle takes the copy of the tile its cell is in; the grid
    // lines fall on the tile's edges, so no triangle straddles one), edge cards standing round the rim and over the top
    // (the ragged outline, never smooth), and single strands poking out of the sides and lying loose on the sand.
    // Vertex colours only shade: lit top, dark low sides; the cards darker than the mat (seen edge-on they would glow).
    // Growth: the clump shrinks toward its middle below g0; above it the top grows shaggier.
    const J = JMOSS, R = Wc / 2, ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28];
    const el = 0.08 + 0.1 * r(), rim = (a: number) => R * (0.86 + el * Math.sin(2 * a + ph[0]) + 0.05 * Math.sin(3 * a + ph[1]) + 0.025 * Math.sin(5 * a + ph[2]) + 0.015 * Math.sin(11 * a + ph[3]));
    const Ht = h * 0.62; // the cushion's body; the strands on the cards reach above it
    const lumps = (x: number, z: number) => 0.5 + 0.5 * Math.sin(x * 7.3 / R + ph[1]) * Math.sin(z * 6.1 / R + ph[2]) * Math.sin((x + z) * 3.7 / R + ph[3]);
    const hAt = (x: number, z: number) => { const t = Math.min(1, Math.hypot(x, z) / rim(Math.atan2(z, x))); return Ht * Math.pow(Math.max(0, 1 - t ** 2.2), 0.6) * (0.8 + 0.2 * lumps(x, z)); };
    const shade = (y: number, x: number, z: number) => (0.5 + 0.85 * Math.min(1, y / Ht * 1.15)) * (0.88 + 0.24 * lumps(x * 1.7, z * 1.7));
    const B = V(0, 0, 0), small: LeafTag = g0 < 0.02 ? SHOWN : { a: -0.82 * g0, w: 1.82 * g0 * 0.999 };
    // the cushion: a solid core and shells over it, each a little bigger and sparser than the one inside (Nathan
    // 2026-11-26, on the first build: "looks like a rock covered in java moss ... should be a linearly increasing
    // density, no step"). Shell s (0 = core, 1 = the outer surface) is the cushion's height field shrunk toward the
    // middle, wearing the mat level whose coverage is nearest 1 - s (J.mats: opaque, then fewer and fewer strands), its
    // tile copies shifted by whole cells so no two shells' strands line up. Each is a grid over (x, z); corners past its
    // rim are pulled in onto it (y a little under the sand).
    const TS = 45, nC = Math.max(4, Math.ceil(TS / (R / 7))), cell = TS / nC; // TS: one copy of the mat tile, mm
    const g0x = Math.floor(-R * 1.1 / cell), n1 = Math.ceil(R * 1.1 / cell) - g0x, NS = 9;
    const cp: number[] = [], cu: number[] = [], cc: number[] = [];
    for (let li = 0; li <= NS; li++) {
      const sv = li / NS, fr = 0.55 + 0.45 * sv, fh = 0.35 + 0.65 * sv, d = 1 - (li - 0.5) / NS;
      const lv = li === 0 ? 0 : J.matCover.reduce((m, c, k) => (k && Math.abs(c - d) < Math.abs(J.matCover[m] - d) ? k : m), 1), mt = J.mats[lv];
      const oi = li ? Math.floor(r() * nC) : 0, oj = li ? Math.floor(r() * nC) : 0, kL = 0.7 + 0.35 * sv;
      const wp = [r() * 6.28, r() * 6.28], rimL = (x: number, z: number) => { const a = Math.atan2(z, x); return rim(a) * fr * (li ? 1 + 0.05 * Math.sin(4 * a + wp[0]) + 0.03 * Math.sin(7 * a + wp[1]) : 1); }; // (each shell's own wobble: no contour lines)
      const vtx = (i: number, j: number) => {
        let x = (g0x + i) * cell, z = (g0x + j) * cell;
        const e = rimL(x, z), dd = Math.hypot(x, z);
        if (dd >= e) { x *= e / dd; z *= e / dd; return V(x, -h * 0.02, z); }
        return V(x, hAt(x / fr, z / fr) * fh, z);
      };
      for (let i = 0; i < n1; i++) for (let j = 0; j < n1; j++) {
        const c4 = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        if (c4.every(([a, b]) => { const x = (g0x + a) * cell, z = (g0x + b) * cell; return Math.hypot(x, z) >= rimL(x, z); })) continue;
        const ti = Math.floor((g0x + i + oi) / nC), tj = Math.floor((g0x + j + oj) / nC); // the tile copy this cell is in
        const pts = c4.map(([a, b]) => vtx(a, b));
        for (const k of [0, 2, 1, 0, 3, 2]) { // (two triangles, wound to face up)
          const p = pts[k], [a, b] = c4[k], u = (g0x + a + oi) / nC - ti, w = (g0x + b + oj) / nC - tj, sh = shade(Math.max(0, p.y), p.x, p.z) * kL;
          cp.push(p.x, p.y, p.z); cu.push(mt[0] + (mt[2] - mt[0]) * u, mt[1] + (mt[3] - mt[1]) * w); cc.push(sh, sh, sh);
        }
      }
    }
    const core = new THREE.BufferGeometry();
    core.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    core.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2));
    core.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    core.setIndex(Array.from({ length: cp.length / 3 }, (_, i) => i));
    core.computeVertexNormals();
    /** A card: a strip from `foot` along `up` (bending by `lean` toward its top), `wd` wide across `side`, its rect mapped
     *  bottom to top, in `rows` steps. */
    const strip = (into: Sheets, foot: THREE.Vector3, up: THREE.Vector3, side: THREE.Vector3, lean: THREE.Vector3, wd: number, rect: Rect4, kb: number, tag: LeafTag, flip: boolean, rows = 2) => {
      const pts: THREE.Vector3[] = [], cols: THREE.Color[] = [], uf: number[] = [], tg: Tag[] = [];
      for (let row = 0; row <= rows; row++) {
        const s = row / rows, at = foot.clone().addScaledVector(up, s).addScaledVector(lean, s * s), k = kb * (0.8 + 0.25 * s);
        for (let col = 0; col < 2; col++) {
          pts.push(at.clone().addScaledVector(side, (col - 0.5) * wd)); cols.push(new THREE.Color(k, k, k));
          rectUV(rect, flip ? 1 - col : col, s, uf);
          tg.push({ a: tag.a, w: tag.w, anc: B, pc: -1, par: 0, apar: 0 });
        }
      }
      into.grid(pts, cols, rows + 1, 2, cols, tg, undefined, { f: uf, b: uf });
    };
    /** An edge card at angle a, t of the way out to the rim: standing on the cushion, leaning outward the more the further out. */
    const edge = (q: R, a: number, t: number, Hk: number, tag: LeafTag, into: Sheets) => {
      const e = rim(a), x = Math.cos(a) * e * t, z = Math.sin(a) * e * t, y = t >= 1 ? 0 : hAt(x, z);
      const Hc = Ht * Hk * (0.75 + 0.5 * q()), out = V(Math.cos(a), 0, Math.sin(a)), tilt = (0.15 + 0.75 * Math.min(1, t) ** 3) * (0.7 + 0.6 * q());
      const upv = V(0, 1, 0).multiplyScalar(Math.cos(tilt)).addScaledVector(out, Math.sin(tilt)).multiplyScalar(Hc);
      const yaw = t > 0.85 ? a + Math.PI / 2 + (q() - 0.5) * 0.5 : q() * 6.28, side = V(Math.cos(yaw), 0, Math.sin(yaw));
      const foot = V(x, y, z).addScaledVector(upv, -J.edgeBase * 1.4), lean = out.clone().multiplyScalar(Hc * 0.25 * q());
      const kb = Math.max(0.4, shade(y, x, z)) * (0.78 + 0.2 * q()); // (still under the lit mat's 1.35)
      strip(into, foot, upv, side, lean, Hc * J.edgeAspect, J.edges[Math.floor(q() * J.edges.length)], kb, tag, q() < 0.5);
    };
    const UP = J.strands.filter(s => !s.hang);
    /** A loose strand from the rim: lying on the sand (flat) or poking out of the side (rising, then sagging). */
    const strand = (q: R, tag: LeafTag, into: Sheets) => {
      const st = UP[Math.floor(q() * UP.length)], rc = st.rect, a = q() * 6.28, e = rim(a), lying = q() < 0.45;
      const L = R * (0.3 + 0.45 * q()) * (0.5 + 0.5 * st.len) * 1.4, aspect = (rc[2] - rc[0]) / (rc[3] - rc[1]);
      const out = V(Math.cos(a + (q() - 0.5) * 0.8), 0, Math.sin(a + (q() - 0.5) * 0.8));
      const t0 = lying ? 0.8 : 0.55 + 0.35 * q(), x = Math.cos(a) * e * t0, z = Math.sin(a) * e * t0, y = lying ? h * 0.01 : hAt(x, z) * (0.3 + 0.5 * q());
      const rise = lying ? 0.05 : 0.25 + 0.6 * q(), upv = out.clone().multiplyScalar(Math.cos(rise) * L).add(V(0, Math.sin(rise) * L, 0));
      const lean = V(0, lying ? 0 : -L * (0.15 + 0.25 * q()), 0); // (sags at the tip)
      const dir = upv.clone().normalize(), side = dir.clone().cross(V(0, 1, 0)).normalize();
      side.applyAxisAngle(dir, (q() - 0.5) * (lying ? 0.4 : 1.6));
      const ru = (st.root[0] - rc[0]) / (rc[2] - rc[0]); // the stem's place across the card
      const W = L * aspect, foot = V(x, y, z).addScaledVector(side, (0.5 - ru) * W);
      strip(into, foot, upv, side, lean, W, rc, 0.8 + 0.2 * q(), tag, false, 3);
    };
    const per = 2 * Math.PI * R * 0.85, cw = Ht * 0.9 * J.edgeAspect, area = Math.PI * R * R * 0.75;
    const nRing = Math.round(per / (cw * 0.28)), nTop = Math.round(area / (cw * cw) * 2 * between(r, P.n) / 300), nStr = Math.round(per / (R * 0.12));
    for (let i = 0; i < nRing; i++) edge(r, (i + r() * 0.6) / nRing * 6.2832, 0.88 + 0.14 * r(), 1.1, small, out);
    for (let i = 0; i < nRing * 0.6; i++) edge(r, r() * 6.2832, 0.7 + 0.18 * r(), 0.85, small, out);
    for (let i = 0; i < nRing * 0.4; i++) edge(r, r() * 6.2832, 1 + 0.06 * r(), 0.7, small, out); // (low, leaning out over the sand: no clean line at the foot)
    for (let i = 0; i < nTop; i++) edge(r, r() * 6.2832, Math.sqrt(r()) * 0.72, 0.6, small, out);
    for (let i = 0; i < nStr; i++) strand(r, small, out);
    // grown on past g0: the top shaggier, more loose strands (its own stream)
    for (let j = 0, m = extras(nTop, 2 * nTop); j < m; j++) {
      const tg = fullBy(extraAt(j, nTop), 0.08, 1);
      if (re() < 0.75) edge(re, re() * 6.2832, Math.sqrt(re()) * 0.85, 0.6, tg, ex); else strand(re, tg, ex);
    }
    extra.push(tagAll(core, small.a, small.w, B));
  } else if (P.form === 'moss') {
    // a ragged dome (radius = half the card width, height h) over a dark core; fronds all over it, pointing outward
    // along the dome's normal plus a scatter, the ones round the rim drooping over the edge. Growth: the clump is smaller
    // below g0 (down to under half), denser above it
    const R = Wc / 2, lump = [r() * 6.28, r() * 6.28, 0.6 + r() * 0.3], area = Math.PI * R * R;
    const rim = (a: number) => R * (0.85 + 0.09 * Math.sin(3 * a + lump[0]) + 0.06 * Math.sin(5 * a + lump[1]));
    const domeY = (d: number, a: number) => h * Math.sqrt(Math.max(0, 1 - d * d)) * (lump[2] + (1 - lump[2]) * (0.5 + 0.5 * Math.sin(2 * a + lump[1])));
    const O = V(0, 0, 0), small: LeafTag = g0 < 0.02 ? SHOWN : { a: -0.82 * g0, w: 1.82 * g0 * 0.999 }, oTag = { ...small, on: { pc: -1, par: 0 } };
    const frond = (q: R, D: ReturnType<typeof draws>, tag: LeafTag, into: Sheets) => {
      const a = q() * 6.28, d = Math.sqrt(q()) * 0.98, e = rim(a), base = V(Math.cos(a) * d * e, domeY(d, a) * 0.9, Math.sin(a) * d * e);
      const nrm = V(Math.cos(a) * d / R, Math.max(0.05, Math.sqrt(1 - d * d)) / h, Math.sin(a) * d / R).normalize();
      const up = Math.acos(Math.min(1, nrm.y)) + (q() - 0.5) * 1.6, yaw = a + (q() - 0.5) * 2.4;
      leaf(into, f, P.stalk, base, yaw, h * between(q, f.len), Math.max(0, up), D.twist(), D.pick(), D.bright() * (0.75 + 0.25 * d), q, bend(0.2), tag);
    };
    // heads (lane PP: sphagnum capitula): a short star of fronds on a spot of the dome, the spots a sunflower spiral so the
    // dark core shows between them; each head its own colour. Only a species with `heads` (the spacing, times its height)
    const head = (q: R, D: ReturnType<typeof draws>, tag: LeafTag, into: Sheets, a: number, d: number) => {
      const e = rim(a), top = domeY(d, a) * 0.9, base = V(Math.cos(a) * d * e, top + h * 0.012, Math.sin(a) * d * e);
      const nrm = V(Math.cos(a) * d / R, Math.max(0.05, Math.sqrt(1 - d * d)) / h, Math.sin(a) * d / R).normalize(), up0 = Math.acos(Math.min(1, nrm.y));
      const m = 11 + Math.floor(q() * 4), yaw0 = q() * 6.28, cols = D.pick(), br = D.bright() * (0.75 + 0.2 * d) * (0.9 + 0.2 * q());
      for (let i = 0; i < m; i++) leaf(into, f, P.stalk, base, yaw0 + i * 6.2832 / m + (q() - 0.5) * 0.4, h * between(q, f.len) * 0.95, Math.max(0.1, up0 + 0.2 + 0.55 * q()), D.twist(), cols, br, q, bend(0.2), tag);
    };
    const nh = P.heads ? Math.max(8, Math.min(Math.floor(MAX_LEAFLETS / 8), Math.round(area / (P.heads * h) ** 2))) : 0;
    const n = nh ? nh : Math.round(Math.min(MAX_LEAFLETS, area / 1000 * between(r, P.n)));
    if (nh) for (let i = 0; i < nh; i++) head(r, { pick, twist, bright }, oTag, out, i * 2.39996 + (r() - 0.5) * 0.5, Math.sqrt((i + 0.5) / nh) * 0.97);
    else for (let i = 0; i < n; i++) frond(r, { pick, twist, bright }, oTag, out);
    // the clump's own fronds shrink toward the middle below g0 (anchored at the centre, not each frond's base)
    for (let v = 0; v < out.anc.length; v += 3) out.anc[v] = out.anc[v + 1] = out.anc[v + 2] = 0;
    for (let j = 0, m = Math.min(n, extras(n, 2 * n)); j < m; j++) {
      const a0 = extraAt(j, n), tg = { ...fullBy(a0, 0.08, 1), on: { pc: -1, par: 0 } };
      if (nh) head(re, X, tg, ex, re() * 6.28, Math.sqrt(re()) * 0.97); else frond(re, X, tg, ex);
    }
    // a whole ball, its lower half sunk: on the ground it is buried, but on a narrow rock it hugs the stone instead of
    // showing a flat underside (a mushroom cap) hanging over it
    const core = new THREE.SphereGeometry(1, 14, 12);
    const cp = core.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x), e = rim(a) * 0.92;
      cp.setXYZ(i, x * e, y >= 0 ? domeY(Math.min(1, d), a) * 0.85 : -Math.sqrt(Math.max(0, 1 - d * d)) * h * 0.5, z * e);
    }
    whiteUV(core); core.computeVertexNormals();
    const kc = new THREE.Color(P.stalk), ca = new Float32Array(cp.count * 3);
    for (let i = 0; i < ca.length; i += 3) { ca[i] = kc.r; ca[i + 1] = kc.g; ca[i + 2] = kc.b; }
    core.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    extra.push(tagAll(core, small.a, small.w, O));
  } else {
    // rosette: leaves from the crown(s), outer ones longer and spreading; rhizome: along a creeping root
    const n0 = Math.round(between(r, P.n)), c0 = Math.round(between(r, P.crowns ?? [1, 1])), rz = P.form === 'rhizome';
    // a clump with its own count keeps the species' leaves per crown
    const crowns = P.crowns && clump.stems ? Math.min(MAX_STEMS, Math.round(clump.stems)) : c0, n = Math.min(600, Math.round(n0 * crowns / c0));
    const half = (P.crowns && clump.spread ? clump.spread : Wc * P.spread) / 2, roots: THREE.Vector3[] = [];
    // straps (vallisneria, balansae, sagittaria) grow longer from the crown; broader leaves grow in whole
    const ext = !rz && P.leaf.wid < 0.1 && !P.leaf.pinnae; // (a fern's frond unrolls whole)
    if (rz) {
      const yaw = (r() - 0.5) * 0.6, dz = Math.sin(yaw) * half;
      // V01 (lane VP): the rhizome is a round stem sunk right into what it grows on, not a 4-sided bar lying on top of it (it read as a rectangular base, worst on wood and in midwater)
      const rr = Math.max(1.5, h * 0.02 * kStalk);
      for (let i = 0; i <= 4; i++) { const t = i / 4 * 2 - 1; roots.push(V(t * half * Math.cos(yaw), h * 0.012 + (r() - 0.5) * h * 0.01 - rr * 1.25, t * dz + (r() - 0.5) * half * 0.15)); }
      extra.push(tube(roots.map(q => V(q.x * 0.3, q.y, q.z * 0.3)), rr, P.stalk, 10, 8)); // (the leaves still fan along the full line; only a short stub of rhizome shows, it was a 40 mm plank on a 4 mm twig)
    }
    // crowns: along a short row (the species' own look), or spread evenly over the clump's circle when it has its own
    // spread (a sunflower spiral, nudged so it does not read as a pattern)
    const centres = P.crowns && clump.spread
      ? Array.from({ length: crowns }, (_, i) => inside(r, half, t => (t ? Math.sqrt(r()) : Math.sqrt((i + 0.5) / crowns) * (0.85 + r() * 0.3)), t => (t ? r() * 6.28 : i * 2.39996 + (r() - 0.5) * 0.8))) // (past the glass: anywhere inside)
      : Array.from({ length: crowns }, (_, i) => V(crowns > 1 ? (i / (crowns - 1) * 2 - 1) * half + (r() - 0.5) * half * 0.3 : 0, 0, (r() - 0.5) * half * 0.4));
    const onRhizome = (q: R) => { const u = q(), k = Math.min(3, Math.floor(u * 4)); return roots[k].clone().lerp(roots[k + 1], u * 4 - k); };
    /** A leaf's emersed twin (a sword's leaf held up out of the water on its long stiff stalk): same crown, heading and
     *  growth, its own piece. */
    const later: (() => void)[] = [];
    const twin = (base: THREE.Vector3, yaw: number, L: number, outer: number, tag: LeafTag, pc: number, ff: Leaf3D) => {
      twins.push([pieces.length, pc]);
      leaf(es, ff, P.stalk, base, yaw, L * (E!.k ?? 1), lerp(ff.rise[0], ff.rise[1], outer) * (0.85 + rq() * 0.3), Q.twist(), Q.pick(), Q.bright(), rq, STIFF, { ...tag, em: EMERSED });
    };
    // variety (lane VF-B): the crowns drawn in on one side (only ever inward), each its own height and lean
    const crownV = Vy && !rz ? (() => {
      const q = Vy.rv, th = q() * 6.28, a = 0.15 + 0.25 * q();
      if (crowns > 1) for (const c of centres) if (c.lengthSq() > 1e-6) c.multiplyScalar(1 - a * Math.max(0, Math.cos(Math.atan2(c.z, c.x) - th)));
      const cv = centres.map(c => {
        const out = c.lengthSq() > 1e-6 ? Math.atan2(c.z, c.x) : q() * 6.28, d = out + (q() - 0.5) * 1.2, lk = (0.1 + 0.25 * q()) * Math.min(1, P.sway * 2);
        return { hk: crowns > 1 ? 0.7 + 0.3 * q() : 1, lx: Math.cos(d) * lk, lz: Math.sin(d) * lk };
      });
      // the tallest crown keeps the plant's height (else the scale to its size would blow the whole plant up, wider too)
      const top = Math.max(...cv.map(v => v.hk));
      for (const v of cv) v.hk /= top;
      return cv;
    })() : null;
    // community level (VP2 unit 2): a lopsided habit, one side of the plant shorter and its leaves bunched into groups with
    // gaps between (never longer than before, so the plant keeps its size); its own random stream, scaled by stemVar
    const rl = Vy && plant3d.stemVar > 0 ? rng(seed * 5153 + 68) : null, lopTh = rl ? rl() * 6.28 : 0, lopA = rl ? Math.min(0.6, 0.2 * plant3d.stemVar * (0.4 + 0.6 * rl())) : 0, lopPh = rl ? rl() * 6.28 : 0, lopG = rl ? 0.22 * plant3d.stemVar * rl() : 0;
    const lopsided = (yaw: number) => (rl ? 1 - lopA * 0.5 * (1 + Math.cos(yaw - lopTh)) : 1);
    const bunched = (yaw: number) => (rl ? yaw + lopG * Math.sin(2 * yaw + lopPh) : yaw);
    /** A leaf's variety: its length times `k`, heading turned by `dy`, and its bend with its crown's lean added. */
    const leafV = (q: R, ci: number) => {
      const C = crownV?.[ci];
      return { k: (C?.hk ?? 1) * (1 + (q() - 0.5) * 0.24), dy: (q() - 0.5) * 0.3, lean: (b: Bend, s: number): Bend => (C ? { ...b, cx: b.cx * b.k + C.lx * s, cz: b.cz * b.k + C.lz * s, k: 1 } : b) };
    };
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1), outer = rz ? r() : 1 - t;
      let base: THREE.Vector3, yaw: number;
      if (rz) { base = onRhizome(r); yaw = r() * 6.28; }
      else { base = centres[i % crowns].clone().add(V((r() - 0.5) * h * 0.02, 0, (r() - 0.5) * h * 0.02)); yaw = i * 2.39996 + r() * 0.5; }
      let L = h * between(r, f.len) * (rz ? 1 : 0.75 + 0.25 * outer);
      const rise = lerp(f.rise[0], f.rise[1], outer) * (0.85 + r() * 0.3);
      // below g0 the leaves thin out (the outer, older ones last) and every one is smaller, all full by g0
      const a0 = own(i, n), tag = emTag({ ...fullBy(a0, Infinity, g0), ext }), pc = pieces.length;
      const lv = Vy ? leafV(Vy.rv, i % crowns) : null;
      if (lv) { yaw = bunched(yaw + lv.dy); L *= lv.k * lopsided(yaw); }
      const b0 = bend(L / h);
      leaf(out, f, P.stalk, base, yaw, L, rise, twist(), pick(), bright(), r, lv ? lv.lean(b0, L / h) : b0, tag);
      if (E) later.push(() => twin(base, yaw, L, outer, tag, pc, fe));
    }
    // more leaves above g0, longer the later they come; a clump also puts out new crowns on runners, further out. A
    // spreading clump (sagittaria, lane GR2) makes its lawn: new crowns at the end of runners along the ground from the
    // crowns it has, the patch reaching out to about 4x its width by growth 1, its leaves lengthening less
    const more = P.lawn && g0 < 0.97 ? Math.max(0, P.lawn - n) : clump.fill && P.crowns && g0 < 0.97 ? Math.max(0, Math.min(600, Math.round(n0 * Math.min(MAX_STEMS, clump.fill) / c0)) - n) : extras(n, 600 - n), newCrowns: { c: THREE.Vector3; a: number }[] = [], spreads = Gr.overflow === 'spread';
    if (more && P.crowns && g0 < 0.97) for (let k = 0, m = P.lawn ? Math.round(P.lawn / 30) - crowns : clump.fill ? Math.max(0, Math.min(MAX_STEMS, Math.round(clump.fill)) - crowns) : Math.round(crowns * (spreads ? Gr.more : Math.sqrt(Gr.more)) ** (1 - g0)) - crowns; k < m; k++) {
      const a0 = clump.fill ? steady(k, m) : g0 + (1 - g0) * (k + 0.5) / m * 0.85, ang = re() * 6.28;
      if (spreads && !clump.spread) {
        // the new crown somewhere out toward the lawn's edge by now, on a runner from the nearest crown it has
        const lim = half * (1 + (P.lawn ? 2.6 : 3.5) * (a0 - g0) / Math.max(0.05, 1 - g0)), d = lim * Math.sqrt(0.35 + 0.65 * re()), c = V(Math.cos(ang) * d, 0, Math.sin(ang) * d);
        const from = [...centres, ...newCrowns.map(q => q.c)].reduce((b, q) => (q.distanceToSquared(c) < b.distanceToSquared(c) ? q : b));
        newCrowns.push({ c, a: a0 });
        // the runner: a thin stalk along the ground, out from its crown as the new one comes
        const r0 = Math.max(0.35, h * 0.005), lift = h * 0.015;
        exTubes.push(tube([0, 0.33, 0.67, 1].map(s => from.clone().lerp(c, s).setY(r0 + lift * Math.sin(Math.PI * s))), r0, P.stalk, 8, 3,
          (s, cc) => ({ ...fullBy(Math.max(g0 + 1e-3, a0 - 0.05 + 0.04 * s), 0.01, 1), anc: cc, pc: -1, par: 0, apar: 0 })));
        continue;
      }
      if (clump.spread) { newCrowns.push({ c: inside(re, clump.reach ? half * (1 + (clump.reach / clump.spread - 1) * wu(a0)) : half, () => Math.sqrt(re()), t => (t ? re() * 6.28 : ang)), a: a0 }); continue; }
      const d = half * (1 + 0.8 * (a0 - g0) / Math.max(0.05, 1 - g0) * (0.6 + 0.4 * re()));
      newCrowns.push({ c: V(Math.cos(ang) * d, 0, Math.sin(ang) * d), a: a0 });
    }
    for (let j = 0; j < more; j++) {
      const a0 = clump.fill && P.crowns ? steady(j, more) : extraAt(j, n), k0 = longer(a0 + 0.1), k = P.lawn ? Math.min(1.1, Math.sqrt(k0)) : spreads ? Math.sqrt(k0) : k0, outer = re();
      // (a lawn, lane PP: the new blades go round the crowns in turn, so each new crown fills out instead of a few getting all)
      const here = [...centres, ...newCrowns.filter(c => c.a <= a0).map(c => c.c)], u = re(), ci = P.lawn ? j % here.length : Math.floor(u * here.length), c = here[ci];
      const base = rz ? onRhizome(re) : c.clone().add(V((re() - 0.5) * h * 0.02, 0, (re() - 0.5) * h * 0.02));
      let yaw = re() * 6.28, L = h * between(re, f.len) * (rz ? 1 : 0.75 + 0.25 * outer) * k;
      const rise = lerp(f.rise[0], f.rise[1], outer) * (0.85 + re() * 0.3), lv = Vy ? leafV(rvx, ci) : null;
      if (lv) { yaw = bunched(yaw + lv.dy); L *= lv.k * lopsided(yaw); }
      // a longer leaf gets more rows (smooth where it lies over) and its ripples keep their spacing
      // (and a broad leaf widens less than it lengthens: width with the square root of the length; a strap keeps its width;
      // a land rosette that keeps its proportions, lane T2, widens as much)
      const fk: Leaf3D = k > 1.05 ? { ...f, wid: Gr.prop ? f.wid : ext ? f.wid / k : f.wid / Math.sqrt(k), seg: [Math.round(f.seg[0] * Math.min(3, k)), f.seg[1]], wave: [f.wave[0] / Math.sqrt(k), f.wave[1] * k] } : f;
      const tag = emTag({ ...fullBy(a0, ext ? 0.15 : 0.1, 1), ext }), pc = pieces.length;
      const b0 = bend(Math.min(1.5, L / h));
      leaf(ex, fk, P.stalk, base, yaw, L, rise, X.twist(), X.pick(), X.bright(), re, lv ? lv.lean(b0, Math.min(1.5, L / h)) : b0, tag);
      if (E) later.push(() => twin(base, yaw, L, outer, tag, pc, k > 1.05 ? { ...fe, seg: [Math.round(fe.seg[0] * Math.min(3, k)), fe.seg[1]] } : fe));
    }
    // the emersed twins, after every leaf of the plant (so its pieces keep their numbers)
    for (const fn of later) fn();
  }
  // scale to the height asked for (the leaves' arch makes their reach less than their length), shade the leaves while
  // they are still one smooth sheet each, then merge with the stalks. Only the plant's own part sets the scale.
  const leaves = out.geometry(), parts = [leaves, ...extra];
  const vn = P.form === 'vine' || (P.form === 'tangle' && !!clump.host), top = Math.max(...parts.map(g => { g.computeBoundingBox(); return g.boundingBox!.max.y; })), k = vn ? 1 : h / Math.max(1, top); // (vines: built in mm)
  // a plant whose leaves reach out wider than its card is drawn narrower (at most by a quarter), so it fits where the card did
  const reach = Math.max(...parts.map(g => Math.max(-g.boundingBox!.min.x, g.boundingBox!.max.x, -g.boundingBox!.min.z, g.boundingBox!.max.z))) * k;
  const kx = clump.spread || vn ? 1 : Math.max(0.75, Math.min(1, Wc * 0.6 / Math.max(1, reach))); // a clump's own spread is kept
  const exLeaves = ex.pos.length ? ex.geometry() : null, emLeaves = es.pos.length ? es.geometry() : null;
  const sheets = [leaves, ...(exLeaves ? [exLeaves] : []), ...(emLeaves ? [emLeaves] : [])], all = [...parts, ...sheets.slice(1), ...exTubes];
  // (variety: the top up to 7 % either side of its size, so a planting keeps its size on average; never over a plant
  // capped under the lid, h < size)
  const ky = k * (vn || !Vy ? 1 : h < size - 0.5 ? Math.min(1, Vy.hy) : Vy.hy);
  for (const g of all) scalePart(g, k * kx, ky, k * kx);
  for (const p of pieces) for (let i = 0; i < p.length; i += 3) { p[i] *= k * kx; p[i + 1] *= ky; p[i + 2] *= k * kx; }
  for (const g of sheets) { shade(g, h, Wc / 2); cast(g); }
  // lily pads (lane GR2), built in mm after the scaling: each on a long stalk from the crown, leaning out (later ones
  // further), the pad flat across its top. bendPlant stretches or shortens the stalk to lay the pad on the water
  if (P.pads) {
    const D = P.pads, rp = rng(seed * 2473 + 59), ps = new Sheets(pieces), Dp = draws(rp, D.leaf), LS = 300;
    const n1 = Math.max(D.n[0] + 1, Math.round(D.n[1] * (0.8 + 0.4 * rp())));
    for (let j = 0; j < n1; j++) {
      // pad j shows from growth a: the first at `from`, then evenly more up to n1 by growth 1
      const a = Math.min(0.96, D.from + (1 - D.from) * Math.max(0, j + 1 - D.n[0]) / (n1 - D.n[0])), u = (a - D.from) / (1 - D.from);
      const ang = j * 2.39996 + (rp() - 0.5) * 0.8, d = D.out * (0.25 + 0.75 * u) * (0.6 + 0.4 * rp()), top = V(Math.cos(ang) * d, LS, Math.sin(ang) * d);
      const b = V((rp() - 0.5) * 6, 0, (rp() - 0.5) * 6), at = (s: number) => b.clone().lerp(top, s ** 1.4).setY(LS * s), pc = pieces.length, line: number[] = [];
      for (let i = 0; i <= SEG; i++) { const p = at(i / SEG); line.push(p.x, p.y, p.z); }
      pieces.push(line); padPieces.push(pc);
      all.push(tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 1.2, D.stalk, 24, 4, (s, c) => ({ ...fullBy(a + 0.05 * s, 0.01, 1), anc: c, pc, par: s * SEG, apar: s * SEG, em: PAD })));
      const L = between(rp, D.len) * (0.65 + 0.35 * u), yaw = rp() * 6.28, base = top.clone().add(D.leaf.disc ? V(0, 0.4, 0) : V(-Math.cos(yaw) * L / 2, 0.4, -Math.sin(yaw) * L / 2)); // (a disc pad sits round the stalk's top)
      leaf(ps, D.leaf, D.stalk, base, yaw, L, Math.PI / 2, 0, Dp.pick(), Dp.bright(), rp, STIFF, { ...fullBy(a + 0.05, 0.06, 1), on: { pc, par: SEG }, em: PAD, anc: top.clone() });
    }
    const pads = ps.geometry();
    shade(pads, 2, 1e9); cast(pads);
    all.push(pads);
  }
  return done(mergeGeometries(all)!);
}

/**
 * A carpet (from plantGeometry) set on the ground: each leaflet moves with its anchor as spot() moves it (in from the
 * glass, up or down with the ground); spot() = null leaves that leaflet out. Shares colours, normals and triangles.
 */
export function carpetOnGround(base: THREE.BufferGeometry, spot: Spot) {
  const { anchors, owner } = base.userData as { anchors: Float32Array; owner: Uint32Array }, n = anchors.length / 2, G = base.userData.grow as GrowData;
  const off = new Float32Array(n * 3), gone = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = anchors[i * 2], z = anchors[i * 2 + 1], p = spot(x, z, i);
    if (!p) gone[i] = 1; else { off[i * 3] = p.x - x; off[i * 3 + 1] = p.y; off[i * 3 + 2] = p.z - z; }
  }
  const src = base.attributes.position, pos = new Float32Array(src.count * 3), anc = new Float32Array(src.count * 3);
  for (let v = 0; v < src.count; v++) {
    const i = owner[v];
    if (gone[i]) continue; // a dropped leaflet collapses to the origin, under the ground
    pos[v * 3] = src.getX(v) + off[i * 3]; pos[v * 3 + 1] = src.getY(v) + off[i * 3 + 1]; pos[v * 3 + 2] = src.getZ(v) + off[i * 3 + 2];
    for (let q = 0; q < 3; q++) anc[v * 3 + q] = G.anc[v * 3 + q] + off[i * 3 + q];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  for (const k of ['color', 'normal', 'uv']) g.setAttribute(k, base.attributes[k]);
  g.setIndex(base.index);
  g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.keep = true; g.userData.grow = { ...G, anc };
  return g;
}

/**
 * A clump set on sloping ground (Nathan 2026-10-15: its crowns sat on one level plane): every leaf or stem moves up or
 * down with the ground under its own base (`off(x, z)`: the ground there less the ground under the plant's origin, in
 * the plant's own frame), fading out by the height F over the base where a plant lying over at the surface turns (so
 * the sheet on the water stays on the water). Bases are where each top piece starts (a side shoot rides its stem);
 * what belongs to no piece (runners, a core) moves with the ground under itself. Null = the ground is level under it
 * (within half a mm), so the plant as built stands; else its cache key and how to build it. Shares colours, normals
 * and triangles.
 */
export function clumpOnGround(src: THREE.BufferGeometry, off: (x: number, z: number) => number, F = Infinity): { key: string; build: () => THREE.BufferGeometry } | null {
  const G = src.userData.grow as GrowData | undefined;
  if (!G || G.pieces.length < 2) return null;
  const parent = new Map(G.links.map(([c, p]) => [c, p] as const));
  const top = (p: number) => { for (let k = 0; parent.has(p) && k < 8; k++) p = parent.get(p)!; return p; };
  // the ground under each base, looked up once per 2 mm cell (a crown's leaves start a few mm apart), to half a mm
  const cells = new Map<string, number>(), dyOf = new Float32Array(G.pieces.length);
  const at = (x: number, z: number) => { const c = `${Math.round(x / 2)},${Math.round(z / 2)}`; let v = cells.get(c); if (v == null) cells.set(c, v = Math.round(off(x, z) * 2) / 2); return v; };
  let any = false, h = 0;
  for (let p = 0; p < G.pieces.length; p++) {
    const b = G.pieces[top(p)]; dyOf[p] = b && b.length >= 3 ? at(b[0], b[2]) : 0;
    if (Math.abs(dyOf[p]) >= 0.5) any = true;
    h = (Math.imul(h, 31) + dyOf[p] * 2) | 0;
  }
  if (!any) return null;
  // the key: the ground offsets themselves (a drag that keeps the slope under it reuses the build)
  return { key: `g${G.pieces.length}:${h}`, build: () => {
    const wt = (y: number) => (Number.isFinite(F) && F > 0 ? Math.min(1, Math.max(0, 1 - y / F)) : 1);
    const P = src.attributes.position, pos = new Float32Array(P.count * 3), anc = new Float32Array(G.anc);
    for (let v = 0; v < P.count; v++) {
      const x = P.getX(v), y = P.getY(v), z = P.getZ(v), pc = G.pc[v];
      const dy = pc >= 0 ? dyOf[pc] : at(x, z);
      pos[v * 3] = x; pos[v * 3 + 1] = y + dy * wt(y); pos[v * 3 + 2] = z;
      anc[v * 3 + 1] += dy * wt(anc[v * 3 + 1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    for (const k of ['color', 'normal', 'uv']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]);
    g.setIndex(src.index);
    g.computeBoundingBox(); g.computeBoundingSphere();
    Object.assign(g.userData, src.userData, { keep: true, grow: { ...G, anc } });
    return g;
  } };
}

/**
 * The plant at growth g: every vertex at its place (shown), pulled toward its anchor (growing), or dropped (not there
 * yet). Positions only; colours and normals are shared with src, and so is src itself when everything is shown (a
 * plant at its own growth draws exactly as it was built). Cheap: it runs on every step of a slider drag.
 */
export function revealPlant(src: THREE.BufferGeometry, g: number) {
  const G = src.userData.grow as GrowData | undefined;
  if (!G) return src;
  const P = src.attributes.position.array as Float32Array, n = P.length / 3, gr = G.gr, anc = G.anc, s = new Float32Array(n);
  // (a plant with form tags only walks the vertices that can show at some growth: `live`, `idx`)
  const cut = G.cut, em = G.em, live = G.live, N = live ? live.length : n;
  let all = !live;
  for (let j = 0; j < N; j++) {
    const v = live ? live[j] : j;
    s[v] = (g - gr[v * 2]) / gr[v * 2 + 1];
    // an emersed twin shows from its cut, the leaf it replaces until then (lane GR2)
    if (cut && em![v] && em![v] < PAD && (em![v] === SUB) === (g >= cut[v])) s[v] = -1;
    if (s[v] < 1) all = false;
  }
  if (all) return src;
  const pos = new Float32Array(n * 3);
  for (let j = 0; j < N; j++) {
    const v = live ? live[j] : j, k = s[v], o = v * 3;
    if (k >= 1) { pos[o] = P[o]; pos[o + 1] = P[o + 1]; pos[o + 2] = P[o + 2]; }
    else if (k > 0) for (let q = 0; q < 3; q++) pos[o + q] = anc[o + q] + (P[o + q] - anc[o + q]) * k;
    else for (let q = 0; q < 3; q++) pos[o + q] = anc[o + q];
  }
  // only the triangles with something showing go to the GPU
  const I = G.idx ?? src.index!.array, keep = new Uint32Array(I.length);
  let m = 0;
  for (let t = 0; t < I.length; t += 3) if (s[I[t]] > 0 || s[I[t + 1]] > 0 || s[I[t + 2]] > 0) { keep[m++] = I[t]; keep[m++] = I[t + 1]; keep[m++] = I[t + 2]; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  for (const k of ['color', 'normal', 'uv']) if (src.attributes[k]) out.setAttribute(k, src.attributes[k]);
  out.setIndex(new THREE.BufferAttribute(keep.slice(0, m), 1));
  // bounds over the vertices that can show (as computeBoundingBox / Sphere would, without walking the dead ones)
  const box = new THREE.Box3(), c = new THREE.Vector3();
  for (let j = 0; j < N; j++) box.expandByPoint(c.fromArray(pos, (live ? live[j] : j) * 3));
  let r2 = 0;
  const mid = box.getCenter(new THREE.Vector3());
  for (let j = 0; j < N; j++) r2 = Math.max(r2, mid.distanceToSquared(c.fromArray(pos, (live ? live[j] : j) * 3)));
  out.boundingBox = box; out.boundingSphere = new THREE.Sphere(mid, Math.sqrt(r2)); out.userData.keep = true;
  return out;
}

// ---------- GPU reveal (lane GR4, 2026-10-15) ----------
// The same reveal as revealPlant, in the vertex shader: each vertex carries its anchor (`aAnc`) and its growth tags
// (`aGrow` = a, w, form, cut) and its mesh's growth (`aGrowth`: one value for the whole draw, an instanced attribute
// on the mesh's own light view of the plant, so every plant shares one material) places it, so a Growth or Time drag
// touches no geometry and makes no new material (a material per growth cost three.js 2..8 ms each). Hidden vertices wait at their anchors; a triangle with every corner hidden has at most two distinct anchors
// (a leaf's base, or two points on its midrib or stem), so it draws nothing, as revealPlant drops it (test/gpureveal).
// What runs on the CPU (picking, the selection box, the USDZ export) gets revealPlant's geometry from the view's `cpu()`.

// ---------- Sway in the flow (2026-11-12) ----------
// Plants move with the current, in the vertex shader after the reveal: the whole plant leans back and forth along the
// flow and a little across it (more toward the top: (y / height)^2, the top lagging the base), and each leaf flutters
// about its anchor (more toward its tip). Per mesh `aSway` = (flexibility: the plant's PLANT3D sway, the water depth over
// its base: nothing above the surface moves, 0 = no water; its height). `uSway` = (time s, strength: 0 = the still pose,
// which is what picking, the selection box and exports see). The motion averages to zero about the still pose. Vertices
// that share a place and an anchor move alike, so a hidden triangle (corners at its anchors) stays collapsed.
/** The shared sway uniform (every plant material): x time in seconds, y strength (0 = still). The viewer sets it per frame. */
export const SWAY = { uSway: { value: new THREE.Vector2(0, 0) }, uJetN: { value: 0 }, uJetP: { value: Array.from({ length: MAX_JETS }, () => new THREE.Vector4()) }, uJetD: { value: Array.from({ length: MAX_JETS }, () => new THREE.Vector4()) } };
/** The current from the filter outlets (scene/flow.ts) for the plants of the tank drawn next: set before each viewport's render. */
let lastJets: readonly FlowJet[] | undefined = [];
export function setFlowJets(jets: readonly FlowJet[] | undefined) {
  if (jets === lastJets) return; lastJets = jets;
  const js = strongest(jets ?? []), P = SWAY.uJetP.value, D = SWAY.uJetD.value;
  SWAY.uJetN.value = js.length;
  js.forEach((j, i) => { P[i].set(j.x, j.y, j.z, j.r0); D[i].set(j.dx, j.dy, j.dz, j.u0); });
}
/** scene/flow.ts flowAt on the GPU (keep the two the same). */
export const FLOW_GLSL = `vec3 aqFlowAt(vec3 p) {
  vec3 v = vec3(0.0);
  for (int i = 0; i < ${MAX_JETS}; i++) {
    if (i >= uJetN) break;
    vec4 jp = uJetP[i], jd = uJetD[i];
    vec3 r = p - jp.xyz; float a = dot(r, jd.xyz);
    if (a < -2.0 * jp.w) continue;
    float ap = max(a, 0.0), l2 = max(0.0, dot(r, r) - a * a), w = jp.w + ${JET_SPREAD.toFixed(3)} * ap;
    float u = jd.w * min(1.0, 1.6 * jp.w / w) * exp(-l2 / (w * w)) * exp(-ap / ${JET_REACH.toFixed(1)}) * (a < 0.0 ? exp(a / jp.w) : 1.0);
    v += u * jd.xyz;
  }
  return v;
}`;
// The current (Nathan 2026-11-26): with outlets in the tank, each leaf reads the water's velocity at its anchor. The sway runs
// along that current (else the old fixed direction), leans downstream (the top more), and grows and quickens with its speed:
// a plant in a filter's jet streams and flutters, one in a far corner barely stirs. No outlets: the sway as before.
const SWAY_VERT = `if (uSway.y > 0.0 && aSway.x > 0.0 && aSway.y > 0.0) {
  float swH = max(aSway.z, 20.0), swK = min(max(transformed.y, 0.0) / swH, 1.2);
  float swA = aSway.x * uSway.y * (1.0 - smoothstep(aSway.y - 12.0, aSway.y, transformed.y));
  vec3 swF = vec3(0.96, 0.0, 0.28), swS = vec3(-0.28, 0.0, 0.96);
  float swV = 0.0, swM = 1.0;
  if (uJetN > 0) {
    vec3 swU = aqFlowAt((modelMatrix * vec4(aAnc, 1.0)).xyz);
    swV = clamp(length(swU) / 35.0, 0.0, 1.5); // 0 still .. 1 a strong current for a leaf (35 mm/s, ~1.4 in/s)
    vec2 swUh = swU.xz; float swUl = length(swUh);
    if (swUl > 1.0) { swF = mix(swF, vec3(swUh.x / swUl, 0.0, swUh.y / swUl), clamp(swUl / 25.0, 0.0, 1.0)); swF = normalize(swF); swS = vec3(-swF.z, 0.0, swF.x); }
    swM = 0.4 + 1.5 * swV;
  }
  float swT = uSway.x * (1.0 + 0.9 * swV), swP = dot(modelMatrix[3].xz, vec2(0.011, 0.017));
  float swL = 0.65 * sin(swT * 0.85 + swP - swK * 1.2) + 0.35 * sin(swT * 1.9 + 1.7 * swP - swK * 2.0);
  float swC = sin(swT * 1.25 + 2.3 * swP - swK);
  vec3 swW = (swF * (swL * swM + 1.6 * swV * swV) + swS * (0.35 * swC * swM)) * (0.055 * swH * swK * swK);
  float swD = min(length(transformed - aAnc), 60.0), swQ = dot(aAnc, vec3(0.13, 0.071, 0.097));
  swW += (swF * (sin(swT * 2.7 + swQ - swD * 0.06) * swM + 0.8 * swV) + vec3(0.0, 0.6, 0.0) * sin(swT * 2.1 + swQ * 1.3) * swM) * (0.06 * swD);
  vec3 swX = modelMatrix[0].xyz;
  transformed += transpose(mat3(modelMatrix)) * (swW * swA) / max(dot(swX, swX), 1e-6);
}`;

/** Vertex shader: after begin_vertex (and after the lighting's vAqP, which needs the grown position). */
export const GROW_DECL = `attribute vec3 aAnc; attribute vec4 aGrow; attribute float aGrowth; attribute vec3 aSway; uniform vec2 uSway; uniform int uJetN; uniform vec4 uJetP[${MAX_JETS}]; uniform vec4 uJetD[${MAX_JETS}];
${FLOW_GLSL}`;
export const GROW_VERT = `{
  float aqS = aGrow.y > 0.0 ? (aGrowth - aGrow.x) / aGrow.y : (aGrowth >= aGrow.x ? 1.0 : -1.0);
  if (aGrow.z > 0.5 && aGrow.z < 2.5 && ((aGrow.z < 1.5) == (aGrowth >= aGrow.w))) aqS = -1.0;
  if (aqS < 1.0) transformed = aAnc + (transformed - aAnc) * max(aqS, 0.0);
}
${SWAY_VERT}`;
/** Patch a plant material's shader to reveal at each mesh's growth (call after the lighting patch, which also edits
 *  begin_vertex). A geometry without the tags (no growth data) draws as it is: missing attributes read as 0. */
export function growShader(sh: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(sh.uniforms, SWAY);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GROW_DECL)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + GROW_VERT);
  leafAlgaeShader(sh); // algae on the leaves (lane LA): the Condition slider, a uniform
}
/** No cut (never switches) in the attribute: far past any growth. */
const NO_CUT = 1e6;
/** The growth tags as GPU attributes on src (once per built / bent / grounded plant) and the triangles that can show. */
function gpuParts(src: THREE.BufferGeometry, G: GrowData) {
  let p = src.userData.gpu as { anc: THREE.BufferAttribute; grow: THREE.BufferAttribute; index: THREE.BufferAttribute } | undefined;
  if (p) return p;
  const n = G.anc.length / 3, t = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    t[v * 4] = G.gr[v * 2]; t[v * 4 + 1] = G.gr[v * 2 + 1]; t[v * 4 + 2] = G.em?.[v] ?? 0;
    const c = G.cut?.[v] ?? Infinity;
    t[v * 4 + 3] = c === Infinity ? NO_CUT : c === -Infinity ? -NO_CUT : c;
  }
  p = { anc: new THREE.BufferAttribute(G.anc, 3), grow: new THREE.BufferAttribute(t, 4), index: G.idx ? new THREE.BufferAttribute(G.idx, 1) : src.index! };
  src.userData.gpu = p;
  return p;
}
const SHARED = ['position', 'color', 'uv', 'normal', 'aAnc', 'aGrow'] as const;
/**
 * The plant at growth g for the GPU: a light geometry sharing src's buffers (nothing is copied or uploaded again) plus
 * its growth (`aGrowth`, one value), drawn with the plant material; one per mesh, disposed with it (its dispose frees only its own vertex array
 * state, never src's buffers). Its bounding box is what shows at g (revealPlant's, worked out only when something asks:
 * the selection box, picking); its sphere is src's (culling). `userData.cpu()` = revealPlant(src, g), from `reveal` when
 * given (a cache). src itself when it has no growth tags.
 */
export function grownView(src: THREE.BufferGeometry, g: number, reveal = () => revealPlant(src, g)) {
  const G = src.userData.grow as GrowData | undefined;
  if (!G) return src;
  const p = gpuParts(src, G), out = new THREE.BufferGeometry();
  for (const k of ['position', 'color', 'uv', 'normal'] as const) if (src.attributes[k]) out.setAttribute(k, src.attributes[k]);
  out.setAttribute('aAnc', p.anc); out.setAttribute('aGrow', p.grow); out.setIndex(p.index);
  out.setAttribute('aGrowth', new THREE.InstancedBufferAttribute(Float32Array.of(g), 1));
  if (!src.boundingSphere) src.computeBoundingSphere();
  // algae on the leaves (lane LA): how much the plant takes, and its height at full growth (its lower leaves first)
  out.setAttribute('aAlg', new THREE.InstancedBufferAttribute(Float32Array.of(G.alg ?? 0.5, src.boundingSphere!.center.y + src.boundingSphere!.radius), 2));
  out.boundingSphere = src.boundingSphere;
  let cpu: THREE.BufferGeometry | undefined, box: THREE.Box3 | null = null;
  const shown = () => (cpu ??= reveal());
  Object.defineProperty(out, 'boundingBox', {
    get: () => box ??= (shown().boundingBox ?? (shown().computeBoundingBox(), shown().boundingBox)),
    set: (b: THREE.Box3 | null) => { box = b; }, configurable: true,
  });
  out.userData.growth = g; out.userData.cpu = shown;
  out.dispose = function (this: THREE.BufferGeometry) {
    for (const k of SHARED) this.deleteAttribute(k);
    this.setIndex(null);
    THREE.BufferGeometry.prototype.dispose.call(this);
  };
  return out;
}
/** Dispose a built / bent / grounded plant with its GPU growth tags (dispose alone would leave their buffers behind). */
export function dropPlant(g: THREE.BufferGeometry) {
  const p = g.userData.gpu as { anc: THREE.BufferAttribute; grow: THREE.BufferAttribute; index: THREE.BufferAttribute } | undefined;
  if (p) { g.setAttribute('aAnc', p.anc); g.setAttribute('aGrow', p.grow); if (p.index !== g.index) g.setAttribute('aIdx', p.index); }
  g.dispose();
}
/** Raycast a plant mesh against what shows (its view's revealPlant geometry), not the full-growth buffers it draws. */
export function plantRaycast(this: THREE.Mesh, rc: THREE.Raycaster, hits: THREE.Intersection[]) {
  const v = this.geometry, cpu = (v.userData.cpu as (() => THREE.BufferGeometry) | undefined)?.();
  if (!cpu) return THREE.Mesh.prototype.raycast.call(this, rc, hits);
  this.geometry = cpu;
  try { THREE.Mesh.prototype.raycast.call(this, rc, hits); } finally { this.geometry = v; }
}
/** What the CPU sees of a mesh: a plant view's revealed geometry, else the mesh's own (the USDZ export). */
export const cpuGeometry = (m: THREE.Mesh) => (m.geometry.userData.cpu as (() => THREE.BufferGeometry) | undefined)?.() ?? m.geometry;
/**
 * GPU reveal, on the CPU (tests): the positions GROW_VERT gives every vertex at growth g (float32, as the GPU) and the
 * triangles drawn (the view's index).
 */
export function shaderReveal(src: THREE.BufferGeometry, g: number) {
  const G = src.userData.grow as GrowData, p = gpuParts(src, G), P = src.attributes.position.array as Float32Array, A = p.anc.array as Float32Array, T = p.grow.array as Float32Array;
  const f = Math.fround, u = f(g), pos = new Float32Array(P.length);
  for (let v = 0; v < P.length / 3; v++) {
    const a = T[v * 4], w = T[v * 4 + 1], e = T[v * 4 + 2], c = T[v * 4 + 3];
    let s = w > 0 ? f(f(u - a) / w) : u >= a ? 1 : -1;
    if (e > 0.5 && e < 2.5 && ((e < 1.5) === (u >= c))) s = -1;
    for (let q = 0; q < 3; q++) { const o = v * 3 + q; pos[o] = s < 1 ? f(A[o] + f(f(P[o] - A[o]) * Math.max(s, 0))) : P[o]; }
  }
  return { pos, index: p.index.array as ArrayLike<number> };
}

/** Room above the water an emerging plant needs to climb out (mm); with less it lies over at the surface. */
export const MIN_ROOM = 50;
/** Share of a sword's leaves reaching out of the water that turn emersed (the rest lie on the surface). */
const EMERSED_SHARE = 0.75;
/** How far a leaf or stem flops from its plant's spine heading: the bell curve's sd, rad (about 30°). */
const SPREAD = 0.5;
/** A piece's centreline before (a) and after (b) lying over, and per point the turn between them. */
interface Bent { a: Float32Array; b: Float32Array; q: THREE.Quaternion[] }
/** How a piece moves: with its parent (a side shoot's base), then by its own lying over, then along the glass. */
interface Rec { pre?: { B: Rec; t: number }; own?: Bent; wall?: Bent }
/** A leaf nearing a pane curves along it on an arc of about this radius (mm), and stays this far off the glass. */
const GLASS_ARC = 45, GLASS_GAP = 3;
/** Per point of a centreline: the turn taking its old direction (a) to its new one (b). */
function turnsOf(a: Float32Array, b: Float32Array) {
  const m = a.length / 3;
  const tan = (l: Float32Array, i: number) => {
    const i0 = Math.max(0, i - 1), i1 = Math.min(m - 1, i + 1);
    return V(l[i1 * 3] - l[i0 * 3], l[i1 * 3 + 1] - l[i0 * 3 + 1], l[i1 * 3 + 2] - l[i0 * 3 + 2]).normalize();
  };
  return Array.from({ length: m }, (_, i) => new THREE.Quaternion().setFromUnitVectors(tan(a, i), tan(b, i)));
}
const c0 = new THREE.Vector3(), c1 = new THREE.Vector3(), v3 = new THREE.Vector3(), qq = new THREE.Quaternion();
/** Move the point at arr[o] as the centreline moves at its place t (index into the centreline). */
function moveOn(arr: Float32Array, o: number, B: Bent, t: number) {
  const m = B.a.length / 3, i = Math.max(0, Math.min(m - 2, Math.floor(t))), f = Math.max(0, Math.min(1, t - i));
  c0.set(lerp(B.a[i * 3], B.a[i * 3 + 3], f), lerp(B.a[i * 3 + 1], B.a[i * 3 + 4], f), lerp(B.a[i * 3 + 2], B.a[i * 3 + 5], f));
  c1.set(lerp(B.b[i * 3], B.b[i * 3 + 3], f), lerp(B.b[i * 3 + 1], B.b[i * 3 + 4], f), lerp(B.b[i * 3 + 2], B.b[i * 3 + 5], f));
  qq.slerpQuaternions(B.q[i], B.q[i + 1], f);
  v3.set(arr[o], arr[o + 1], arr[o + 2]).sub(c0).applyQuaternion(qq).add(c1);
  arr[o] = v3.x; arr[o + 1] = v3.y; arr[o + 2] = v3.z;
}
function moveBy(arr: Float32Array, o: number, R: Rec, t: number) {
  if (R.pre) moveBy(arr, o, R.pre.B, R.pre.t);
  if (R.own) moveOn(arr, o, R.own, t);
  if (R.wall) moveOn(arr, o, R.wall, t);
}

/**
 * The plant with everything longer than the water above it lying over along the surface (`F` = the surface's height over
 * the plant's base, mm): each leaf or stem rises as built until it nears F, turns over and runs along just under it, in
 * the current's direction with its own wobble (vallisneria and balansae make sheets, stem tips droop along the top).
 * Leaves riding on a stem go with it. Rebuilds positions and normals (once per water level / place, not per growth
 * step); src itself when nothing reaches the surface.
 *
 * Lane GR2: `o.ceil` = the lid or the light over the base (mm). An 'emerge' plant with at least MIN_ROOM above the water
 * climbs on past it instead, straightening up once out of the water, and lies over only under the ceiling; above the
 * water each leaf shows its emersed twin. `o.water` = there is water: a lily's pads lie on it (hidden without).
 *
 * `o.walls` = the panes near the plant, in its own frame: per pane its outward normal (x, z) and its distance from the
 * base (mm), flat. A leaf or stem nearing one curves along it instead of being cut off at the glass (Nathan
 * 2026-10-15), keeping its height and how far it reaches sideways; F may then be Infinity (nothing reaches the water).
 */
export function bendPlant(src: THREE.BufferGeometry, F: number, o: { ceil?: number; water?: boolean; walls?: number[] } = {}) {
  const G = src.userData.grow as GrowData | undefined;
  const walls = o.walls ?? [], W = walls.length / 3;
  if (!G || (!Number.isFinite(F) && !W)) return src;
  const parent = new Map(G.links.map(([c, p, t]) => [c, [p, t]] as const)), rec: (Rec | null)[] = [];
  // emerging: a piece that climbs out (a stem, an emersed twin) lies over under the ceiling (Sc); the water line (F) is
  // where it turns emersed. A sword's submersed leaves still lie over at the water line
  const climbs = !!G.emerge && o.ceil != null && o.ceil - F >= MIN_ROOM, Sc = climbs ? o.ceil! - 4 : F, padSet = new Set(G.pads ?? []);
  const twinned = new Map<number, number>(), twins = new Set<number>();
  for (const [t, l] of G.twin ?? []) { twinned.set(t, l); twinned.set(l, l); twins.add(t); }
  /** Does piece p climb out (else it lies over at the water line)? */
  const up = (p: number) => climbs && (!twinned.has(p) || twins.has(p));
  const spine = Math.atan2(G.cz, G.cx);
  /** Bends a centreline: climbing out to the ceiling (emerge) or lying over at the water line. */
  const bender = (emerge: boolean) => {
  const S = emerge ? Sc : F;
  // the sweep: a leaf or stem nearing the surface curves over on an arc of radius R (about half the water depth,
  // as overgrown vallisneria and stems do: they lean more and more over the top of the water column, then lie along it),
  // never steeper than that arc allows for the room left above it (emerging: the arc fits in the room above the water)
  const R = emerge ? Math.max(30, Math.min(250, F * 0.5, (S - F) * 0.8)) : Math.max(50, Math.min(250, F * 0.5));
  /** The steepest a centreline may climb with `room` mm left under the surface (sine of its elevation). */
  const climb = (room: number) => room >= R ? 1 : room <= 0 ? Math.max(-0.2, room / R * 2) : Math.sqrt(1 - (1 - room / R) ** 2);
  return (line: Float32Array, p: number): Bent | null => {
    const m = line.length / 3;
    let top = -Infinity;
    for (let i = 1; i < line.length; i += 3) top = Math.max(top, line[i]);
    if ((top < S - R && !(emerge && top > F)) || m < 2) return null;
    const reach = top >= S;
    // where this one flops: the plant's spine (its current's heading: they all tend the same way) plus its own
    // deviation, drawn from a bell curve round the spine (sd SPREAD; its own stream per piece)
    const qr = rng(p * 7919 + 101 + Math.round(G.cz * 1e5)), gauss = Math.sqrt(-2 * Math.log(1 - qr() * 0.999)) * Math.cos(6.2832 * qr());
    const target = spine + SPREAD * gauss, tx = Math.cos(target), tz = Math.sin(target), ph = p * 2.39996;
    const out = new Float32Array(line.length);
    out[0] = line[0]; out[1] = line[1]; out[2] = line[2];
    // out of the water a piece holds itself up as a cantilever (lane GR2, Nathan 2026-10-15: "more flop"): each point
    // carries the weight of everything beyond it, so it bends by (free length beyond)^2 / stiffness. `Lc` = its stiffness
    // as a length (a piece Lc long droops its tip by about 1 rad): the species' value, a thicker stem stiffer, each piece
    // its own draw, and a leaf that starts steeper (an inner sword leaf) stiffer. What sags back to the water lies on it
    const seg = new Float32Array(m), rest = new Float32Array(m);
    for (let i = 0; i < m - 1; i++) seg[i] = Math.hypot(line[i * 3 + 3] - line[i * 3], line[i * 3 + 4] - line[i * 3 + 1], line[i * 3 + 5] - line[i * 3 + 2]);
    for (let i = m - 2, acc = 0; i >= 0; i--) { rest[i] = acc + seg[i] / 2; acc += seg[i]; }
    const qs = rng(p * 131 + 7 + Math.round(G.cx * 1e4)), steep = seg[0] > 1e-6 ? Math.max(0, (line[4] - line[1]) / seg[0]) : 1;
    const Lc = (G.stiff ?? 220) * (0.5 + 0.6 * qs()) * (0.8 + 0.35 * steep), Lc3 = Lc * Lc * Lc, Rl = G.land ?? 50;
    let turning = false, th = 0, along = 0, droop = 0, lying = false;
    for (let i = 0; i < m - 1; i++) {
      const o = i * 3, dx = line[o + 3] - line[o], dy = line[o + 4] - line[o + 1], dz = line[o + 5] - line[o + 2], L = Math.hypot(dx, dy, dz);
      if (L < 1e-6) { out[o + 3] = out[o]; out[o + 4] = out[o + 1]; out[o + 5] = out[o + 2]; continue; }
      let ux = dx / L, uy = dy / L, uz = dz / L;
      const y = out[o + 1];
      // below the arc it already starts to lean its way (the curve of the spine), more the higher it gets
      // (only one that reaches the surface; from no lower than 40 % of the depth)
      // (emerging: out of the water its own weight bends it further, the cantilever droop; never straighter than it
      // grew under water: Nathan 2026-10-15)
      if (emerge && !turning && y > F - 1) {
        if (lying) {
          // on the water: it wanders a little, and its last stretch turns back up into the air
          th += 0.1 * Math.sin(along / 70 + ph) * L / 70; along += L;
          const up = 0.55 * Math.max(0, 1 - rest[i] / (0.3 * Lc)), hz = Math.sqrt(1 - up * up);
          ux = Math.cos(th) * hz; uy = up; uz = Math.sin(th) * hz;
        }
        else {
          const h0 = Math.hypot(ux, uz), hd = h0 > 0.08 ? Math.atan2(uz, ux) : target;
          // (the lever stops where it would rest on the water again: what lies there is carried by the water)
          const lever = Math.min(rest[i], 0.8 * Lc);
          droop += 3 * lever * lever / Lc3 * L;
          let el = Math.max(-1.45, Math.atan2(uy, h0) - droop);
          // coming down to the water it levels out on a curve (radius Rl, the species' own: soft for a sword leaf,
          // tighter for a stem) instead of landing on a kink
          const above = y - F - 1;
          if (droop > 0.05 && el < 0 && above < Rl) el = Math.max(el, -Math.asin(Math.sqrt(Math.max(0, 1 - (1 - Math.max(0, above) / Rl) ** 2))));
          ux = Math.cos(hd) * Math.cos(el); uy = Math.sin(el); uz = Math.sin(hd) * Math.cos(el);
          // sagged back down to the water: from here it lies on it
          if ((y + uy * L < F + 1 || (above < 0.5 && uy <= 0.01)) && droop > 0.05) { lying = true; th = Math.atan2(uz, ux); uy = (F + 1 - y) / L; const k = Math.hypot(ux, uz) || 1, hz = Math.sqrt(Math.max(0, 1 - uy * uy)); ux *= hz / k; uz *= hz / k; }
        }
      }
      const from = emerge ? Math.max(F, S - 1.6 * R) : Math.max(0.4 * F, F - 2 * R), lean = reach ? 0.4 * Math.max(0, Math.min(1, (y - from) / Math.max(1, S - R - from))) : 0;
      if (!turning && lean > 0) { ux += tx * lean; uz += tz * lean; const k = Math.hypot(ux, uy, uz); ux /= k; uy /= k; uz /= k; }
      // the climb allowed at the middle of this step (estimated, then once more from the estimate)
      let lim = climb(S - y - Math.max(0, uy) * L / 2);
      lim = climb(S - y - Math.max(-0.2, Math.min(uy, lim)) * L / 2);
      if (!turning && uy > lim) {
        // starting over: on the way it was heading (straight up: its own way)
        turning = true;
        th = Math.hypot(ux, uz) > 0.1 ? Math.atan2(uz, ux) : target;
      }
      if (turning) {
        // over and along the surface: steering round to its own heading through the arc, a slow wobble of its own
        th += Math.atan2(Math.sin(target - th), Math.cos(target - th)) * Math.min(1, L / (0.8 * R)) + 0.08 * Math.sin(along / 90 + ph) * L / 90;
        along += L;
        const vy = Math.max(-0.2, Math.min(uy, lim)), hz = Math.sqrt(1 - vy * vy);
        ux = Math.cos(th) * hz; uy = vy; uz = Math.sin(th) * hz;
      }
      out[o + 3] = out[o] + ux * L; out[o + 4] = out[o + 1] + uy * L; out[o + 5] = out[o + 2] + uz * L;
    }
    // per point: the turn taking the old direction to the new one (vertices keep their place round the centreline)
    return { a: line, b: out, q: turnsOf(line, out) };
  };
  };
  const bendUp = bender(true), bendOver = bender(false);
  /** A lily pad's stalk: stretched or shortened so its top (and the pad on it) lies on the water. */
  const padLine = (line: Float32Array, p: number): Bent => {
    const m = line.length / 3, k = (F + 3.4 + (p % 5) * 0.12) / Math.max(1, line[line.length - 2]), out = Float32Array.from(line);
    for (let i = 1; i < out.length; i += 3) out[i] *= k;
    return { a: line, b: out, q: Array.from({ length: m }, () => new THREE.Quaternion()) };
  };
  /** The steepest a centreline may head into a pane with `room` mm left before it (cosine share of its sideways run). */
  const toward = (room: number) => room >= GLASS_ARC ? 1 : room <= 0 ? Math.max(-0.3, room / GLASS_ARC * 2) : Math.sqrt(1 - (1 - room / GLASS_ARC) ** 2);
  /** Along the glass: each step keeps its rise and its sideways length, but heads into a pane no more than the arc
   *  allows for the room left, the rest turned along the pane (straight at it: either way, its own draw). */
  const hug = (line: Float32Array, p: number): Bent | null => {
    const m = line.length / 3;
    let near = false;
    for (let i = 0; i < m && !near; i++) for (let w = 0; w < W; w++) if (line[i * 3] * walls[w * 3] + line[i * 3 + 2] * walls[w * 3 + 1] > walls[w * 3 + 2] - GLASS_GAP - GLASS_ARC) { near = true; break; }
    if (!near || m < 2) return null;
    const side = ((p * 2654435761) >>> 0) & 1 ? 1 : -1, out = new Float32Array(line.length);
    out[0] = line[0]; out[1] = line[1]; out[2] = line[2];
    for (let i = 0; i < m - 1; i++) {
      const j = i * 3;
      let dx = line[j + 3] - line[j], dz = line[j + 5] - line[j + 2];
      const h = Math.hypot(dx, dz);
      if (h > 1e-6) for (let w = 0; w < W; w++) {
        const nx = walls[w * 3], nz = walls[w * 3 + 1], into = (dx * nx + dz * nz) / h;
        const lim = toward(walls[w * 3 + 2] - GLASS_GAP - (out[j] * nx + out[j + 2] * nz) - Math.max(0, into) * h / 2);
        if (into <= lim) continue;
        let tx = dx / h - into * nx, tz = dz / h - into * nz;
        const t = Math.hypot(tx, tz);
        if (t < 0.05) { tx = -nz * side; tz = nx * side; } else { tx /= t; tz /= t; }
        const k = Math.sqrt(Math.max(0, 1 - lim * lim));
        dx = (tx * k + nx * lim) * h; dz = (tz * k + nz * lim) * h;
      }
      out[j + 3] = out[j] + dx; out[j + 4] = line[j + 4] - line[j + 1] + out[j + 1]; out[j + 5] = out[j + 2] + dz;
    }
    return { a: line, b: out, q: turnsOf(line, out) };
  };
  G.pieces.forEach((line0, p) => {
    if (padSet.has(p)) { rec[p] = o.water ? { own: padLine(line0, p) } : null; return; }
    // a piece on another one (a side shoot) first goes where its parent took its base, then lies over itself
    const pp = parent.get(p), pre = pp && rec[pp[0]] ? { B: rec[pp[0]]!, t: pp[1] } : undefined;
    let line = line0;
    if (pre) { line = Float32Array.from(line0); for (let o = 0; o < line.length; o += 3) moveBy(line, o, pre.B, pre.t); }
    const own = Number.isFinite(F) ? (up(p) ? bendUp : bendOver)(line, p) : null, wall = W ? hug(own?.b ?? line, p) : null;
    rec[p] = own || pre || wall ? { pre, own: own ?? undefined, wall: wall ?? undefined } : null;
  });
  if (rec.every(b => !b)) return src;
  const P = src.attributes.position.array as Float32Array, n = P.length / 3, pos = Float32Array.from(P), anc = Float32Array.from(G.anc);
  for (let v = 0; v < n; v++) {
    const p = G.pc[v], B = p >= 0 ? rec[p] : null;
    if (!B) continue;
    moveBy(pos, v * 3, B, G.par[v]); moveBy(anc, v * 3, B, G.apar[v]);
    // whatever still sticks up past the surface (the leaves on a stem lying along it) is pressed flat against it
    const S = up(p) ? Sc : F;
    if (!padSet.has(p)) for (const arr of [pos, anc]) if (arr[v * 3 + 1] > S) arr[v * 3 + 1] = S + (arr[v * 3 + 1] - S) * 0.12;
    // and whatever of a blade still reaches past a pane (its edge, turned toward the glass) is pressed in against it
    for (let w = 0; w < W; w++) for (const arr of [pos, anc]) {
      const nx = walls[w * 3], nz = walls[w * 3 + 1], s = arr[v * 3] * nx + arr[v * 3 + 2] * nz - (walls[w * 3 + 2] - 1);
      if (s > 0) { arr[v * 3] -= nx * s; arr[v * 3 + 2] -= nz * s; }
    }
  }
  // which form each leaf shows (lane GR2): `cut` = the growth from which a leaf shows its emersed twin, before it the
  // submersed one (revealPlant). A leaf on a stem: emersed once its base on the bent stem is out of the water (from the
  // start, or never). A sword's leaf: once grown long enough to reach out of the water, for about half its leaves (the
  // rest lie on the surface as before; a sword out of the water still keeps submersed leaves). Pads: with water only
  let gr = G.gr, cut: Float32Array | undefined;
  if (G.em && G.gr0) {
    gr = Float32Array.from(G.gr0); cut = new Float32Array(n).fill(Infinity);
    const aw = new Map<number, number>(), at = new Map<number, number>();
    for (let v = 0; v < n; v++) if (G.em[v] === SUB && twinned.has(G.pc[v]) && !aw.has(G.pc[v])) aw.set(G.pc[v], v);
    /** The growth at which rosette leaf l (scaling up from its base as it grows) first reaches past the water. */
    const cutOf = (l: number) => {
      let c = at.get(l);
      if (c != null) return c;
      const line = G.pieces[l], v = aw.get(l), half = ((l * 2654435761) >>> 0) / 2 ** 32 < EMERSED_SHARE;
      let top = -Infinity;
      for (let i = 1; i < line.length; i += 3) top = Math.max(top, line[i]);
      const need = (F + 2 - line[1]) / Math.max(1e-3, top - line[1]);
      c = !half || v == null || need >= 1 ? Infinity : G.gr0![v * 2] + G.gr0![v * 2 + 1] * Math.max(0, need);
      at.set(l, c);
      return c;
    };
    for (let v = 0; v < n; v++) {
      const e = G.em[v];
      if (!e) continue;
      if (e === PAD) { if (!o.water) gr[v * 2] = HIDE; continue; }
      if (!climbs) continue; // (no room: every leaf stays submersed)
      const l = twinned.get(G.pc[v]);
      cut[v] = l != null ? cutOf(l) : anc[v * 3 + 1] > F ? -Infinity : Infinity;
    }
  }
  const em = G.em, never = (v: number) => gr[v * 2] >= HIDE || (!!cut && (em![v] === SUB ? cut[v] === -Infinity : em![v] === EMERSED && cut[v] === Infinity));
  const lv = em ? liveOf(src.index!.array, n, never) : {};
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', src.attributes.color);
  g.setAttribute('uv', src.attributes.uv);
  g.setIndex(src.index);
  g.computeVertexNormals();
  g.computeBoundingBox(); g.computeBoundingSphere();
  Object.assign(g.userData, src.userData, { grow: { ...G, anc, gr, cut, ...lv } });
  delete g.userData.gpu; // (src's GPU tags: this one gets its own)
  return g;
}

// ---------- Prebuild in a worker (lane GR4, 2026-10-15) ----------
// A plant's full growth (65..350 ms to build, more to bend) is built off the main thread ahead of its first growth
// (render/plantWorker.ts), so the first drag is warm. The geometry crosses as plain arrays (moved, not copied).

/** A geometry as plain arrays: attributes, index, bounds, userData (growth tags: typed arrays and numbers only). */
export interface Packed { attrs: Record<string, [Float32Array, number]>; index?: Uint32Array | Uint16Array; box?: number[]; sphere?: number[]; userData: Record<string, unknown> }
/** Pack g; `skip` = attributes and index left out (a bent plant shares its colours and triangles with the built one). */
export function packGeometry(g: THREE.BufferGeometry, skip: string[] = []): Packed {
  const attrs: Packed['attrs'] = {};
  for (const [k, a] of Object.entries(g.attributes)) if (!skip.includes(k)) attrs[k] = [a.array as Float32Array, a.itemSize];
  const b = g.boundingBox, s = g.boundingSphere;
  return { attrs, index: skip.includes('index') || !g.index ? undefined : g.index.array as Uint32Array, box: b ? [...b.min.toArray(), ...b.max.toArray()] : undefined, sphere: s ? [...s.center.toArray(), s.radius] : undefined, userData: g.userData };
}
export function unpackGeometry(p: Packed, base?: THREE.BufferGeometry) {
  const g = new THREE.BufferGeometry();
  for (const [k, [a, n]] of Object.entries(p.attrs)) g.setAttribute(k, new THREE.BufferAttribute(a, n));
  if (base) for (const k of ['color', 'normal', 'uv']) if (!p.attrs[k] && base.attributes[k]) g.setAttribute(k, base.attributes[k]);
  g.setIndex(p.index ? new THREE.BufferAttribute(p.index, 1) : base?.index ?? null);
  if (p.box) g.boundingBox = new THREE.Box3(new THREE.Vector3().fromArray(p.box), new THREE.Vector3().fromArray(p.box, 3));
  if (p.sphere) g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(p.sphere), p.sphere[3]);
  Object.assign(g.userData, p.userData);
  return g;
}
/** Every distinct ArrayBuffer under v (the transfer list). */
export function buffersOf(v: unknown, out = new Set<ArrayBuffer>()) {
  if (ArrayBuffer.isView(v)) out.add(v.buffer as ArrayBuffer);
  else if (Array.isArray(v)) for (const x of v) buffersOf(x, out);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) buffersOf(x, out);
  return out;
}
/** A prebuild job: plantGeometry's arguments and the lying over (water over the base F, ceiling C) to apply; a carpet
 *  is kept until its `ground` message brings where each leaflet lands (looked up on the main thread). */
export type PlantJob = { id: number; args: Parameters<typeof plantGeometry>; switches: typeof plant3d; bend?: { F: number; C?: number; water: boolean; walls?: number[] }; carpet?: boolean }
  | { id: number; ground: Float32Array };
export interface JobOut { id: number; full?: Packed; bent?: Packed; ground?: Packed; anchors?: Float32Array }
const kept = new Map<number, THREE.BufferGeometry>();
/** Run a job (in the worker): the built plant and, when it lies over, the bent one (its colours and triangles shared).
 *  A carpet first hands back only its leaflets' anchors; its `ground` (x, y, z, w per leaflet, NaN = left out) then
 *  brings back the built carpet and the carpet set on the ground (its colours, normals and triangles shared). */
export function runJob(j: PlantJob): JobOut {
  if ('ground' in j) {
    const full = kept.get(j.id)!, q = j.ground;
    kept.delete(j.id);
    const g = carpetOnGround(full, (_x, _z, i) => Number.isNaN(q[i * 4]) ? null : { x: q[i * 4], y: q[i * 4 + 1], z: q[i * 4 + 2], w: q[i * 4 + 3] });
    return { id: j.id, full: packGeometry(full), ground: packGeometry(g, ['color', 'normal', 'uv', 'index']) };
  }
  Object.assign(plant3d, j.switches);
  const full = plantGeometry(...j.args);
  if (j.carpet) { kept.set(j.id, full); return { id: j.id, anchors: Float32Array.from(full.userData.anchors as Float32Array) }; }
  const b = j.bend ? bendPlant(full, j.bend.F, { ceil: j.bend.C, water: j.bend.water, walls: j.bend.walls }) : full;
  return { id: j.id, full: packGeometry(full), bent: b === full ? undefined : packGeometry(b, ['color', 'uv', 'index']) };
}
/** Send a plant's buffers (with its GPU growth tags) to the GPU now, by drawing it into a 1 x 1 target, so its first
 *  draw in the tank uploads nothing (several MB for a grown stem clump or carpet): one buffer per call (each draw
 *  uploads only what is new), `step` 0, 1, ... Returns the next step, or -1 once everything is up. */
let upTarget: THREE.WebGLRenderTarget | undefined;
const upScene = new THREE.Scene(), upCam = new THREE.OrthographicCamera(), upMat = new THREE.MeshBasicMaterial();
export function uploadPlant(r: THREE.WebGLRenderer, src: THREE.BufferGeometry, step = 0) {
  const all = grownView(src, 1);
  if (all === src) return -1;
  // (positions first, drawn without triangles; then the triangles; then one attribute at a time)
  const has = ['position', 'index', 'color', 'uv', 'normal', 'aAnc', 'aGrow'].filter(k => k === 'index' || all.attributes[k]), ks = has.slice(0, step + 1), v = new THREE.BufferGeometry();
  for (const k of ks) if (k !== 'index') v.setAttribute(k, all.attributes[k]);
  v.setIndex(ks.includes('index') ? all.index : null); v.boundingSphere = all.boundingSphere; v.dispose = all.dispose;
  const m = new THREE.Mesh(v, upMat), was = r.getRenderTarget();
  m.frustumCulled = false; upScene.add(m);
  r.setRenderTarget(upTarget ??= new THREE.WebGLRenderTarget(1, 1));
  r.render(upScene, upCam);
  r.setRenderTarget(was);
  upScene.remove(m); v.dispose(); all.dispose();
  return ks.length < has.length ? step + 1 : -1;
}

// ---- artificial plants (lane P4, 2026-10-20) -------------------------------------------------------------------------
// A fixed look: no growth tags, no emersed twins, no bending at the surface, no leaf algae (plain position / normal /
// colour). What makes them read as artificial in the tank: a weighted base disc, leaves all cut from the same pattern
// (identical shapes, evenly spaced), even colour. Silk: thin fabric leaves that droop and arch over, a die-cut zigzag
// edge, a printed paler midrib and a paler back; plastic: stiff leaves moulded with a raised midrib (a V fold), thicker,
// in tidy whorls, glossy (the renderer's artificial material adds a highlight). Base at y = 0; height = size (a mat:
// width = size).

const mixHex = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
/** One artificial plant's palette: leaf, its midrib, its tip, and the stem. */
interface FakeTone { leaf: number; rib: number; tip: number; stem: number }
const FAKE_TONES: Record<'silk' | 'plastic', FakeTone[]> = {
  silk: [
    { leaf: 0x3f7a35, rib: 0x86ad62, tip: 0x5c9440, stem: 0x3a5a2c },
    { leaf: 0x2f6a3a, rib: 0x7ea86e, tip: 0x4c8a4a, stem: 0x34502c },
    { leaf: 0x8a2c2a, rib: 0xc0705a, tip: 0xa8443a, stem: 0x4a3326 },
  ],
  plastic: [
    { leaf: 0x2f9a35, rib: 0x5cc24a, tip: 0x56b83c, stem: 0x2e7a30 },
    { leaf: 0x4aa82e, rib: 0x8ad04a, tip: 0x7cc43a, stem: 0x3a8a2a },
    { leaf: 0xb02a2a, rib: 0xd8584a, tip: 0xc8403a, stem: 0x7a2420 },
  ],
};
/** Dyed artificial plants (lane DS3): the colours as sold; plastic is a little more saturated than silk (applied in artificialGeometry). */
const TINT_TONES: Record<string, FakeTone> = {
  pink: { leaf: 0xd23c86, rib: 0xf2a6c6, tip: 0xe8639f, stem: 0x8a2a58 },
  purple: { leaf: 0x7a38a8, rib: 0xb890da, tip: 0x9650c8, stem: 0x4a2468 },
  red: { leaf: 0xc42a30, rib: 0xe87a68, tip: 0xd8403c, stem: 0x7a2420 },
  blue: { leaf: 0x2a6cc8, rib: 0x86b4ea, tip: 0x4a8ae0, stem: 0x1e4a8a },
  orange: { leaf: 0xe0771c, rib: 0xf6b46a, tip: 0xf08a30, stem: 0x9a4a14 },
};
const MOSS_TONES: Record<'silk' | 'plastic', FakeTone> = {
  silk: { leaf: 0x3d6a2c, rib: 0x5f8a3e, tip: 0x6a9a44, stem: 0x2a3a20 },
  plastic: { leaf: 0x3a9a2e, rib: 0x5ab83c, tip: 0x78cc4a, stem: 0x2a4a22 },
};

/** Sheets of one artificial plant: positions, colours, triangles (normals are computed once at the end). */
class FakeSheets {
  pos: number[] = []; col: number[] = []; idx: number[] = [];
  /** A rows x cols grid (row-major) and its back: the same grid moved by `back.off`, facing the other way. */
  grid(p: THREE.Vector3[], c: THREE.Color[], rows: number, cols: number, back: { off: THREE.Vector3[]; c: THREE.Color[] }) {
    for (const side of [0, 1]) {
      const o = this.pos.length / 3;
      p.forEach((v, i) => {
        const q = side ? v.clone().add(back.off[i]) : v, k = side ? back.c[i] : c[i];
        this.pos.push(q.x, q.y, q.z); this.col.push(k.r, k.g, k.b);
      });
      for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cols - 1; k++) {
        const a = o + r * cols + k, b = a + 1, d = a + cols, e = d + 1;
        if (side) this.idx.push(a, b, d, b, e, d); else this.idx.push(a, d, b, b, d, e);
      }
    }
  }
}

interface FakeLeaf {
  base: THREE.Vector3; dir: THREE.Vector3; len: number; width: number;
  /** 0 = straight; more = the centreline turns toward straight down along the leaf (fabric) */
  droop: number;
  /** the V of a moulded midrib, as a share of the half-width (plastic) */
  fold: number;
  /** edge ripple of fabric, as a share of the half-width (silk) */
  wave: number;
  /** die-cut zigzag teeth along the edge (silk), 0 = smooth */
  teeth: number;
  /** outline: lance (pointed oval), sword (long, narrow, pointed), blade (a short strap: plastic moss) */
  shape: 'lance' | 'sword' | 'blade';
  thick: number; rows: number; cols: number;
  tone: FakeTone; back: number; dark: number;
}
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
function fakeLeaf(b: FakeSheets, o: FakeLeaf) {
  const { rows, cols } = o, pts: THREE.Vector3[] = [], cs: THREE.Color[] = [], off: THREE.Vector3[] = [], cb: THREE.Color[] = [];
  // across: horizontal, square to the leaf's direction (a leaf pointing straight up gets an arbitrary one)
  const across = new THREE.Vector3().crossVectors(o.dir, UP);
  if (across.lengthSq() < 1e-6) across.set(1, 0, 0);
  across.normalize();
  const leaf = new THREE.Color(o.tone.leaf), rib = new THREE.Color(o.tone.rib), tip = new THREE.Color(o.tone.tip), pale = new THREE.Color(0xdde4d0);
  let c = o.base.clone();
  const d = o.dir.clone(), step = o.len / (rows - 1);
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    // the leaf's own normal: square to its direction and the across line
    const n = new THREE.Vector3().crossVectors(across, d).normalize();
    const prof = o.shape === 'sword' ? Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.95)), 0.55) * (1 - 0.6 * t * t)
      : o.shape === 'blade' ? 1 - 0.75 * Math.pow(t, 3)
      : Math.pow(Math.sin(Math.PI * Math.min(1, 0.05 + t)), 0.8);
    for (let k = 0; k < cols; k++) {
      const u = (k / (cols - 1)) * 2 - 1, au = Math.abs(u);
      let hw = o.width / 2 * prof;
      if (o.teeth && au > 0.99) hw *= 1 + o.teeth * (r % 2 ? 1 : -1); // the zigzag of a die-cut fabric edge
      const lift = (o.fold * au + o.wave * au * Math.sin(t * 9 + u * 1.3 + o.len)) * hw;
      pts.push(c.clone().addScaledVector(across, u * hw).addScaledVector(n, lift));
      off.push(n.clone().multiplyScalar(-o.thick));
      // colour: the midrib paler along the middle, the tip tint toward the tip, darker at the base (the form shading)
      const ribK = Math.max(0, 1 - au * (cols - 1) / 1.2) * 0.8;
      const k1 = leaf.clone().lerp(rib, ribK).lerp(tip, t * t * 0.6).multiplyScalar(o.dark + (1 - o.dark) * Math.min(1, 0.4 + t));
      cs.push(k1); cb.push(k1.clone().lerp(pale, o.back).multiplyScalar(0.85));
    }
    // along: turn toward straight down by the droop, a little more toward the tip
    if (o.droop > 0) d.lerp(DOWN, Math.min(0.5, o.droop * 2.2 / rows * (0.4 + t))).normalize();
    c = c.clone().addScaledVector(d, step);
  }
  b.grid(pts, cs, rows, cols, { off, c: cb });
}

/** Per-vertex colour for a solid part, optionally shaded by height. */
function colored(g: THREE.BufferGeometry, color: number, shade?: (y: number) => number) {
  const c = new THREE.Color(color), p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = shade ? shade(p.getY(i)) : 1; a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** A stem (a plastic-sleeved wire) along `pts`, radius r. */
function fakeTube(pts: THREE.Vector3[], r: number, color: number) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(4, pts.length * 3), r, 6, false);
  g.deleteAttribute('uv');
  return colored(g, color);
}
/** The weighted base every artificial plant stands on: a low dark disc, its rim bevelled. */
function fakeBase(r: number, h: number) {
  const g = new THREE.CylinderGeometry(r * 0.9, r, h, 20, 1);
  g.translate(0, h / 2, 0); g.deleteAttribute('uv');
  return colored(g, 0x2a2b2c, y => 0.75 + 0.35 * y / h);
}

/**
 * An artificial plant (lane P4): `mat` silk or plastic, `form` stem (upright stems of leaf pairs or whorls), rosette
 * (sword leaves from one crown) or mat (a moss mat). Height = size; a mat: width = size. Built from the seed only.
 */
export function artificialGeometry(mat: 'silk' | 'plastic', form: 'stem' | 'rosette' | 'mat', seed: number, size: number, tint?: string) {
  const r = rng(seed * 7919 + 13), b = new FakeSheets(), parts: THREE.BufferGeometry[] = [];
  const silk = mat === 'silk', pick = r();
  const dye = tint ? TINT_TONES[tint] : undefined;
  const tone = dye ? (mat === 'silk' ? { leaf: mixHex(dye.leaf, 0x707070, 0.12), rib: dye.rib, tip: mixHex(dye.tip, 0x707070, 0.1), stem: dye.stem } : dye)
    : form === 'mat' ? MOSS_TONES[mat] : FAKE_TONES[mat][pick < 0.6 ? 0 : pick < 0.8 ? 1 : 2];
  const H = 100; // built about 100 tall (a mat: 100 wide), scaled to size at the end
  const leafBase = { thick: silk ? 0.25 : 0.9, tone, back: silk ? 0.2 : 0.05, dark: 0.55 };
  if (form === 'stem') {
    parts.push(fakeBase(9, 3.5));
    const n = silk ? 3 + Math.floor(r() * 2) : 3 + Math.floor(r() * 3);
    for (let s = 0; s < n; s++) {
      const a0 = (s / n) * Math.PI * 2 + r() * 0.5, lean = (silk ? 0.08 : 0.05) + r() * 0.1, h = H * (0.62 + 0.38 * (s === 0 ? 1 : r()));
      const out = new THREE.Vector3(Math.cos(a0), 0, Math.sin(a0)), sp: THREE.Vector3[] = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6, bow = silk ? Math.sin(t * Math.PI) * 2.5 : 0;
        sp.push(new THREE.Vector3(out.x * (2 + h * lean * t + bow), 2 + h * t, out.z * (2 + h * lean * t + bow)));
      }
      parts.push(fakeTube(sp, silk ? 0.55 : 0.8, tone.stem));
      // nodes up the stem: silk = opposite pairs turned a quarter each node; plastic = whorls of three turned a sixth
      const per = silk ? 2 : 3, gap = silk ? 6.5 : 7, nodes = Math.max(3, Math.floor((h - 10) / gap));
      for (let k = 0; k < nodes; k++) {
        const t = (k + 1.2) / (nodes + 0.6), y = 2 + h * t, rad = 2 + h * lean * t;
        const at = new THREE.Vector3(out.x * rad, y, out.z * rad), sz = 1 - 0.45 * t;
        for (let j = 0; j < per; j++) {
          const az = a0 + (j / per) * Math.PI * 2 + k * (silk ? Math.PI / 2 : Math.PI / 3);
          const rise = silk ? 0.35 : 0.65, dir = new THREE.Vector3(Math.cos(az) * Math.cos(rise), Math.sin(rise), Math.sin(az) * Math.cos(rise));
          fakeLeaf(b, { ...leafBase, base: at, dir, len: (silk ? 19 : 12) * sz, width: (silk ? 8 : 3.6) * sz, droop: silk ? 0.8 : 0.06, fold: silk ? 0.05 : 0.35, wave: silk ? 0.18 : 0, teeth: silk ? 0.12 : 0, shape: 'lance', rows: silk ? 8 : 5, cols: 5 });
        }
      }
      // the tip: a small tuft of upright leaves
      const top = sp[sp.length - 1];
      for (let j = 0; j < 3; j++) {
        const az = a0 + j * 2.1, dir = new THREE.Vector3(Math.cos(az) * 0.4, 0.92, Math.sin(az) * 0.4).normalize();
        fakeLeaf(b, { ...leafBase, base: top, dir, len: silk ? 7 : 6, width: silk ? 3 : 2.2, droop: silk ? 0.4 : 0, fold: silk ? 0.05 : 0.35, wave: 0, teeth: 0, shape: 'lance', rows: 4, cols: 3 });
      }
    }
  } else if (form === 'rosette') {
    parts.push(fakeBase(11, 4));
    const n = silk ? 11 + Math.floor(r() * 4) : 9 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const az = k * 2.39996 + r() * 0.15, inner = (k % 3) / 2; // three rings, the inner ones more upright
      const rise = silk ? 1.05 + inner * 0.35 + r() * 0.08 : 1.12 + inner * 0.3 + r() * 0.05;
      const dir = new THREE.Vector3(Math.cos(az) * Math.cos(rise), Math.sin(rise), Math.sin(az) * Math.cos(rise));
      fakeLeaf(b, { ...leafBase, base: new THREE.Vector3(Math.cos(az) * 1.5, 3.5, Math.sin(az) * 1.5), dir,
        len: (silk ? 100 : 92) * (0.78 + 0.22 * inner), width: silk ? 14 : 11, droop: silk ? 0.75 : 0.12, fold: silk ? 0.08 : 0.3,
        wave: silk ? 0.12 : 0, teeth: silk ? 0.06 : 0, shape: 'sword', rows: silk ? 16 : 10, cols: 5 });
    }
  } else {
    // a mat 100 wide, 85 deep: a backing sheet tufted all over
    const W = 100, D = 85, base = new THREE.BoxGeometry(W, 2.2, D, 1, 1, 1);
    base.translate(0, 1.1, 0); base.deleteAttribute('uv');
    parts.push(colored(base, tone.stem, y => 0.7 + 0.3 * y / 2.2));
    const n = silk ? 650 : 1500;
    for (let k = 0; k < n; k++) {
      const x = (r() - 0.5) * (W - 3), z = (r() - 0.5) * (D - 3), az = r() * Math.PI * 2;
      // shorter tufts toward the edge of the mat
      const edge = Math.min(W / 2 - Math.abs(x), D / 2 - Math.abs(z)), kk = Math.min(1, edge / 6 + 0.35);
      const rise = silk ? 0.85 + r() * 0.55 : 1.25 + r() * 0.25, dir = new THREE.Vector3(Math.cos(az) * Math.cos(rise), Math.sin(rise), Math.sin(az) * Math.cos(rise));
      fakeLeaf(b, { ...leafBase, base: new THREE.Vector3(x, 2.1, z), dir, len: (silk ? 13 + r() * 6 : 6 + r() * 4) * kk, width: silk ? 3.4 : 1.3,
        droop: silk ? 0.45 : 0.03, fold: silk ? 0.06 : 0.2, wave: silk ? 0.15 : 0, teeth: silk ? 0.15 : 0, shape: silk ? 'lance' : 'blade', rows: silk ? 4 : 3, cols: silk ? 3 : 2, dark: 0.5 });
    }
  }
  const sheets = new THREE.BufferGeometry();
  sheets.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  sheets.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  sheets.setIndex(b.idx); sheets.computeVertexNormals();
  const g = mergeGeometries([sheets, ...parts])!;
  sheets.dispose(); for (const p of parts) p.dispose();
  // to size: height = size (the leaves' real reach, not the nominal 100); a mat: width = size
  g.computeBoundingBox();
  const bb = g.boundingBox!, k = form === 'mat' ? size / (bb.max.x - bb.min.x) : size / bb.max.y;
  g.scale(k, k, k); g.computeBoundingBox(); g.computeBoundingSphere();
  g.userData.fake = mat;
  return g;
}
