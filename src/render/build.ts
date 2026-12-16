// Builds a three.js scene for one tank from scene data. Rebuilt on every content change (cheap at this scale);
// textures and card materials are cached across rebuilds.
import { settleOnHard } from './settleHard';
import { swimPace } from '../scene/swimPace';
import { BENTHIC, DIG, HABIT, HOVER, REST_PITCH, STYLE, digGrainK, gulpFor } from '../scene/fishBehavior';
import { bedOf } from '../scene/substrateCheck';
import { hasTankLight } from '../scene/roomlight';
import { BREATHE } from './breathDrive';
import { hookCalm } from './swim';
import { glbSwap } from './glbfish';
import * as THREE from 'three';
import { tankView } from './tankView';
import { crawlPace } from '../scene/crawlPace';
import type { CrawlData } from './crawl';
import { clingPace } from '../scene/clingPace';
import type { ClingData } from './cling';
import { STAND_PANEL } from '../scene/standspace';
import { addLidClips, clipLid, LID_CLIP_DROP, LID_SHORT, LID_T } from './lidClips';
import { GRAIN_FIELD_OFF_N, LECA, SUBSTRATES, blendTile, blendZone, grain3D } from '../art/placeholder';
import { blendOrder } from '../scene/blend';
import { litterMeshes, type GroundAt } from './scatter';
import { patchHighlight, patchMeshes, patchSel } from './brushmesh';
import { applyGrainUV, woodTexture, type Grain } from './woodGrain';
import { floorTexture, setWorldUV, wallTexture } from './roomTex';
import { addProductStand, sheenQuad } from './standModel';
import { GLOSS, glossOf } from './sheen';
import { hoodOf } from '../data/hoods';
import { standOf } from '../data/stands';
import { bermRise, contactKey, contactObjects } from './contact';
import { FX } from './fx';
import { withBuildArm } from './roomArmChoice';
import { formColors, roomContact, roomArmOn } from './roomLight';
import { bevelBox, bevelRadius, bevelRole, type BevelRole } from './roomBevel';
import { sb2, gapShade, gapMatchColour, glassGrains, grainLook, grainMeshes, grainPatchy, grainTop, groundTint } from './grains';
import { snailAspect } from '../art/snails';
import { fishTL, getSpecies, leafUp, needsWater, speciesOf, type Species } from '../data/species';
import { finRange } from '../art/fishgen';
import { PERCHES, anchors, limbPaths, type Anchor, type Anchors, type V3 } from '../scene/anchors';
import { glassBand, restsOnGround } from '../scene/water';
import { backdropDepth, D2R, IN, ceilingH, clamp, floorY, glassThickness, HOOD_H, RIM_DROP, RIM_H, tankUnderside, waterY } from '../scene/physics';
import { triangulate, alongRun, archBulge, backgroundRuns, bowlDims, bowlRadius, chord, circleRing, clipToFootprint, facingRuns, footprint, frontAt, frontSlope, halfWidth, inside, levelRing, nearestGlass, offsetRing, offsetWalls, runLength, shapeOf, subRun, type P } from '../scene/shape';
import { TABLE_TOP, cornerWalls, wallGap, tableCentre, tableOn, tableRing, wallPlane } from '../scene/table';
import { sandBump } from '../scene/sandSkin';
import { groundHeight, pieSegs, poolHandles, poolWet, terrainDisc, terrainPoints, type PoolPart } from '../scene/terrain';
import type { Background, Fish, Item, Tank, TankSetup, Units } from '../scene/types';
import { roughOf } from '../scene/types';
import { getImage } from '../scene/images';
import { LU, glassEdge, addBeams, addFixture, addHoodLamps, applyLighting, glassFx, setWaterVolumeMode, waterVolumeMaterial } from './lighting';
import { addAlgae } from './algae';
import { surfaceMaterial } from './surface';
import { buildGear, gearKey, solidBoxes } from './gear3d';
import { itemDeps, itemMesh, leafProbe, solidProbe, underProbe } from './items';
import { sessileSpec } from '../art/sessile';
import './epiphytes'; // EP1: sets seatHook.epiphytes (tied plants onto the real surface)
import { rootsKey, rootsMesh } from './roots';
import { outlineKey, spaceOutline } from './spaceOutline';
import { addBackdrop, backdropGeometry } from './backdrop';
import { cardFinHeights, cardFinLayer, drapedCard, fish3d, fishBody, hullMaterial, seeThroughCard, swims } from './fish3d';
import { foesOf } from '../scene/foes';
import { youngLengths } from '../data/growth';
import { CARE } from '../data/care';
import { pairRule } from '../data/groups';
import { BANDS } from '../scene/scatter';
import { herpBody, herpFloatTop, isHerp3D } from './herp3d';
import { isLizard } from './lizard3d';
import { braceBoxes } from '../scene/braceGeometry';
import { isShrimp3D } from './shrimp3d';
import { isSpider } from './spider3d';
import { isSnake, settleSnake, snakeBody, snakeContacts, type LimbPath } from './snake3d';
import { isTarantula } from './tarantula3d';
import { MOUTH as MOUTH_ANAT, pack as packMouth, mouthOnFor } from '../data/mouthAnatomy';
import { sagShell, snailBody } from './snail3d';
import type { BgScene } from '../art/bgscenes';
import { releaseTransmission } from './transmissionRT';
import { type BgGradient, sceneTexture, blendTexture, lecaTexture, meshTexture, cardMaterial, pictureTexture, fishBodyTexture, fishTexture, finOpacityTexture, gradientTexture, personTexture, substrateFieldTexture, substrateFineTexture, substrateTexture } from './textures';

/** Back-wall options; color null = no background (back glass only); light = use dark grid lines. */
export const BACKGROUNDS: Record<Background, { label: string; color: number | null; gradient?: BgGradient; scene?: BgScene; light?: boolean; frost?: boolean }> = {
  black: { label: 'Black', color: 0x0b0c0e },
  blue: { label: 'Deep blue', color: 0x15395a },
  lightblue: { label: 'Light blue', color: 0x5aa9d6, light: true },
  gradient: { label: 'Blue gradient', color: 0xffffff, gradient: 'ocean' },
  abyss: { label: 'Deep-sea fade (blue to black)', color: 0xffffff, gradient: 'abyss' },
  sky: { label: 'Sky fade (white to light blue)', color: 0xffffff, gradient: 'sky', light: true },
  grey: { label: 'Charcoal grey', color: 0x3a3e44 },
  white: { label: 'White', color: 0xf4f6f7, light: true },
  green: { label: 'Dark green (planted)', color: 0x1f3d2b },
  sand: { label: 'Sand (desert)', color: 0xd6c6a0, light: true },
  reefscene: { label: 'Scene: coral reef', color: 0xffffff, scene: 'reefscene' },
  riverscene: { label: 'Scene: river bed', color: 0xffffff, scene: 'riverscene' },
  plantscene: { label: 'Scene: planted jungle', color: 0xffffff, scene: 'plantscene' },
  rockscene: { label: 'Scene: rock wall', color: 0xffffff, scene: 'rockscene' },
  reefpaint: { label: 'Painted: coral reef', color: 0xffffff, scene: 'reefpaint' },
  riverpaint: { label: 'Painted: river bed', color: 0xffffff, scene: 'riverpaint' },
  plantpaint: { label: 'Painted: planted jungle', color: 0xffffff, scene: 'plantpaint' },
  rockpaint: { label: 'Painted: rock wall', color: 0xffffff, scene: 'rockpaint' },
  frosted: { label: 'Frosted white', color: 0xe6ecee, light: true, frost: true },
  custom: { label: 'Plain colour (pick)', color: 0x2f4a36 },
  none: { label: 'None (clear glass)', color: null, light: true },
};

const basic = (color: THREE.ColorRepresentation, extra: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
function lines(pts: number[], color: number, opacity: number) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
}

/**
 * The background sheet. Frosted film is translucent: what is behind it shows through as a blur (three's transmission:
 * the opaque scene behind, rendered to a mipmapped target and sampled at a roughness-dependent mip), and the rest is the
 * white of the film itself, lit by the tank light like the other backgrounds (lighting `frost`) (Nathan 2026-10-12)
 */
function bgMaterial(bg: (typeof BACKGROUNDS)[Background], aspect = 2): THREE.Material {
  if (!bg.frost) return basic(bg.color!, { map: bg.scene ? sceneTexture(bg.scene, aspect) : bg.gradient ? gradientTexture(bg.gradient) : null, side: THREE.DoubleSide });
  const m = new THREE.MeshPhysicalMaterial({ color: bg.color!, transmission: FROST.transmission, roughness: FROST.roughness, ior: 1.5, thickness: 0, metalness: 0, side: THREE.DoubleSide });
  m.userData.frost = true;
  return m;
}
/** Frosted film: share of light passing through, and how much it blurs (0 clear .. 1 a single average). */
export const FROST = { transmission: 0.85, roughness: 0.3 };

/** Peninsula: the end of the tank against the room wall ('left' / 'right'), else null. */
const penEnd = (S: TankSetup) => (S.wall.show && (S.wall.side === 'left' || S.wall.side === 'right') ? S.wall.side : null);

/** World position of footprint point p at height y (depth runs toward -z). */
const at = (p: P, y: number): [number, number, number] => [p[0], y, -p[1]];

/** Triangles from quads / fans, with material groups, as one BufferGeometry. */
class Tris {
  pos: number[] = []; uv: number[] = []; groups: number[] = [];
  /** ER1 (roomform door gap): per-vertex distance (mm) to the nearest edge of a door front; 1e6 elsewhere. Only kept when `hasEdge`. */
  edge: number[] = []; hasEdge = false;
  tri(a: number[], b: number[], c: number[], g = 0, uv?: number[][], e?: number[]) {
    this.pos.push(...a, ...b, ...c); this.groups.push(g);
    if (uv) this.uv.push(...uv[0], ...uv[1], ...uv[2]);
    if (this.hasEdge) this.edge.push(...(e ?? [1e6, 1e6, 1e6]));
  }
  quad(a: number[], b: number[], c: number[], d: number[], g = 0, uv?: number[][], e?: number[]) {
    this.tri(a, b, c, g, uv && [uv[0], uv[1], uv[2]], e && [e[0], e[1], e[2]]); this.tri(a, c, d, g, uv && [uv[0], uv[2], uv[3]], e && [e[0], e[2], e[3]]);
  }
  geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    if (this.uv.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    let start = 0;
    for (let i = 1; i <= this.groups.length; i++) if (i === this.groups.length || this.groups[i] !== this.groups[start]) { geo.addGroup(start * 3, (i - start) * 3, this.groups[start]); start = i; }
    if (this.hasEdge) geo.setAttribute('edge', new THREE.Float32BufferAttribute(this.edge, 1));
    geo.computeVertexNormals();
    return geo;
  }
}

/** ER1 (fx roomform): the soft door gap. A door front is cut finer toward its edges and each vertex there is darkened a little: a narrow, soft tone step, not a line. */
const DOOR_EDGE = { gain: 0.65, reach: 30 };
const edgeBreaks = (len: number) => { const r = DOOR_EDGE.reach; if (len < 2.5 * r) return [0, len]; const k = [0, r * 0.25, r * 0.6, r]; return [...k, ...k.slice(0, 3).reverse().map(x => len - x), len].filter((x, i, a) => i === 0 || x > a[i - 1] + 0.01); };
/** Multiplier for a vertex `d` mm from a door edge: 1 - gain at the edge, 1 from `reach` in, smooth in between. */
export const doorEdgeK = (d: number, gain = (globalThis as { __gbDoorGain?: number }).__gbDoorGain ?? DOOR_EDGE.gain) => { const t = Math.min(1, Math.max(0, d / DOOR_EDGE.reach)); return 1 - gain * (1 - t * t * (3 - 2 * t)); }; // __gbDoorGain: dev A/B switch (0 = no gap) for scripts/vf-shots.mjs --init
function applyDoorEdge(geo: THREE.BufferGeometry, cols: ArrayLike<number> & { [i: number]: number }) {
  const e = geo.getAttribute('edge'); if (!e) return;
  for (let i = 0; i < e.count; i++) { const k = doorEdgeK(e.getX(i)); cols[i * 3] *= k; cols[i * 3 + 1] *= k; cols[i * 3 + 2] *= k; }
}
/** A box whose +z face (a door or panel front) is cut like a door front; the other five faces as BoxGeometry. */
/** The soft door gap (fx roomform) applies to door FRONTS only (thin, large, and marked `door` by the caller): not back panels, side panels, shelves or raised-panel insets. __gbDoorAll: dev A/B switch = the first rule (any thin large box). */
export const isDoorFront = (w: number, h: number, d: number, door: boolean) => (door || !!(globalThis as { __gbDoorAll?: boolean }).__gbDoorAll) && d <= 24 && w >= 120 && h >= 120;
function fineBox(w: number, h: number, d: number) {
  const g0 = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p0 = g0.attributes.position, n0 = g0.attributes.normal, pos: number[] = [], nor: number[] = [], edge: number[] = [];
  for (let i = 0; i < p0.count; i += 3) {
    if (n0.getZ(i) > 0.5) continue;
    for (let k = 0; k < 3; k++) { pos.push(p0.getX(i + k), p0.getY(i + k), p0.getZ(i + k)); nor.push(n0.getX(i + k), n0.getY(i + k), n0.getZ(i + k)); edge.push(1e6); }
  }
  const bx = edgeBreaks(w), by = edgeBreaks(h), z = d / 2, V = (u: number, v: number) => { pos.push(u - w / 2, v - h / 2, z); nor.push(0, 0, 1); edge.push(Math.min(u, w - u, v, h - v)); };
  for (let i = 0; i < bx.length - 1; i++) for (let j = 0; j < by.length - 1; j++) {
    const u0 = bx[i], u1 = bx[i + 1], v0 = by[j], v1 = by[j + 1];
    V(u0, v0); V(u1, v0); V(u1, v1); V(u0, v0); V(u1, v1); V(u0, v1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
  return g;
}

/**
 * A wall of thickness between polylines `inner` and `outer` (same length), from y0 to y1: group 0 = the two big faces,
 * group 1 = the top, bottom and end strips (the glass edge). Closed = a full ring with no ends.
 */
function wallGeometry(inner: P[], outer: P[], y0: number, y1: number, closed = false, doorEdge = false) {
  const t = new Tris(), n = inner.length; t.hasEdge = doorEdge;
  const S = doorEdge ? outer.slice(1).reduce((acc, p, i) => acc + Math.hypot(p[0] - outer[i][0], p[1] - outer[i][1]), 0) : 0, bs = doorEdge ? edgeBreaks(S) : [], bys = doorEdge ? edgeBreaks(y1 - y0) : [];
  let s0 = 0;
  for (let i = 0; i < n - 1; i++) {
    const a = inner[i], b = inner[i + 1], c = outer[i], d = outer[i + 1];
    // wound so every face points out of the solid (front faces only are drawn)
    t.quad(at(a, y0), at(a, y1), at(b, y1), at(b, y0), 0);
    if (!doorEdge) t.quad(at(c, y0), at(d, y0), at(d, y1), at(c, y1), 0);
    else { // ER1: the door's front face as a grid, finer toward its edges, with the distance to the nearest edge per vertex
      const L = Math.hypot(d[0] - c[0], d[1] - c[1]), us = [0, ...bs.filter(b0 => b0 > s0 + 1 && b0 < s0 + L - 1).map(b0 => b0 - s0), L], pt = (u: number, y: number) => at([c[0] + (d[0] - c[0]) * u / L, c[1] + (d[1] - c[1]) * u / L], y);
      const ed = (u: number, y: number) => Math.min(s0 + u, S - s0 - u, y - y0, y1 - y);
      for (let j = 0; j < us.length - 1; j++) for (let r = 0; r < bys.length - 1; r++) {
        const ua = us[j], ub = us[j + 1], ya = y0 + bys[r], yb = y0 + bys[r + 1];
        t.quad(pt(ua, ya), pt(ub, ya), pt(ub, yb), pt(ua, yb), 0, undefined, [ed(ua, ya), ed(ub, ya), ed(ub, yb), ed(ua, yb)]);
      }
      s0 += L;
    }
    t.quad(at(a, y1), at(c, y1), at(d, y1), at(b, y1), 1); t.quad(at(a, y0), at(b, y0), at(d, y0), at(c, y0), 1);
  }
  if (!closed) { t.quad(at(inner[0], y0), at(outer[0], y0), at(outer[0], y1), at(inner[0], y1), 1); t.quad(at(inner[n - 1], y0), at(inner[n - 1], y1), at(outer[n - 1], y1), at(outer[n - 1], y0), 1); }
  return t.geometry();
}

/** A solid prism over a convex ring from y0 to y1: group 0 = top and bottom, group 1 = the sides. */
function prismGeometry(ring: P[], y0: number, y1: number) {
  const t = new Tris(), n = ring.length;
  for (const [i, j, k] of triangulate(ring)) { t.tri(at(ring[i], y1), at(ring[j], y1), at(ring[k], y1), 0); t.tri(at(ring[i], y0), at(ring[k], y0), at(ring[j], y0), 0); } // any simple ring: a pie past 180 deg is concave
  for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; t.quad(at(a, y0), at(b, y0), at(b, y1), at(a, y1), 1); }
  return t.geometry();
}

/** A flat convex polygon at height y (floor backing, water surface). */
function flatGeometry(ring: P[], y: number) {
  const t = new Tris();
  for (const [i, j, k] of triangulate(ring)) t.tri(at(ring[i], y), at(ring[j], y), at(ring[k], y));
  return t.geometry();
}

/** Closed loop of line segments round a ring at height y. */
const ringLines = (ring: P[], y: number) => ring.flatMap((p, i) => [...at(p, y), ...at(ring[(i + 1) % ring.length], y)]);


/** The thin black line drawn on glass edges (render.edges). */
const glassLine = () => {
  const m = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });
  if (FX.noink) m.visible = false; // ER1 (fx noink): the black glass edge lines are not drawn (three skips an invisible material: no draw call)
  return m;
};

/**
 * A sphere's silhouette line, in the glass-edge colour: dark where the view grazes the surface (normal from `centre`
 * at right angles to the view). About 2 px wide at any zoom (n.v squared grows about linearly away from the edge, so
 * its screen derivative sets the width), and never thinner than the facets' own slack at the mesh's edge.
 */
function silhouetteMaterial(centre?: THREE.Vector3) {
  // no centre: the geometry's own (smooth) normals, as on a curved pane
  return new THREE.ShaderMaterial({
    uniforms: { centre: { value: centre ?? new THREE.Vector3() } },
    defines: centre ? {} : { USE_NORMALS: '' },
    transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vW; varying vec3 vN; uniform vec3 centre;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        #ifdef USE_NORMALS
        vN = mat3(modelMatrix) * normal;
        #else
        vN = w.xyz - (modelMatrix * vec4(centre, 1.0)).xyz;
        #endif
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `varying vec3 vW; varying vec3 vN;
      void main() {
        float d = abs(dot(normalize(vN), normalize(cameraPosition - vW))), s = d * d, w = fwidth(s);
        #ifdef USE_NORMALS
        // a curved pane: about 1 px and fainter than the bowl's (Nathan 2026-10-15: "a little more subtle")
        float a = 0.3 * max(1.0 - smoothstep(0.6 * w, 1.2 * w, s), 1.0 - smoothstep(0.02, 0.03, d));
        #else
        float a = 0.55 * max(1.0 - smoothstep(1.2 * w, 2.4 * w, s), 1.0 - smoothstep(0.045, 0.06, d));
        #endif
        if (a < 0.005) discard;
        gl_FragColor = vec4(0.0, 0.0, 0.0, a);
      }`,
  });
}

/** One background sheet: its run of the glass, how far outside the outer face, and its material given width / height. */
interface BgSheet { run: P[]; gap: number; mat: (aspect: number) => THREE.Material }

/** A run turned to go clockwise seen from above (back at the top), so a picture on it reads correctly from inside. */
function clockwise(T: Tank, r: P[]): P[] {
  const cx = T.L / 2, cd = T.D / 2;
  let turn = 0;
  for (let i = 0; i < r.length - 1; i++) turn += (r[i][0] - cx) * (r[i + 1][1] - r[i][1]) - (r[i][1] - cd) * (r[i + 1][0] - r[i][0]);
  return turn > 0 ? [...r].reverse() : r;
}

/** Height bands and segments round of a bowl's shell. */
const BOWL_BANDS = 28, BOWL_SEG = 72;

/**
 * A bowl: the background on the inside of the sphere facing the room wall, then the glass shell (a sphere zone t thick,
 * concentric, from the floor to the opening) on a round bottom pane, and the outline of floor, opening and equator.
 */
function addBowl(sc: THREE.Scene, S: TankSetup, T: Tank, add: (geo: THREE.BufferGeometry, ro: number, outline?: number[]) => void, t: number, sheets: BgSheet[]) {
  const { H } = T, { R, c } = bowlDims(T);
  const ys = Array.from({ length: BOWL_BANDS + 1 }, (_, j) => H * j / BOWL_BANDS);
  if (c > 0 && c < H) { ys.push(c); ys.sort((a, b) => a - b); } // a row on the equator, so the widest point is exact
  const ang = (i: number) => -Math.PI + 2 * Math.PI * i / BOWL_SEG;
  const pt = (a: number, r: number, y: number) => [R + r * Math.sin(a), y, -(R - r * Math.cos(a))];
  const rIn = (y: number) => bowlRadius(T, y), rOut = (y: number) => Math.sqrt(Math.max(0, (R + t) ** 2 - (y - c) ** 2));
  // the chosen sides' arcs (backgroundRuns, as on a round tank) on the sphere, just outside the glass; u along, v up
  for (const { run, mat, gap } of sheets) {
    const as = run.map(p => Math.atan2(p[0] - R, -(p[1] - R))), g = new Tris(), n = as.length - 1;
    for (let i = 0; i < n; i++) {
      const a0 = as[i], a1 = as[i + 1], u0 = i / n, u1 = (i + 1) / n;
      for (let j = 0; j < ys.length - 1; j++) {
        const y0 = ys[j], y1 = ys[j + 1], r0 = rOut(y0) + gap, r1 = rOut(y1) + gap;
        g.quad(pt(a0, r0, y0), pt(a1, r0, y0), pt(a1, r1, y1), pt(a0, r1, y1), 0, [[u0, y0 / H], [u1, y0 / H], [u1, y1 / H], [u0, y1 / H]]);
      }
    }
    sc.add(new THREE.Mesh(g.geometry(), mat(runLength(run) / H)));
  }
  // the shell, split into a back and a front half so the front draws after what is inside (as the panes do)
  for (const front of [false, true]) {
    const g = new Tris();
    for (let i = 0; i < BOWL_SEG; i++) {
      const a0 = ang(i), a1 = ang(i + 1);
      if ((Math.cos((a0 + a1) / 2) > 0) !== front) continue; // cos a > 0: the front half (depth < R)
      for (let j = 0; j < ys.length - 1; j++) {
        const y0 = ys[j], y1 = ys[j + 1];
        // inner face toward the water, outer face toward the room (front faces only are drawn)
        g.quad(pt(a0, rIn(y0), y0), pt(a0, rIn(y1), y1), pt(a1, rIn(y1), y1), pt(a1, rIn(y0), y0), 0);
        g.quad(pt(a0, rOut(y0), y0), pt(a1, rOut(y0), y0), pt(a1, rOut(y1), y1), pt(a0, rOut(y1), y1), 0);
      }
      g.quad(pt(a0, rIn(H), H), pt(a1, rIn(H), H), pt(a1, rOut(H), H), pt(a0, rOut(H), H), 1); // the lip round the opening
    }
    // only the lip's two circles are glass edges; drawn once, with the front half
    add(g.geometry(), front ? 6 : 5, front ? [...ringLines(circleRing(T, rIn(H), BOWL_SEG), H), ...ringLines(circleRing(T, rOut(H), BOWL_SEG), H)] : []);
  }
  // the shell's outline against the room: a sphere has no edge to draw, so its silhouette is drawn where the view grazes
  // it (Nathan 2026-10-12: the far side read as fish floating in space)
  if (S.render.edges) {
    const g = new Tris();
    for (let i = 0; i < BOWL_SEG; i++) for (let j = 0; j < ys.length - 1; j++) {
      const a0 = ang(i), a1 = ang(i + 1), y0 = ys[j], y1 = ys[j + 1];
      g.quad(pt(a0, rOut(y0), y0), pt(a1, rOut(y0), y0), pt(a1, rOut(y1), y1), pt(a0, rOut(y1), y1), 0);
    }
    const m = new THREE.Mesh(g.geometry(), silhouetteMaterial(new THREE.Vector3(R, c, -R))); m.renderOrder = 7; sc.add(m);
  }
  add(prismGeometry(circleRing(T, rOut(0), BOWL_SEG), -t, 0), 5); // bottom pane, out to the shell's foot
  // the floor's edge inside (the opening's is on the lip); the equator is not an edge, so no line there
  if (S.render.edges) sc.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ringLines(circleRing(T, rIn(0), BOWL_SEG), 0), 3)), glassLine()));
}

/** Height bands up an arch tank's curved front pane. */
const ARCH_BANDS = 24;
/** A flat quad a,b,c,d turned (by swapping its winding) so it faces `hint` (world axes), as every face of a solid must (front faces only are drawn). */
function faceOut(t: Tris, q: number[][], hint: number[], g = 0) {
  const u = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], v = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] >= 0) t.quad(q[0], q[1], q[2], q[3], g); else t.quad(q[3], q[2], q[1], q[0], g);
}
/** Heights of an arch's bands, and its outer front pane's depth at y: the inside glass pushed out by a thickness t measured square to the curve. */
const archYs = (T: Tank) => Array.from({ length: ARCH_BANDS + 1 }, (_, j) => T.H * j / ARCH_BANDS);
const archOuter = (T: Tank, y: number, t: number) => frontAt(T, y) - t * Math.hypot(1, frontSlope(T, y));

/**
 * An arch tank's glass: the front pane curved in side view (group ro 6) and the two side panes with the same curved front edge (ro 5),
 * each a closed solid of thickness t with the corners mitred as on a flat tank. The back pane and the bottom are the usual ones.
 */
function archGlass(T: Tank, t: number): { front: THREE.BufferGeometry; sides: THREE.BufferGeometry } {
  const { L, H, D } = T, ys = archYs(T), fi = (y: number) => frontAt(T, y), fo = (y: number) => archOuter(T, y, t);
  const F = new Tris(), S = new Tris();
  for (let j = 0; j < ARCH_BANDS; j++) {
    const y0 = ys[j], y1 = ys[j + 1];
    faceOut(F, [[0, y0, -fi(y0)], [L, y0, -fi(y0)], [L, y1, -fi(y1)], [0, y1, -fi(y1)]], [0, 0, -1]); // inner face, toward the water
    faceOut(F, [[-t, y0, -fo(y0)], [L + t, y0, -fo(y0)], [L + t, y1, -fo(y1)], [-t, y1, -fo(y1)]], [0, 0, 1]); // outer face, toward the room
    for (const [xi, xo, s] of [[0, -t, -1], [L, L + t, 1]] as const) { // left, right pane: the inner face leans toward the water (-s)
      faceOut(S, [[xi, y0, -fi(y0)], [xi, y0, -D], [xi, y1, -D], [xi, y1, -fi(y1)]], [-s, 0, 0]);
      faceOut(S, [[xo, y0, -fo(y0)], [xo, y0, -(D + t)], [xo, y1, -(D + t)], [xo, y1, -fo(y1)]], [s, 0, 0]);
    }
  }
  // the top edge of each: the glass edge faces (group 1) at the opening
  faceOut(F, [[0, H, -fi(H)], [L, H, -fi(H)], [L + t, H, -fo(H)], [-t, H, -fo(H)]], [0, 1, 0], 1);
  for (const [xi, xo] of [[0, -t], [L, L + t]]) faceOut(S, [[xi, H, -fi(H)], [xi, H, -D], [xo, H, -(D + t)], [xo, H, -fo(H)]], [0, 1, 0], 1);
  return { front: F.geometry(), sides: S.geometry() };
}

/** The water's body in an arch tank, up to height y: a convex solid with the curved front. */
function archSolid(T: Tank, y: number) {
  const { L, D } = T, g = new Tris(), n = Math.max(2, Math.ceil(ARCH_BANDS * y / T.H)), ys = Array.from({ length: n + 1 }, (_, j) => y * j / n), f = (v: number) => frontAt(T, v);
  for (let j = 0; j < n; j++) {
    const y0 = ys[j], y1 = ys[j + 1];
    faceOut(g, [[0, y0, -f(y0)], [L, y0, -f(y0)], [L, y1, -f(y1)], [0, y1, -f(y1)]], [0, 0, 1]);
    for (const [x, s] of [[0, -1], [L, 1]] as const) faceOut(g, [[x, y0, -f(y0)], [x, y0, -D], [x, y1, -D], [x, y1, -f(y1)]], [s, 0, 0]);
  }
  faceOut(g, [[0, 0, -f(0)], [L, 0, -f(0)], [L, 0, -D], [0, 0, -D]], [0, -1, 0]);
  faceOut(g, [[0, y, -f(y)], [L, y, -f(y)], [L, y, -D], [0, y, -D]], [0, 1, 0]);
  faceOut(g, [[0, 0, -D], [L, 0, -D], [L, y, -D], [0, y, -D]], [0, 0, -1]);
  return g.geometry();
}

function addTank(sc: THREE.Scene, S: TankSetup & { units: Units }, T: Tank) {
  const { H } = T, R = S.render, fp = footprint(T), bowl = shapeOf(T) === 'bowl', arch = archBulge(T) > 0;
  // a bare-bottom tank has nothing on the floor, so the stand top or the room shows through the bottom pane; with a
  // ground, its bottom shows there (addSubstrate)
  const bg = R.bg === 'custom' ? { ...BACKGROUNDS.custom, color: parseInt((R.bgColor ?? '#2f4a36').slice(1), 16) } : BACKGROUNDS[R.bg], t = glassThickness(T, R.glass);
  // uploaded pictures take their sides whatever the background is; the plain background keeps its other sides
  const pics = R.bgImages.flatMap(b => { const data = b.sides.length ? getImage(b.img) : undefined; return data ? [{ ...b, data }] : []; });
  const picSides = new Set(pics.flatMap(b => b.sides)), plain = bg.color === null ? [] : R.bgSides.filter(k => !picSides.has(k));
  const runs = backgroundRuns(T, [...new Set([...plain, ...picSides])], R.bgArc, t + 0.5); // the grid follows both
  // the background covers the panes facing the chosen sides; on a round tank an arc of the shell round each. It is on
  // the OUTER face (0.5 mm off it), full pane height: the substrate ends at the inner face, the glass between (Nathan 2026-10-12).
  // A picture runs clockwise seen from above, so it reads the right way round from inside the tank across a corner;
  // it sits nearer the glass than the plain sheet, which it overlaps where a round tank's arcs meet.
  const pad = bg.color === null || bg.gradient || bg.scene || bg.frost ? '#0b0c0e' : '#' + bg.color.toString(16).padStart(6, '0');
  const sheets: BgSheet[] = [
    ...backgroundRuns(T, plain, R.bgArc, t + 0.5).map(run => ({ run, gap: 0.5, mat: (aspect: number) => bgMaterial(bg, aspect) })),
    ...pics.flatMap((b, i) => backgroundRuns(T, b.sides, R.bgArc, t + 0.3 - 0.05 * i).map(r => ({
      run: clockwise(T, r), gap: 0.3 - 0.05 * i, // where round arcs overlap, the first picture is in front
      mat: (aspect: number) => basic(0xffffff, { map: pictureTexture(b.img, b.data, b.fit, b.scale, aspect, pad), side: THREE.DoubleSide }),
    }))),
  ];
  if (!bowl) for (const { run: r, mat } of sheets) { // a bowl's background is on its sphere (addBowl)
    const g = new Tris(), len = runLength(r) || 1; let s = 0;
    for (let i = 0; i < r.length - 1; i++) {
      const s1 = s + Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]);
      g.quad(at(r[i], -t), at(r[i + 1], -t), at(r[i + 1], H), at(r[i], H), 0, [[s / len, 0], [s1 / len, 0], [s1 / len, 1], [s / len, 1]]); s = s1;
    }
    sc.add(new THREE.Mesh(g.geometry(), mat(len / (H + t))));
  }
  // glass sits OUTSIDE the interior outline; large faces nearly clear, thin edge faces tinted so thickness shows
  const faceM = glassFx(basic(0xbfe0ee, { transparent: true, opacity: 0.06, depthWrite: false })); // water line + front reflection (VF6, fx waterline)
  const lowIron = R.glassType === 'lowiron';
  const edgeM = lowIron
    ? glassEdge(basic(0xa9d3da, { transparent: true, opacity: 0.75, depthWrite: false }))
    : glassEdge(basic(0x3f8f72, { transparent: true, opacity: 0.85, depthWrite: false }));
  // pane outlines (Glass edges on): thin glass is often under a pixel thick, so its edge faces vanish; a line is always
  // >= 1 px. Thin black lines on every glass edge, inside and out (Nathan 2026-10-12)
  const edgeLine = glassLine();
  // outline: line segments to draw instead of the geometry's own edges (a bowl's shell halves: the cut between them is not an edge)
  const add = (geo: THREE.BufferGeometry, ro: number, outline?: number[], face: THREE.Material = faceM) => {
    const g = new THREE.Mesh(geo, [face, edgeM]); g.renderOrder = ro; sc.add(g);
    if (!R.edges) return;
    const eg = outline ? new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(outline, 3)) : new THREE.EdgesGeometry(geo, 20);
    const o = new THREE.LineSegments(eg, edgeLine); o.renderOrder = ro + 1; sc.add(o); // 20°: no seams between a curved shell's facets
  };
  // a bowl has its own shell (no rim: there are no pane edges to trim)
  if (bowl) addBowl(sc, S, T, add, t, sheets);
  else {
    // bottom pane under everything; one wall per pane (a curved shell is one wall), mitred at the corners
    const outer = offsetWalls(T, t);
    add(prismGeometry(offsetRing(T, t), -t, 0), 5);
    if (arch) { // the front and side panes follow the curved front (the back pane and bottom are the usual ones)
      const a = archGlass(T, t);
      add(a.sides, 5); add(a.front, 6);
    }
    fp.walls.forEach((w, i) => {
      if (arch && i !== 2) return; // an arch's back pane is wall 2
      const front = fp.edges.some(e => e.wall === i && e.n[1] < -0.5);
      add(wallGeometry(w.pts, outer[i], 0, H, fp.walls.length === 1), front ? 6 : 5);
      // a curved shell has no edge where it turns away from the view, so its silhouette is drawn there (as on a bowl):
      // the outer face again, with smooth normals across the polyline (Nathan 2026-10-15: the bow's end read as empty space)
      if (R.edges && w.curved) {
        const o = outer[i], n = o.length, pos: number[] = [], nor: number[] = [];
        const nrm = (k: number) => { // horizontal normal at point k, from its neighbours (floor-plan d maps to world -z)
          const a = o[Math.max(0, k - 1)], b = o[Math.min(n - 1, k + 1)], tx = b[0] - a[0], td = b[1] - a[1], l = Math.hypot(tx, td) || 1;
          return [td / l, 0, tx / l];
        };
        for (let k = 0; k < n - 1; k++) {
          const v = [at(o[k], 0), at(o[k + 1], 0), at(o[k + 1], H), at(o[k], 0), at(o[k + 1], H), at(o[k], H)];
          const m = [nrm(k), nrm(k + 1), nrm(k + 1), nrm(k), nrm(k + 1), nrm(k)];
          v.forEach((p, j) => { pos.push(...p); nor.push(...m[j]); });
        }
        const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        const sm = silhouetteMaterial(); sm.side = THREE.DoubleSide;
        const mesh = new THREE.Mesh(g, sm); mesh.renderOrder = 7; sc.add(mesh);
      }
    });
    // the eurobrace of a rimless box tank (lane CT1): glass strips glued flat inside the top of the walls, same glass and edge tint
    // (R66: Nathan, "they should look identical to normal glass: a slight tint and the edges outlined a bit": the strips use the walls' own glass faces, edge tint and
    // outline; a thin strip seen from above is nearly all face, so its faces carry a slight tint of the same edge colour, or a 2 in band would vanish)
    const stripM = !R.brace || R.rim ? faceM : glassFx(basic(lowIron ? 0xa9d3da : 0x6fb59c, { transparent: true, opacity: 0.2, depthWrite: false }));
    if (R.brace && !R.rim && fp.walls.length === 4 && !arch) for (const k of braceBoxes(T, R.brace)) {
      // a box has six material groups: the two big flat faces (top / bottom) are the clear face material, the four thin sides the tinted edge
      const g = new THREE.BoxGeometry(k.x1 - k.x0, k.y1 - k.y0, k.d1 - k.d0).translate((k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2, -(k.d0 + k.d1) / 2);
      g.clearGroups(); [1, 1, 0, 0, 1, 1].forEach((m, i) => g.addGroup(i * 6, 6, m));
      add(g, 6, undefined, stripM);
    }
    // interior outline: top and bottom loops, and the vertical corners where panes meet
    const box: number[] = [...ringLines(fp.ring, 0), ...ringLines(fp.ring, H)];
    if (fp.walls.length > 1) fp.walls.forEach((w, i) => { if (!arch || i > 1) box.push(...at(w.pts[0], 0), ...at(w.pts[0], H)); });
    if (arch) for (const x of [0, T.L]) for (let j = 0; j < ARCH_BANDS; j++) { const y0 = T.H * j / ARCH_BANDS, y1 = T.H * (j + 1) / ARCH_BANDS; box.push(x, y0, -frontAt(T, y0), x, y1, -frontAt(T, y1)); } // the curved front corners
    if (R.edges) sc.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(box, 3)), glassLine()));
    if (R.rim) {
      const rm = basic(0x1a1d21), r = t + 8, h = RIM_H, inner = fp.ring, rr = offsetRing(T, r);
      for (const y0 of [H - h + 2, -t - 2]) sc.add(new THREE.Mesh(wallGeometry([...inner, inner[0]], [...rr, rr[0]], y0, y0 + h, true), rm));
    }
  }
  if (R.grid) {
    const sub = (x: number, d: number) => groundHeight(S, T, x, d);
    const step = S.units === 'in' ? 2 * IN : 50, w: number[] = [], f: number[] = [];
    // on the background, 0.5 mm in front of it: vertical lines every step along it, and the heights (not on a bowl's sphere)
    for (const r of bowl ? [] : runs) {
      const len = runLength(r), inset = (p: P): P => { const g = nearestGlass(T, p[0], p[1]); return [p[0] - g.n[0] * 0.5, p[1] - g.n[1] * 0.5]; };
      for (let s = step; s < len; s += step) { const p = inset(alongRun(r, s)); w.push(...at(p, 0), ...at(p, H)); }
      const pts = r.map(inset);
      for (let y = step; y < H; y += step) for (let i = 0; i < pts.length - 1; i++) w.push(...at(pts[i], y), ...at(pts[i + 1], y));
    }
    // on the floor: lines across at every step, ending on the glass, following the ground
    for (let x = step; x < T.L; x += step) { const c = chord(T, 0, x); if (c) f.push(x, sub(x, c[0]) + 0.5, -c[0], x, sub(x, c[1]) + 0.5, -c[1]); }
    for (let z = step; z < T.D; z += step) { const c = chord(T, 1, z); if (c) f.push(c[0], sub(c[0], z) + 0.5, -z, c[1], sub(c[1], z) + 0.5, -z); }
    sc.add(lines(w, bg.light ? 0x000000 : 0xffffff, bg.light ? 0.12 : 0.16)); sc.add(lines(f, 0x000000, 0.14));
  }
}

/**
 * The water surface (seen from above or when orbiting; edge-on straight on) and a faint meniscus line where it meets
 * the glass. The colour of the water itself is a tint in the lighting shader (see aqWaterPath).
 */
function addWater(sc: THREE.Scene, S: TankSetup, T: Tank) {
  if (!S.water.on) return;
  const y = waterY(T, S.water.level), look = surfaceLook(S.water);
  const bowl = shapeOf(T) === 'bowl', r = bowlRadius(T, y); // a bowl's surface is the sphere's circle at the water line
  const arch = archBulge(T) > 0, ring = levelRing(T, y); // an arch's surface reaches out to its front glass at that height
  const surf = new THREE.Mesh(flatGeometry(bowl ? circleRing(T, r) : ring, y), basic(look.color, { transparent: true, opacity: look.opacity, depthWrite: false, side: THREE.DoubleSide }));
  (surf.material as THREE.Material).userData.waterSurf = true; // recoloured in place (patchLook)
  surfaceMaterial(surf.material as THREE.MeshBasicMaterial); // ripple shimmer, and the mirror from below (render/surface.ts, VF2 S4)
  surf.renderOrder = 4; surf.userData.nolight = true; surf.userData.waterSurface = true; surf.userData.waterY = y; sc.add(surf);
  const line = lines(ringLines(bowl ? circleRing(T, r - 0.6) : arch ? ring.map(p => [p[0] + (p[0] < T.L / 2 ? 0.6 : -0.6), p[1] + (p[1] < T.D / 2 ? 0.6 : -0.6)] as P) : offsetRing(T, -0.6), y), 0xe8f6fa, 0.45);
  line.renderOrder = 4; line.userData.surfaceLine = true; sc.add(line);
  // the water's own colour where only the empty page is behind it (audit #18; objects are tinted in their shader);
  // built even at opacity 0 and hidden there, so stepping the opacity off 0 is an in-place patch (patchLook), not a rebuild
  let vol: THREE.BufferGeometry;
  if (bowl) {
    const n = 24, prof = Array.from({ length: n + 1 }, (_, i) => new THREE.Vector2(Math.max(0.5, bowlRadius(T, y * i / n)), y * i / n));
    vol = new THREE.LatheGeometry([new THREE.Vector2(0, 0), ...prof, new THREE.Vector2(0, y)], 48).translate(T.L / 2, 0, -T.D / 2);
  } else vol = arch ? archSolid(T, y) : prismGeometry(footprint(T).ring, 0, y);
  const vm = waterVolumeMaterial(), m = new THREE.Mesh(vol, vm); m.userData.nolight = true; m.renderOrder = 3; sc.add(m);
  m.onBeforeRender = r => setWaterVolumeMode(vm, r.xr.isPresenting);
  // at opacity 0 it still draws in the tank's first frame (uWater.w = 0, so alpha is exactly 0: no pixel changes), so
  // its program links with the rest of the build, not on the first opacity step; then it hides (patchLook shows it)
  m.userData.waterVol = S.water.opacity > 0 ? 'on' : 'off';
  m.onAfterRender = () => { m.visible = m.userData.waterVol === 'on'; };
}

export const STAND_FINISHES: Record<TankSetup['stand']['finish'], { label: string; color: number }> = {
  black: { label: 'Black', color: 0x23262b },
  white: { label: 'White', color: 0xe4e2dc },
  oak: { label: 'Oak', color: 0xa77b4f },
};

/** Box faces in BoxGeometry order (+x, -x, +y, -y, +z, -z), shaded so it reads as 3D; lit as a room surface. */
function shadedBox(w: number, h: number, d: number, color: number, grain?: Grain, door = false, role?: BevelRole) {
  if (FX.roomform) { // ER1 (fx roomform): soft daylight form in vertex colours, one material (not six), tall parts split in height so the foot / head ramps show
    const tex = grain && woodTexture(grain.finish, grain.soft), panel = isDoorFront(w, h, d, door), geo = panel ? fineBox(w, h, d) : FX.roombevel ? bevelBox(w, h, d, bevelRadius(bevelRole(w, h, d, role), w, h, d), h > 200 ? Math.min(8, Math.ceil(h / 120)) : 1) : new THREE.BoxGeometry(w, h, d, 1, h > 200 ? Math.min(8, Math.ceil(h / 120)) : 1, 1); // panel: a door or panel front (thin, large): soft gap at its edges
    const c = new THREE.Color(color).multiplyScalar(tex ? 1 / tex.userData.mean : 1);
    if (tex) applyGrainUV(geo, grain!);
    const fc = formColors(geo, c); if (panel) applyDoorEdge(geo, fc);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); geo.clearGroups();
    const m = new THREE.Mesh(geo, basic(0xffffff, tex ? { vertexColors: true, map: tex } : { vertexColors: true })); m.userData.room = true;
    return ink(m, color);
  }
  const tex = grain && woodTexture(grain.finish, grain.soft), geo = new THREE.BoxGeometry(w, h, d);
  const c = new THREE.Color(color).multiplyScalar(tex ? 1 / tex.userData.mean : 1), k = [0.78, 0.78, 1.08, 0.5, 0.95, 0.7];
  if (tex) applyGrainUV(geo, grain!);
  const mats = k.map(f => basic(c.clone().multiplyScalar(f), tex ? { map: tex } : {}));
  const m = new THREE.Mesh(geo, mats); m.userData.room = true;
  return ink(m, color);
}

/**
 * The furniture's drawn style (Nathan 2026-10-13: the table "looks a bit mushy"; always on, not tied to fish stand
 * out): a fine dark line, 1 px, on every crease (edges sharper than 30 degrees) and round the silhouette (so a round
 * top's curved side gets one too), in a dark shade of the piece's colour. The faces are pushed back a little so the
 * crease lines win the depth test.
 */
/** A colour scaled by k (ER1 roomform: door / carcass tone separation). */
const tone = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const inkMats = new Map<number, [THREE.LineBasicMaterial, THREE.ShaderMaterial]>();
function ink(m: THREE.Mesh, color: number) {
  if (FX.noink) return m; // ER1 (fx noink): no crease lines, no silhouette hull, faces not pushed back
  let mats = inkMats.get(color);
  if (!mats) {
    const c = new THREE.Color(color).multiplyScalar(0.35), cs = c.clone().convertLinearToSRGB(); // the hull shader writes cs as is (display values)
    const line = new THREE.LineBasicMaterial({ color: c }); line.userData.cached = true;
    mats = [line, hullMaterial('1.0', cs, false)]; inkMats.set(color, mats);
  }
  for (const mm of ([] as THREE.Material[]).concat(m.material)) { mm.polygonOffset = true; mm.polygonOffsetFactor = 1; mm.polygonOffsetUnits = 1; }
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), mats[0]), h = new THREE.Mesh(m.geometry, mats[1]);
  e.userData.nolight = h.userData.nolight = true;
  m.add(e, h);
  return m;
}

/**
 * A solid over a convex footprint ring, y0..y1, shaded per face like shadedBox (top bright, front lighter than the
 * back, ends between) so it reads as 3D; lit as a room surface.
 */
function shadedPrism(ring: P[], y0: number, y1: number, color: number, grain?: Grain) {
  return shadedSolid(prismGeometry(ring, y0, y1), color, grain);
}

/** Any solid's geometry shaded per face as shadedPrism does; lit as a room surface. */
function shadedSolid(geo: THREE.BufferGeometry, color: number, grain?: Grain) {
  const tex = grain && woodTexture(grain.finish, grain.soft), n = geo.attributes.normal, c = new THREE.Color(color).multiplyScalar(tex ? 1 / tex.userData.mean : 1), cols: number[] = [];
  if (tex) applyGrainUV(geo, grain!);
  if (FX.roomform) { const fc = formColors(geo, c); applyDoorEdge(geo, fc); cols.push(...fc); } // ER1 (fx roomform)
  else for (let i = 0; i < n.count; i++) {
    const ny = n.getY(i), nz = n.getZ(i), k = ny > 0.5 ? 1.08 : ny < -0.5 ? 0.5 : 0.78 + nz * (nz > 0 ? 0.17 : 0.08);
    cols.push(c.r * k, c.g * k, c.b * k);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.clearGroups();
  const m = new THREE.Mesh(geo, basic(0xffffff, tex ? { vertexColors: true, map: tex } : { vertexColors: true })); m.userData.room = true;
  return ink(m, color);
}

/** Stand under the tank, from the floor up to the tank's underside: a cabinet with the outer glass's footprint, an open frame, a table, or a cabinet sized like the table. */
function addStand(sc: THREE.Scene, S: TankSetup, T: Tank) {
  if (!S.stand.show) return;
  const t = glassThickness(T, S.render.glass), top = tankUnderside(T, S.render), h = S.stand.height, fin = STAND_FINISHES[S.stand.finish], wf = S.stand.finish;
  { // R96: a catalogue stand is drawn from its own look (a rectangular one under a bowfront too: the bow sits inside the L x D box the stand covers; a bowfront stand keeps the bow-shaped generic cabinet) (sampled colours, sheen, grain, door / leg layout), not the three generic finishes
    const prod = S.stand.style === 'cabinet' || S.stand.style === 'frame' ? standOf(S) : undefined;
    if (prod?.look && (shapeOf(T) === 'rect' || (shapeOf(T) === 'bow' && prod.shape !== 'bow')) && !tankView.standOpen) { addProductStand(sc, prod.kind, prod.look, { L: T.L, D: T.D, top, h }, shadedBox); return; }
  }
  if (S.stand.style === 'frame') { addFrameStand(sc, T, t, top, h, fin.color); return; }
  if (S.stand.style === 'table') { addTableStand(sc, S, T, top, h, fin.color, wf); return; }
  // a peninsula is open on both long sides, so its cabinet has doors on the back too (Nathan 2026-10-08)
  const dirs: P[] = penEnd(S) ? [[0, -1], [0, 1]] : [[0, -1]];
  const custom = S.stand.style === 'custom', ring = custom ? tableRing(T, S.stand.table) : offsetRing(T, t); // custom: the table's top and placement, built as a cabinet
  const runs = custom ? dirs.flatMap(d => edgeRuns(ring, d)) : dirs.flatMap(d => facingRuns(T, t, d));
  if (tankView.standOpen) { addOpenCabinet(sc, ring, dirs, runs, top, h, fin.color, wf); return; }
  sc.add(shadedPrism(ring, top - h, top, FX.roomform ? tone(fin.color, 0.7) : fin.color, { finish: wf, seed: 1 }));
  addDoors(sc, runs, top, h, fin.color, wf);
}

/** The cabinet with its doors open (lane SF, Nathan 2026-10-26: "have the doors open on click to reveal beneath"): a top, a
 *  floor on the kick plate, the side and back panels, and each door swung out on its hinge (a curved door is left off). */
function addOpenCabinet(sc: THREE.Scene, ring: P[], dirs: P[], runs: P[][], top: number, h: number, color: number, wf: Grain['finish']) {
  const kick = Math.min(70, h * 0.12), y0 = top - h + kick, panel = STAND_PANEL;
  sc.add(shadedPrism(ring, top - h, y0, color, { finish: wf, seed: 2 }), shadedPrism(ring, top - panel, top, color, { finish: wf, seed: 3 }));
  let ri = 0, di = 0;
  for (const r of runsWhere(ring, nrm => !dirs.some(d => nrm[0] * d[0] + nrm[1] * d[1] > 0.5))) sc.add(shadedSolid(wallGeometry(proud(r, -panel), r, y0, top - panel), color, { finish: wf, seed: 10 + ri++ }));
  const inset = Math.min(30, h * 0.08), dy0 = y0, dy1 = top - inset, swing = 100 * Math.PI / 180;
  for (const r of runs) {
    if (r.length !== 2) continue;
    const len = runLength(r), e: P = [(r[1][0] - r[0][0]) / len, (r[1][1] - r[0][1]) / len], n: P = [e[1], -e[0]]; // along the run, outward
    for (const [hs, w, k] of [[inset, len / 2 - 1.5 - inset, 1], [len - inset, len / 2 - 1.5 - inset, -1]] as const) {
      // the door from its hinge: along the run (k = +1 from the left end, -1 from the right), turned `swing` outward
      const hx = r[0][0] + e[0] * hs, hd = r[0][1] + e[1] * hs, c = Math.cos(swing), s = Math.sin(swing);
      const dir: P = [k * e[0] * c + n[0] * s, k * e[1] * c + n[1] * s], mid: P = [hx + dir[0] * w / 2 + n[0] * DOOR_T / 2, hd + dir[1] * w / 2 + n[1] * DOOR_T / 2];
      const door = shadedBox(w, dy1 - dy0, DOOR_T, color, { finish: wf, vertical: true, seed: 40 + di++ }, true);
      door.position.set(mid[0], (dy0 + dy1) / 2, -mid[1]); door.rotation.y = Math.atan2(dir[1], dir[0]); door.userData.openDoor = true; sc.add(door);
    }
  }
}

/** The runs of a closed ring whose edges' outward normals pass `ok` (edgeRuns: those facing a direction). */
function runsWhere(ring: P[], ok: (n: P) => boolean): P[][] {
  const n = ring.length, pass = ring.map((p, i) => { const q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return ok([(q[1] - p[1]) / l, -(q[0] - p[0]) / l]); });
  if (pass.every(Boolean)) return [[...ring, ring[0]]];
  const start = pass.findIndex(v => !v), runs: P[][] = [];
  let cur: P[] | null = null;
  for (let k = 1; k <= n; k++) {
    const i = (start + k) % n;
    if (pass[i]) { if (!cur) cur = [ring[i]]; cur.push(ring[(i + 1) % n]); } else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  return runs;
}

/** The runs of a closed convex ring (a stand's top) whose edges face `dir` (outward normal within 60 degrees). */
function edgeRuns(ring: P[], dir: P): P[][] {
  const n = ring.length, ok = ring.map((p, i) => { const q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return ((q[1] - p[1]) * dir[0] - (q[0] - p[0]) * dir[1]) / l > 0.5; });
  if (ok.every(Boolean)) return [[...ring, ring[0]]];
  const start = ok.findIndex(v => !v), runs: P[][] = [];
  let cur: P[] | null = null;
  for (let k = 1; k <= n; k++) {
    const i = (start + k) % n;
    if (ok[i]) { if (!cur) cur = [ring[i]]; cur.push(ring[(i + 1) % n]); } else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  return runs;
}

/**
 * Cabinet doors on the given runs of the carcass face (a curved face gets curved doors): a pair of overlay panels
 * standing proud of the carcass above a kick plate, split in the middle, each with a bar handle beside the split; a seam
 * line round each panel's front keeps the doors readable straight on, where the panel face and the carcass shade alike.
 */
function addDoors(sc: THREE.Scene, runs: P[][], top: number, h: number, color: number, wf: Grain['finish']) {
  const inset = Math.min(30, h * 0.08), y0 = top - h + Math.min(70, h * 0.12), y1 = top - inset, gap = 1.5;
  const seam = color === STAND_FINISHES.white.color ? 0x9a9890 : 0x111214, pts: number[] = []; let di = 0;
  const hh = Math.min(140, (y1 - y0) * 0.25), hy1 = y1 - Math.min(60, (y1 - y0) * 0.1), hy0 = hy1 - hh;
  for (const r of runs) {
    const len = runLength(r); if (len < 2 * inset + 40) continue;
    for (const [s0, s1, hs] of [[inset, len / 2 - gap, len / 2 - 45], [len / 2 + gap, len - inset, len / 2 + 45]]) {
      const back = subRun(r, s0, s1), face = proud(back, DOOR_T), line = proud(back, DOOR_T + 0.6);
      sc.add(shadedSolid(wallGeometry(back, face, y0, y1, false, FX.roomform), FX.roomform ? tone(color, 1.04) : color, { finish: wf, vertical: true, seed: 20 + di++ })); // roomform: the doors a little lighter than the carcass behind them (the drawn seam lines are not there to separate them)
      for (const y of [y0, y1]) for (let i = 0; i < line.length - 1; i++) pts.push(...at(line[i], y), ...at(line[i + 1], y));
      for (const p of [line[0], line[line.length - 1]]) pts.push(...at(p, y1), ...at(p, y0));
      if (hs - 6 < s0 || hs + 6 > s1) continue;
      const hb = proud(subRun(r, hs - 6, hs + 6), DOOR_T);
      const hd = shadedSolid(wallGeometry(hb, proud(hb, 22), hy0, hy1), HANDLE); hd.userData.handle = true; sc.add(hd); // click box: interact/doorBox.ts
    }
  }
  if (!FX.noink) sc.add(lines(pts, seam, 0.8));
}

const DOOR_T = 18, HANDLE = 0x9a9ea4; // overlay door thickness (mm); brushed-steel bar handles

/** A polyline along the ring pushed `d` outward (each vertex along the mean of its edges' outward normals). */
function proud(r: P[], d: number): P[] {
  const n = (a: P, b: P): P => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  return r.map((p, i) => {
    const a = i > 0 ? n(r[i - 1], p) : null, b = i < r.length - 1 ? n(p, r[i + 1]) : null;
    const v: P = a && b ? [a[0] + b[0], a[1] + b[1]] : (a ?? b)!, l = Math.hypot(v[0], v[1]) || 1;
    return [p[0] + (v[0] / l) * d, p[1] + (v[1] / l) * d];
  });
}

/**
 * Table stand: a top (rectangular or round) the tank sits on anywhere, an apron just under it set in from the edge,
 * and four square legs (round: at the diagonals) on that apron's corners.
 */
function addTableStand(sc: THREE.Scene, S: TankSetup, T: Tank, top: number, h: number, color: number, wf: Grain['finish']) {
  const tb = S.stand.table, topT = Math.min(TABLE_TOP, h / 4), apronH = Math.min(90, h / 6), leg = Math.min(60, h / 8);
  const inset = Math.min(50, tb.L / 8, tb.D / 8), y0 = top - h;
  if (FX.roombevel && tb.shape !== 'round') { const [tx, td] = tableCentre(T, tb), tp = shadedBox(tb.L, topT, tb.D, color, { finish: wf, seed: 60 }, false, 'top'); tp.position.set(tx, top - topT / 2, -td); sc.add(tp); } // ER2 E1 (fx roombevel): a rect top as a bevelled box (a round top stays a prism)
  else sc.add(shadedPrism(tableRing(T, tb), top - topT, top, color, { finish: wf, seed: 60 }));
  const [cx, cd] = tableCentre(T, tb), r = tb.L / 2 - inset;
  const apron = tableRing(T, tb).map(([x, d]) => [cx + (x - cx) * (1 - inset / (tb.L / 2)), cd + (d - cd) * (1 - inset / (tb.D / 2))] as P);
  sc.add(shadedPrism(apron, top - topT - apronH, top - topT, color, { finish: wf, seed: 61 }));
  const legs: P[] = tb.shape === 'round'
    ? [1, 3, 5, 7].map(k => [cx + (r - leg * 0.75) * Math.cos(k * Math.PI / 4), cd + (r - leg * 0.75) * Math.sin(k * Math.PI / 4)] as P)
    : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sd]) => [cx + sx * (tb.L / 2 - inset - leg / 2), cd + sd * (tb.D / 2 - inset - leg / 2)] as P);
  const lh = h - topT;
  for (const [li, [x, d]] of legs.entries()) { const b = shadedBox(leg, lh, leg, color, { finish: wf, vertical: true, seed: 70 + li }); b.position.set(x, y0 + lh / 2, -d); sc.add(b); }
}

/** Steel tube size for the open frame stand (mm): 1.5" square tube, the common size for welded aquarium stands. */
const TUBE = 38;

/**
 * Open welded steel stand: square-tube legs at the corners (round: spaced round the circle), a top frame the tank sits
 * on, a bottom frame just above the floor, and extra legs (with cross rails) every ~90 cm on long panes. Nothing in
 * between: the room shows through.
 */
function addFrameStand(sc: THREE.Scene, T: Tank, t: number, top: number, h: number, color: number) {
  const s = Math.min(TUBE, h / 6), foot = 12, yLow = top - h + foot + s / 2, yTop = top - s / 2;
  const box = (w: number, hh: number, d: number, x: number, y: number, z: number, ry = 0) => { const b = shadedBox(w, hh, d, color); b.position.set(x, y, z); b.rotation.y = ry; sc.add(b); };
  if (shapeOf(T) === 'bowl') { addBowlFrame(sc, T, t, top, h, s, foot, yLow, yTop, color, box); return; }
  // leg centres: the outline pushed out to the tube's centre line; each pane's start, plus more along long panes
  const legs: P[] = [];
  for (const w of offsetWalls(T, t - s / 2)) {
    const len = runLength(w), curved = w.length > 2, n = curved ? Math.max(2, Math.round(len / 600)) : Math.max(1, Math.round(len / 900));
    for (let k = 0; k < n; k++) legs.push(alongRun(w, len * k / n));
  }
  const rail = (p: P, q: P, y: number) => {
    const dx = q[0] - p[0], dz = -(q[1] - p[1]), len = Math.hypot(dx, dz) - s;
    if (len > 1) box(len, s, s, (p[0] + q[0]) / 2, y, -(p[1] + q[1]) / 2, Math.atan2(-dz, dx));
  };
  for (const p of legs) { box(s, h - foot, s, p[0], top - (h - foot) / 2, -p[1]); box(s * 0.7, foot, s * 0.7, p[0], top - h + foot / 2, -p[1]); } // legs on small levelling feet
  for (const y of [yTop, yLow]) {
    legs.forEach((p, i) => rail(p, legs[(i + 1) % legs.length], y));                                       // round the outline
    // cross rails front to back between the middle legs of a long tank
    const d0 = Math.min(...legs.map(p => p[1])), d1 = Math.max(...legs.map(p => p[1]));
    for (const p of legs) if (Math.abs(p[1] - d0) < 1) { const q = legs.find(b => Math.abs(b[1] - d1) < 1 && Math.abs(b[0] - p[0]) < 1); if (q && legs.indexOf(q) !== (legs.indexOf(p) + 1) % legs.length && legs.indexOf(p) !== (legs.indexOf(q) + 1) % legs.length) rail(p, q, y); }
  }
}

/**
 * A bowl's frame stand: its flat floor is far narrower than the sphere it carries, so legs round the floor alone make a
 * top-heavy tower. Four legs instead, at the floor's edge under the bowl, splayed out to stand on a circle as wide as
 * the bowl's equator (never past the bowl's own silhouette, so it clears whatever the bowl clears); rings of rail at
 * the top and just above the floor (Nathan 2026-10-13: "looks a little unsafe").
 */
function addBowlFrame(sc: THREE.Scene, T: Tank, t: number, top: number, h: number, s: number, foot: number, yLow: number, yTop: number, color: number,
  box: (w: number, hh: number, d: number, x: number, y: number, z: number, ry?: number) => void) {
  const { R, rb } = bowlDims(T), cx = T.L / 2, cz = -T.D / 2, yFoot = top - h + foot;
  const r0 = Math.max(s, rb + t - s / 2), rf = Math.max(r0, R + t - s / 2);
  const rAt = (y: number) => r0 + (rf - r0) * (top - y) / (top - yFoot);
  const at = (r: number, a: number, y: number) => new THREE.Vector3(cx + r * Math.sin(a), y, cz - r * Math.cos(a));
  const angs = [1, 3, 5, 7].map(k => k * Math.PI / 4); // legs at the diagonals: two front, two back
  for (const a of angs) {
    const p = at(r0, a, top), q = at(rf, a, yFoot), dir = p.clone().sub(q), len = dir.length();
    const b = shadedBox(s, len, s, color); b.position.copy(p).add(q).multiplyScalar(0.5);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); sc.add(b);
    box(s * 0.7, foot, s * 0.7, q.x, top - h + foot / 2, q.z);                                       // levelling foot
  }
  for (const y of [yTop, yLow]) {
    const r = rAt(y);
    angs.forEach((a, i) => {
      const p = at(r, a, y), q = at(r, angs[(i + 1) % angs.length], y), len = p.distanceTo(q) - s;
      if (len > 1) box(len, s, s, (p.x + q.x) / 2, y, (p.z + q.z) / 2, Math.atan2(-(q.z - p.z), q.x - p.x));
    });
  }
}

/** Hood height at the back (mm), above the rim top. */
export { HOOD_H };

/**
 * Classic low-profile moulded hood (lights inside): sits just inside the rim, tallest at the back, curving down to a
 * rounded front, with a recessed feeding hatch. Side profile extruded along the tank length; shaded per vertex so the
 * curve reads without lights.
 */
export function addHood(sc: THREE.Scene, S: TankSetup, T: Tank) {
  const { L, D } = T, t = glassThickness(T, S.render.glass), rim = S.render.rim, look = hoodOf(S)?.look;
  const o = rim ? t + 8 : t, inset = 6, base = rim ? T.H + RIM_DROP : T.H, bev = 3;
  const x0 = -o + inset + bev, x1 = L + o - inset - bev;
  // profile in (u, y): u = -z (front of the hood has the smallest u), y up from the rim top. PM1: `look.riseMm` sets the height at the back (38 = the classic dome, ~14 = a flat lid)
  const uf = -(o - inset - bev), ub = D + o - inset - bev, hb = (look?.riseMm ?? HOOD_H) - bev, hf = Math.min(22, hb - 2), um = (uf + ub) / 2;
  const p0 = new THREE.Vector2(uf + hf, hf), c = new THREE.Vector2(um, hb), p1 = new THREE.Vector2(ub, hb);
  const bow = shapeOf(T) === 'bow';
  const rd = look?.ridge, ru0 = uf + (ub - uf) * (rd?.from ?? 0.5);   // PM1 ridge (Aqueon, Marineland): a flat flap over the front, then a rounded barrel along the back
  const profile = (back: number) => {
    const shape = new THREE.Shape();
    if (rd) {
      const fl = 12, hr = rd.mm - bev, w = ub - ru0;
      shape.moveTo(uf, 0); shape.lineTo(uf, fl - 3); shape.quadraticCurveTo(uf, fl, uf + 6, fl); shape.lineTo(ru0, fl);
      shape.quadraticCurveTo(ru0 + w * 0.04, hr * 0.9, ru0 + w * 0.2, hr); shape.quadraticCurveTo(ru0 + w * 0.6, hr * 1.04, back - 8, hr * 0.7);
      shape.lineTo(back, 0); shape.closePath(); return shape;
    }
    shape.moveTo(uf, 0); shape.lineTo(uf, hf * 0.45);
    shape.quadraticCurveTo(uf, hf, p0.x, p0.y);               // rounded front nose
    shape.quadraticCurveTo(c.x, c.y, back, hb);               // gently domed top rising to the back
    shape.lineTo(back, 0); shape.closePath();
    return shape;
  };
  const warp = (x: number, u: number) => { if (!bow) return u; const f = chord(T, 0, clamp(x, 0, L))?.[0] ?? 0; return ub - (ub - u) * (ub - (f + uf)) / (ub - uf); };
  // PM1: a stepped cut-out in the rear edge (Top Fin, Imagitarium, Marineland) splits the hood into three runs along the length; the middle one is shallower
  const nt = !bow ? look?.notch : undefined, span = x1 - x0;
  const runs: [number, number, number][] = nt ? (() => {
    const a0 = clamp(x0 + span * (nt.at - nt.w / 2), x0 + 20, x1 - 40), a1 = clamp(x0 + span * (nt.at + nt.w / 2), a0 + 20, x1 - 20);
    return [[x0, a0, ub], [a0, a1, ub - nt.dMm], [a1, x1, ub]];
  })() : [[x0, x1, ub]];
  const shade = new THREE.Color(look?.color ?? '#1b1d21'), matte = look?.sheen === 'matte', gloss = look?.sheen === 'gloss';
  const light = new THREE.Vector3(-0.35, 1, 0.6).normalize(), kLo = matte ? 0.75 : gloss ? 0.5 : 0.62, kHi = matte ? 0.6 : gloss ? 1.1 : 0.75;
  for (const [ra, rb, back] of runs) {
    const geo = new THREE.ExtrudeGeometry(profile(back), { depth: rb - ra, steps: bow ? 32 : 1, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 14 });
    geo.rotateY(Math.PI / 2); geo.translate(ra, base, 0);     // local (u, y, e) -> world (ra + e, base + y, -u)
    // bowfront: the profile's front follows the bow (stretched toward the back, which stays straight)
    if (bow) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -warp(p.getX(i), -p.getZ(i))); }
    geo.computeVertexNormals();
    const n = geo.attributes.normal, cols: number[] = [];
    for (let i = 0; i < n.count; i++) {
      const k = kLo + kHi * Math.max(0, n.getX(i) * light.x + n.getY(i) * light.y + n.getZ(i) * light.z);
      cols.push(shade.r * k, shade.g * k, shade.b * k);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const hood = new THREE.Mesh(geo, basic(0xffffff, { vertexColors: true })); hood.userData.room = true; hood.userData.gloss = glossOf(look?.sheen, GLOSS.hood); sc.add(hood);
  }
  // feeding hatch: a rectangle on the top, front-centre, following the dome
  const topY = (u: number) => {                             // height of the top curve at u (sampled Bezier)
    if (rd) return base + (u < ru0 ? 12 : rd.mm - bev) + bev + 0.8;
    let best = hb, err = Infinity;
    for (let i = 0; i <= 64; i++) {
      const s = i / 64, x = (1 - s) ** 2 * p0.x + 2 * (1 - s) * s * c.x + s * s * p1.x;
      if (Math.abs(x - u) < err) { err = Math.abs(x - u); best = (1 - s) ** 2 * p0.y + 2 * (1 - s) * s * c.y + s * s * p1.y; }
    }
    return base + best + bev + 0.8;
  };
  const ua = uf + (ub - uf) * 0.2, ubh = uf + (ub - uf) * 0.42, hx0 = L / 2 - L * 0.13, hx1 = L / 2 + L * 0.13;
  const ya = topY(ua), yb = topY(ubh);
  const hp: number[] = [], seg = bow ? 12 : 1, W = (x: number, y: number, u: number) => [x, y, -warp(x, u)];
  for (let i = 0; i < seg; i++) { const xa = hx0 + (hx1 - hx0) * i / seg, xb = hx0 + (hx1 - hx0) * (i + 1) / seg; hp.push(...W(xa, ya, ua), ...W(xb, ya, ua), ...W(xa, yb, ubh), ...W(xb, yb, ubh)); }
  hp.push(...W(hx0, ya, ua), ...W(hx0, yb, ubh), ...W(hx1, ya, ua), ...W(hx1, yb, ubh));
  sc.add(lines(hp, matte || !look ? 0x45484e : 0x5a5e66, 0.95));
  if (look && !bow) {
    // the soft highlight a satin or gloss lid shows (the same band the product stands use)
    const sh = sheenQuad(look.sheen, span * 0.8, (ub - uf) * 0.5);
    if (sh) { sh.rotation.x = -Math.PI / 2; sh.position.set(L / 2, topY(um) + 0.5, -(um + (ub - um) * 0.1)); sc.add(sh); }
    if (look.label) {                                       // Tetra: the light panel at the rear
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.16, (ub - uf) * 0.1), basic(look.label, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      lb.rotation.x = -Math.PI / 2; lb.position.set(L / 2, topY(ub - (ub - uf) * 0.2) + 0.2, -(ub - (ub - uf) * 0.2)); lb.userData.room = true; sc.add(lb);
    }
    if (look.clips || look.tabs) for (const s of [-1, 1]) {   // Tetra: two hinge clips on the rear edge; Aqueon: small tabs at the ends
      const cl = new THREE.Mesh(new THREE.BoxGeometry(look.clips ? 22 : 16, look.clips ? 14 : 8, look.clips ? 12 : 30), basic(new THREE.Color(look.color ?? '#222222').multiplyScalar(0.8)));
      cl.position.set(L / 2 + s * (look.clips ? L * 0.38 : span / 2 + 2), look.clips ? base + hb + 6 : base + 8, look.clips ? -(ub - 6) : -(um + 20)); cl.userData.room = true; sc.add(cl);
    }
    if (look.cable) {                                       // Imagitarium: a thin cord from the rear-right corner out over the back, with a small inline switch
      const cx = x1 - 30, cz = -(ub - 12), sw = new THREE.Mesh(new THREE.BoxGeometry(26, 10, 14), basic(0x111111));
      sw.position.set(cx, topY(ub - 12) + 4, cz); sw.userData.room = true; sc.add(sw);
      sc.add(lines([cx + 13, topY(ub - 12) + 4, cz, x1 + 40, base + 4, cz - 40, x1 + 40, base + 4, cz - 40, x1 + 80, base - 40, cz - 80], 0x0d0d0d, 1));
    }
  }
  addHoodLamps(sc, T, S.light, base - bev);                 // the lamps on the hood's underside (its bevel's lowest face)
}

/** Fine screen: a dark translucent weave (lane EN); `w` x `d` mm sets how many cells the texture repeats (one cell per 5 mm). */
let meshTex: THREE.CanvasTexture | null = null;
function meshMaterial(w = 0, d = 0) {
  if (!meshTex) {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const g = c.getContext('2d')!; g.clearRect(0, 0, 16, 16); g.fillStyle = 'rgba(40,44,50,0.85)'; g.fillRect(0, 0, 16, 3); g.fillRect(0, 0, 3, 16);
    meshTex = new THREE.CanvasTexture(c); meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping; meshTex.colorSpace = THREE.SRGBColorSpace;
  }
  const t = meshTex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, w / 5), Math.max(1, d / 5));
  return w ? new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }) : basic(0x30353b, { transparent: true, opacity: 0.35, depthWrite: false });
}

/** Front doors (lane EN): glass doors in a dark frame over the front pane of a rectangular tank. */
function addFrontDoors(sc: THREE.Scene, S: TankSetup, T: Tank) {
  if (!S.doors || S.doors === 'none' || shapeOf(T) !== 'rect') return;
  const { L, H } = T, t = glassThickness(T, S.render.glass), z = t + 3, FR = 0x2b2e33, bar = 14;
  const rimTop = S.render.rim ? RIM_H : 0, y0 = 40, y1 = H - rimTop - 4, h = y1 - y0;
  const glassM = basic(0xbfe0ee, { transparent: true, opacity: 0.08, depthWrite: false });
  const put = (m: THREE.Object3D, x: number, y: number, zz: number) => { m.position.set(x, y, zz); m.renderOrder = 9; sc.add(m); };
  const box = (w: number, hh: number, d: number, x: number, y: number, zz: number) => put(shadedBox(w, hh, d, FR), x, y, zz);
  const pane = (w: number, x: number, zz: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM); put(m, x, y0 + h / 2, zz); };
  box(L, y0, 8, L / 2, y0 / 2, z);                                  // kick strip across the bottom
  if (S.doors === 'hinged') {
    const dw = (L - 2 * bar) / 2;
    for (const i of [0, 1]) {
      const x0 = bar + i * dw, cx = x0 + dw / 2;
      pane(dw, cx, z);
      box(dw, bar, 8, cx, y1 - bar / 2, z); box(dw, bar, 8, cx, y0 + bar / 2, z);
      box(bar, h, 8, x0 + (i ? dw - bar / 2 : bar / 2), y0 + h / 2, z);
      box(6, 70, 10, i ? x0 + 9 : x0 + dw - 9, y0 + h / 2, z + 8);   // handle on the meeting edge
      for (const f of [0.2, 0.8]) box(10, 24, 10, i ? x0 + dw - 3 : x0 + 3, y0 + h * f, z + 2); // hinge knuckles on the outer edge
    }
    box(bar, h, 10, L / 2, y0 + h / 2, z);                         // meeting stile
    box(bar, h, 10, bar / 2, y0 + h / 2, z); box(bar, h, 10, L - bar / 2, y0 + h / 2, z);
  } else {
    // two panes in a top and bottom track, the right one in front, overlapping in the middle
    const ov = 60, pw = L / 2 + ov / 2;
    box(L, bar, 14, L / 2, y1 - bar / 2, z + 2); box(L, bar, 14, L / 2, y0 + bar / 2, z + 2);
    for (const i of [0, 1]) {
      const cx = i ? L - pw / 2 : pw / 2, zz = z + (i ? 6 : 1);
      pane(pw, cx, zz);
      box(bar / 2, h - bar * 2, 5, i ? cx - pw / 2 + bar / 4 : cx + pw / 2 - bar / 4, y0 + h / 2, zz);
      box(bar / 2, h - bar * 2, 5, i ? cx + pw / 2 - bar / 4 : cx - pw / 2 + bar / 4, y0 + h / 2, zz);
      box(6, 70, 8, i ? cx - pw / 2 + 14 : cx + pw / 2 - 14, y0 + h / 2, zz + 6);
    }
  }
}

/** Lid: classic black moulded hood with a hinged front flap, or two glass canopy panels on a plastic hinge strip. */
function addLid(sc: THREE.Scene, S: TankSetup, T: Tank) {
  if (S.lid === 'open') return;
  const { L, H, D } = T, t = glassThickness(T, S.render.glass), rim = S.render.rim;
  if (S.lid === 'hood') { addHood(sc, S, T); return; }
  const clips = clipLid(S, T); // a rimless tank's glass lid: 1/4 in short of the opening, on acrylic clips (lidClips.ts)
  // glass top: two panels split along the length, resting on the inner rim lip (rimmed) or on the panes (rimless)
  const pt = LID_T, y = rim ? H - RIM_H + RIM_DROP + 6 + pt / 2 : clips ? H - LID_CLIP_DROP - pt / 2 : H + pt / 2, gap = 3, inset = rim ? 2 : clips ? LID_SHORT : -t;
  const lowIron = S.render.glassType === 'lowiron';
  const mesh = S.lid === 'mesh';
  const faceM = mesh ? meshMaterial() : basic(0xbfe0ee, { transparent: true, opacity: 0.1, depthWrite: false });
  const edgeM = mesh ? basic(0x2b2e33) : glassEdge(basic(lowIron ? 0xa9d3da : 0x3f8f72, { transparent: true, opacity: 0.8, depthWrite: false }));
  const lineM = glassLine(), edges = S.render.edges;
  if (shapeOf(T) !== 'rect') { addShapedCanopy(sc, T, y, pt, inset, faceM, edgeM, edges ? lineM : null); return; }
  const w = (L - 2 * inset - gap) / 2, dp = D - 2 * inset;
  for (const cx of [inset + w / 2, L - inset - w / 2]) {
    const geo = new THREE.BoxGeometry(w, pt, dp), m = [edgeM, edgeM, faceM, faceM, edgeM, edgeM];
    if (mesh) m[2] = m[3] = meshMaterial(w, dp);
    const g = new THREE.Mesh(geo, m); g.position.set(cx, y, -D / 2); g.renderOrder = 7; sc.add(g);
    if (edges) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineM); e.position.copy(g.position); e.renderOrder = 8; sc.add(e); }
  }
  const hinge = shadedBox(L - 2 * inset, pt + 2, 12, 0x2b2e33); hinge.position.set(L / 2, y, -D * 0.38); sc.add(hinge); // back strip | front flap
  if (clips) addLidClips(sc, S, T, basic(0xd6eaf0, { transparent: true, opacity: 0.5, depthWrite: false }), edges ? lineM : null);
}

/** A convex ring clipped to the box x0..x1, d0..d1 (footprint coordinates); [] if nothing is left. */
function clipRing(ring: P[], x0: number, x1: number, d0: number, d1: number): P[] {
  let out = ring;
  for (const [k, v, keepLess] of [[0, x0, false], [0, x1, true], [1, d0, false], [1, d1, true]] as const) {
    const inn = (p: P) => (keepLess ? p[k] <= v : p[k] >= v), next: P[] = [];
    for (let i = 0; i < out.length; i++) {
      const p = out[i], q = out[(i + 1) % out.length];
      if (inn(p)) next.push(p);
      if (inn(p) !== inn(q)) { const s = (v - p[k]) / (q[k] - p[k]); next.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); }
    }
    out = next; if (out.length < 3) return [];
  }
  return out;
}

/** Longest canopy sold as one piece (mm); longer tanks take two side by side, as real bowfronts over ~4 ft do. */
const CANOPY_MAX = 1000;

/**
 * Glass canopy for a non-rectangular tank, as sold for bowfront, hexagon, pentagon and corner tanks: a fixed back strip
 * and a hinged front flap cut to the front's shape (the bow, the angled panes, the quarter-round's arc), joined by a
 * plastic hinge strip straight across; a trim-to-fit plastic filler along the back edge (cut round filter and cords);
 * a small plastic handle on each flap's front edge. Long tanks take two canopies side by side. A bowl's opening gets
 * one round cover plate with a lift knob.
 */
function addShapedCanopy(sc: THREE.Scene, T: Tank, y: number, pt: number, inset: number, faceM: THREE.Material, edgeM: THREE.Material, lineM: THREE.Material | null) {
  const y0 = y - pt / 2, y1 = y + pt / 2, PLASTIC = 0x2b2e33;
  const plate = (ring: P[]) => {
    if (ring.length < 3) return;
    const geo = prismGeometry(ring, y0, y1), g = new THREE.Mesh(geo, [faceM, edgeM]); g.renderOrder = 7; sc.add(g);
    if (lineM) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), lineM); e.renderOrder = 8; sc.add(e); }
  };
  const knob = (x: number, d: number, ry: number, w: number, depth: number) => {
    const k = shadedBox(w, 7, depth, PLASTIC); k.position.set(x, y1 + 3.5, -d); k.rotation.y = ry; sc.add(k);
  };
  if (shapeOf(T) === 'bowl') { plate(circleRing(T, bowlDims(T).rt - inset)); knob(T.L / 2, T.D / 2, 0, 18, 18); return; }
  const L = T.L, ring = offsetRing(T, -inset), gap = 3, strip = 12;
  const front = Math.min(...ring.map(p => p[1])), back = Math.max(...ring.map(p => p[1]));
  // the hinge a little behind the middle, so the flap (the part lifted to feed) is the bigger piece
  const dh = front + (back - front) * 0.58, fill = Math.min(40, (back - front) * 0.08);
  const n = L > CANOPY_MAX ? 2 : 1, xs = Array.from({ length: n + 1 }, (_, i) => (L * i) / n);
  for (let i = 0; i < n; i++) {
    const xa = xs[i] + (i ? gap / 2 : -Infinity), xb = xs[i + 1] - (i < n - 1 ? gap / 2 : -Infinity);
    plate(clipRing(ring, xa, xb, -Infinity, dh - gap / 2));                 // front flap
    plate(clipRing(ring, xa, xb, dh + gap / 2, back - fill));               // fixed back strip
    const filler = clipRing(ring, xa, xb, back - fill + 1, Infinity);       // trim-to-fit plastic filler
    if (filler.length >= 3) sc.add(shadedPrism(filler, y0, y1 - 0.5, PLASTIC));
    const hinge = clipRing(ring, xa, xb, dh - strip / 2, dh + strip / 2);   // hinge strip over the joint
    if (hinge.length >= 3) sc.add(shadedPrism(hinge, y0 - 1, y1 + 1, PLASTIC));
    // handle: centred on the flap, just behind its front edge, square to the glass there
    const cx = (Math.max(xa, 0) + Math.min(xb, L)) / 2, c = chord(T, 0, cx);
    if (!c) continue;
    const g = nearestGlass(T, cx, c[0]), k = inset + 14;
    knob(cx - g.n[0] * k, c[0] - g.n[1] * k, Math.atan2(g.n[0], -g.n[1]), 44, 10);
  }
}

/** Silhouette card width / height. */
export const PERSON_ASPECT = 0.34;
/** Gap between the tank's outline (as seen from the eye) and the person's near side, mm. */
const PERSON_GAP = 250;
/** Straight-on eye position (horizontal), for placements that do not follow the orbit. */
export const straightOnEye = (S: TankSetup, T: Tank) => ({ x: T.L / 2, z: S.camera.dist });
/**
 * Where the scale person stands: a fixed spot in the room, chosen from the straight-on view: beside the tank on the
 * chosen side, as far from that eye as the tank centre (equal scale when viewed straight on). If that spot is behind
 * the room wall they take the other side; if both are, they stand against the wall. They stay put while orbiting
 * (Nathan, 2026-10-08: following the view made them jump sides).
 */
export const personSpot = (S: TankSetup, T: Tank) => personPlacement(S, T, straightOnEye(S, T));
export function personPlacement(S: TankSetup, T: Tank, eye: { x: number; z: number }) {
  const t = glassThickness(T, S.render.glass), rim = S.render.rim ? t + 8 : t;
  const h = S.person.height, w = h * PERSON_ASPECT, floor = floorY(T, S.render, S.stand);
  const vx = T.L / 2 - eye.x, vz = -T.D / 2 - eye.z, r = Math.hypot(vx, vz) || 1, ux = vx / r, uz = vz / r;
  let half = halfWidth(T, ux, uz, rim); // tank half-width across the view (with a table: the table's, from its edge)
  if (tableOn(S)) for (const [x, d] of tableRing(T, S.stand.table)) half = Math.max(half, Math.abs((x - T.L / 2) * -uz + (-d + T.D / 2) * ux));
  const phi = Math.asin(Math.min(0.9, (half + PERSON_GAP + w / 2) / r));
  // rotate eye->tank about the eye: a positive angle swings toward screen-right
  const spot = (a: number) => ({ x: eye.x + vx * Math.cos(a) - vz * Math.sin(a), z: eye.z + vx * Math.sin(a) + vz * Math.cos(a) });
  const wp = wallPlane(S, T), wb = wp.back, wr = wp.right, wl = wp.left, m = w / 2 + 5, ws = S.wall.side;
  const cw = ws === 'corner' ? cornerWalls(S, T) : null, cws = cw ? [cw.left, cw.right] : [];
  const cornerIn = (p: { x: number; z: number }) => cws.reduce((q, w) => { const v = w.n[0] * q.x + w.n[1] * q.z - w.c - m; return v < 0 ? { x: q.x - w.n[0] * v, z: q.z - w.n[1] * v } : q; }, p);
  const blocked = (p: { x: number; z: number }) => S.wall.show && (cw ? cws.some(w => w.n[0] * p.x + w.n[1] * p.z < w.c + m) : ws === 'back' ? p.z - m < wb : ws === 'right' ? p.x + m > wr : p.x - m < wl);
  let side: -1 | 1 = S.person.side === 'left' ? -1 : 1, p = spot(side * phi);
  if (blocked(p)) {
    const q = spot(-side * phi);
    if (!blocked(q)) { p = q; side = side === 1 ? -1 : 1; } else p = cw ? cornerIn(cornerIn(p)) : ws === 'back' ? { ...p, z: wb + m } : ws === 'right' ? { ...p, x: wr - m } : { ...p, x: wl + m };
  }
  return { x: p.x, z: p.z, w, h, floor, side };
}
function addPerson(sc: THREE.Scene, S: TankSetup, T: Tank) {
  if (!S.person.show) return;
  const p = personSpot(S, T), g = new THREE.PlaneGeometry(p.w, p.h); g.translate(0, p.h / 2, 0);
  const m = new THREE.Mesh(g, cardMaterial('person', personTexture(), 'cutout'));
  m.position.set(p.x, p.floor, p.z); m.name = 'person'; m.userData.room = true; sc.add(m);
}

/** Room wall width and floor size, mm: big enough that nothing runs out at the minimum zoom (lane V, 2026-10-14; 0.1 zoom, 2026-10-15). */
const ROOM_SPAN = 120000;
/** Half the room's width along the wall, mm: the end walls stand this far either side of the tank centre. */
const ROOM_HALF = 2500;
/**
 * ER1 (fx roomform): the room floor as a grid with vertex colours: soft window light, a little brighter toward the room (away from the wall)
 * and toward the window side (left), a little dimmer deep in the corner. Still 8000 wide (AR finds the floor by `parameters.width`) and
 * the same size and centre once scaled, so the texture UVs and the contact shadows sit as before.
 */
function floorFormGeometry(T: Tank, S: TankSetup) {
  const U = ROOM_SPAN / 8000, cut = [-60000, -24000, -12000, -6000, -3000, -1500, 0, 1500, 3000, 6000, 12000, 24000, 60000], back = S.wall.show && S.wall.side === 'back';
  const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [], n = cut.length;
  for (const ly of cut) for (const lx of cut) {
    const u = lx, f = ly; // mm from the floor's centre: u along the wall (left < 0), f toward the viewer; the plane is turned so local +y = world -z: flip
    const k = back ? (0.9 + 0.13 * sst(-1500, 3500, -f)) * (1.04 - 0.07 * sst(-4000, 4000, u)) : 1;
    pos.push(lx / U, ly / U, 0); nor.push(0, 0, 1); col.push(k, k, k * 0.995);
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(roomArmOn() ? col.map(() => 1) : col, 3)); g.setIndex(idx); // ER2 E1 arms: albedo only, no baked light
  (g as unknown as { parameters: { width: number } }).parameters = { width: 8000 };
  void T; return g;
}

/** Plain room floor under the stand/wall, so the room doesn't float in a void. One-sided (invisible from below). */
function addFloor(sc: THREE.Scene, S: TankSetup, T: Tank) {
  if (!S.stand.show && !S.wall.show && !S.person.show) return;
  // 120 m across so zoomed all the way out (eye stepped back, lane V) its edge never shows; scaled, not resized,
  // because render/ar.ts finds the floor by its 8000 geometry width
  const fg = FX.roomform ? floorFormGeometry(T, S) : new THREE.PlaneGeometry(8000, 8000), ft = FX.roomtex ? floorTexture() : null; // RR3 (fx roomtex): wood / carpet / tile, world-space UVs
  if (ft) setWorldUV(fg, ft, ROOM_SPAN / 8000);
  const f = new THREE.Mesh(fg, ft ? basic(0xffffff, FX.roomform ? { map: ft, vertexColors: true } : { map: ft }) : basic(0xb3aca1, FX.roomform ? { vertexColors: true } : {}));
  f.scale.setScalar(ROOM_SPAN / 8000); f.rotation.x = -Math.PI / 2; f.position.set(T.L / 2, floorY(T, S.render, S.stand) - 0.5, -T.D / 2);
  f.userData.room = true; sc.add(f);
}

/** RR2 (fx roomcontact, render/roomLight.ts): the room's contact shadows, fitted to the stand just built (scene children from `n0` tagged stand). */
function addRoomContact(sc: THREE.Scene, S: TankSetup, T: Tank, n0: number) {
  const box = new THREE.Box3();
  for (const o of sc.children.slice(n0)) if (o.userData.stand) box.expandByObject(o);
  // SH1: the real outlines (x, d) -> world (x, -d): the stand's per style, the tank's footprint. Frame and catalogue stands keep the box.
  const w2 = (r: P[]) => r.map(([x, d]) => [x, -d] as [number, number]);
  const st = S.stand, standRing = !st.show ? null : st.style === 'table' || st.style === 'custom' ? w2(tableRing(T, st.table)) : st.style === 'cabinet' && shapeOf(T) !== 'rect' ? w2(offsetRing(T, glassThickness(T, S.render.glass))) : null;
  const wp = wallPlane(S, T), m = roomContact({
    standRing, tankRing: shapeOf(T) === 'rect' ? null : w2(footprint(T).ring),
    stand: S.stand.show && !box.isEmpty() ? box : null, L: T.L, D: T.D, y0: tankUnderside(T, S.render), y1: T.H + (S.lid === 'hood' ? HOOD_H : RIM_H),
    floorY: floorY(T, S.render, S.stand), floor: S.stand.show || S.wall.show || S.person.show,
    wall: S.wall.show ? { side: S.wall.side as 'back' | 'left' | 'right' | 'corner', back: wp.back, left: wp.left, right: wp.right } : null,
    soft: FX.roomsoft,
  });
  if (m) sc.add(m);
}

/**
 * ER1 (fx roomform): the wall as a coarse grid with vertex colours: a little darker at the foot (floor bounce is warm and low, and the wall
 * turns away from the window light), brightest at working height, a touch dimmer at the ceiling; on the main wall also a slow fall-off
 * away from the window side (left). Same size and centre as the plain PlaneGeometry, so the UVs and the AR floor / wall lookups hold.
 */
function wallFormGeometry(w: number, h: number, win: boolean) {
  const xs = win ? [-w / 2, -6000, -3000, 0, 3000, 6000, w / 2] : [-w / 2, w / 2], ys = [0, 250, 700, 1400, Math.max(1500, h - 500), h];
  const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [], nx = xs.length;
  for (const y of ys) for (const x of xs) {
    const k = (0.9 + 0.1 * sst(0, 1400, y)) * (1 - 0.05 * sst(h - 500, h, y)) * (win ? 1.05 - 0.1 * sst(-3500, 3500, x) : 1);
    pos.push(x, y - h / 2, 0); nor.push(0, 0, 1); col.push(k, k * 0.998, k * 0.99);
  }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(roomArmOn() ? col.map(() => 1) : col, 3)); g.setIndex(idx); // ER2 E1 arms: albedo only, no baked light
  return g;
}

/** Room wall behind the tank, against a short end (peninsula), or two walls in a corner. One-sided, so it vanishes when viewed from behind. */
function addWall(sc: THREE.Scene, S: TankSetup, T: Tank) {
  if (!S.wall.show) return;
  const { L, D } = T, wp = wallPlane(S, T), fy = floorY(T, S.render, S.stand);
  const ROOM_H = ceilingH(S.wall), SPAN = ROOM_SPAN, SKIRT_H = 90, SKIRT_D = Math.max(1, Math.min(14, wallGap(S))); // a skirting board thinner than the gap
  const g = new THREE.Group();
  const panel = (w: THREE.Group, off: number, win = false) => { // off: shift along the wall (a corner wall starts at the corner)
    const wg = FX.roomform ? wallFormGeometry(SPAN, ROOM_H, win) : new THREE.PlaneGeometry(SPAN, ROOM_H), wt = FX.roomtex ? wallTexture() : null; if (wt) setWorldUV(wg, wt); // RR3: faint paint noise
    const wx = FX.roomform ? { vertexColors: true } : {}; // ER1 (fx roomform): the wall's own soft gradient
    const wall = new THREE.Mesh(wg, basic(S.wall.color, wt ? { map: wt, ...wx, userData: { wallPaint: true } } : { ...wx, userData: { wallPaint: true } })); // normal +z, toward the tank; recoloured in place (patchLook)
    wall.position.set(off, ROOM_H / 2, 0); wall.userData.room = true; w.add(wall);
    const skirt = shadedBox(SPAN, SKIRT_H, SKIRT_D, 0xf1efe9, undefined, false, 'trim'); skirt.position.set(off, SKIRT_H / 2, SKIRT_D / 2); w.add(skirt);
  };
  // a faint line down an inside corner where two walls meet, so the flat-shaded walls read as a corner (Nathan,
  // 2026-10-15); x along the wall, a step out into the room (toward -sx) so neither wall's face hides it
  const seam = (w: THREE.Group, x: number, sx: number) => {
    if (FX.noink) return; // ER1 (fx noink)
    const l = lines([x - sx * 2, 0, 2, x - sx * 2, ROOM_H, 2], 0x000000, 0.14); l.userData.room = true; w.add(l);
  };
  // a ceiling at the wall's top, so zoomed far out the room has a lid instead of the space beyond; one-sided (seen
  // only from below), in the (first) wall group so whatever hides the walls (the AR view) hides it too
  const ceiling = (w: THREE.Group) => {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN), basic(0xf3f1ec));
    c.rotation.x = Math.PI / 2; c.position.set(L / 2, fy + ROOM_H, -D / 2); c.userData.room = true;
    w.updateMatrixWorld(true); w.attach(c);
  };
  if (S.wall.side === 'corner') { // each wall from the corner out into the room; local +x of a wall turned by a is (cos a, -sin a)
    const cw = cornerWalls(S, T);
    for (const a of [Math.PI / 4, -Math.PI / 4]) {
      const w = new THREE.Group(); panel(w, a > 0 ? -SPAN / 2 : SPAN / 2, false);
      w.position.set(cw.corner[0], fy, cw.corner[1]); w.rotation.y = a; sc.add(w);
      if (a > 0) { ceiling(w); seam(w, 0, 1); } // this wall runs from the corner along local -x
    }
    return;
  }
  panel(g, 0, true);
  // end walls square to the wall, ROOM_HALF either side of the tank, so the room has sides instead of a wall running
  // off forever (Nathan, 2026-10-15); in the wall's group, so they hide with it
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * ROOM_HALF, 0, SPAN / 2); e.rotation.y = -s * Math.PI / 2; g.add(e);
    panel(e, 0); seam(g, s * ROOM_HALF, s);
  }
  if (S.wall.side === 'back') g.position.set(L / 2, fy, wp.back);
  else if (S.wall.side === 'right') { g.position.set(wp.right, fy, -D / 2); g.rotation.y = -Math.PI / 2; }
  else { g.position.set(wp.left, fy, -D / 2); g.rotation.y = Math.PI / 2; }
  sc.add(g); ceiling(g);
}

/** World position of floor-plan point (x, d) on ground at height y; in a bowl (floor radius rb > 0) pushed out from the axis to meet the glass at that height. */
function flare(T: Tank, x: number, d: number, y: number, rb: number): [number, number, number] {
  if (!rb) return [x, y, -d];
  const k = Math.max(1, (bowlRadius(T, y) - 0.5) / rb), cx = T.L / 2, cd = T.D / 2;
  return [cx + (x - cx) * k, y, -(cd + (d - cd) * k)];
}

const SKIRT_DARK = 0.4;
const SAND_SKIRT_DARK = 0.22; // SB4: a sand bed's cross-section is a little darker toward the floor, not a different material // how much darker the ground's skirt gets at the floor than at its top rim
/** TV1 (R265, Nathan 2026-12-02: "render after"): while a pour stroke is held only the ground's shape is redrawn (the painted surface; no 3D grains, no litter),
 *  the full tank is rebuilt once on release (render/viewer.ts `liveGround`). */
export const GROUND_LIVE = { on: false };
export function addSubstrate(sc: THREE.Scene, S: TankSetup, T: Tank) {
  const pools = S.terrain.on && !!S.terrain.pools?.length, swamp = S.terrain.on; // shaped ground (custom terrain, a swamp's pools): finer mesh
  if (!S.substrate.show && !swamp) return;
  // Light map on: the ground is plain flat-looking sand (3D stones and a busy texture hid the contour lines and labels)
  const sub = S.render.beams && S.light.type !== 'flat' ? { ...S.substrate, type: 'white' as const, litter: undefined } : S.substrate, { L, D } = T, tile = sub.type === 'custom' ? blendTile(sub.custom) : SUBSTRATES[sub.type].tile * 2, h = (x: number, d: number) => groundHeight(S, T, x, d);
  // top surface as a 16x16 grid (bilinear surfaces curve along diagonals) clipped to the outline, and a skirt round the
  // outline; UVs from physical mm so grain size is constant
  type V3 = [number, number, number];
  // surface roughness (2026-11-03): lumps and ripples on the ground's skin only, a few mm, up to ~15 mm in heaped spots, at 100 %; pieces and grains still stand on
  // the smooth ground. A finer grid (about 14 mm cells) so the ripples show; the light map's plain floor stays plain.
  const ra = (S.render.beams && S.light.type !== 'flat' ? 0 : roughOf(S.substrate)) / 100;
  // irregular, not a repeating wave: seeded value noise, domain-warped, three scales (about 130, 50 and 20 mm), a ridged octave for
  // sharper crests, and a slow noise that swells and calms the amplitude so some stretches are flat and others heaped
  const bump = sandBump(S.layout.seed, ra); // (scene/sandSkin.ts: the same lumps the swimmers' floor rests on)
  const top: number[][] = [], side: number[][] = [], N = swamp ? 72 : ra > 0 ? clamp(Math.round(Math.max(T.L, T.D) / 14), 16, 120) : 16, wy = waterY(T, S.water.level);
  // a bowl flares above its floor: the ground spreads out from the centre to meet the glass at its own height
  const bowl = shapeOf(T) === 'bowl', rb = bowl ? bowlDims(T).rb : 0;
  // never flush with the bottom glass (a terrain point dragged to 0 z-fought with it into stripes, audit #14)
  const archB = archBulge(T), onFront = (p: P) => archB > 0 && p[1] < archB + 1e-6;
  // an arch's front glass leans out above the floor: the ground's front edge reaches it at its own height
  const G = (p: P): V3 => { const y = Math.max(0.6, h(p[0], p[1]) + (ra ? bump(p[0], p[1]) : 0)); return onFront(p) ? [p[0], y, -(frontAt(T, y) + 0.4)] : flare(T, p[0], p[1], y, rb); };
  // memoized (SP2, 2026-11-27): the grid, the vertex normals and the cells read each vertex up to six times; the noise and the terrain curve made that most of a rebuild, and pouring rebuilds every frame
  const p3c: (V3 | undefined)[] = [], P3 = (i: number, j: number): V3 => (p3c[i * (N + 1) + j] ??= G([L * i / N, D * j / N]));
  // VF-C2: the height of the DRAWN top surface at (x, depth): the grid's own triangles (each cell a fan from its first corner), not
  // the exact ground G. Things draped on the ground (contact blobs, berms, leaf litter) follow this, or the 14 mm mesh over
  // ripples as fine as 22 mm stands through them (pale shards and dark polygons on the sand, Nathan 2026-11-13)
  const gridY = new Float32Array((N + 1) * (N + 1)); for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) gridY[i * (N + 1) + j] = P3(i, j)[1];
  const surfY = (x: number, d: number) => {
    const fx = clamp(x / L * N, 0, N), fz = clamp(d / D * N, 0, N), i = Math.min(N - 1, Math.floor(fx)), j = Math.min(N - 1, Math.floor(fz)), u = fx - i, w = fz - j;
    const y0 = gridY[i * (N + 1) + j], y1 = gridY[(i + 1) * (N + 1) + j], y2 = gridY[(i + 1) * (N + 1) + j + 1], y3 = gridY[i * (N + 1) + j + 1];
    return u >= w ? y0 + (y1 - y0) * u + (y2 - y1) * w : y0 + (y2 - y3) * u + (y3 - y0) * w;
  };
  const SURF = (x: number, d: number): V3 => { const g = G([x, d]); return [g[0], surfY(x, d), g[2]]; };
  // cheap slope shading: brightness from the ground's tilt toward a light above, front and left, per grid vertex and
  // blended across each cell (one flat shade per cell showed the 16x16 grid as sharp-edged squares on gentle slopes);
  // the lit shader's normal likewise per grid vertex and blended (computeVertexNormals on these unshared triangles gave
  // one normal per triangle, so the fixture light drew every triangle's edge)
  const light = new THREE.Vector3(-0.35, 1, 0.45).normalize(), topCol: number[] = [], topNrm: number[] = [], topWet: number[] = [];
  // terrestrial ground (lane T1): its own colour when dry; darker below the water line (a paludarium's pool) and in a
  // damp band above it where the water wicks up, which also gets a faint wet sheen (`aWet`, see wetSheen)
  const sandLook = sub.type !== 'custom' && SUBSTRATES[sub.type].kind === 'sand' && !SUBSTRATES[sub.type].terra && !sb2().n ? SAND_SHEEN[sub.type] ?? null : null; // SB4
  const terra = sub.type !== 'custom' && !!SUBSTRATES[sub.type].terra, wetY = S.water.on ? wy : -Infinity;
  const wetAt = (y: number) => y <= wetY ? 1 : clamp(1 - (y - wetY) / 35, 0, 1) ** 1.6;
  const sheenAt = (y: number) => y <= wetY ? 0.25 : wetAt(y); // under water the sheen is the water's, not the ground's
  const WET = [0.47, 0.44, 0.41]; // wet ground: darker, a little richer (blue drops most)
  const vcol: number[][] = [];
  // colour, normal and sheen of the ground at a point q with the surface tilt `a` (along x) and `b` (along depth)
  const tint = S.render.beams && S.light.type !== 'flat' ? null : groundTint(S); // VF3 broad colour patches (render/grains.ts)
  const shadeAt = (q: V3, a: THREE.Vector3, b: THREE.Vector3): number[] => { const c = shade0(q, a, b); if (tint) { const t = tint(q[0], -q[2]); c[0] *= t[0]; c[1] *= t[1]; c[2] *= t[2]; } return c; };
  const shade0 = (q: V3, a: THREE.Vector3, b: THREE.Vector3): number[] => {
    const n = new THREE.Vector3().crossVectors(a, b).normalize(); if (n.y < 0) n.negate();
    const k = clamp(0.55 + 0.6 * n.dot(light), 0, 1.15) / 1.15;
    if (terra) { const w = wetAt(q[1]); return [...WET.map(c => k * (1 - w * (1 - c))), n.x, n.y, n.z, sheenAt(q[1])]; }
    // emerged ground reads as damp soil and moss (mottled), not aquarium gravel
    const dry = clamp((q[1] - wy) / 12, 0, 1), mo = 0.5 + 0.5 * Math.sin(q[0] * 0.045 + Math.sin(q[2] * 0.05) * 2.4);
    return [k * (1 - dry * (0.42 + 0.12 * mo)), k * (1 - dry * (0.3 - 0.12 * mo)), k * (1 - dry * (0.62 + 0.05 * mo)), n.x, n.y, n.z, 0];
  };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(N, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(N, j + 1);
    const a = new THREE.Vector3(...P3(i1, j)).sub(new THREE.Vector3(...P3(i0, j))), b = new THREE.Vector3(...P3(i, j1)).sub(new THREE.Vector3(...P3(i, j0)));
    vcol[i * (N + 1) + j] = shadeAt(P3(i, j), a, b);
  }
  // the same at any point, from the ground's own height a few mm either side (not blended between the 16x16 vertices,
  // whose kinks ran down the whole skirt as full-height bands where it follows a slope)
  const exactAt = (p: P) => {
    const e = 4, x0 = clamp(p[0] - e, 0, L), x1 = clamp(p[0] + e, 0, L), d0 = clamp(p[1] - e, 0, D), d1 = clamp(p[1] + e, 0, D);
    const a = new THREE.Vector3(...G([x1, p[1]])).sub(new THREE.Vector3(...G([x0, p[1]]))), b = new THREE.Vector3(...G([p[0], d1])).sub(new THREE.Vector3(...G([p[0], d0])));
    return shadeAt(G(p), a, b);
  };
  const colAt = (p: P) => { // colour, normal and sheen, bilinear between the grid vertices round p
    const fx = clamp(p[0] / L * N, 0, N), fz = clamp(p[1] / D * N, 0, N), i = Math.min(N - 1, Math.floor(fx)), j = Math.min(N - 1, Math.floor(fz)), u = fx - i, w = fz - j;
    const c00 = vcol[i * (N + 1) + j], c10 = vcol[(i + 1) * (N + 1) + j], c01 = vcol[i * (N + 1) + j + 1], c11 = vcol[(i + 1) * (N + 1) + j + 1];
    return [0, 1, 2, 3, 4, 5, 6].map(c => (c00[c] * (1 - u) + c10[c] * u) * (1 - w) + (c01[c] * (1 - u) + c11[c] * u) * w);
  };
  const slopeK = (c: number[]) => clamp(0.55 + 0.6 * new THREE.Vector3(c[3], c[4], c[5]).normalize().dot(light), 0, 1.15) / 1.15; // the vertex shade's slope term
  // coarse grounds in 3D (render/grains.ts): the painted top and skirt step back from the glass by `gsh`, behind the row
  // of grains pressed against it (both cut it: a seam where the surface sliced the stones, a bare strip where it did not)
  // a blend with sand or mud patches: barely, or the sand there stops short of the glass (its stones then show partly,
  // pressed into the sand at the glass)
  const gl = sub.show && !GROUND_LIVE.on ? grainLook(sub) : null, gsh = gl && !bowl ? Math.min((gl.size[0] + gl.size[1]) / 2 * 0.55, grainPatchy(sub) ? 2.5 : Infinity) : 0;
  const clipIn = (poly: P[]) => { // keep the part at least gsh from every pane (the outlines are convex)
    if (!gsh) return poly;
    for (const e of footprint(T).edges) {
      const at = (p: P) => -((p[0] - e.a[0]) * e.n[0] + (p[1] - e.a[1]) * e.n[1]) - gsh, out: P[] = [];
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length], a = at(p), b = at(q);
        if (a >= 0) out.push(p);
        if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      });
      poly = out; if (poly.length < 3) return [];
    }
    return poly;
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cell = clipIn(clipToFootprint(T, [[L * i / N, D * j / N], [L * (i + 1) / N, D * j / N], [L * (i + 1) / N, D * (j + 1) / N], [L * i / N, D * (j + 1) / N]]));
    if (cell.length < 3) continue;
    const q = [P3(i, j), P3(i + 1, j), P3(i + 1, j + 1), P3(i, j + 1)];
    const a = new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])), b = new THREE.Vector3(...q[3]).sub(new THREE.Vector3(...q[0]));
    const n = new THREE.Vector3().crossVectors(a, b).normalize(); if (n.y < 0) n.negate();
    const v = cell.map(G); // a whole cell is the quad as before; a cut one is a fan
    // grain from above on gentle ground; on a steep bank (swamp pool walls) from the side it faces, so it does not
    // smear into streaks (audit #15); only where there are pools: switching projection cell by cell on plain hills left a seam in the texture
    const uv = n.y > 0.6 || !pools ? (p: V3) => [p[0] / tile, -p[2] / tile] : Math.abs(n.x) > Math.abs(n.z) ? (p: V3) => [-p[2] / tile, p[1] / tile] : (p: V3) => [p[0] / tile, p[1] / tile];
    const cc = cell.map(colAt);
    for (let m = 1; m < v.length - 1; m++) for (const t of [0, m, m + 1]) {
      top.push(v[t], uv(v[t])); topCol.push(...cc[t].slice(0, 3)); topWet.push(cc[t][6]);
      const nn = new THREE.Vector3(...cc[t].slice(3)).normalize(); topNrm.push(nn.x, nn.y, nn.z);
    }
  }
  // the skirt round the outline in short strips, so its top edge follows the ground (swamp banks are not straight);
  // the back shows through clear back glass (peninsula, orbiting round the back)
  const seg = Math.min(L, D) / N, edges = footprint(T).edges;
  // terrestrial ground (not in a bowl): the skirt in height bands, each vertex shaded wet or dry by its height, cut at
  // the water line and its damp band; 'layered': a flat clay-ball drainage layer at the bottom (40 % of the shallowest
  // ground at the glass, 6-40 mm) and a thin dark mesh sheet on it, the soil above
  const banded = terra && !bowl, sideMk: number[] = [], sideCol: number[] = [], sideNrm: number[] = [], leca: number[][] = [], lecaCol: number[] = [], mesh: number[][] = [], meshCol: number[] = [];
  let dh = 0;
  if (sub.type === 'layered' && banded) {
    let lo = Infinity;
    for (const e of edges) for (let k = 0; k <= 8; k++) lo = Math.min(lo, G([e.a[0] + (e.b[0] - e.a[0]) * k / 8, e.a[1] + (e.b[1] - e.a[1]) * k / 8])[1]);
    dh = clamp(0.5 * lo, 8, 45);
  }
  const cuts = !banded ? [] : [...new Set([0, ...(dh ? [dh, dh + 2.5] : []), ...[wetY, wetY + 12, wetY + 35].filter(y => y > 0), Infinity])].sort((a, b) => a - b);
  const lecaTile = LECA.tile * 2;
  for (const e of edges) {
    const m = Math.max(1, Math.ceil(e.len / seg));
    for (let k = 0; k < m; k++) {
      // with 3D grains pressed against the glass, the painted skirt steps back behind them (it hid them)
      const p: P = [e.a[0] + (e.b[0] - e.a[0]) * k / m - e.n[0] * gsh, e.a[1] + (e.b[1] - e.a[1]) * k / m - e.n[1] * gsh], q: P = [e.a[0] + (e.b[0] - e.a[0]) * (k + 1) / m - e.n[0] * gsh, e.a[1] + (e.b[1] - e.a[1]) * (k + 1) / m - e.n[1] * gsh];
      const s0 = e.s0 + e.len * k / m, s1 = e.s0 + e.len * (k + 1) / m, gp = sandLook ? SURF(p[0], p[1]) : G(p), gq = sandLook ? SURF(q[0], q[1]) : G(q); // SB4: a sand skirt rises to the top mesh's own triangles (the smooth ground was a hair lower: a dark line along the rim)
      if (banded) {
        for (let c = 0; c < cuts.length - 1; c++) {
          const y0 = cuts[c], y1 = cuts[c + 1], a0 = Math.min(y0, gp[1]), a1 = Math.min(y1, gp[1]), b0 = Math.min(y0, gq[1]), b1 = Math.min(y1, gq[1]);
          if (a1 - a0 < 1e-3 && b1 - b0 < 1e-3) continue;
          const [arr, col, tl] = y1 <= dh ? [leca, lecaCol, lecaTile] : y1 <= dh + 2.5 ? [mesh, meshCol, tile] : [side, sideCol, tile];
          const pts: V3[] = [[p[0], a0, -p[1]], [q[0], b0, -q[1]], [q[0], b1, -q[1]], [p[0], a1, -p[1]]], ss = [s0, s1, s1, s0];
          for (const i of [0, 1, 2, 0, 2, 3]) {
            arr.push(pts[i], [ss[i] / tl, pts[i][1] / tl]); const w = wetAt(pts[i][1]);
            // the soil band carries the top surface's slope shade at the rim, so no line shows where they meet
            const kk = arr === side ? slopeK(colAt(i === 0 || i === 3 ? p : q)) : 1;
            col.push(...WET.map(c => (1 - w * (1 - c)) * kk));
          }
        }
        continue;
      }
      // a bowl: in bands up the curve of the glass (one straight strip would cut inside the sphere, a cone)
      const archFront = archB > 0 && e.n[1] < -0.5, bands = bowl || archFront ? 8 : 1, cx = L / 2, cd = D / 2;
      const on = (c: P, top: number, j: number): V3 => {
        const y = top * j / bands; if (archFront && j < bands) return [c[0], y, -(frontAt(T, y) + (j ? 0.4 : 0))];
        if (!bowl || j === bands) return j === bands ? (c === p ? gp : gq) : [c[0], 0, -c[1]];
        const f = (bowlRadius(T, y) - 0.5) / rb; return [cx + (c[0] - cx) * f, y, -(cd + (c[1] - cd) * f)];
      };
      const rim = [exactAt(p), exactAt(q)];
      for (let j = 0; j < bands; j++) {
        const pts: V3[] = [on(p, gp[1], j), on(q, gq[1], j), on(q, gq[1], j + 1), on(p, gp[1], j + 1)];
        const uv = [[s0, pts[0][1]], [s1, pts[1][1]], [s1, pts[2][1]], [s0, pts[3][1]]], ends = [p, q, q, p], tops = [gp[1], gq[1], gq[1], gp[1]];
        for (const i of [0, 1, 2, 0, 2, 3]) {
          side.push(pts[i], [uv[i][0] / tile, uv[i][1] / tile]);
          // patch mask: at the rim it is the top surface's own, and going down the skirt it reads further inside the tank
          // (a skirt along one pane has one depth, so the mask read at (x, depth) alone made full-height vertical bands)
          const dn = tops[i] - pts[i][1], mk0 = ends[i]; sideMk.push((mk0[0] - e.n[0] * dn) / tile, (mk0[1] - e.n[1] * dn) / tile);
          // the skirt starts at the top surface's own colour at the rim (a flat darker shade left a visible line where they
          // meet) and darkens toward the floor
          const c = rim[ends[i] === p ? 0 : 1], f = 1 - (tint ? 0.55 : sandLook ? SAND_SKIRT_DARK : SKIRT_DARK) * (1 - clamp(pts[i][1] / (tops[i] || 1), 0, 1)) ** (tint ? 0.8 : 1);
          sideCol.push(c[0] * f, c[1] * f, c[2] * f);
          if (sandLook) sideNrm.push(e.n[0] * 0.5, 0.7, -e.n[1] * 0.5); // SB4: lit like the surface it meets (a flat vertical normal read a third darker: a jump at the rim)
        }
      }
    }
  }
  const mk = (arr: number[][], shade: THREE.ColorRepresentation, cols?: number[], nrm?: number[], wet?: number[], map?: THREE.Texture, maskAt?: number[]) => {
    if (!arr.length) return;
    const g = new THREE.BufferGeometry(); if (cols?.length) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    if (nrm) g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); // applyLighting keeps a normal it finds
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr.filter((_, i) => i % 2 === 0).flat(), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(arr.filter((_, i) => i % 2 === 1).flat(), 2));
    const m = new THREE.MeshBasicMaterial({ map: map ?? (sub.type === 'custom' ? blendTexture(sub.custom, 'a') : substrateTexture(sub.type)), color: shade, vertexColors: !!cols?.length, side: THREE.DoubleSide });
    m.userData.sub = true; if (map && map === gapFlat) m.userData.gapFlat = true; // QA23: patchLook keeps the flat gap
    if (sub.type === 'custom' && sub.custom.grains.length > 1) {
      g.setAttribute('aMk', new THREE.Float32BufferAttribute(maskAt ?? arr.filter((_, i) => i % 2 === 0).flatMap(v => [v[0] / tile, -v[2] / tile]), 2));
      blendGrains(m, sub.custom);
    }
    if (wet && terra) wetSheen(m, g, wet); else if (sandLook && !map) sandSheen(m, sandLook);
    sc.add(new THREE.Mesh(g, m));
  };
  // coarse grounds in 3D (render/grains.ts): the painted surface darkened to the shadowed gaps between the grains
  const gd = gl && !(sub.type === 'custom' && sub.custom.grains.length > 1); // a blend darkens only its stones' patches (blendGrains)
  // QA23 (?gapmatch, default off): the ground under the 3D grains is one flat colour matched to the grains' mean (a white 1 px map keeps the shader the same)
  const gapCol = gd ? gapMatchColour(sub) : null, gapFlat = gapCol ? flatTexture() : undefined;
  mk(top, gapCol ?? (gd ? gapShade() : 0xffffff), topCol, topNrm, topWet, gapFlat); mk(side, gapCol ?? (gd ? gapShade() : 0xffffff), sideCol, sideNrm.length ? sideNrm : undefined, undefined, gapFlat, sideMk.length ? sideMk : undefined); // the skirt a touch darker so the layer reads through the glass
  mk(leca, 0xb4b4b4, lecaCol, undefined, undefined, lecaTexture()); mk(mesh, 0x3a3d38, meshCol, undefined, undefined, meshTexture());
  // the bottom of the ground, seen through the bottom pane from under a tank with no stand (Nathan 2026-10-20: a plain
  // sand-coloured sheet showed there); a layered ground's bottom is its clay balls
  const fr = footprint(T).ring, under: number[][] = [], lay = sub.type === 'layered' && banded, ut = lay ? lecaTile : tile;
  for (let i = 1; i < fr.length - 1; i++) for (const p of [fr[0], fr[i], fr[i + 1]]) under.push([p[0], 0.3, -p[1]], [p[0] / ut, p[1] / ut]);
  mk(under, lay ? 0x8c8c8c : 0x9a9a9a, undefined, undefined, undefined, lay ? lecaTexture() : undefined);
  sc.userData.groundAt = (x: number, d: number) => G([x, d]); // the drawn ground, for the contact shadows (render/contact.ts)
  sc.userData.groundSurfY = surfY; // height only, no noise lookup (the animals' blobs, every frame)
  sc.userData.groundSurface = SURF; // the same on the mesh's own triangles (draped things: render/contact.ts)
  // VF-C2 (fx embed): what the berm round a piece needs to look like the ground (render/contact.ts bermMesh)
  if (FX.embed && sub.show) sc.userData.groundSkin = { map: sub.type === 'custom' ? blendTexture(sub.custom, sub.custom.grains.length > 1 ? 'm' : 'a') : substrateTexture(sub.type), color: gd ? 0x6e6e6e : 0xffffff, tile, colAt: (x: number, d: number) => colAt([x, d]).slice(0, 6), terra }; // VF9: the ground's own bilinear colour (exactAt shaded each point by its ripple-scale slope: pale hard-edged slivers over the smoother ground, Nathan 2026-11-15)
  if (gl) for (const o of [...grainMeshes(S, T, (x, d) => G([x, d])), ...(bowl ? [] : glassGrains(S, T, (x, d) => G([x, d])[1]))]) sc.add(o);
  const gt = grainTop(gl); // litter lies on the grains
  if (sub.litter?.density && !GROUND_LIVE.on) for (const o of litterMeshes(S, T, (x, d) => { const p = SURF(x, d); p[1] += gt; return p; })) sc.add(o);
}

/** SB4: how each painted sand glints (from the reference photos, research/visual/sb4/README.md): `glint` = brightness of single sparkling grains, `share` = the part of grains that catch the light, `satin` = a broad soft sheen (ooids). */
const SAND_SHEEN: Partial<Record<string, { glint: number; share: number; satin: number }>> = {
  white: { glint: 0.55, share: 0.05, satin: 0.02 }, aragonite: { glint: 0.3, share: 0.04, satin: 0.07 }, black: { glint: 0.95, share: 0.07, satin: 0.03 },
  coral: { glint: 0.35, share: 0.04, satin: 0.03 }, tsand: { glint: 0.2, share: 0.03, satin: 0 },
};
/** SB4: sparkle on a painted sand. Per grain (a hashed cell about 0.5 mm in the ground's own space) a random facet normal; the few grains
 *  whose facet mirrors the light to the eye flash, so the glints move as the camera does. Fades out where a cell is under a pixel (far away
 *  they would shimmer); the lit shader's own light scales it, like wetSheen. */
function sandSheen(m: THREE.MeshBasicMaterial, k: { glint: number; share: number; satin: number }) {
  m.userData.post = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    sh.fragmentShader = sh.fragmentShader.replace('vec3 aqLt = aqLight(); outgoingLight *= aqLt;', `vec3 aqLt = aqLight(); outgoingLight *= aqLt;
{ vec3 sV = normalize(cameraPosition - vAqP), sN = normalize(vAqN), sH = normalize(normalize(vec3(-0.2, 1.0, 0.35)) + sV);
  vec3 sc = floor(vAqP / 0.5); vec3 sh3 = fract(sin(vec3(dot(sc, vec3(12.9, 78.2, 37.7)), dot(sc, vec3(26.1, 12.3, 91.3)), dot(sc, vec3(63.7, 41.9, 17.1)))) * 43758.5);
  float sFade = 1.0 - smoothstep(0.25, 0.6, length(fwidth(vAqP)) / 0.5);
  vec3 sF = normalize(sN + (sh3 - 0.5) * 1.6);
  float sG = step(1.0 - ${k.share.toFixed(3)}, fract(sh3.x * 7.31 + sh3.y * 3.17)) * pow(max(dot(sF, sH), 0.0), 40.0);
  outgoingLight += (${k.glint.toFixed(3)} * sG * sFade + ${k.satin.toFixed(3)} * pow(max(dot(sN, sH), 0.0), 10.0)) * min(aqLt, vec3(1.5)); }`);
  };
}
/**
 * Wet sheen on terrestrial ground (lane T1): where `aWet` > 0 (the damp band above a paludarium's water line, faintly
 * below it) a soft highlight of the light above, seen in the view direction. Its own define keeps its program apart
 * from the custom blend's (both patch the lit shader through userData.post).
 */
function wetSheen(m: THREE.MeshBasicMaterial, g: THREE.BufferGeometry, wet: number[]) {
  if (!wet.some(v => v > 0.01)) return;
  g.setAttribute('aWet', new THREE.Float32BufferAttribute(wet, 1));
  m.defines = { AQ_WET: '' };
  m.userData.post = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aWet; varying float vAqWet;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAqWet = aWet;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAqWet;')
      .replace('vec3 aqLt = aqLight(); outgoingLight *= aqLt;', `vec3 aqLt = aqLight(); outgoingLight *= aqLt;
if (vAqWet > 0.01) { vec3 aqH = normalize(normalize(vec3(-0.2, 1.0, 0.35)) + normalize(cameraPosition - vAqP));
  outgoingLight += vAqWet * 0.2 * pow(max(dot(normalize(vAqN), aqH), 0.0), 18.0) * min(aqLt, vec3(1.5)); }`);
  };
}

/**
 * Custom substrate with a second grain (Nathan 2026-10-13; SM1 2026-11-14: one continuous mix, no patches). A local ratio
 * r of the second grain (`blendRatio`: broad drifts and smaller pockets, its floor-wide mean the share, its unevenness
 * set by the mix) is compared with a fine threshold noise one grain across: where the noise is under r that grain is
 * the second, otherwise the first. So 20 % reads as sparse flecks, 60 % as dense, and the change between is gradual.
 * Far away (many grains per pixel) the comparison softens to a straight blend, so the share holds at any distance.
 */
/** The shader's uniforms for a blend of 2+ grains; with `u`, its values are updated in place (patchLook). Grain k is the
 *  k-th of `blendOrder` (0 = the remainder). `uDark`: each grain's tile shade (x first, y second), dark where 3D stones lie
 *  on it (the gaps between them); `uDark2`: the same for the third to fifth. `uF`: field repeats per tile, grain-noise
 *  repeats per tile, bias, amp (bias = the second grain's); `uOff`: the two fields' starts; `uBias`: the biases of grains
 *  1-4; `uMapB` .. `uMapE`: the tiles of grains 1-4 (only as many as the blend has). */
type TexU = { value: THREE.Texture };
interface BlendUniforms { uField: TexU; uFine: TexU; uF: { value: THREE.Vector4 }; uOff: { value: THREE.Vector4 }; uDark: { value: THREE.Vector3 }; uDark2: { value: THREE.Vector3 }; uBias: { value: THREE.Vector4 }; [map: string]: unknown }
const MAP_UNIFORMS = ['uMapB', 'uMapC', 'uMapD', 'uMapE'] as const, TILE_OF = ['b', 'c', 'd', 'e'] as const;
function blendUniforms(b: TankSetup['substrate']['custom'], u?: BlendUniforms): BlendUniforms {
  const z = blendZone(b), f = new THREE.Vector4(z.scale, z.fine, z.bias, z.amp), off = new THREE.Vector4(z.off[0], z.off[1], z.off[2], z.off[3]);
  const k = (on: boolean) => (on ? GAPS : 1), ord = blendOrder(b), dk = ord.map(g => k(grain3D(g.grain)));
  const dark = new THREE.Vector3(dk[0], dk[1], 1), dark2 = new THREE.Vector3(dk[2] ?? 1, dk[3] ?? 1, dk[4] ?? 1), bias = new THREE.Vector4(z.biases[1] ?? 0, z.biases[2] ?? 0, z.biases[3] ?? 0, z.biases[4] ?? 0);
  const out: BlendUniforms = u ?? { uField: { value: substrateFieldTexture() }, uFine: { value: substrateFineTexture() }, uF: { value: f }, uOff: { value: off }, uDark: { value: dark }, uDark2: { value: dark2 }, uBias: { value: bias } };
  if (u) { u.uF.value.copy(f); u.uOff.value.copy(off); u.uDark.value.copy(dark); u.uDark2.value.copy(dark2); u.uBias.value.copy(bias); }
  for (let i = 1; i < ord.length; i++) { const name = MAP_UNIFORMS[i - 1], tex = blendTexture(b, TILE_OF[i - 1]), cur = out[name] as TexU | undefined; if (cur) cur.value = tex; else out[name] = { value: tex }; }
  return out;
}
/** The painted ground under 3D stones, darkened to the shadowed gaps between them (a single grain: the material colour). */
const GAPS = 0.3; // grain editor (2026-11-28): the painted pebbles between 3D grains read cartoony at 0.45
function blendGrains(m: THREE.MeshBasicMaterial, b: TankSetup['substrate']['custom']) {
  const ng = b.grains.length; if (ng === 1) return;
  const uniforms = m.userData.blend = blendUniforms(b); // patchLook updates them in place
  m.userData.ng = ng; // one program per grain count (render/lighting.ts progKey)
  // the shader's own field offsets for grains 2-4 (art/placeholder GRAIN_FIELD_OFF)
  const offs = GRAIN_FIELD_OFF_N.map(o => `vec2(${o[0].toFixed(2)}, ${o[1].toFixed(2)})`);
  const maps = MAP_UNIFORMS.slice(0, ng - 1).join(', ');
  // the ratio of ordered grain k (k >= 1): its own drift and pocket noise, biased so its mean is its share
  const ratio = (k: number) => `{ vec2 cz = texture2D(uField, vAqMk * uF.x + uOff.xy + ${offs[k]}).rg * 255.0 - 128.0; rr[${k}] = exp(${k === 0 ? '0.0' : `uBias.${'xyzw'[k - 1]}`} + uF.w * (cz.x * 0.8 + cz.y * 0.6) / 40.0); }`; // GB3: a softmax of per-grain fields
  // two grains: the code that drew them before GB1; more: the same idea with a ratio per grain and cumulative thresholds
  const blendFn = ng === 2 ? `vec4 aqBlend(vec2 uv) {
  vec2 cz = texture2D(uField, vAqMk * uF.x + uOff.xy).rg * 255.0 - 128.0;
  float r = 1.0 / (1.0 + exp(-(uF.z + uF.w * (cz.x * 0.8 + cz.y * 0.6) / 40.0)));
  vec2 fp = vAqMk * uF.y + uOff.zw;
  float px = max(length(dFdx(fp)), length(dFdy(fp))) * 256.0; // noise texels per pixel (4 = one grain)
  float w = clamp(0.04 + 0.06 * px, 0.04, 0.5);
  float b = clamp((r - texture2D(uFine, fp).r) / (2.0 * w) + 0.5, 0.0, 1.0);
  // a grain drawn as 3D stones darkens its painted tile (the gaps between stones) and shows as paint only where its stones
  // are dense: in sparse areas the ground is the other grain (no ink-like blobs where a stone is missing)
  float s1 = mix(1.0, smoothstep(0.3, 0.7, 1.0 - r), step(uDark.x, 0.99)), s2 = mix(1.0, smoothstep(0.3, 0.7, r), step(uDark.y, 0.99));
  float w2 = (1.0 - (1.0 - b) * s1) * s2;
  return texture2D(map, uv) * mix(1.0, uDark.x, s1) * (1.0 - w2) + texture2D(uMapB, uv) * mix(1.0, uDark.y, s2) * w2;
}` : `vec4 aqBlend(vec2 uv) {
  float rr[${ng}];
  ${Array.from({ length: ng - 1 }, (_, i) => ratio(i + 1)).join('\n  ')}
  float tot = 0.0; for (int i = 1; i < ${ng}; i++) tot += rr[i];
  float kk = max(tot, 1.0); rr[0] = 1.0 - tot / kk; for (int i = 1; i < ${ng}; i++) rr[i] /= kk;
  vec2 fp = vAqMk * uF.y + uOff.zw;
  float px = max(length(dFdx(fp)), length(dFdy(fp))) * 256.0;
  float w = clamp(0.04 + 0.06 * px, 0.04, 0.5);
  float n = texture2D(uFine, fp).r;
  float dk[5]; dk[0] = uDark.x; dk[1] = uDark.y; dk[2] = uDark2.x; dk[3] = uDark2.y; dk[4] = uDark2.z;
  vec4 tx[5]; tx[0] = texture2D(map, uv); ${Array.from({ length: ng - 1 }, (_, i) => `tx[${i + 1}] = texture2D(${MAP_UNIFORMS[i]}, uv);`).join(' ')}
  // grain k holds the noise values between the cumulative ratios of the grains after it and its own (the last grain lowest);
  // a 3D grain shows as paint only where it is dense (as with two grains), the rest going to the others in proportion
  float hi = 1.0, bHi = 1.0, sum = 0.0; vec4 acc = vec4(0.0);
  for (int k = 0; k < ${ng}; k++) {
    float lo = hi - rr[k], bLo = k == ${ng - 1} ? 0.0 : clamp((lo - n) / (2.0 * w) + 0.5, 0.0, 1.0);
    float m = max(bHi - bLo, 0.0), sk = mix(1.0, smoothstep(0.3, 0.7, rr[k]), step(dk[k], 0.99));
    acc += tx[k] * mix(1.0, dk[k], sk) * m * sk; sum += m * sk; hi = lo; bHi = bLo;
  }
  return sum > 0.001 ? acc / sum : tx[0];
}`;
  m.userData.post = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, uniforms);
    // the patch mask is read at the ground's position (aMk: x, depth over the tile), not the surface's own uv: the top,
    // its steeper cells and the skirt each project their uv differently, and patches broke into a line where they met
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMk; varying vec2 vAqMk;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAqMk = aMk;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform sampler2D uField, uFine, ${maps}; uniform vec4 uF, uOff, uBias; uniform vec3 uDark, uDark2; varying vec2 vAqMk;
${blendFn}
void main() {`).replace('texture2D(map, vMapUv);', 'aqBlend(vMapUv);').replace('texture2D(map, uv2)', 'aqBlend(uv2)');
  };
}

/** QA23: a white 1 px map (the flat gap colour under 3D grains, ?gapmatch): the material colour alone then sets the ground's colour. */
const flatTexture = (() => {
  let t: THREE.DataTexture | undefined;
  return () => { if (!t) { t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; } return t; };
})();
/** Soft dark ellipse for contact shadows (radial falloff to zero at the edge). */
const shadowTex = (() => {
  let t: THREE.Texture | undefined;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return (t = new THREE.CanvasTexture(c));
  };
})();
const shadowGeo = (() => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); g.userData.keep = true; return g; })();
/**
 * A soft shadow on the ground under an animal: under the light above, strongest when it rests on the ground and
 * fading as it rises (gone by about two body lengths). Ellipse = body length x a share of its height, turned with it.
 */
function contactShadow(S: TankSetup, T: Tank, x: number, depth: number, bottom: number, w: number, h: number, yaw: number, roams = false, surf?: (x: number, d: number) => number) {
  const m = new THREE.Mesh(surf ? new THREE.PlaneGeometry(1, 1, 6, 6).rotateX(-Math.PI / 2) : shadowGeo, new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  // SD1 pass 2: fitted to where the animal is NOW (roam.ts calls it each frame): on the ground under it (not at its home's height), darker and tighter near the floor, wider and fainter as it rises, gone past 1.6 lengths
  const fit = (fx: number, fy: number, fz: number, fyaw: number) => {
    const g = groundHeight(S, T, fx, -fz), lift = Math.max(0, fy - h / 2 - g), k = 0.5 * Math.exp(-lift / (0.5 * w)), s = 1 + lift / w * 0.9;
    m.visible = k >= 0.05 && lift <= 1.6 * w; (m.material as THREE.MeshBasicMaterial).opacity = k;
    m.scale.set(w * 1.1 * s, 1, Math.max(h * 0.6, w * 0.22) * s); m.rotation.y = fyaw * D2R; m.position.set(fx, g + 0.5, fz);
    // SD2 (R263): the flat quad was cut through by the rippled sand mesh (up to ~15 mm), leaving jagged pale polygons in the blob (the big angelfish ones): drape its grid on the drawn surface
    if (surf && m.visible) {
      const p = m.geometry.attributes.position, sx = m.scale.x, sz = m.scale.z, c = Math.cos(m.rotation.y), si = Math.sin(m.rotation.y);
      for (let i = 0; i < p.count; i++) { const a = p.getX(i) * sx, b = p.getZ(i) * sz; p.setY(i, surf(fx + a * c + b * si, a * si - b * c - fz) - g); }
      p.needsUpdate = true; m.frustumCulled = false;
    }
  };
  fit(x, bottom + h / 2, -depth, yaw);
  if (!m.visible && !roams) return null;
  m.userData.nolight = true; m.renderOrder = 1; m.userData.fit = fit;
  return m;
}

export function cardGeometry(w: number, h: number, bend: number, rows = 1) {
  const g = new THREE.PlaneGeometry(w, h, 16, rows); // rows > 1: a swimmer's median fins ripple when it hovers (swim.ts aFinH)
  if (bend) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w / 2); p.setZ(i, bend * w * 0.14 * (1 - u * u)); }
    g.computeBoundingSphere();
  }
  return g;
}

function outline(w: number, h: number) {
  const r = lines([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0, -w / 2, h / 2, 0, -w / 2, -h / 2, 0], 0x3d8bff, 1);
  (r.material as THREE.Material).depthTest = false; r.renderOrder = 10;
  return r;
}

/** The selection box round an aquascape item: its bounding box, drawn over everything. */
function boxOutline(g: THREE.BufferGeometry) {
  if (!g.boundingBox) g.computeBoundingBox();
  const { min: a, max: b } = g.boundingBox!, c = [[a.x, a.y, a.z], [b.x, a.y, a.z], [b.x, a.y, b.z], [a.x, a.y, b.z], [a.x, b.y, a.z], [b.x, b.y, a.z], [b.x, b.y, b.z], [a.x, b.y, b.z]];
  const e = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7].flatMap(i => c[i]);
  const r = lines(e, 0x3d8bff, 1);
  (r.material as THREE.Material).depthTest = false; r.renderOrder = 10; r.userData.nolight = true;
  return r;
}

/** One fish's or item's objects in the scene and the key they were built from: an unchanged key keeps them (patchTank). */
interface Part { key: string; objs: THREE.Object3D[]; meshes: THREE.Mesh[] }

export interface BuiltTank {
  scene: THREE.Scene;
  fishMeshes: THREE.Mesh[];
  meshById: Map<number, THREE.Mesh>;
  /** Custom terrain grid points (userData.dot = index), present while editing. */
  dotMeshes: THREE.Mesh[];
  /** Aquascape items (userData.item = id; userData.plant on plants). */
  itemMeshes: THREE.Mesh[];
  /** Per fish / item in scene order (audit #52-53: an edit rebuilds only the parts whose key changed). */
  fishParts: Part[];
  itemParts: Part[];
  /** How many of the scene's children come before the items and animals: a patched scene keeps a full build's order. */
  contentAt: number;
}

/**
 * The fields the meshes outside the fish and items depend on: a change to any of them rebuilds the whole tank. Left
 * out: the fish and items (patched part by part), the camera, the values that are only uniforms (colour temperature,
 * brightness, room light, lane K's power / light type / measured PAR / map unit, fish stand out) and the colours `patchLook` sets in place (water colour and opacity;
 * the wall colour; a custom substrate's colours, share and mix).
 */
export function envKey(S: TankSetup) {
  const { kelvin: _k, room: _r, bright: _b, watts: _w, tech: _t, par: _q, mapUnit: _u, mapStep: _ms, mapStepLux: _ml, bulbW: _bw, mapSlice: _sl, mapShells: _sh, mapShade: _msh, outcomes: _oc, mapDark: _dk, ...light } = S.light, { pop: _p, ...render } = S.render;
  const { color: _wc, opacity: _o, ...water } = S.water, { color: _c, ...wall } = S.wall;
  const custom = { grains: S.substrate.custom.grains.map(g => g.grain) }; // the grain kinds and their number: the colours, shares and mix are `patchLook`'s
  // the condition (lane AL) is uniforms only
  // PF3 (A6a): plantBuy, priceOverrides (PR1), discoverOn and constraints are planning-only (no mesh reads them; checked by grep of src/render); locks stay in (epiphytes.ts seats tied plants by isLocked)
  const { plantBuy: _pb, priceOverrides: _po, discoverOn: _do, constraints: _cn, ...rest } = S; // removed, not nulled: a present key would keep its position and change the string's order
  return JSON.stringify({ ...rest, layout: { ...S.layout, space: null }, fish: null, items: null, camera: null, grow: null, condition: null, tech: S.tech && { ...S.tech, place: null }, light, render, water, wall, substrate: { ...S.substrate, custom: S.substrate.type === 'custom' && grainLook(S.substrate) ? S.substrate.custom : custom } }); // 3D stones take their colours at build
}
/** The values `patchLook` sets. */
export const lookKey = (S: TankSetup) => JSON.stringify([S.water.color, S.water.opacity, S.wall.color, S.substrate.custom]);

/** Water surface tint and opacity (addWater). */
const surfaceLook = (w: TankSetup['water']) => ({ color: new THREE.Color(0xd8eef2).lerp(new THREE.Color(w.color), 0.25 + 0.5 * w.opacity), opacity: 0.1 + 0.25 * w.opacity });

/** Recolour a built tank in place for a change that only `lookKey` sees (same envKey). */
export function patchLook(sc: THREE.Scene, S: TankSetup) {
  const s = surfaceLook(S.water), b = S.substrate.custom;
  sc.traverse(o => {
    const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
    if (!m?.userData) return;
    if (o.userData.waterVol) { o.userData.waterVol = S.water.opacity > 0 ? 'on' : 'off'; o.visible = o.userData.waterVol === 'on'; }
    if (m.userData.waterSurf) { m.color.copy(s.color); m.opacity = s.opacity; }
    else if (m.userData.wallPaint) m.color.set(S.wall.color);
    else if (m.userData.sub && !m.userData.gapFlat && S.substrate.type === 'custom') {
      m.map = blendTexture(b, 'a');
      const u = m.userData.blend as BlendUniforms | undefined;
      if (u) blendUniforms(b, u); // the same uniform objects the program holds
    }
  });
}

/**
 * Custom terrain editing aids: a dot on every grid point (drawn over everything so plants never hide one) and faint
 * grid lines following the ground between them. `hot` = the point being dragged.
 */
function addTerrainDots(sc: THREE.Scene, S: TankSetup, T: Tank, edit: TerrainEdit): THREE.Mesh[] {
  const hot = edit.hot;
  const t = S.terrain, g = (x: number, d: number) => groundHeight(S, T, x, d), dots: THREE.Mesh[] = [], pts: number[] = [];
  const rb = shapeOf(T) === 'bowl' ? bowlDims(T).rb : 0, disc = terrainDisc(T);
  const step = t.arc ? T.D / t.rows : t.radial ? disc.rx / t.rows : Math.min(T.L / (t.cols - 1), T.D / (t.rows - 1));
  const r = clamp(step * 0.17, 7, 20); // big and easy to grab; still well clear of the neighbouring point
  const geo = new THREE.SphereGeometry(r, 12, 8), ring = new THREE.SphereGeometry(r * 1.45, 12, 8);
  // see-through so they hide little of the ground being shaped (Nathan 2026-10-15): the fill truly clear (drawn into no
  // pixel, still what the pointer grabs), only a thin dark outline at the sphere's silhouette; the one being dragged a
  // faint orange
  const mat = (c: number, opacity: number) => basic(c, { depthTest: false, depthWrite: false, transparent: true, opacity, colorWrite: opacity > 0 });
  const fill = mat(0xffffff, 0), hotM = mat(0xffb020, 0.35);
  const edge = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uCol: { value: new THREE.Color(0x1d2a33) }, uA: { value: 0.8 } },
    vertexShader: 'varying vec3 vN, vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    // a hairline at the silhouette: 1 - n.v past ~0.65 is the outer ~5 % of the ring's radius
    fragmentShader: 'uniform vec3 uCol; uniform float uA; varying vec3 vN, vV; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uCol, uA * smoothstep(0.55, 0.7, f)); }' });
  // a point in a pool's core shapes nothing you see (the floor there is the corner slope): faded
  const faint = edge.clone(); faint.uniforms = { uCol: edge.uniforms.uCol, uA: { value: 0.22 } };
  const pools = S.terrain.pools ?? [];
  terrainPoints(t, T).forEach((p, k) => {
    const y = g(p.x, p.depth);
    if (!inside(T, p.x, p.depth, -1)) return; // outside a round or angled tank: still shapes the ground, not shown
    const o = new THREE.Mesh(ring, pools.length && poolWet(pools, T, p.x, p.depth) >= 1 ? faint : edge); o.position.set(...flare(T, p.x, p.depth, y, rb)); o.renderOrder = 20; o.userData = { nolight: true, dot: k }; sc.add(o); dots.push(o); // the rim grabs too
    const m = new THREE.Mesh(geo, k === hot ? hotM : fill); m.position.copy(o.position); m.renderOrder = 21; m.userData = { nolight: true, dot: k }; sc.add(m); dots.push(m);
  });
  const seg = 10, seg2 = (x0: number, d0: number, x1: number, d1: number) => pts.push(...flare(T, x0, d0, g(x0, d0) + 1, rb), ...flare(T, x1, d1, g(x1, d1) + 1, rb));
  if (t.arc) { // an arc through each ring of a pie slice grid, round its apex (stretched in a non-pie Tank B)
    const hh = t.arc * Math.PI / 360, sx = T.L / 2 / Math.sin(hh);
    const P = (k: number, a: number): [number, number] => [T.L / 2 + (k / t.rows) * Math.sin(a) * sx, T.D - (k / t.rows) * Math.cos(a) * T.D];
    for (let k = 1; k <= t.rows; k++) {
      const n = pieSegs(k, t.arc) * seg;
      for (let i = 0; i < n; i++) seg2(...P(k, -hh + 2 * hh * i / n), ...P(k, -hh + 2 * hh * (i + 1) / n));
    }
  } else if (t.radial) { // a circle through each ring (ellipse in a non-round Tank B; flared out to the glass in a bowl)
    for (let k = 1; k <= t.rows; k++) {
      const n = Math.max(24, Math.round(2 * Math.PI * k) * seg), rx = disc.rx * k / t.rows, rd = disc.rd * k / t.rows;
      for (let i = 0; i < n; i++) {
        const a0 = 2 * Math.PI * i / n, a1 = 2 * Math.PI * (i + 1) / n;
        seg2(disc.x + rx * Math.cos(a0), disc.depth + rd * Math.sin(a0), disc.x + rx * Math.cos(a1), disc.depth + rd * Math.sin(a1));
      }
    }
  } else {
    for (let j = 0; j < t.rows; j++) for (let i = 0; i < (t.cols - 1) * seg; i++) {
      const d = T.D * j / (t.rows - 1); seg2(T.L * i / ((t.cols - 1) * seg), d, T.L * (i + 1) / ((t.cols - 1) * seg), d);
    }
    for (let i = 0; i < t.cols; i++) for (let j = 0; j < (t.rows - 1) * seg; j++) {
      const x = T.L * i / (t.cols - 1); seg2(x, T.D * j / ((t.rows - 1) * seg), x, T.D * (j + 1) / ((t.rows - 1) * seg));
    }
  }
  sc.add(lines(pts, 0xffffff, 0.35));
  return [...dots, ...addPoolHandles(sc, S, T, edit)];
}

/** The terrain editor's grip on one pool: which pool (index in terrain.pools) and which handle. */
export interface PoolGrab { k: number; part: PoolPart }
/** UI state of the terrain editor: on, the grid point being dragged, the pool the panel shows and its handle in a drag. */
export interface TerrainEdit { on: boolean; hot: number | null; pool: number; poolHot?: PoolGrab | null }
const POOL_COL: Record<PoolPart, number> = { c: 0xffb020, w: 0x78c8ff, l: 0x78c8ff, b: 0xbee6a0 };
/**
 * Pool editing aids (Pools tool, Nathan 2026-10-16): each pool's outline on the ground (solid: where its bank meets the
 * land; dashed: its core, where the floor is the corner slope) and, on the pool the panel shows, four square handles:
 * centre (move), width, length and bank. Drawn over everything, like the grid dots.
 */
function addPoolHandles(sc: THREE.Scene, S: TankSetup, T: Tank, edit: TerrainEdit): THREE.Mesh[] {
  const pools = S.terrain.pools ?? [], out: THREE.Mesh[] = [], g = (x: number, d: number) => groundHeight(S, T, x, d) + 2;
  const r = clamp(Math.min(T.L, T.D) * 0.018, 7, 16), box = new THREE.BoxGeometry(r * 1.6, r * 1.6, r * 1.6);
  pools.forEach((p, k) => {
    const sel = k === edit.pool, pts: number[] = [], core: number[] = [], n = 96;
    for (let i = 0; i < n; i++) for (const [e, arr, dash] of [[1, pts, false], [1 - p.bank, core, true]] as const) {
      if (dash && i % 2) continue;
      const P = (a: number) => { const x = clamp(p.x + p.rx * e * Math.cos(a), 0, 1) * T.L, d = clamp(p.d + p.rd * e * Math.sin(a), 0, 1) * T.D; return inside(T, x, d, -1) ? [x, g(x, d), -d] : null; };
      const a0 = P(2 * Math.PI * i / n), a1 = P(2 * Math.PI * (i + 1) / n);
      if (a0 && a1) arr.push(...a0, ...a1);
    }
    for (const arr of [pts, core]) if (arr.length) {
      const l = lines(arr, sel ? 0x2a6fd0 : 0xffffff, sel ? 0.95 : 0.5); l.renderOrder = 20;
      (l.material as THREE.Material).depthTest = false; l.userData.nolight = true; sc.add(l);
    }
    if (!sel) return;
    for (const [part, h] of Object.entries(poolHandles(p)) as [PoolPart, { u: number; v: number }][]) {
      const hot = edit.poolHot?.k === k && edit.poolHot.part === part, x = h.u * T.L, d = h.v * T.D;
      const m = new THREE.Mesh(box, basic(hot ? 0xffffff : POOL_COL[part], { depthTest: false, depthWrite: false, transparent: true, opacity: 0.9 }));
      m.position.set(x, g(x, d) + r, -d); m.renderOrder = 22; m.userData = { nolight: true, pool: { k, part } }; sc.add(m); out.push(m);
    }
  });
  return out;
}

/**
 * The parts a first load (or an opened file / example) shows one after another as their shader programs link (lane PL,
 * viewer.ts reveal), in this order; each top-level child of a built scene carries its index as userData.part (none = 0).
 */
export const PART = { room: 0, glass: 1, ground: 2, hardscape: 3, plants: 4, animals: 5 } as const;
const tagFrom = (sc: THREE.Scene, n0: number, part: (o: THREE.Object3D) => number) => { for (const o of sc.children.slice(n0)) o.userData.part = part(o); };
/** Does o (or anything under it) draw with the hardscape's material (the 3D back wall does)? */
const solidIn = (o: THREE.Object3D) => { let s = false; o.traverse(c => { s ||= !!((c as THREE.Mesh).material as THREE.Material | undefined)?.userData?.solid; }); return s; };

export function buildTank(S: TankSetup & { units: Units }, T: Tank, selId: Sel, edit?: TerrainEdit, selItem: Sel = null): BuiltTank {
  return withBuildArm(arm => { const b = buildTankArm(S, T, selId, edit, selItem); b.scene.userData.roomArm = arm; return b; }); // ER2 E1: one arm for the whole build, tagged on the scene
}
function buildTankArm(S: TankSetup & { units: Units }, T: Tank, selId: Sel, edit?: TerrainEdit, selItem: Sel = null): BuiltTank {
  const sc = new THREE.Scene();
  const ghost = tankView.ghost || tankView.empty; // path 1 before a tank is chosen: the animals only, in an invisible box
  if (!ghost) { addTank(sc, S, T); addWater(sc, S, T); if (S.water.on) addAlgae(sc, T, waterY(T, S.water.level), LU); tagFrom(sc, 0, () => PART.glass); }
  let n0 = sc.children.length; if (!ghost) addSubstrate(sc, S, T); tagFrom(sc, n0, () => PART.ground);
  for (const o of sc.children.slice(n0)) o.userData.ground = true; // swapGround replaces exactly these
  n0 = sc.children.length; if (!ghost) addBackdrop(sc, S.backdrop, T, S.render.rim, S.render.bgSides); tagFrom(sc, n0, o => solidIn(o) ? PART.hardscape : PART.glass);
  n0 = sc.children.length; addStand(sc, S, T);
  for (const o of sc.children.slice(n0)) o.userData.stand = true; // AR's stand toggle hides these
  addWall(sc, S, T); addPerson(sc, S, T); addFloor(sc, S, T);
  if (FX.roomcontact && !ghost) addRoomContact(sc, S, T, n0); // RR2: contact shadows in the room (one mesh)
  const b: BuiltTank = { scene: sc, fishMeshes: [], meshById: new Map(), dotMeshes: [], itemMeshes: [], fishParts: [], itemParts: [], contentAt: sc.children.length };
  addContents(b, S, T, selId, selItem);
  n0 = sc.children.length; if (!ghost) { addLid(sc, S, T); addFrontDoors(sc, S, T); }
  for (const o of sc.children.slice(n0)) o.userData.lidPart = true; // a click on the lid / doors opens their Tank rows (interact/clickMenu.ts)
  n0 = sc.children.length; if (!ghost && S.lid !== 'hood') addFixture(sc, T, S.light, floorY(T, S.render, S.stand) + ceilingH(S.wall), waterY(T, S.water.level)); // ceiling: the wall's room height // with a hood the fixture is inside it; its light still applies
  for (const o of sc.children.slice(n0)) o.userData.fixture = true; // a click on the light opens Tech > Lighting
  if (!ghost && S.render.beams) addBeams(sc, T, S.light, S.lid);
  b.dotMeshes = edit && S.terrain.on ? addTerrainDots(sc, S, T, edit) : [];
  applyLighting(sc);
  sc.updateMatrixWorld(true);
  return b;
}

/**
 * Bring a built tank's fish and items up to date with S, which must have the envKey it was built from (else rebuild
 * it with buildTank): a fish or item whose key is unchanged keeps its meshes, the rest are rebuilt and the old ones
 * disposed (audit #52-53: moving one fish rebuilt all 40 fish and 56 items, ~65 ms per drag step). Returns how many
 * parts were built.
 */
/**
 * Swap only the ground of a built tank for one drawn from S's current terrain, without its 3D grains and litter (a pour stroke in progress, `GROUND_LIVE`).
 * Pieces, plants and animals stay where the last full build put them; the next full build puts them right.
 */
export function swapGround(b: BuiltTank, S: TankSetup, T: Tank) {
  const sc = b.scene, tmp = new THREE.Scene();
  GROUND_LIVE.on = true;
  try { addSubstrate(tmp, S, T); } finally { GROUND_LIVE.on = false; }
  const kids = [...tmp.children]; tagFrom(tmp, 0, () => PART.ground); for (const o of kids) o.userData.ground = true;
  for (const o of sc.children.filter(o => o.userData.ground)) { sc.remove(o); disposeScene(o); }
  applyLighting(tmp);
  for (const o of kids) sc.add(o);
  for (const k of ['groundAt', 'groundSurface', 'groundSkin'] as const) sc.userData[k] = tmp.userData[k];
  sc.updateMatrixWorld(true);
}

export function patchTank(b: BuiltTank, S: TankSetup & { units: Units }, T: Tank, selId: Sel, selItem: Sel = null) {
  const n = addContents(b, S, T, selId, selItem, true);
  if (n) { applyLighting(b.scene); b.scene.updateMatrixWorld(true); }
  return n;
}

/** Add the items and animals to b.scene (reusing b's parts whose key is unchanged when `reuse`); fills b's lists. */
/** What is selected: one id, none, or (a group, lane MS) a set of ids. */
export type Sel = number | null | ReadonlySet<number>;
const isSel = (s: Sel, id: number) => typeof s === 'object' && s !== null ? s.has(id) : s === id;
function addContents(b: BuiltTank, S: TankSetup, T: Tank, selId: Sel, selItem: Sel, reuse = false) {
  const sc = b.scene, pool = new Map<string, Part[]>();
  if (reuse) for (const p of [...b.itemParts, ...b.fishParts]) pool.set(p.key, [...pool.get(p.key) ?? [], p]);
  let built = 0;
  const part = (key: string, objs: THREE.Object3D[], meshes: THREE.Mesh[]): Part => { built++; for (const o of objs) sc.add(o); return { key, objs, meshes }; };
  const take = (key: string) => pool.get(key)?.pop();
  // light beams on (a working view for placing the lights): the tank holds only its substrate, so the light map on it
  // is not blocked or hidden by plants, hardscape or animals (Nathan 2026-10-13)
  const bare = S.render.beams && S.light.type !== 'flat';
  const hard: string[] = []; // the solid pieces' data: an animal on the hardscape is rebuilt when any of them changes
  b.itemParts = (bare ? [] : S.items).map(it => {
    const data = JSON.stringify(it), key = 'i' + data + itemDeps(S, it) + (FX.embed ? 'e' : '') + (isSel(selItem, it.id) ? '*' : ''); // (a vine: + the wood it runs along)
    const m = take(key) ?? (() => {
      const m = itemMesh(S, T, it); if (!m) return part(key, [], []);
      if (isSel(selItem, it.id)) m.add(boxOutline(m.geometry));
      return part(key, [m], [m]);
    })();
    if (m.meshes.some(o => !o.userData.plant)) hard.push(data);
    return m;
  });
  // roots showing in the substrate at the glass (not picked: objects only)
  if (!bare) { const key = rootsKey(S); b.itemParts.push(take(key) ?? ((m: THREE.Mesh | null) => part(key, m ? [m] : [], []))(rootsMesh(S, T))); }
  b.itemMeshes = b.itemParts.flatMap(p => p.meshes);
  const solids = b.itemMeshes.filter(m => !m.userData.plant); for (const m of solids) m.updateMatrixWorld(true);
  if (!bare) { const key = gearKey(S, hard); b.itemParts.push(take(key) ?? part(key, buildGear(S, T, solidBoxes(solids)), [])); } // the tech gear (lane TG)
  // the gear that hangs over the glass (a hang-on-back filter) gets a notch in the 3D background (lane HC1); set every time, so a removed filter leaves none
  const bdMesh = b.scene.children.find(o => o.userData.backdrop) as THREE.Mesh | undefined;
  if (bdMesh && S.backdrop && !bare) {
    const ns = b.itemParts.at(-1)?.meshes.find(m => m.userData.backdropNotches)?.userData.backdropNotches ?? [], g = backdropGeometry(T, S.backdrop, S.render.rim, S.render.bgSides, ns);
    if (g) bdMesh.geometry = g;
  }
  { const key = outlineKey(S, T); b.itemParts.push(take(key) ?? part(key, spaceOutline(S, T), [])); } // the owner's space, dashed (lane P3)
  // the plant meshes, for animals that sit on leaves (anchors `leaf`); an animal on a plant is rebuilt when any plant changes
  const leaves = b.itemMeshes.filter(m => m.userData.plant); for (const m of leaves) m.updateMatrixWorld(true);
  // contact shadows and the grains at the hardscape's foot (plan VF4, render/contact.ts; fx contact / ground)
  const gnd = (sc.userData.groundAt as GroundAt | undefined) ?? ((x: number, d: number): [number, number, number] => [x, groundHeight(S, T, x, d), -d]);
  const placed = bare ? [] : S.items.flatMap((it, i) => { const m = b.itemParts[i]?.meshes[0]; return m ? [{ it, m }] : []; });
  if (!bare) { const key = contactKey(S.items); b.itemParts.push(take(key) ?? part(key, contactObjects(S, T, placed, gnd, sc.userData.groundSkin, sc.userData.groundSurface), [])); }
  // BD2: the embed berm lifts the floor round each rock; animals, snails and leaf patches rest on it (baked once per build)
  const rise = bare ? () => 0 : bermRise(S, T, placed, gnd, sc.userData.groundSkin);
  const hardKey = hard.join('|'), leafKey = leaves.map(m => m.uuid + m.geometry.uuid).join('|');
  // glass climbers sit on the 3D wall where it covers the pane
  const wallKey = JSON.stringify([S.backdrop, S.render.rim, S.render.bgSides]);
  // where animals rest and cling (scene/anchors.ts): the top of the solid piece (stone, wood, cave) under (x, depth) for
  // animals on the hardscape, else the ground; the glass, or the 3D wall where it covers the pane
  const rests = solids.filter(m => !m.userData.coral); // animals rest on rock, wood and caves, never on coral
  const gSurf = sc.userData.groundSurfY as ((x: number, d: number) => number) | undefined; // the drawn sand surface: the animals' blobs lie on it (contactShadow)
  const A = anchors(S, T, { rise, down: solidProbe(T, rests), leaf: leafProbe(T, leaves, (x, d) => groundHeight(S, T, x, d)), under: underProbe(leaves, rests, (x, d) => groundHeight(S, T, x, d)), wall: (at, out, head, w) => onWall(S, T, at, out, head, w) });
  const top = (x: number, depth: number, hard: boolean, lv = 0) => A.rest(x, depth, hard, lv).p[1];
  // painted scatter patches (lane SB, render/brushmesh.ts): lying on the ground or the piece under each point; rebuilt only when
  // the patch, the solid pieces or the ground change
  if (!bare && S.patches?.length) {
    const gk = JSON.stringify([S.tank, S.terrain, S.substrate.type, S.substrate.custom, S.water.on && S.water.level]) + hardKey, gt = grainTop(grainLook(S.substrate));
    for (const p of S.patches) {
      const key = 'b' + JSON.stringify(p) + gk;
      // the anchors rest on the SMOOTH ground; the drawn sand has SR1's ripples on top, so a leaf lay up to ~20 mm above a hollow or
      // sank into a hump (Nathan 2026-11-13): on bare ground a patch rests on the drawn surface (SURF), on a solid piece as before
      const surf = sc.userData.groundSurface as ((x: number, d: number) => number[]) | undefined;
      const gnd = (x: number, d: number): [number, number, number] => {
        const r = A.rest(x, d).p[1], ys = surf?.(x, d)[1], rs = rise(x, d);
        return [x, (ys != null && r <= groundHeight(S, T, x, d) + rs + 0.5 ? ys + rs : r) + gt, -d];
      };
      const pp = take(key) ?? part(key, patchMeshes(S, T, gnd, p), []), on = patchSel.ids.has(p.id);
      for (const o of pp.objs) o.userData.focus = on; // the viewer fades everything but these while a patch is being edited
      b.itemParts.push(pp);
      if (on) { const hk = 'bh' + JSON.stringify(p) + gk; b.itemParts.push(take(hk) ?? part(hk, patchHighlight(gnd, p), [])); }
    }
  }
  const base = (f: Fish) => top(f.x, f.depth, f.surface === 'hardscape', sitsOnLeaves(f));
  const sitsOnLeaves = (f: Fish) => { const sp = speciesOf(f); return sp ? leafUp(sp) : 0; };
  const isArachnid = (art: string) => isSpider(art) || isTarantula(art) || isSnake(art); // legs on the surface: no sink, a flat card; `bend` is the pose
  // an animal (mesh m, length w, its centre k above its belly) resting on a slope: tipped to the ground's slope under its
  // head, tail and both sides (at most MAX_TILT), its centre k off the ground along that tilt, then lifted just clear
  // where the ground still rises into its belly (a bank's curve, a slope past MAX_TILT)
  const restOn = (f: Fish, m: THREE.Mesh, w: number, k: number) => {
    const hard = f.surface === 'hardscape', lv = sitsOnLeaves(f), g = (x: number, dp: number) => top(x, dp, hard, lv), a = f.yaw * D2R;
    const hx = Math.cos(a), hd = Math.sin(a), L = w * 0.4, Wd = w * 0.2; // heading in (x, depth); side = (hd, -hx)
    const sH = (g(f.x + hx * L, f.depth + hd * L) - g(f.x - hx * L, f.depth - hd * L)) / (2 * L);
    const sS = (g(f.x + hd * Wd, f.depth - hx * Wd) - g(f.x - hd * Wd, f.depth + hx * Wd)) / (2 * Wd);
    // gradient in world x, z (z = -depth): heading = (hx, -hd), side = (hd, hx)
    const n = new THREE.Vector3(-(sH * hx + sS * hd), 1, -(-sH * hd + sS * hx)).normalize();
    if (n.y < Math.cos(MAX_TILT)) { const s = Math.hypot(n.x, n.z) || 1; n.set(n.x / s * Math.sin(MAX_TILT), Math.cos(MAX_TILT), n.z / s * Math.sin(MAX_TILT)); }
    m.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(UP, n));
    m.position.set(f.x, base(f), -f.depth).addScaledVector(n, k);
    let lift = 0;
    for (const u of [-0.35, 0, 0.35]) for (const v of [-0.25, 0, 0.25]) {
      const q = new THREE.Vector3(u * w, -k, v * w).applyQuaternion(m.quaternion).add(m.position);
      lift = Math.max(lift, g(q.x, -q.z) - q.y);
    }
    // a lizard is not lifted over what only stands beside it: a branch or a cork slab within its footprint would raise it up to its own length, off the ground
    // it stands on (lane GS 2026-10-19); only bumps and short slopes lift it
    // a shrimp on a branch likewise: the wood beside a limb would lift it a whole body length into the water (2026-10-19)
    const art = speciesOf(f)?.art ?? '';
    m.position.y += Math.min(lift, isLizard(art) || isShrimp3D(art) ? w * LIZARD_LIFT : w);
  };
  // perched on a branch or a shelf (anchor kinds PERCHES, lane T3 2026-10-16): on top of it, gripping, instead of tipped
  // to the slope round it (off a thin limb or a shelf's edge that slope reaches the ground). Along a branch: the body
  // along the limb (head the way it faces; head up a limb steeper than 45°), belly on the limb's top, wherever on the
  // limb's width (x, depth) is, in its gripping pose. On a ledge: sitting level on its top face (tipped at most
  // MAX_TILT), head along yaw.
  const perchOn = (f: Fish, m: THREE.Mesh, k: number, a: Anchor) => {
    const face = new THREE.Vector3(Math.cos(f.yaw * D2R), 0, -Math.sin(f.yaw * D2R));
    let head: THREE.Vector3, up: THREE.Vector3, at: THREE.Vector3;
    if (a.limb) {
      head = W(a.limb.along);
      if (Math.abs(head.y) > Math.SQRT1_2 ? head.y < 0 : head.dot(face) < 0) head.negate();
      up = UP.clone().addScaledVector(head, -head.y);
      if (up.lengthSq() < 0.01) up.copy(face).addScaledVector(head, -face.dot(head)); // an upright limb: back toward where it faces
      up.normalize();
      at = W(a.limb.c).addScaledVector(up, a.limb.r);
    } else {
      up = W(a.n);
      if (up.y < Math.cos(MAX_TILT)) { const q = Math.hypot(up.x, up.z) || 1; up.set(up.x / q * Math.sin(MAX_TILT), Math.cos(MAX_TILT), up.z / q * Math.sin(MAX_TILT)); }
      head = face.clone().addScaledVector(up, -face.dot(up)).normalize();
      at = W(a.p);
    }
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(head, up, head.clone().cross(up)));
    m.position.copy(at).addScaledVector(up, k);
    m.userData.perch = a.kind;
  };
  // hanging under a leaf: belly against the underside, back away from it (down), head along yaw in the leaf's plane
  const hangOn = (f: Fish, m: THREE.Mesh, k: number, a: Anchor) => hang3(f, m, k, a);
  // the limb a perched snake lies along, in its card's frame: the limb of the piece nearest the anchor's axis point (lane BP2)
  const limbPathOf = (a: Anchor, m: THREE.Mesh): LimbPath | undefined => {
    const it = S.items.find(i => i.id === a.item); if (!it || !a.toTank || !a.limb) return undefined;
    const c = W(a.limb.c), inv = m.quaternion.clone().invert();
    let best: { pts: V3[]; r0: number; r1: number } | null = null, bd = Infinity;
    for (const l of limbPaths(it, a.toTank)) for (const p of l.pts) { const d = W(p).distanceTo(c); if (d < bd) { bd = d; best = l; } }
    if (!best) return undefined;
    return { pts: best.pts.map(p => W(p).sub(m.position).applyQuaternion(inv)), r0: best.r0, r1: best.r1 };
  };
  // a herp's body (limbs, tail) reaches past its centre point, which is all clampFish keeps inside the glass: slide it in until its
  // whole 3D body is inside the panes (Nathan 2026-10-20: a hand poked out through the side glass)
  const pullIn = (m: THREE.Mesh) => {
    if (shapeOf(T) === 'bowl') return;
    const edges = footprint(T).edges, x0 = m.position.x, z0 = m.position.z;
    for (let k = 0; k < 4; k++) {
      if (Math.hypot(m.position.x - x0, m.position.z - z0) > PULL_IN_MAX) break; // a body wider than the tank, or a bad box: not shoved across it
      m.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(m, true); if (bb.isEmpty()) return;
      let moved = false;
      for (const e of edges) {
        let out = 0; // how far the body's furthest vertex lies past this pane
        for (const x of [bb.min.x, bb.max.x]) for (const z of [bb.min.z, bb.max.z]) out = Math.max(out, (x - e.a[0]) * e.n[0] + (-z - e.a[1]) * e.n[1]);
        if (out > 0) { m.position.x -= e.n[0] * out; m.position.z += e.n[1] * out; moved = true; }
      }
      if (!moved) return;
    }
  };
  // a crawler: the sim (scene/crawlSim.ts) walks this mesh from the spot it was placed at, which is its Reset pose
  const markCrawler = (m: THREE.Mesh, f: Fish, speciesId: string, w: number, cp: NonNullable<ReturnType<typeof crawlPace>>, glass: boolean) => {
    const e = new THREE.Euler().setFromQuaternion(m.quaternion, 'YXZ'), R2D = 180 / Math.PI;
    const spec: CrawlData['spec'] = { id: f.id, len: w, kind: cp.kind, speed: cp.inPerSec * 25.4, graze: cp.graze, hop: cp.hopPerMin, trip: cp.tripS,
      rest: glass ? 0 : m.position.y - (groundHeight(S, T, m.position.x, -m.position.z) + rise(m.position.x, -m.position.z)),
      home: { x: m.position.x, y: m.position.y, z: m.position.z, yaw: e.y * R2D, pitch: e.z * R2D, roll: e.x * R2D } };
    if (glass) { // the pane's own axes at spin 0: the card without its roll about its normal
      const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(e.x, e.y, 0, 'YXZ')), u = new THREE.Vector3(1, 0, 0).applyQuaternion(q0), v = new THREE.Vector3(0, 1, 0).applyQuaternion(q0);
      spec.plane = { u: [u.x, u.y, u.z], v: [v.x, v.y, v.z] }; spec.home.yaw = e.z * R2D; spec.home.pitch = 0; spec.home.roll = 0;
    }
    m.userData.crawl = { spec, world: { S, T, rise }, sid: speciesId, sex: f.sex } as CrawlData; m.userData.swimmer = true;
  };
  // a clinger (otocinclus, bristlenose, hillstream): the sim keeps it stuck belly-down to the ground or a flat pane, from the spot it was placed at
  const markCling = (m: THREE.Mesh, f: Fish, w: number, sp: Species, glass: boolean) => {
    const cp = clingPace(sp.id); if (!cp) return;
    const q = m.quaternion, n = new THREE.Vector3(0, 1, 0).applyQuaternion(q), hd = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const off = glass ? sp.rest * w + PANE_GAP : m.position.y - (groundHeight(S, T, m.position.x, -m.position.z) + rise(m.position.x, -m.position.z));
    if (glass && Math.abs(n.y) > 0.05) return; // a bowl or tilted glass: stays where it was placed
    const spec = { id: f.id, kind: sp.id, sex: f.sex, len: w, off, creep: cp.creepBL * w, dart: cp.dartBL * w, dartEvery: cp.dartEveryS, still: cp.still, rect: shapeOf(T) === 'rect',
      home: { surf: glass ? 'pane' as const : 'floor' as const, x: m.position.x, y: m.position.y, z: m.position.z, n: [n.x, n.y, n.z] as [number, number, number], h: [hd.x, hd.y, hd.z] as [number, number, number] } };
    m.userData.cling = { spec, world: { S, T, rise } } as ClingData; m.userData.swimmer = true;
  };
  // BR: who rushes whom, built once per tank by CALLING the pair rule the compatibility chips use (scene/foes.ts), and which pair formers are exactly two
  const behave = (() => {
    const sps = [...new Set(S.fish.map(f => f.species))].flatMap(id => { const x = getSpecies(id); return x && x.habitat !== 'land' ? [x] : []; });
    const n = new Map<string, number>(); for (const f of S.fish) n.set(f.species, (n.get(f.species) ?? 0) + 1);
    return { foes: foesOf(sps, youngLengths(S.fish)), n };
  })();
  // one animal's meshes (`register`: picked, outlined when selected) and its contact shadow (`add`)
  const animal = (f: Fish, register0: (m: THREE.Mesh, w: number, h: number) => void, add: (o: THREE.Object3D | null) => void) => {
    const sp = speciesOf(f); if (!sp) return;
    const register = (m: THREE.Mesh, w: number, h: number) => { if (isHerp3D(sp.art) && !isSnake(sp.art) && (f.surface ?? 'floor') === 'floor') pullIn(m); register0(m, w, h); };
    if (sp.kind === 'snail') {
      const cp = crawlPace(sp.id), snails = snailMeshes(S, T, f, sp, base(f), A);
      for (const [m, w, h] of snails) {
        if (cp && f.surface !== 'hardscape' && f.surface !== 'under') markCrawler(m, f, sp.id, w, cp, f.surface === 'glass');
        register(m, w, h);
      }
      if ((f.surface ?? 'floor') === 'floor') {
        const w = fishTL(f, sp), sh = contactShadow(S, T, f.x, f.depth, groundHeight(S, T, f.x, f.depth) + rise(f.x, f.depth), w, w * 0.45, f.yaw, false, gSurf); add(sh);
        if (sh && cp) for (const [m] of snails) m.userData.shadow = sh; // follows the snail as it crawls
      }
      return;
    }
    if (sp.kind === 'sessile') { // anemone, later clams: drawn by the reef builder, resting where it sits, never swimming (art/sessile.ts)
      if (!S.water.on) return;
      const w = fishTL(f, sp), m = sessileMesh(S, T, f, sp, base(f)); register(m, w, w * sp.aspect);
      if ((f.surface ?? 'floor') === 'floor') add(contactShadow(S, T, f.x, f.depth, base(f), w * 0.8, w * 0.5, f.yaw, false, gSurf));
      return;
    }
    if (!S.water.on && needsWater(sp)) return; // dry tank: fish stay in the scene data, hidden until the water is back
    const w = fishTL(f, sp), h = w * sp.aspect;
    const herp = isHerp3D(sp.art), fin = f.fin ?? finRange(sp.art)?.def ?? 1; // fin posture, lane FE1
    const hang = f.surface === 'under' ? A.under(f.x, f.depth, f.y, sitsOnLeaves(f)) : null; // hanging under a leaf (null: no leaf there, it rests on the ground)
    // a lizard's Shuffle spot on a limb is an estimate a few cm off the rendered limb: it takes the solid top nearest the height it was given (lane GS)
    const on = f.surface === 'hardscape' ? (isLizard(sp.art) ? A.restNear(f.x, f.depth, f.y, LIZARD_SNAP, LIZARD_SNAP_TOL, true, sitsOnLeaves(f)) : A.rest(f.x, f.depth, true, sitsOnLeaves(f))) : null, perch = on && PERCHES.has(on.kind) ? on : null;
    const snapped = on && isLizard(sp.art) && (on.p[0] !== f.x || on.p[2] !== f.depth);
    const p: Fish = snapped ? { ...f, x: on.p[0], depth: on.p[2] } : f; // where it stands: the spot, or the limb found beside it
    const clinger = !herp && !hang && !!clingPace(sp.id); // sucker-mouth grazers stick to a surface (render/cling.ts) instead of swimming
    const swim = !herp && !hang && !clinger && f.surface !== 'glass' && swims(sp.art); // swims in place (swim.ts): not a bottom dweller, not clinging to glass or hanging under a leaf
    const cardGeo = drapedCard(sp.art, w, h, f.bend, fin) || cardGeometry(w, h, isArachnid(sp.art) ? 0 : f.bend, swim ? 20 : 1);
    if (swim) cardFinHeights(sp.art, cardGeo, w);
    if (!herp) cardGeo.setAttribute('aSwL', new THREE.Float32BufferAttribute(new Array(cardGeo.attributes.position.count).fill(swim ? w : 0), 1));
    const m = new THREE.Mesh(cardGeo, herp ? HIDDEN : cardMaterial(`fish:${sp.look}:${fish3d.fade}`, fishTexture(sp, S.render.edge, true, fish3d.fade), S.render.edge, THREE.DoubleSide, finOpacityTexture(sp.art)));
    if (!herp) { (m.material as THREE.Material).userData.fishCard = true; (m.material as THREE.Material).forceSinglePass = true; (m.material as THREE.Material).userData.swim = true; }
    if (swim) { const fl = cardFinLayer(cardGeo); if (fl) { const lm = new THREE.Mesh(fl, m.material); lm.raycast = () => {}; lm.userData.finLayer = true; m.add(lm); } } // R239: the dorsal / anal fins' second layer
    if (swim) m.userData.swimmer = true; // the viewer redraws on its own while a fish swims (viewer swayDue) // fish stand out (render.pop) lifts the card too
    const snakeLimb = herp && isSnake(sp.art) && !!perch?.limb; // a snake on a limb follows its curve: built once the card is placed on it (below)
    if (snakeLimb) { /* added below */ } else if (herp) m.add(herpBody(sp.art, w, perch?.limb ? 'perch' : f.surface, perch?.limb?.r, isArachnid(sp.art) ? f.bend : isLizard(sp.art) && f.sex !== 'f' && f.id % 4 === 0 ? 1 : 0)); // a quarter of the male anoles display the dewlap (by id, so it survives save / load and Shuffle) // the card stays as the invisible picking target
    else if (!glbSwap(sp.art, m, w)) { m.add(fishBody(sp.art, sp.aspect, w, f.bend, fishBodyTexture(sp), S.render.edge, f.surface === 'glass' || !!hang, fin, swim)); seeThroughCard(sp.art, sp.aspect, m.material as THREE.Material); } // solid body + paired fins; the card keeps the median fins (and, see-through fish, the stalk fades with the body)
    if (f.surface === 'glass') { const gk = onGlass(S, T, f, sp, m, w, A); if (gk === 'glass') markCling(m, f, w, sp, true); register(m, w, h); return; }
    if (hang) { hangOn(f, m, sp.rest * w + PANE_GAP, hang); register(m, w, h); return; }
    // floating at the water surface (dwarf frog): the pose's `top` line just under the water line, wherever it is
    const ft = f.surface === 'top' ? herpFloatTop(sp.art) : undefined;
    if (ft !== undefined) {
      m.position.set(p.x, waterY(T, S.water.level) - 0.5 + ft * w, -p.depth); m.rotation.set(f.roll * D2R, f.yaw * D2R, f.pitch * D2R, 'YXZ');
      register(m, w, h); return;
    }
    // a lizard's belly lies on the bark (its toes and tail are built round the limb), not 1 mm into it as a frog's
    if (perch) {
      perchOn(f, m, sp.rest * w - (isLizard(sp.art) || isArachnid(sp.art) ? 0 : 1), perch);
      if (snakeLimb) m.add(snakeBody(sp.art, w, 'perch', perch.limb!.r, f.bend, limbPathOf(perch, m)));
      register(m, w, h); return;
    }
    // bottom dwellers and animals on land rest on the ground (or the hardscape) wherever they are (their stored height is ignored)
    const rests = restsOnGround(S, T, sp, p.x, p.depth, h);
    const y = rests ? base(p) + sp.rest * w - (isArachnid(sp.art) ? 0 : 1) : Math.min(p.y, Math.max(0, waterY(T, S.water.level) - h / 2));
    m.position.set(p.x, y, -p.depth); m.rotation.set(f.roll * D2R, f.yaw * D2R, f.pitch * D2R, 'YXZ');
    // on a slope: lying along the ground, not level with it (Nathan 2026-10-13: a treefrog on a bank sat half in the substrate)
    if (rests && isSnake(sp.art)) { // a rigid coil or ball: the tilt and height that leave the least air under it, none of it in the ground (lane BP2)
      const hard = f.surface === 'hardscape', st = settleSnake(snakeContacts(sp.art, w, f.bend), m.quaternion, { x: p.x, z: -p.depth }, (x, z) => top(x, -z, hard, 0), Math.min(MAX_TILT, 30 * D2R), hard ? undefined : (x, z) => top(x, -z, true, 0) > top(x, -z, false, 0) + 3);
      m.quaternion.premultiply(st.rot); m.position.set(st.x, st.y, st.z);
    } else if (rests) restOn(p, m, w, sp.rest * w - (isArachnid(sp.art) ? 0 : 1));
    if (swim) { // free roam (render/roam.ts): the sim moves this mesh from the spot it was placed at, which is its Reset pose
      const e = new THREE.Euler().setFromQuaternion(m.quaternion, 'YXZ'), R2D = 180 / Math.PI;
      m.userData.roam = { spec: { id: f.id, len: w, zone: sp.zone === 'bottom' ? 'bottom' : 'water', pace: swimPace(sp.id), hover: HOVER[sp.id], habit: HABIT[sp.id], gulp: gulpFor(sp.id, sp.zone === 'bottom', !hasTankLight(S.light)), rest: sp.zone === 'bottom' ? BENTHIC[sp.id] : undefined, restPitch: sp.zone === 'bottom' ? REST_PITCH[sp.id] : undefined, rad: sp.zone === 'bottom' && REST_PITCH[sp.id] !== undefined ? sp.rest * w / 1.3 : undefined, style: STYLE[sp.id], dig: sp.zone === 'bottom' && DIG[sp.id] ? { ...DIG[sp.id], k: digGrainK(DIG[sp.id], bedOf(S)?.grain), dark: hasTankLight(S.light) ? 0 : 1, rest: sp.rest * w } : undefined, band: [...BANDS[sp.level ?? 'mid']] as [number, number], tall: h / 2, kind: sp.id, sex: f.sex, foes: behave.foes.get(sp.id), guard: (CARE[sp.id]?.temper ?? 0) >= 1 || !!CARE[sp.id]?.guard || undefined, pair: pairRule(sp.id) && behave.n.get(sp.id) === 2 ? sp.id : undefined, group: sp.group ? { key: sp.id, tight: sp.group === 'school' } : undefined,
        home: { x: m.position.x, y: m.position.y, z: m.position.z, yaw: e.y * R2D, pitch: e.z * R2D, roll: e.x * R2D } }, world: { S, T, rise } };
      m.userData.restY = sp.rest; // R240: the belly's depth below the body centre, body lengths (swim.ts swimContact)
      hookCalm(m); // the tail beat is set per fish while it hovers or digs (render/swim.ts)
      { const mo = Object.values(MOUTH_ANAT).find(x => x.art === sp.art && (!x.gate || BREATHE.on)); if (mo) { // MG5: a fish with mouth anatomy gets its packed anatomy (userData.moA) and, lazily, the lining meshes; the pose fields are userData.gape / oper / protr / throat (render/mouth.ts)
        const wm = mouthOnFor(sp.tl, mo); /* MG6: mouth only on fish of 64 mm and up; the rest are gills-only */ m.userData.moA = packMouth(mo, wm); m.userData.moTl = sp.tl; m.userData.moArt = sp.art; void import('./mouthParts').then(r => { const g = m.children.find(c => (c as THREE.Group).isGroup) as THREE.Group | undefined; if (g && g.children[0]) r.addMouthParts(g, mo, g.children[0] as THREE.Mesh, wm); }); } }
    }
    if (clinger && f.surface !== 'hardscape') markCling(m, f, w, sp, false);
    else if (clinger && rests) settleOnHard(m, { S, T, rise }, w, sp.rest * w - 1); // GZ1: a clinger placed on hardscape: snout belly point onto the exact surface (once the exact shapes have loaded)
    const cp = rests && (!herp || sp.id === 'adf') && f.surface !== 'hardscape' && f.surface !== 'under' ? crawlPace(sp.id) : undefined; // shrimp, crabs, crayfish: crawl the ground (render/crawl.ts)
    if (cp) markCrawler(m, f, sp.id, w, cp, false);
    else if ((f.surface === 'hardscape' || f.surface === 'under') && crawlPace(sp.id)?.kind === 'shrimp') { m.userData.feeder = { id: f.id }; m.userData.swimmer = true; } // a shrimp perched on rock or wood stays put but keeps picking at it (render/crawl.ts feed)
    register(m, w, h);
    if (f.surface === 'hardscape' || f.surface === 'under') return;
    const shadow = contactShadow(S, T, p.x, p.depth, y - h / 2, w, h, f.yaw, !!swim, gSurf); add(shadow);
    if (shadow && (swim || cp)) m.userData.shadow = shadow; // follows the animal as it roams
  };
  const fishPart = (f: Fish, key: string) => {
    const objs: THREE.Object3D[] = [], meshes: THREE.Mesh[] = [];
    animal(f, (m, w, h) => { m.userData.id = f.id; if (isSel(selId, f.id)) m.add(outline(w, h)); objs.push(m); meshes.push(m); }, o => { if (o) objs.push(o); });
    return part(key, objs, meshes);
  };
  // R388: one animal that cannot be drawn (its model is missing or not loaded yet) is left out; it used to abort the whole build, so the tank never
  // appeared. The key is marked so the empty part is never reused: the next build tries the animal again.
  const safeFishPart = (f: Fish, key: string): Part => {
    try { return fishPart(f, key); } catch (e) { console.error(`animal not drawn: ${f.species}`, e); return part(key + '!failed', [], []); }
  };
  b.fishParts = (bare ? [] : S.fish).map(f => {
    const key = 'f' + JSON.stringify(f) + (isSel(selId, f.id) ? '*' : '') + (f.surface === 'hardscape' ? hardKey + (sitsOnLeaves(f) ? leafKey : '') : f.surface === 'under' ? leafKey : '') + (f.surface === 'glass' ? wallKey : '');
    return take(key) ?? safeFishPart(f, key);
  });
  b.fishMeshes = b.fishParts.flatMap(p => p.meshes);
  for (const p of b.itemParts) for (const o of p.objs) o.userData.part = o.userData.plant ? PART.plants : o.userData.coral ? PART.animals : p.meshes.length ? PART.hardscape : PART.ground; // no meshes: the roots
  for (const p of b.fishParts) for (const o of p.objs) o.userData.part = PART.animals;
  b.meshById = new Map();
  for (const m of b.fishMeshes) if (!b.meshById.has(m.userData.id)) b.meshById.set(m.userData.id, m);
  // what was not reused is gone or changed
  for (const l of pool.values()) for (const p of l) for (const o of p.objs) { sc.remove(o); disposeScene(o); }
  // the children in a full build's order (new parts were added at the end): the draw order depends on it (viewer opaqueOrder)
  if (reuse) {
    const parts = [...b.itemParts, ...b.fishParts].flatMap(p => p.objs), mine = new Set(parts), rest = sc.children.filter(o => !mine.has(o));
    sc.children = [...rest.slice(0, b.contentAt), ...parts, ...rest.slice(b.contentAt)];
  }
  return built;
}


/** A sessile animal's 3D body: the reef builder's shape for its species, set on the ground or rock under it (a synthetic coral item gives the shape and its baked light). */
function sessileMesh(S: TankSetup, T: Tank, f: Fish, sp: Species, ground: number): THREE.Mesh {
  let h = 0; for (const c of f.uid ?? String(f.id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const it = { id: -1, kind: 'coral', variant: sessileSpec(sp.art).shape, seed: 1 + (h % 9000), x: f.x, depth: f.depth, lift: 0, yaw: f.yaw, pitch: 0, tilt: 0, size: fishTL(f, sp) } as Item;
  const m = itemMesh(S, T, it)!;
  m.position.y = ground - 1; delete m.userData.item;
  return m;
}
/** Material of a picking card whose animal is drawn in 3D. */
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
HIDDEN.userData.cached = true; HIDDEN.userData.keep = true;
/** World up, and the steepest an animal resting on the ground is tilted to follow it (radians). */
const UP = new THREE.Vector3(0, 1, 0), MAX_TILT = 45 * D2R;
/** How far a snail or pleco on the glass sits off the inside of the pane (mm). */
const PANE_GAP = 0.8;
/** The most (mm) a herp on the floor is slid in to keep its limbs and tail inside the glass. */
const PULL_IN_MAX = 25;
/** How far (mm) round its Shuffle spot a lizard looks for the limb or top it was placed on, how far off the spot's height that may be, and
 *  the most a lizard is lifted over rising hardscape (a share of its length). */
const LIZARD_SNAP = 40, LIZARD_SNAP_TOL = 45, LIZARD_LIFT = 0.12;

/** An animal hanging under a surface (anchor `a`, normal `n` pointing away from it, down for a leaf): its back along the normal,
 *  belly on the surface, head along its yaw turned into the plane (shared by the cards and the snails). */
function hang3(f: Fish, m: THREE.Mesh, k: number, a: Anchor) {
  const up = W(a.n).normalize(), c = Math.cos(f.yaw * D2R), s = Math.sin(f.yaw * D2R);
  let head: THREE.Vector3;
  if (Math.abs(up.y) < 0.7) { // a steep face (a rock's flank): yaw runs in its plane, 0 level along it, 90 straight up, as on the glass
    const along = new THREE.Vector3(0, 1, 0).cross(up).normalize(), climb = new THREE.Vector3(0, 1, 0).addScaledVector(up, -up.y).normalize();
    head = along.multiplyScalar(c).addScaledVector(climb, s);
  } else { // under a roof or a leaf: heading along yaw, flattened into the surface
    head = new THREE.Vector3(c, 0, -s); head.addScaledVector(up, -head.dot(up));
    if (head.lengthSq() < 1e-6) head.set(1, 0, 0).addScaledVector(up, -up.x);
  }
  head.normalize();
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(head, up, head.clone().cross(up)));
  m.position.copy(W(a.p)).addScaledVector(up, k);
}

/** Tank axes [x, height, depth] -> the scene's (z = -depth). */
const W = (v: V3) => new THREE.Vector3(v[0], v[1], -v[2]);
const Tk = (v: THREE.Vector3): V3 => [v.x, v.y, -v.z];

/**
 * An animal clinging to the glass (a pleco, an oto or a tree frog) at the point nearest its (x, depth): belly on the pane, back into the
 * tank, head along yaw in the plane of the pane (0 = level, 90 = straight up). On the 3D wall where it covers this pane:
 * belly on the relief, not on the glass behind it (Nathan 2026-10-15). The surface comes from the anchors (A.glass).
 */
function onGlass(S: TankSetup, T: Tank, f: Fish, sp: Species, m: THREE.Mesh, w: number, A: Anchors) {
  const g0 = nearestGlass(T, f.x, f.depth, f.y);
  const y = clamp(f.y, ...glassBand(S, T, sp, w, groundHeight(S, T, g0.x, g0.depth))), off = sp.rest * w + PANE_GAP;
  const a = A.glass(f.x, f.depth, y, f.yaw, w), up = W(a.n), head = W(a.head), side = head.clone().cross(up);
  m.position.copy(W(a.p)).addScaledVector(up, off);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(head, up, side));
  return a.kind;
}

const WALL_RAY = new THREE.Raycaster(), wallMesh = new THREE.Mesh();
/**
 * The anchors' 3D wall probe: where an animal at glass point `at` (outward normal `out`, tank axes) lies on the 3D
 * wall: five rays toward the glass (the middle and half a body length along `head` and across it), a plane through the
 * hits, raised so no hit pokes through the belly. Returns the point on that plane under the middle and its normal into
 * the tank (tank axes), or null where no wall covers the pane.
 */
function onWall(S: TankSetup, T: Tank, at0: V3, out: V3, head0: V3, w: number): [V3, V3] | null {
  const geo = S.backdrop && backdropGeometry(T, S.backdrop, S.render.rim, S.render.bgSides);
  if (!geo) return null;
  wallMesh.geometry = geo; wallMesh.updateMatrixWorld();
  const at = W(at0), n = W(out), head = W(head0), side = head.clone().cross(n.clone().negate());
  const reach = backdropDepth(S.backdrop!, T) + 10; // start just in front of the wall's deepest relief
  const hit = (dh: number, ds: number) => {
    const o = at.clone().addScaledVector(head, dh).addScaledVector(side, ds).addScaledVector(n, -reach);
    WALL_RAY.set(o, n); WALL_RAY.far = reach + 2;
    const h = WALL_RAY.intersectObject(wallMesh, false)[0];
    return h ? h.point : null;
  };
  const r = w * 0.5, c = hit(0, 0);
  if (!c) return null;
  const pts = [c, hit(r, 0), hit(-r, 0), hit(0, r), hit(0, -r)].map(p => p ?? c);
  const nw = pts[1].clone().sub(pts[2]).cross(pts[3].clone().sub(pts[4]));
  if (nw.lengthSq() < 1e-9) nw.copy(n).negate(); else nw.normalize();
  if (nw.dot(n) > 0) nw.negate(); // into the tank
  if (nw.dot(n) > -0.3) nw.add(n.clone().multiplyScalar(-1)).normalize(); // no steeper than ~70° off the glass
  // raise the plane over the highest hit
  const lift = Math.max(...pts.map(p => p.clone().sub(c).dot(nw)), 0);
  return [Tk(c.addScaledVector(nw, lift)), Tk(nw)];
}

/**
 * Snail cards. On the substrate or hardscape (`ground` = the height under it): one upright side-view card. On glass: two one-sided cards back to back, the foot
 * facing the glass (what you see through that pane) and the shell facing into the tank; yaw = heading in the pane.
 */
function snailMeshes(S: TankSetup, T: Tank, f: Fish, sp: Species, ground: number, A: Anchors): [THREE.Mesh, number, number][] {
  const p = f, surf = f.surface ?? 'floor', w = fishTL(f, sp);
  const sub = (x: number, d: number) => groundHeight(S, T, x, d);
  const hang = surf === 'under' ? A.under(p.x, p.depth, p.y, leafUp(sp)) : null; // under a leaf; none there: on the ground
  if (hang) { // upside down against the underside: the shell hangs below the sole
    const h = w * sp.aspect, m = new THREE.Mesh(cardGeometry(w, h, 0), HIDDEN);
    hang3(f, m, sp.rest * w - 0.5, hang);
    const b = snailBody(sp.art, w); b.position.y = 0.5 - sp.rest * w; m.add(b);
    return [[m, w, h]];
  }
  if (surf !== 'glass') {
    // the card stays as the (invisible) picking target, the solid snail stands on its sole under it
    const h = w * sp.aspect;
    const m = new THREE.Mesh(cardGeometry(w, h, 0), HIDDEN);
    m.position.set(p.x, ground + sp.rest * w - 0.5, -p.depth); m.rotation.set(0, f.yaw * D2R, 0, 'YXZ');
    const b = snailBody(sp.art, w); b.position.y = 0.5 - sp.rest * w; m.add(b);
    return [[m, w, h]];
  }
  // on the glass at the point nearest its (x, depth), just off the inside face, foot (local +z) toward the glass
  // on a bowl the foot lies on the sphere: tilted back above the equator, forward below it (rx)
  const h = w * snailAspect(sp.art, 'foot'), g0 = nearestGlass(T, p.x, p.depth, p.y);
  const top = S.water.on ? waterY(T, S.water.level) : T.H; // dry: the whole pane
  const y0 = clamp(p.y, sub(g0.x, g0.depth) + h / 2, Math.max(sub(g0.x, g0.depth) + h / 2, top - w / 2));
  // the surface from the anchors: the glass (head straight up the pane) or the 3D wall where it covers it
  const a = A.glass(p.x, p.depth, y0, 90, Math.max(w, h)), gn = a.out, ry = Math.atan2(gn[0], -gn[2]), rx = -Math.asin(gn[1]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), HIDDEN);
  if (a.kind === 'wall') { // the sole on the relief (Nathan 2026-10-15), the foot (local +z) toward the wall
    const nw = W(a.n), z = nw.clone().negate(), up = W(a.head), right = up.clone().cross(z);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, z))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), f.yaw * D2R));
    m.position.copy(W(a.p)).addScaledVector(nw, PANE_GAP);
  } else { // an invisible picking card in the pane, the 3D snail on its sole against the glass (its up = card -z, into the tank)
    m.position.set(a.p[0] - gn[0] * PANE_GAP, a.p[1] - gn[1] * PANE_GAP, -(a.p[2] - gn[2] * PANE_GAP)); m.rotation.set(rx, ry, f.yaw * D2R, 'YXZ');
  }
  const b = snailBody(sp.art, w); b.rotation.x = -Math.PI / 2; m.add(b);
  m.updateMatrixWorld(true); // the shell hangs down the pane under its weight
  sagShell(b, new THREE.Vector3(0, -1, 0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()));
  return [[m, w, h]];
}

export function disposeScene(sc: THREE.Object3D | undefined) {
  releaseTransmission(sc); // the frosted film's transmission target three made for this scene (never disposed by three)
  sc?.traverse(o => {
    const m = o as THREE.Mesh;
    if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); // its instance buffers (leaf litter)
    if (!m.geometry?.userData.keep) m.geometry?.dispose();
    if (m.material) for (const mat of ([] as THREE.Material[]).concat(m.material)) if ((!mat.userData.cached && !mat.userData.keep) || mat.userData.perFish) mat.dispose(); // perFish: a fish's own copy of a shared material (swim.ts hookCalm)
  });
}
