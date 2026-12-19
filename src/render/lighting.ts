// A cheap top-down light model injected into unlit MeshBasicMaterials (three.js lights leave edge-on cards black).
// Each fixture is a set of emitters above the water (points for spots/LEDs, line segments for tubes).
// Brightness at a point = room light + sum(beam cone x distance falloff x surface facing), normalised so every
// fixture type gives the same mean at mid-height; only the distribution differs. Fish/plant cards ignore facing
// (they would be edge-on to a light straight above and turn black), so they just take the light level there.
// Room surfaces (wall, floor, stand, hood, person) are lit by the room light, plus light spilling out of the tank:
// with the room light off, the tank is the only light in the room (Nathan, 2026-10-08).
import * as THREE from 'three';
import { ALGAE_GLSL, ALGAE_STEP, AU, setAlgaeUniforms } from './algae';
import { WATER_FILTER_GLSL, WATER_SPAN, waterHue } from './waterTint';
import { FXU } from './fx';
import { SWIM, SWIM_DECL, SWIM_VERT } from './swim';
import { MOUTH_DECL, MOUTH_FRAG_CUT, MOUTH_FRAG_TINT } from './mouth'; // MG2
import { CAUS_DARK, CAUS_MEAN, CAUS_PEAK, CAUS_OFF, causticTexture } from './caustics';
import { clamp } from '../scene/physics';
import type { ConditionSettings, LightSettings, Tank, WaterSettings } from '../scene/types';
import { waterK, waterY } from '../scene/physics';
import { bowlDims, bowlRadius, clampIn, footprint, insideBy, shapeOf } from '../scene/shape';

import { SHADE_MAX, shadesOf, type Shade } from '../scene/shade';
import { FX } from './fx';
import { lightProduct } from '../data/gearCatalog';
import { addProductLight } from './light3d';
import { CAST, CAST_GLSL } from './castShadow';
import { roomOf } from '../scene/roomlight';
import { SHEEN_U, SHEEN_GLSL } from './sheen';
import { AQ_MAX, LAMP_Y, LUXW, barZ, beamExp, emitters, ledBarDepth, lampHeight, mountOf, lightEnvCached, lightOutCached, renderBright, fixtureOf, techOf, tubeLayout, tubeOf, type Emitter, type LightEnv, type LightScene } from '../scene/lightout';
// the fixture geometry lives with the light-output model now (lane K); re-exported so importers stay as they were
export { AQ_MAX, LAMP_Y, emitters, fitSpots, lampHeight, type Emitter } from '../scene/lightout';

export const REF = 320;

/** JS twin of the shader loop (card mode: no facing term); used for normalisation. */
export function lightSum(E: Emitter[], p: [number, number, number], m: number) {
  let sum = 0;
  for (const e of E) {
    const qx = e[3] > 0 ? clamp(p[0], e[0] - e[3], e[0] + e[3]) : e[0], dx = qx - p[0], dy = e[1] - p[1], dz = e[2] - p[2];
    const d = Math.hypot(dx, dy, dz), ly = dy / Math.max(d, 1);
    const c = ly > 0 ? ly ** m : 0, r = d / REF;
    sum += c * (e[3] > 0 ? 1 / (1 + r) : 1 / (1 + r * r));
  }
  return sum;
}

/**
 * Lane K2: the scene's beam is the model's cos^m (scene/lightout beamExp: half strength at the printed beam angle; LED
 * bar and tube m = 1), fading smoothly past the beam angle. A narrower spot puts the same output on a smaller area:
 * per unit of solid angle it is (m + 1) / (m52 + 1) x the standard 52° spot (pointNorm), the scene's normalisation.
 */
export const beamGain = (l: LightSettings) => l.type === 'spot' ? (beamExp(l) + 1) / (beamExp({ type: 'spot', cone: 52 }) + 1) : 1;

/** Tanner Helland approximation, scaled to unit luminance so temperature doesn't change brightness. */
/**
 * Room brightness (0..1) from the Room light setting: 0 = lights off, full from 0.3 up. Eased, so the dim end of
 * the slider has room to work; the default 0.15 reads as a slightly dimmed room.
 */
export const roomLevel = (room: number) => 1 - (1 - clamp(room / 0.3, 0, 1)) ** 2;
/** How far (mm) the tank's light carries into the room before it falls to half. */
export const spillReach = (T: Tank) => 0.35 * Math.max(T.L, T.H, T.D) + 120;

export function kelvinRGB(K: number): [number, number, number] {
  const t = K / 100; let r: number, g: number, b: number;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; }
  else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); b = 255; }
  [r, g, b] = [r, g, b].map(v => clamp(v, 0, 255) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return [r / lum, g / lum, b / lum];
}

/**
 * The light's colour in the tank (VF7): the colour temperature's RGB, and over salt water a cool light (10 000 K and up)
 * is taken for a reef fixture with actinic (420-460 nm) channels, so it gets a blue cast a black body does not give:
 * none at 10 000 K, full at 20 000 K. Luminance kept (kelvinRGB is per unit luminance), so no brightness change.
 */
export function lightRGB(K: number, salt: boolean): [number, number, number] {
  const c = kelvinRGB(K), a = salt ? clamp((K - 10000) / 10000, 0, 1) : 0;
  if (!a) return c;
  const t = [c[0] * (1 - 0.3 * a), c[1] * (1 - 0.1 * a), c[2] * (1 + 0.55 * a)], lum = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
  return [t[0] / lum, t[1] / lum, t[2] / lum];
}

/** Most half-planes the water is clipped to (a round tank's ring has 64). */
const AQ_CLIP = 72;
/**
 * RR1 (fx roomlight, plan RR): in a photo the tank is the light source, so the room reads dimmer than the tank and the
 * fixture's light spills onto the wall, the stand top and the floor. The spill leaves from the top `from` share of the tank box
 * (the fixture and the bright water), so it lights the wall above the tank more than beside the stand. Room / stand / hood / gear-outside-the-water
 * surfaces (uRoomMat) get `room` x the room level; the spill gets `spill` x (1 - adapt x room level) (the old curve:
 * 0.9 x (1 - 0.75 x level), which left almost no spill in a lit room) and carries `reach` x as far. Uniform values only.
 */
export const RR_LIGHT = { room: 0.5, spill: 1.4, adapt: 0.45, reach: 1.25, from: 0.6 };

/** Shared uniforms; set per viewport before each render because Tank A and Tank B have different fixtures. */
export const LU = {
  uEm: { value: new Float32Array(AQ_MAX * 4) }, uEmN: { value: 0 }, uMode: { value: 0 },
  uAmb: { value: 0.25 }, uBright: { value: 1 }, uReefK: { value: 1 }, uReefWB: { value: new THREE.Vector3(1, 1, 1) }, uNorm: { value: 1 }, uBeamM: { value: 1 },
  uRef: { value: REF }, uLCol: { value: new THREE.Color(1, 1, 1) },
  uRoomK: { value: 1 }, uSpill: { value: new THREE.Color(1, 1, 1) }, uSpillR: { value: 500 },
  uTankMin: { value: new THREE.Vector3() }, uTankMax: { value: new THREE.Vector3() }, uTankRound: { value: 0 },
  uWater: { value: new THREE.Vector4() }, uClip: { value: new Float32Array(AQ_CLIP * 3) }, uClipN: { value: 0 }, uWCol: { value: new THREE.Color() }, uWTint: { value: new THREE.Vector4(1, 1, 1, 0) }, uPop: { value: 0 },
  // light map (beam overlay): on, weight per emitter, the beam's concentration (see aqIrr)
  uEdgeK: { value: 1 }, uMapOn: { value: 0 }, uMapW: { value: 1 }, uMapGain: { value: 1 },
  // light output (lane K; watts set): the map in real units, a port of scene/lightout.ts bandsAt. uLoA: phi x 1e6 /
  // norm (per emitter), water surface y, losses x the PAR-override scale, wall-image weight (0 = no images);
  // uLoM: beam exponent (cos^m); uLoInd: bounced light per band (x the override scale); uLoWall: tank L, D; uLoK: absorption per mm per band; uLoSplit: photon share per band; uLoOut: per-band weight of
  // what is shown (PAR 1,1,1; lux LUXW); uMapDiv: the level at the bottom of the ramp (relative 1/16, PAR 2.5, lux 125);
  // uMapStep: contour lines every this much in the shown unit (light.mapStep / mapStepLux), 0 = a line at each doubling
  // scape shading (scene/shade.ts): uShA = x, z, radius, light passed; uShT = top; uShN columns
  uShA: { value: new Float32Array(SHADE_MAX * 4) }, uShT: { value: new Array<number>(SHADE_MAX).fill(0) }, uShN: { value: 0 }, uShC: { value: 0 },
  uLoOn: { value: 0 }, uLoA: { value: new THREE.Vector4() }, uLoWall: { value: new THREE.Vector2() },
  uLoK: { value: new THREE.Vector3() }, uLoSplit: { value: new THREE.Vector3() }, uLoOut: { value: new THREE.Vector3(1, 1, 1) },
  uMapDiv: { value: 1 / 16 }, uMapStep: { value: 0 }, uLoM: { value: 1 }, uLoInd: { value: new THREE.Vector3() },
  // caustics (plan VF5, render/caustics.ts): strength and mip blur by fixture type (setLightUniforms), water on (setWaterUniforms), the pattern's mean
  uCausK: { value: new THREE.Vector4(0, 0, 0, 0.2) }, uCausOff: { value: 0 },
  // key modelling (R193): direction weight 0..1, fade per mm under the water, the fade's mean-keeping gain (setLightUniforms)
  uKeyDir: { value: 1 }, uKeyAtt: { value: 0 }, uKeyComp: { value: 1 }, uKeyK: { value: new THREE.Vector4() }, uKeySat: { value: 0 },
};
/** R193 key-light switches (dev: window.__key to try values; setLightUniforms applies them). att = fade per mm of water depth. */
export const KEY_SET = { dir: 1, att: 0.0035,
  /** plant leaves' extra saturation under the key light (Nathan 2026-11-27: "boost saturation back up, the plants look duller") */
  sat: 0.15,
  /** facing = a + b x facing term: leaves (a, b on |n.l|), solids (rock, wood, sand: a + b max(n.l, 0) + a max(-n.l, 0)) */
  leaf: [0.3, 1.4], solid: [0.08, 1.3] };
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __key: unknown }).__key = KEY_SET;
/**
 * Caustics per fixture type (plan VF5): a spot is a near point source, so the focused net is sharp and strong; an LED bar
 * is a row of points, the nets overlap and smear; a tube is a line, which smears it most. [strength, mip bias]
 */
const CAUS_BY_TYPE: Record<string, [number, number]> = { spot: [0.5, 0.5], led: [0.25, 1.6], tube: [0.15, 2.2] };
/**
 * The scape's shadow columns for the caustics (scene/shade.ts, the Light map's "account for the aquascape"): the net
 * fades under rock, wood and plant canopies whether or not the Light map is set up. Cached per setup object (the store
 * makes a new one on every change), so a caustic step does not rebuild them.
 */
const causShade = new WeakMap<object, Shade[]>();
function causShadesOf(S: LightScene, T: Tank): Shade[] {
  let sh = causShade.get(S);
  if (!sh) { sh = shadesOf({ ...S, tank: T }, S.water.on ? waterY(T, S.water.level) : Infinity); causShade.set(S, sh); }
  return sh;
}
/**
 * Light map contour spacing when not set, and the slider's range (Nathan 2026-10-14: PAR 5-100 by 5; default 10 since 2026-10-15). Lux
 * scaled to match at 50 lux per µmol (white LED is about 67 in air, less under water): 250-5000 by 250, default 500.
 */
export const MAP_STEP = { par: { def: 10, min: 5, max: 100, by: 5 }, lux: { def: 500, min: 250, max: 5000, by: 250 } } as const;
/** The contour spacing in the shown unit, or 0 for a line at each doubling (the relative map, without watts). */
export const mapStepOf = (l: LightSettings, unit: 'rel' | 'par' | 'lux') =>
  unit === 'par' ? l.mapStep ?? MAP_STEP.par.def : unit === 'lux' ? l.mapStepLux ?? MAP_STEP.lux.def : 0;
/** The Light map ramp's bottom (navy) per unit: a colour step per doubling, yellow (4 steps up) on the "medium" band. */
export const MAP_DIV = { rel: 1 / 16, par: 2.5, lux: 125 } as const;
/** Water box (L, surface y, D) and tint per mm, and how far fish stand out (render.pop); set per viewport like the light. */
export function setWaterUniforms(T: Tank, w: WaterSettings, pop = 0, cond?: ConditionSettings) {
  LU.uPop.value = pop; LU.uCausK.value.z = w.on ? 1 : 0; // a dry tank (terrarium) has no caustics
  LU.uWater.value.set(T.L, waterY(T, w.level), T.D, w.on ? waterK(w.opacity) : 0);
  LU.uWCol.value.set(w.color);
  const c = LU.uWCol.value; LU.uWTint.value.set(...waterHue([c.r, c.g, c.b]));
  setAlgaeUniforms(cond, !!w.salt); // the tank's condition (lane AL), shared by every lit material
  // any tank but a box: the water is the box cut by the footprint's sides (half-planes in plan), else the box corners
  // outside curved or angled glass tint whatever is seen through them (the cabinet below). Was the bow's circle only
  // (73aabd9); a half round, corner, round or hexagon tank still hazed its stand (Nathan 2026-10-15). A bowl is a
  // sphere wider than its floor, so it keeps the box.
  const s = shapeOf(T), ring = s === 'rect' || s === 'bowl' ? [] : footprint(T).ring;
  const cx = ring.reduce((a, p) => a + p[0], 0) / (ring.length || 1), cd = ring.reduce((a, p) => a + p[1], 0) / (ring.length || 1);
  let n = 0;
  for (let i = 0; i < ring.length && n < AQ_CLIP; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], tx = b[0] - a[0], tz = -(b[1] - a[1]), l = Math.hypot(tx, tz);
    if (l < 1e-6) continue;
    let nx = tz / l, nz = -tx / l; // world plan (x, z = -d); flipped to point away from the centroid
    if (nx * (a[0] - cx) + nz * (-a[1] + cd) < 0) { nx = -nx; nz = -nz; }
    { const u = LU.uClip.value, o = 3 * n++; u[o] = nx; u[o + 1] = nz; u[o + 2] = nx * a[0] - nz * a[1] + 0.5; } // inside: nx x + nz z <= c (0.5 mm: the glass's own face)
  }
  LU.uClipN.value = n;
}
/** Clips the water slab segment [a, b] (fractions of dv from o) to the footprint's half-planes in plan (uClipN = 0: the box). */
/** The big uniform arrays are flat Float32Arrays: three's upload of a Vector3 / Vector4 array copies it element by element (toArray + flatten) at every material switch, ~7 ms a frame with 40 fish (2026-11-25). */
function setVec4(a: Float32Array, i: number, e: ArrayLike<number>) { const o = 4 * i; a[o] = e[0]; a[o + 1] = e[1]; a[o + 2] = e[2]; a[o + 3] = e[3]; }
const BOW_GLSL = `uniform vec3 uClip[${AQ_CLIP}]; uniform int uClipN;
void aqBow(vec3 o, vec3 dv, inout float a, inout float b) {
  for (int i = 0; i < ${AQ_CLIP}; i++) {
    if (i >= uClipN) break;
    vec3 h = uClip[i]; float num = h.z - (h.x * o.x + h.y * o.z), den = h.x * dv.x + h.y * dv.z;
    if (abs(den) < 1e-9) { if (num < 0.0) b = a; }
    else if (den > 0.0) b = min(b, num / den); else a = max(a, num / den);
  }
}`;
/**
 * The empty water's own colour (audit #18; lane WT1): drawn on the far faces of the water volume, the same filter as on
 * objects (`aqWaterFilter`, one colour whatever the depth) multiplied onto what is behind. It draws only where nothing
 * is behind it (fragment depth pinned to the far plane, depth test "less"), so a fish, the background or the room wall,
 * which are filtered by their own shader, are not filtered twice; what it colours is the empty page seen through the
 * water. In AR there is no page to multiply (the camera feed is composited by alpha), so there it is the old translucent
 * colour (`setWaterVolumeMode`).
 */
export function waterVolumeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uWater: LU.uWater, uClip: LU.uClip, uClipN: LU.uClipN, uWCol: LU.uWCol, uWTint: LU.uWTint, uPopV: LU.uPop, uXr: { value: 0 }, uFxAbs: FXU.uFxAbs },
    vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec4 uWater, uWTint; uniform vec3 uWCol; uniform float uXr, uFxAbs; varying vec3 vP;
${WATER_FILTER_GLSL}
void main() {
  vec3 f = aqWaterFilter();
  if (uFxAbs > 0.5) { // V18 hybrid: the same exp(-sigma * path) as the shaded surfaces, path = the sightline's length in the water box
    vec3 o = cameraPosition, dv = vP - o; dv = mix(dv, vec3(1e-3), step(abs(dv), vec3(1e-3)));
    vec3 t0 = (vec3(0.0, 0.0, -uWater.z) - o) / dv, t1 = (vec3(uWater.x, uWater.y, 0.0) - o) / dv, tn = min(t0, t1), tf = max(t0, t1);
    float a0 = max(max(tn.x, tn.y), max(tn.z, 0.0)), b0 = min(min(tf.x, tf.y), min(tf.z, 1.0));
    f = exp(-aqWaterSigma() * (max(b0 - a0, 0.0) * length(dv)));
  }
  // (a ShaderMaterial writes no colour-space conversion: the multiply happens on the sRGB page, so the filter is sRGB too)
  vec3 fs = mix(f * 12.92, 1.055 * pow(f, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, f));
  gl_FragColor = uXr > 0.5 ? vec4(uWCol * 0.85, 1.0 - dot(f, vec3(0.2126, 0.7152, 0.0722))) : vec4(fs, 1.0);
  gl_FragDepth = 0.9999999;
}`,
    transparent: true, depthWrite: false, depthFunc: THREE.LessDepth, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}
/**
 * The glass panes' own look (plan VF6, fx waterline; build.ts addGlass's pane faces, which are unlit): a thin bright line
 * where the water meets the glass, with a faint meniscus band just under it (the water climbs the pane a few mm), and on
 * the front pane a faint diagonal reflection that drifts a little as the camera moves and grows toward grazing views.
 * Uniforms only (uFxLine, the shared water box): switching it never recompiles; one program for every pane.
 */
export const LINE_MM = 0.9, MENISCUS_MM = 4, PANE_REFL = 0.018, PANE_FRESNEL = 0.025, PANE_SHEEN = 5.0; // reflection halved (2026-11-12: a white veil)
/** V19: the glass's thin edge faces are unlit basic materials; this scales their colour with the scene light (LU.uEdgeK: a floor of EDGE_MIN so the boundary stays readable at night). */
export const EDGE_MIN = 0.35;
export function glassEdge(m: THREE.MeshBasicMaterial) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uEdgeK = LU.uEdgeK;
    sh.fragmentShader = 'uniform float uEdgeK;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.rgb *= uEdgeK;');
  };
  m.customProgramCacheKey = () => 'glass-edge';
  return m;
}

export function glassFx(m: THREE.MeshBasicMaterial) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, SHEEN_U, { uFxSheen: FXU.uFxSheen, uFxLine: FXU.uFxLine, uWater: LU.uWater, uCausK: LU.uCausK, uTankMax: LU.uTankMax });
    sh.vertexShader = 'varying vec3 vGfP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vGfP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vGfP; uniform sampler2D uSheenTex; uniform float uFxLine, uFxSheen; uniform vec4 uWater, uCausK; uniform vec3 uTankMax;\n' + SHEEN_GLSL + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
  if (uFxLine > 0.5) {
    vec3 n = normalize(cross(dFdx(vGfP), dFdy(vGfP))), v = normalize(cameraPosition - vGfP);
    float a = 0.0, rf = 0.0;
    if (uCausK.z > 0.5) { // the water line: never thinner than about a pixel, so it does not flicker in a far view
      float dy = vGfP.y - uWater.y, w = max(${LINE_MM.toFixed(2)}, 0.7 * fwidth(vGfP.y));
      a = 0.5 * exp(-dy * dy / (w * w)) + (dy < 0.0 ? 0.1 * (1.0 - smoothstep(0.0, ${MENISCUS_MM.toFixed(1)}, -dy)) : 0.0);
    }
    float front = smoothstep(0.75, 0.95, abs(n.z)) * step(-0.5 * uWater.z, vGfP.z);
    if (front > 0.0) { // the room's reflection on the front pane: two soft diagonal streaks, plus Fresnel toward grazing
      float u = vGfP.x / max(uWater.x, 1.0) + 0.55 * vGfP.y / max(uTankMax.y, 1.0) - 0.15 * cameraPosition.x / max(uWater.x, 1.0);
      float r = 0.7 * exp(-pow((u - 0.55) / 0.16, 2.0)) + 0.5 * exp(-pow((u - 0.86) / 0.05, 2.0));
      if (uFxSheen > 0.5) r = aqSheen(n, v, vGfP / max(uTankMax, vec3(1.0))).r; // RR4: the shared room texture instead of the two fixed streaks
      rf = front * (${PANE_REFL.toFixed(3)} * r * (uFxSheen > 0.5 ? ${PANE_SHEEN.toFixed(2)} : 1.0) + ${PANE_FRESNEL.toFixed(3)} * pow(1.0 - abs(dot(n, v)), 4.0));
    }
    float t = min(a + rf, 0.9); vec3 c = (vec3(0.9, 0.96, 1.0) * a + vec3(1.0, 0.985, 0.96) * rf) / max(a + rf, 1e-4);
    float A = t + gl_FragColor.a * (1.0 - t);
    gl_FragColor = vec4((c * t + gl_FragColor.rgb * gl_FragColor.a * (1.0 - t)) / max(A, 1e-4), A);
  }`);
  };
  m.customProgramCacheKey = () => 'glass-fx';
  return m;
}

/** Multiply onto the page on screen; plain alpha in AR (called each frame from the volume's onBeforeRender, no recompile). */
export function setWaterVolumeMode(m: THREE.ShaderMaterial, xr: boolean) {
  m.uniforms.uXr.value = xr ? 1 : 0;
  m.blending = xr ? THREE.NormalBlending : THREE.CustomBlending;
}

/**
 * Power not set yet: run the light model in idle time (once per change of what it reads; the caches are per 1 W), so the
 * first Power step finds it cached instead of spending ~35-47 ms on it in the panel update (lane EF2). It waits until
 * nothing has drawn for 400 ms (an orbit or drag keeps pushing it back), then for an idle callback: the app asks for a
 * frame every frame, so idle periods are at most ~16 ms and the model (one block of ~35-47 ms) cannot fit inside one.
 */
let warmS: LightScene | null = null, warmT = 0;
function warmSoon(S: LightScene) {
  warmS = S;
  if (typeof requestIdleCallback !== 'function') return;
  clearTimeout(warmT);
  warmT = window.setTimeout(() => requestIdleCallback(() => {
    const W = warmS; warmS = null;
    if (W) lightEnvCached({ ...W, light: { ...W.light, watts: 1 } });
  }), 400);
}

/** `S` (the setup; lane K): with watts set, the brightness follows the computed lux and `l.bright` is the exposure. */
/**
 * R416 (default since 2026-12-19, Nathan's approval of pass 3; ?reeflight=0 or ?reef1=0 turns it off, ?reeflight=0.4..1 sets the factor): a salt tank under a cool reef light (10 000 K and up)
 * gets less in-tank exposure, so light and warm albedos stop rolling off to pastel and white in the tone curve (the sand
 * blew out, tan leathers read white). Real reef photos at 14 000 K: corals saturated, sand pale blue-white, not clipped.
 * Freshwater and salt tanks under warmer light are untouched. Applied to the lit colour of everything in the tank after the light (an earlier exposure is undone by the light's own
 * normalising, so uBright could not do it); the room and the spill are unchanged.
 */
export const REEFLIGHT = { k: 0.7, wb: [1, 1, 1] as [number, number, number] };
/** R416 pass 3 white-balance trial, ?reefwb=1 (camera-neutral: the blue cast partly taken back, as hobby photos are
 *  white-balanced) or ?reefwb=2 (more actinic). Luminance kept; salt tank under 10 000 K and up only; in-tank only. */
if (typeof location !== 'undefined') { const q = new URLSearchParams(location.search).get('reefwb'); const wb = q === '1' ? [1.1, 1.0, 0.84] : q === '2' ? [0.9, 0.97, 1.22] : null; if (wb) { const y = 0.2126 * wb[0] + 0.7152 * wb[1] + 0.0722 * wb[2]; REEFLIGHT.wb = wb.map(x => x / y) as [number, number, number]; } }
if (typeof location !== 'undefined') { const p = new URLSearchParams(location.search), q = p.get('reeflight'); if (q) REEFLIGHT.k = q === '1' ? 0.7 : clamp(+q || 1, 0.4, 1); else if (p.get('reef1') === '0') REEFLIGHT.k = 1; }
const reefOn = (l: LightSettings, S?: LightScene) => !!S?.water.salt && l.kelvin >= 10000;
const reefK = (l: LightSettings, S?: LightScene) => REEFLIGHT.k !== 1 && reefOn(l, S) ? REEFLIGHT.k : 1;
export function setLightUniforms(T: Tank, l: LightSettings, lid = 'open', beams = false, S?: LightScene) {
  // no fixture (Nathan 2026-10-15): mode 2, the tank is lit by the room light alone (a dark room = a dark tank); mode 0
  // (the flat reference key) is only for the fish preview and the review sheet
  const on = l.type !== 'flat'; LU.uMode.value = on ? 1 : 2; if (!on) LU.uAmb.value = roomLevel(roomOf(l));
  const ck = (on && CAUS_BY_TYPE[l.type]) || [0, 0]; LU.uCausK.value.x = ck[0]; LU.uCausK.value.y = ck[1];
  const lo = on && S ? lightOutCached({ ...S, tank: T }) : null, bright = lo ? renderBright(lo, l.bright) : clamp(l.bright, 0.2, 2.5);
  LU.uEdgeK.value = EDGE_MIN + (1 - EDGE_MIN) * clamp(on ? bright : roomLevel(roomOf(l)), 0, 1); // V19
  if (on && S && !lo) warmSoon({ ...S, tank: T });
  // light map: a spot bulb or a tube counts as one light; an LED bar's emitters share the output of four bulbs
  LU.uMapOn.value = on && beams ? 1 : 0;
  if (on) { LU.uMapGain.value = beamGain(l); LU.uMapW.value = l.type === 'led' ? 4 / Math.max(emitters(T, l).length, 1) : 1; }
  const hgt = lampHeight(l, lid), up = on ? hgt : 0;
  const rr = on && FX.roomlight; // RR1: the tank is the light (no fixture: the room stays the only light)
  LU.uRoomK.value = roomLevel(roomOf(l)) * (rr ? RR_LIGHT.room : 1); LU.uSpillR.value = (spillReach(T) + up * 0.5) * (rr ? RR_LIGHT.reach : 1);
  // spill leaves the tank box, extended up to the fixture: a raised light also lights the room over the rim
  LU.uTankMin.value.set(0, rr ? T.H * RR_LIGHT.from : 0, -T.D); LU.uTankMax.value.set(T.L, T.H + up, 0); // RR1: the light leaves from the lit top of the tank, not its whole box (no even halo)
  // round, polygon and bowl tanks spill from an ellipse inscribed in that box, not the box itself (no square pool of light)
  LU.uTankRound.value = ['round', 'poly', 'bowl'].includes(shapeOf(T)) ? 1 : 0;
  // the spill shows most in a dark room (in a lit room the eye adapts and it barely registers); a raised fixture
  // throws more of its light past the tank (up to ~1.8x at 450 mm and above)
  const spill = (rr ? RR_LIGHT.spill * (1 - RR_LIGHT.adapt * roomLevel(roomOf(l))) : 0.9 * (1 - 0.75 * roomLevel(roomOf(l)))) * (1 + 0.8 * clamp((up - LAMP_Y) / 400, 0, 1));
  if (on) LU.uSpill.value.setRGB(...lightRGB(l.kelvin, !!S?.water.salt)).multiplyScalar(spill * bright); else LU.uSpill.value.setRGB(0, 0, 0); // no fixture: no light leaves the tank
  LU.uReefK.value = on ? reefK(l, S) : 1;
  if (on && reefOn(l, S)) LU.uReefWB.value.set(...REEFLIGHT.wb); else LU.uReefWB.value.set(1, 1, 1);
  if (!on) return;
  const E = emitters(T, l, hgt), m = beamExp(l), gain = beamGain(l), ref: LightSettings = { ...l, spacing: 0, cone: 52 };
  E.forEach((e, i) => setVec4(LU.uEm.value, i, e)); LU.uEmN.value = E.length;
  // normalised with the fixture at the standard height, auto spacing and standard beam (sample a mid-height plane
  // across the tank), so raising it dims the tank (distance falloff) and evens it out (wider footprint), spreading
  // the bulbs past the glass loses light outside, and a narrower beam concentrates the same output (gain)
  const R = emitters(T, ref, LAMP_Y), rm = beamExp(ref); let avg = 0, k = 0;
  for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) { avg += lightSum(R, [T.L * i / 6, T.H * 0.5, -T.D * j / 6], rm); k++; }
  LU.uNorm.value = gain * k / Math.max(avg, 1e-6); LU.uBeamM.value = m;
  // depth fade (R193): exp(-att d) under the water, scaled so its mean over the water column is 1
  const wd = S?.water.on ? waterY(T, S.water.level) : 0, a = KEY_SET.att;
  LU.uKeyDir.value = KEY_SET.dir; LU.uKeySat.value = KEY_SET.sat * KEY_SET.dir; LU.uKeyK.value.set(KEY_SET.leaf[0], KEY_SET.leaf[1], KEY_SET.solid[0], KEY_SET.solid[1]); LU.uKeyAtt.value = wd > 0 ? a : 0; LU.uKeyComp.value = wd > 0 && a > 0 ? a * wd / (1 - Math.exp(-a * wd)) : 1;
  LU.uAmb.value = l.room; LU.uBright.value = bright; LU.uLCol.value.setRGB(...lightRGB(l.kelvin, !!S?.water.salt));
  const env = lo ? lightEnvCached({ ...S!, tank: T }) : null;
  LU.uLoOn.value = env ? 1 : 0; LU.uMapDiv.value = env ? MAP_DIV[l.mapUnit ?? 'par'] : MAP_DIV.rel;
  LU.uMapStep.value = env ? mapStepOf(l, l.mapUnit ?? 'par') : 0;
  if (env) setLoUniforms(env, lo!.scale, l.mapUnit ?? 'par');
  // the light map's columns (only when it counts the scape); else, with caustics on, the same columns for the caustics alone
  const sh = env?.shade ?? (FX.caustics && S ? causShadesOf(S, T) : []);
  LU.uShN.value = env?.shade ? sh.length : 0; LU.uShC.value = FX.caustics ? sh.length : 0; sh.forEach((s, i) => { setVec4(LU.uShA.value, i, s); LU.uShT.value[i] = s[4]; });
}
function setLoUniforms(env: LightEnv, scale: number, unit: 'par' | 'lux') {
  LU.uLoA.value.set(env.phi * 1e6 / env.norm, Number.isFinite(env.ys) ? env.ys : -1e6, env.trans * scale, env.walls ? env.walls.w : 0);
  LU.uLoWall.value.set(env.walls?.L ?? 0, env.walls?.D ?? 0);
  LU.uLoK.value.set(...env.k); LU.uLoSplit.value.set(...env.split); const o = unit === 'lux' ? LUXW : [1, 1, 1]; LU.uLoOut.value.set(o[0], o[1], o[2]);
  LU.uLoM.value = env.m; LU.uLoInd.value.set(...env.ind).multiplyScalar(scale);
  env.E.forEach((e, i) => setVec4(LU.uEm.value, i, e)); LU.uEmN.value = env.E.length;
}

const AQ_VERT = 'varying vec3 vAqP; varying vec3 vAqN;';
const AQ_FRAG = `
uniform vec4 uEm[${AQ_MAX}]; uniform int uEmN; uniform vec3 uReefWB; uniform float uReefK, uMode, uAmb, uBright, uNorm, uBeamM, uRef, uCard, uSub, uFish, uPane; uniform vec3 uLCol;
float aqSpec = 0.0;
uniform float uFxTone, uFxCaus, uFxTime, uFxDepth, uFxLine, uFxHue, uFxRelief, uFxAbs; uniform sampler2D uCausTex; uniform vec4 uCausK; uniform float uCausOff;
uniform float uKeyDir, uKeyAtt, uKeyComp, uKeySat; uniform vec4 uKeyK;
uniform float uFishCap; uniform float uRoomMat, uRoomK, uSpillR, uTankRound, uAlgH; uniform vec3 uSpill, uTankMin, uTankMax; uniform vec4 uWater, uWTint; uniform vec3 uWCol; uniform float uPop, uFishCard, uFishRing;
varying vec3 vAqP; varying vec3 vAqN;
${CAST_GLSL}
${BOW_GLSL}
${WATER_FILTER_GLSL}
float aqHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float aqNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(aqHash(i), aqHash(i + vec2(1, 0)), f.x), mix(aqHash(i + vec2(0, 1)), aqHash(i + vec2(1, 1)), f.x), f.y);
}
// length (mm) of the eye-to-point sightline that runs through the water box (slab test, clipped to the segment)
float aqWaterPath() {
  vec3 o = cameraPosition, dv = vAqP - o;
  dv = mix(dv, vec3(1e-3), step(abs(dv), vec3(1e-3)));
  vec3 t0 = (vec3(0.0, 0.0, -uWater.z) - o) / dv, t1 = (vec3(uWater.x, uWater.y, 0.0) - o) / dv;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  float a = max(max(tn.x, tn.y), max(tn.z, 0.0)), b = min(min(tf.x, tf.y), min(tf.z, 1.0));
  aqBow(o, dv, a, b);
  return max(b - a, 0.0) * length(vAqP - o);
}
// 3D fish facing, measured against the flank that faces the viewer (horizontal, toward the camera): that flank gets
// exactly 1, like the card, so side views match the card's brightness; surfaces turned toward the light are brighter,
// away from it darker, symmetrically (so the curved flank averages to the card), which keeps the volume
float aqFishFacing(vec3 n, vec3 ld) {
  vec3 tv = cameraPosition - vAqP; vec3 nv = normalize(vec3(tv.x, 0.0, tv.z) + vec3(1e-4, 0.0, 0.0));
  float x = dot(n, ld) - dot(nv, ld);
  return 1.0 + 0.5 * x;
}
vec3 aqLight() {
  if (uRoomMat > 0.5) {  // room surface: room light + light leaving the tank (nearest point of the tank box)
    vec3 q = clamp(vAqP, uTankMin, uTankMax);
    if (uTankRound > 0.5) {  // nearest point of the inscribed ellipse in plan (radial projection: close enough for a soft falloff)
      vec2 c = 0.5 * (uTankMin.xz + uTankMax.xz), rr = 0.5 * (uTankMax.xz - uTankMin.xz), o = vAqP.xz - c;
      float k = length(o / rr); q.xz = c + o / max(k, 1.0);
    }
    vec3 tl = q - vAqP; float d = length(tl);
    vec3 ld = d > 1.0 ? tl / d : vec3(0.0, 1.0, 0.0); float r = d / uSpillR;
    float facing = uCard > 0.5 ? 0.6 : 0.3 + 0.7 * max(dot(normalize(vAqN), ld), 0.0);
    return vec3(uRoomK) + uSpill * (facing / (1.0 + r * r));
  }
  float sum = 0.0; vec3 n = normalize(vAqN);
  if (uMode < 0.5 || uMode > 1.5) {
    // flat light (mode 0, full) or no fixture (mode 2, the room light only)
    float k = uMode > 1.5 ? uAmb : 1.0;
    if (uFish < 0.5) return vec3(k);
    // 3D fish still need form, so a fixed soft key from above and slightly in front
    vec3 ld = normalize(vec3(-0.2, 1.0, 0.35)), hv = normalize(ld + normalize(cameraPosition - vAqP));
    aqSpec = 0.6 * k * pow(max(dot(n, hv), 0.0), 40.0);
    return vec3(k * aqFishFacing(n, ld));
  }
  float aqSp0 = aqSpec;
  for (int i = 0; i < ${AQ_MAX}; i++) {
    if (i >= uEmN) break;
    vec4 e = uEm[i];
    vec3 q = e.w > 0.0 ? vec3(clamp(vAqP.x, e.x - e.w, e.x + e.w), e.y, e.z) : e.xyz;
    vec3 tl = q - vAqP; float d = length(tl); vec3 ld = tl / max(d, 1.0);
    float cone = pow(max(ld.y, 0.0), uBeamM), r = d / uRef;
    float fall = e.w > 0.0 ? 1.0 / (1.0 + r) : 1.0 / (1.0 + r * r);
    // key modelling (R193, lane SH1): uKeyDir 0 = the old even light; 1 = surfaces facing the lamp lit, the ones turned
    // away dim (solids), and a leaf lit by how squarely it faces the lamp (two-sided, so abs), edge-on leaves darker
    float ndl = dot(n, ld);
    float facing = uCard > 0.5 ? mix(1.0, uKeyK.x + uKeyK.y * abs(ndl), uKeyDir * (1.0 - uFishCard))
                               : mix(0.3 + 0.9 * abs(ndl), uKeyK.z + uKeyK.w * max(ndl, 0.0) + uKeyK.z * max(-ndl, 0.0), uKeyDir);
    // 3D fish body: lit from the light's side (flank toward the viewer = 1, back brighter, belly darker), plus a soft highlight
    if (uFish > 0.5) {
      facing = aqFishFacing(n, ld);
      vec3 hv = normalize(ld + normalize(cameraPosition - vAqP));
      aqSpec += cone * fall * pow(max(dot(n, hv), 0.0), 40.0);
    }
    sum += cone * fall * facing;
  }
  // cast shadows (lane SH1, castShadow.ts): the fixture's share, its highlight on a fish too
  aqCastK = aqCast(n); sum *= aqCastK;
  // the key fades with depth under the water (R193): brighter tops, darker bottom; uKeyComp keeps the tank's mean
  sum *= uKeyComp * exp(-uKeyAtt * max(uWater.y - vAqP.y, 0.0)); aqSpec = aqSp0 + (aqSpec - aqSp0) * aqCastK;
  // the grains seen through the glass sit inside the pile, shadowed by the gravel above: a tenth of the fixture, the rest ambient
  return vec3(uAmb) + uLCol * (uBright * uNorm * sum * (uPane > 0.5 ? 0.1 : 1.0));
}
// light map (beam overlay on; Nathan 2026-10-13): how much light lands on each point of the substrate, physically:
// per light, its beam profile at this angle off its axis, x cos of the angle it strikes the surface at, x inverse
// square of the distance (a tube, a line source: inverse distance), summed over the lights. Relative to one standard
// spot bulb (52°) 300 mm straight above a level surface = 1 (times Brightness), shown on a log scale, a colour step per
// doubling: 1/16 navy (dimmed below), 1/8 blue, 1/4 cyan, 1/2 green, 1 yellow, 2 orange, 4 red, 8 white.
uniform float uMapOn, uMapW, uMapGain, uLoOn, uMapDiv, uMapStep, uLoM; uniform vec4 uLoA; uniform vec4 uShA[${SHADE_MAX}]; uniform float uShT[${SHADE_MAX}]; uniform int uShN; uniform vec2 uLoWall; uniform vec3 uLoK, uLoSplit, uLoOut, uLoInd;
// one emitter (or a wall image of it, weight w) at p: a port of scene/lightout.ts addSrc, PAR or lux by uLoOut
float aqSrc(vec3 p, vec3 n, vec3 ep, float h, float w) {
  float ys = uLoA.y, wd = p.y < ys ? ys - p.y : 0.0;
  float dy = wd > 0.0 ? ep.y - ys + wd / 1.33 : ep.y - p.y;
  if (dy <= 0.0) return 0.0;
  float e0, sinA;
  if (h > 0.0) {
    float dz = ep.z - p.z, r = max(length(vec2(dy, dz)), 1.0), xr = p.x - ep.x;
    float f = 0.5 * ((h - xr) / length(vec2(r, h - xr)) + (h + xr) / length(vec2(r, h + xr)));
    e0 = uLoA.x / (2.0 * h) * pow(dy / r, uLoM) * max((n.y * dy + n.z * dz) / r, 0.0) * f / r;
    sinA = abs(dz) / r;
  } else {
    vec3 dv = vec3(ep.x - p.x, dy, ep.z - p.z); float d = max(length(dv), 1.0);
    e0 = uLoA.x * pow(dy / d, uLoM) * max(dot(n, dv) / d, 0.0) / (d * d);
    sinA = length(dv.xz) / d;
  }
  e0 *= w * uLoA.z;
  vec3 a = vec3(1.0);
  if (wd > 0.0) { float s = sinA / 1.33; a = 0.97 * exp(-uLoK * (wd / sqrt(1.0 - s * s))); }
  return e0 * dot(uLoSplit * uLoOut, a);
}
// scape shading (scene/shade.ts shadeAt): the share of direct light left after the shadow columns above p
uniform int uShC;
float aqShade(vec3 p, int nn) {
  float f = 1.0;
  for (int i = 0; i < ${SHADE_MAX}; i++) {
    if (i >= nn) break;
    if (p.y >= uShT[i]) continue;
    vec4 s = uShA[i];
    f *= 1.0 - (1.0 - s.w) * (1.0 - smoothstep(s.z * 0.6, s.z, length(p.xz - s.xy)));
  }
  return f;
}
// light output at this point (µmol/m²/s or lux): the emitters plus, under water in a rectangular tank, one mirror
// image of each across each side wall, counted where its ray meets the glass below the surface (lightout bandsAt)
float aqIrrAbs(vec3 p, vec3 n) {
  float sum = 0.0, ys = uLoA.y, pv = ys - (ys - p.y) / 1.33, L = uLoWall.x, D = uLoWall.y;
  for (int i = 0; i < ${AQ_MAX}; i++) {
    if (i >= uEmN) break;
    vec4 e = uEm[i];
    sum += aqSrc(p, n, e.xyz, e.w, 1.0);
    if (uLoA.w <= 0.0 || p.y >= ys || e.x < 0.0 || e.x > L || e.z > 0.0 || e.z < -D) continue;
    for (int k = 0; k < 4; k++) {
      vec3 im = k == 0 ? vec3(-e.x, e.y, e.z) : k == 1 ? vec3(2.0 * L - e.x, e.y, e.z) : k == 2 ? vec3(e.x, e.y, -e.z) : vec3(e.x, e.y, -2.0 * D - e.z);
      float c = k == 0 ? 0.0 : k == 1 ? L : k == 2 ? 0.0 : -D;
      float pa = k < 2 ? p.x : p.z, qa = k < 2 ? (e.w > 0.0 ? clamp(p.x, im.x - e.w, im.x + e.w) : im.x) : im.z;
      if (abs(pa - qa) < 1e-6) continue;
      float t = (pa - c) / (pa - qa), g = smoothstep(0.0, 20.0, (ys - (pv + t * (e.y - pv))) * 1.33);
      if (g > 0.0) sum += aqSrc(p, n, im, e.w, uLoA.w * g);
    }
  }
  if (uShN > 0) sum *= aqShade(p, uShN); // direct light only
  // bounced light (lightout bounce): under water, or everywhere in a dry tank
  if (p.y < ys || ys < -1e5) sum += dot(uLoInd, uLoOut);
  return sum;
}
float aqIrr() {
  if (uLoOn > 0.5) return aqIrrAbs(vAqP, normalize(vAqN));
  float sum = 0.0; vec3 n = normalize(vAqN);
  for (int i = 0; i < ${AQ_MAX}; i++) {
    if (i >= uEmN) break;
    vec4 e = uEm[i];
    vec3 q = e.w > 0.0 ? vec3(clamp(vAqP.x, e.x - e.w, e.x + e.w), e.y, e.z) : e.xyz;
    vec3 tl = q - vAqP; float d = max(length(tl), 1.0); vec3 ld = tl / d;
    float prof = pow(max(ld.y, 0.0), uBeamM), inc = max(dot(n, ld), 0.0);
    sum += prof * inc * (e.w > 0.0 ? 300.0 / d : 90000.0 / (d * d));
  }
  return sum * uMapW * uMapGain * uBright;
}
vec3 aqRamp(float t) {  // t = log2(level) + 4, 0..7 -> navy, blue, cyan, green, yellow, orange, red, white
  vec3 c[8] = vec3[8](vec3(0.05, 0.05, 0.25), vec3(0.1, 0.25, 0.85), vec3(0.0, 0.7, 0.9), vec3(0.15, 0.8, 0.25),
    vec3(0.95, 0.9, 0.1), vec3(1.0, 0.55, 0.05), vec3(0.9, 0.1, 0.1), vec3(1.0, 0.9, 0.9));
  t = clamp(t, 0.0, 7.0); int k = int(min(floor(t), 6.0));
  return mix(c[k], c[k + 1], t - float(k));
}
// caustics (plan VF5): the light focused by the rippled surface, on what faces up under the water. Returns the change to
// the fixture's light here, a fraction: positive on the net's lines, a little negative in its cells (CAUS_DARK: full-depth
// dark cells read as dirt on pale sand), 0 on average (uCausK.w, uCausOff), so the tank's brightness does not change. Two samples of the tileable net at different scales,
// drifting apart, combined by min(): the net changes shape as it moves. Deeper down the net is a little larger, softer
// (mip bias) and weaker; it has not formed yet in the top few cm. Cards take a weak share (they face no way in
// particular); room surfaces, the grains seen through the glass, and anything outside the water box take none.
float aqCaus(vec3 n) {
  float dep = uWater.y - vAqP.y;
  if (uFxCaus < 0.5 || uCausK.z < 0.5 || uCausK.x <= 0.0 || dep <= 0.0 || uRoomMat > 0.5 || uPane > 0.5) return 0.0;
  if (vAqP.x < 0.0 || vAqP.x > uWater.x || vAqP.z > 0.0 || vAqP.z < -uWater.z) return 0.0;
  float up = uCard > 0.5 ? 0.2 : max(n.y, 0.0); up *= up; // steep faces fall off fast
  if (up <= 0.0) return 0.0;
  vec2 p = vAqP.xz / (1.0 + dep / 900.0); float bias = uCausK.y + dep / 400.0;
  float a = texture2D(uCausTex, p / 165.0 + uFxTime * vec2(0.030, 0.019), bias).r;
  float b = texture2D(uCausTex, mat2(0.8, 0.6, -0.6, 0.8) * p / 205.0 + uFxTime * vec2(-0.023, 0.027), bias).r;
  float k = uCausK.x * up * smoothstep(5.0, 60.0, dep) * (1.0 - 0.5 * smoothstep(100.0, 700.0, dep));
  // uneven across the floor: broad, slowly drifting patches where the surface focuses more or less (not one even overlay)
  k *= 0.35 + 0.65 * smoothstep(0.2, 0.8, aqNoise(vAqP.xz / 260.0 + uFxTime * vec2(0.012, -0.008)));
  // on the substrate, fades in the shadow of rock, wood and plant canopies (not on the pieces themselves: a rock's own top
  // lies inside its own column)
  if (uSub > 0.5 && uShC > 0) k *= aqShade(vAqP, uShC);
  float r = min(a, b) / uCausK.w - 1.0;
  return k * (min(r > 0.0 ? r : ${CAUS_DARK.toFixed(3)} * r, ${CAUS_PEAK.toFixed(1)}) - uCausOff);
}
${ALGAE_GLSL}`;
// substrate anti-tiling: two copies of the texture (rotated + rescaled) blended by low-frequency noise, plus soft light/dark patches
const AQ_MAP = `#ifdef USE_MAP
  vec4 aqTex = texture2D(map, vMapUv);
  if (uSub > 0.5) {
    vec2 uv2 = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.77 + vec2(0.31, 0.57);
    aqTex = mix(aqTex, texture2D(map, uv2), smoothstep(0.3, 0.7, aqNoise(vMapUv * 0.45)));
    aqTex.rgb *= 0.82 + 0.36 * aqNoise(vMapUv * 0.9 + 7.0);
  }
  // fish stand out (render.pop): a dark ring just outside the painted outline of a fish card (fins, flat fish), up to
  // 2.5 px wide on screen (at least 1 px), so its edge reads against sand or leaves. Drawn where the alpha drops off, not
  // only where it reaches zero, so soft, feathered fin edges get it too. The same width as the body's line (fish3d
  // outlineMat); an opaque fin's line is as dark as the body's, a see-through fin's fainter (Nathan 2026-10-13)
  if (uFishCard > 0.5 && uFishRing > 0.5 && uPop > 0.01) { // not on pectorals (userData.noRing): they lie over the body, where the ring read as an inked outline (Nathan 2026-11-26, chromis)
    vec2 aqD = fwidth(vMapUv) * max(2.5 * uPop, 1.0); float aqA = 0.0;
    for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; aqA = max(aqA, texture2D(map, vMapUv + aqD * vec2(cos(a), sin(a))).a); }
    float aqO = smoothstep(0.1, 0.35, aqA - aqTex.a);
    // a pale fringe (ocellaris b7: the sheet's thin white fin edge) keeps a faint ring only: cards built with colour bleed (fish-cutout-card.py) carry the
    // fin's own colour in the texels just outside it, so the ring's strength follows it. Older cards' outside texels are black: unchanged.
    aqO *= 1.0 - 0.75 * smoothstep(0.12, 0.45, dot(aqTex.rgb, vec3(0.2126, 0.7152, 0.0722)));
    aqTex = vec4(mix(aqTex.rgb, vec3(0.05, 0.04, 0.035), aqO), max(aqTex.a, aqO * mix(0.5, 1.0, smoothstep(0.7, 0.95, aqA))));
  }
  diffuseColor *= aqTex;
#endif`;

/**
 * Tone mapping (plan VF1; render/fx.ts `tonemap`): 1 = AgX, 2 = ACES, three's own curves (tonemapping_pars_fragment is in
 * every built-in program; three uploads toneMappingExposure = 1). The exposure keeps mid grey (0.18) where it was, so
 * shadows and mid tones keep their brightness and only highlights roll off instead of clipping. A uniform, not a
 * define: switching it never links another program. Not on the light map's false colours.
 * ACES toe (Nathan 2026-11-12, ACES picked, "crushing some of the darker details" on the cabinets): below mid grey the
 * result eases back toward the untoned value, keeping a third of ACES's darkening at black (linear 0.02 reads 0.13 sRGB
 * instead of ACES's 0.07; today's 0.15).
 * Room surfaces (wall, floor, stand: uRoomMat) stay out of the curve and keep the hue-keeping normalise: the tank's
 * light on the wall is brighter than 1, and ACES compressed and desaturated it to flat grey, losing the warm spill
 * Nathan asked for on 2026-10-08 (2026-11-12).
 */
const AQ_TONE = 'if (uFxTone > 0.5 && uRoomMat < 0.5 && !(uMapOn > 0.5 && uSub > 0.5)) { vec3 aqC = gl_FragColor.rgb;\n' +
  '  if (uFxTone < 1.5) gl_FragColor.rgb = aqAgx(aqC * 0.808);\n' +
  '  else gl_FragColor.rgb = mix(min(aqC, vec3(1.0)), aqAces(aqC * 0.877), 0.35 + 0.65 * smoothstep(0.0, 0.18, dot(aqC, vec3(0.2126, 0.7152, 0.0722))));\n' +
  '  if (uFxHue > 0.5) gl_FragColor.rgb = aqHueKeep(aqC, gl_FragColor.rgb); }\n';
// three's AgX and ACES (tonemapping_pars_fragment), which three compiles in only when renderer.toneMapping is set
const AQ_TONE_GLSL = `
vec3 aqAgx(vec3 c) {
  c = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956) * c;
  c = mat3(0.856627, 0.137319, 0.111898, 0.095121, 0.761242, 0.076799, 0.048252, 0.101439, 0.811302) * c;
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
  vec3 x2 = c * c, x4 = x2 * x2;
  c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
  c = mat3(1.127101, -0.141330, -0.141330, -0.110607, 1.157824, -0.110607, -0.016494, -0.016494, 1.251936) * c;
  c = pow(max(c, 0.0), vec3(2.2));
  return clamp(mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187) * c, 0.0, 1.0);
}
// Hue keep (fx hue, lane VF2-A R195): the curve's brightness and saturation (its max and min channel) with the hue of
// ref (where each channel sits between ref's min and max), both gamma-encoded so the hue is the one seen on screen.
// Per-channel curves (ACES; a saturation boost then a clamp) push saturated red-orange toward red.
vec3 aqHueKeep(vec3 ref, vec3 t) {
  vec3 a = pow(max(ref, 0.0), vec3(0.4545)), b = pow(max(t, 0.0), vec3(0.4545));
  float lo = min(min(a.r, a.g), a.b), r = max(max(a.r, a.g), a.b) - lo;
  if (r < 1e-4) return t;
  float bl = min(min(b.r, b.g), b.b), bh = max(max(b.r, b.g), b.b);
  return pow(bl + (bh - bl) * (a - lo) / r, vec3(2.2));
}
vec3 aqAces(vec3 c) {
  c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6);
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
}`;

/** The caustic pattern's uniform (made on first use; the pattern's mean goes to uCausK.w). */
let causU: { uCausTex: { value: THREE.Texture } } | null = null;
function CAUS() {
  if (!causU) { causU = { uCausTex: { value: causticTexture() } }; LU.uCausK.value.w = CAUS_MEAN; LU.uCausOff.value = CAUS_OFF; }
  return causU;
}

/** Depth shift (plan VF6): at most this share toward the grey / water hue at the far glass, how much of that is hue (the rest desaturation),
 *  and the share of the tank's depth before it starts (Nathan 2026-11-12: 15 % from the front glass washed the whole tank out; back half only). */
export const DEPTH_MAX = 0.08, DEPTH_HUE = 0.5, DEPTH_FROM = 0.5, DEPTH_SAT = 0.08; // DEPTH_SAT: saturation lift on all underwater colour, so the depth reads as distance, not a duller tank

/** Fish-only light cap (lane FA2): 1 = a fish's light gain never exceeds 1 and its highlight shoulder starts at 0.82; 0 = the old lift (A/B in the dev page: window.__fishCap). */
export const FISH_CAP = { value: 1 };
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __fishCap: unknown }).__fishCap = FISH_CAP;
/** R239 step 3 (Nathan 2026-12-01: "model them as actual spines with webbing"): thin dark ray lines with a lighter, thinner-looking web between them on a median fin (no geometry, no new texture; faded out where the rays are finer than a pixel). */
const FIN_RAYS = `#ifdef USE_MAP
if (vFinR > 0.02 && uFnRay > 0.5) { float frPh = vMapUv.x * 280.0, frA = smoothstep(0.02, 0.06, vFinR) * (1.0 - smoothstep(1.0, 2.2, fwidth(frPh))), frR = pow(0.5 + 0.5 * cos(frPh), 3.0);
  outgoingLight *= 1.0 - 0.17 * frA * frR; outgoingLight *= 1.0 + 0.07 * frA * (1.0 - frR) * smoothstep(0.03, 0.2, vFinR); }
#endif
`;
function aqPatch(this: THREE.Material, shader: THREE.WebGLProgramParametersWithUniforms) {
  this.userData.pre?.(shader); // the material's own patch (hardscape: glass clip and grit) still applies under the lighting
  Object.assign(shader.uniforms, LU, CAST, AU, FXU, CAUS(), { uAlgH: { value: this.userData.solid ? 1 : 0 }, uCard: { value: this.userData.card ? 1 : 0 }, uSub: { value: this.userData.sub ? 1 : 0 }, uFish: { value: this.userData.fish ? 1 : 0 }, uPane: { value: this.userData.pane ? 1 : 0 }, uRoomMat: { value: this.userData.room ? 1 : 0 }, uFishCard: { value: this.userData.fishCard ? 1 : 0 }, uFishRing: { value: this.userData.noRing ? 0 : 1 }, uFishCap: FISH_CAP });
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\n' + AQ_VERT)
    // an instanced mesh (leaf litter, render/scatter.ts) places each copy by its instance matrix too
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvAqP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vAqN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);\n#else\nvAqP = (modelMatrix * vec4(transformed, 1.0)).xyz; vAqN = normalize(mat3(modelMatrix) * normal);\n#endif');
  if (this.userData.swim) { // swim in place (lane FX1, swim.ts): the card and the solid body of a fish that swims move as one; before vAqP reads the position
    Object.assign(shader.uniforms, SWIM);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFinR, vFinZ;\n' + SWIM_DECL).replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinR = aFinH; vFinZ = aFinZ;\n' + SWIM_VERT);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFinR, vFinZ; uniform float uFnRay;\n' + MOUTH_DECL).replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\nif (vFinZ > 0.0002) diffuseColor.a *= 0.55 * smoothstep(0.0005, 0.004, vFinZ); // the fin second layer fades in with its thickness: no doubled opacity, no seam\n').replace('#include <logdepthbuf_fragment>', '#include <logdepthbuf_fragment>\n' + MOUTH_FRAG_CUT).replace('#include <color_fragment>', '#include <color_fragment>\n' + MOUTH_FRAG_TINT); // R239 step 3: FIN_RAYS reads it; MG2: the mouth and gill slits
  }
  // hardscape relief (lane HS): a solid's lighting reads aqNn, the normal bent by the grit height field (items.ts gritN)
  const relief = this.userData.solid && shader.fragmentShader.includes('gritK()');
  const aqFrag = relief ? 'vec3 aqNn = vec3(0.0, 1.0, 0.0);\n' + AQ_FRAG.replaceAll('normalize(vAqN)', 'aqNn') : AQ_FRAG;
  if (relief) shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb = gritC(diffuseColor.rgb) * gritK();', 'diffuseColor.rgb = gritC(diffuseColor.rgb) * gritK();\n  aqNn = normalize(vAqN); if (uFxRelief > 0.5) aqNn = gritN(aqNn, vAqP);');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + aqFrag + AQ_TONE_GLSL)
    .replace('#include <opaque_fragment>', (this.userData.swim ? FIN_RAYS : '') + 'vec3 aqLt = aqLight();\n' +
      // caustics (plan VF5): the fixture's share of the light, redistributed into the focused net
      'aqLt += max(aqLt - vec3(uAmb), 0.0) * aqCaus(' + (relief ? 'aqNn' : 'normalize(vAqN)') + ');\n' +
      // fish only (lane FA2): the light may dim a fish but never lift it past its painted colour (a gain above 1 plus the low shoulder flattened pale flanks toward white)
      'if (max(uFish, uFishCard) > 0.5 && uFishCap > 0.5) aqLt /= max(dot(aqLt, vec3(0.2126, 0.7152, 0.0722)), 1.0);\n' +
      '  outgoingLight *= aqLt;\n' + ALGAE_STEP +
      // R416 ?reeflight: in-tank exposure for a salt tank under a cool reef light (1 = off); the room keeps its light
      'if (uRoomMat < 0.5) outgoingLight *= uReefK * uReefWB;\n' +
      'if (uCard > 0.5) { float aqL = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)); outgoingLight = max(mix(vec3(aqL), outgoingLight, 1.35 * (1.0 + uKeySat * (1.0 - uFishCard)) + 0.35 * uPop * uFishCard), 0.0) * (1.0 + 0.2 * uPop * uFishCard); }\n' +
      'float aqM = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);\n' +
      // 3D fish body: the card's saturation, then a shoulder instead of the hard clamp (which flattens the form shading
      // wherever the light is strong): values up to 0.6 are untouched, so the body matches its card, and only
      // highlights roll off toward 1; then the highlight and a faint silvery sheen toward the edges on top
      'if (uFish > 0.5) {\n' +
      '  vec3 aqF0 = outgoingLight; float aqS = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)); outgoingLight = max(mix(vec3(aqS), outgoingLight, 1.35 + 0.35 * uPop), 0.0) * (1.0 + 0.2 * uPop);\n' +
      // hue kept (fx hue, R195): the boost drives a weak channel below 0, and the clamp turned red-orange into pure red
      '  if (uFxHue > 0.5) outgoingLight = aqHueKeep(aqF0, outgoingLight);\n' +
      '  aqM = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);\n' +
      '  float aqKn = uFishCap > 0.5 ? 0.82 : 0.6; if (aqM > aqKn) outgoingLight *= (aqKn + (1.0 - aqKn) * (1.0 - exp(-(aqM - aqKn) / (1.0 - aqKn)))) / aqM;\n' +
      '  vec3 aqV = normalize(cameraPosition - vAqP); float aqRim = pow(1.0 - abs(dot(normalize(vAqN), aqV)), 3.0);\n' +
      // the sheen is a gloss on the paint, so a near-black marking keeps most of its black (a lamp highlight added flat lifted a panda cory's black saddle from ~28 to ~86 of 255); pale paint gets all of it
      '  float aqSh = mix(0.1, 1.0, smoothstep(0.04, 0.4, dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722))));\n' +
      '  outgoingLight += (uLCol * (uBright * uNorm * aqSpec * 0.16) + vec3(0.03, 0.04, 0.045) * aqRim * min(dot(aqLt, vec3(0.333)), 1.5)) * aqSh;\n' +
      // fish stand out (render.pop): the outline darkens where the body turns edge-on, so it reads against sand or leaves
      '  outgoingLight *= 1.0 - 0.55 * uPop * smoothstep(0.55, 0.95, 1.0 - abs(dot(normalize(vAqN), aqV)));\n' +
      '  outgoingLight = min(outgoingLight, vec3(1.0));\n' +
      // tone mapping on (render/fx.ts): light above 1 is kept for the curve (AQ_TONE) instead of clipped here
      '} else if (aqM > 1.0 && (uFxTone < 0.5 || uRoomMat > 0.5)) outgoingLight /= aqM;\n' +
      // water colour (lane WT1): one filter colour for whatever sits behind water, however deep (no depth haze), only on
      // sightlines that cross the water at all; fish ease off it as they stand out (render.pop)
      'float aqWP = uWater.w > 0.0 || (uFxDepth > 0.5 && uCausK.z > 0.5) ? aqWaterPath() : 0.0, aqPk = 1.0 - 0.6 * uPop * max(uFish, uFishCard);\n' +
      // depth (plan VF6, fx depth): the farther the sightline runs through water, the less saturated and the nearer the
      // water's hue, up to DEPTH_MAX at the tank's depth; luminance kept (no haze, no brightness loss: Nathan rejected a fog)
      'if (aqWP > 0.0 && uFxDepth > 0.5 && uCausK.z > 0.5 && uFxAbs < 0.5) { float aqY = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));\n' +
      // and everything seen through the water a little richer first (Nathan 2026-11-12: keep the depth, boost saturation)
      `  outgoingLight = max(mix(vec3(aqY), outgoingLight, ${(1+DEPTH_SAT).toFixed(2)}), 0.0);\n` +
      `  outgoingLight = mix(outgoingLight, aqY * mix(vec3(1.0), uWTint.rgb / max(dot(uWTint.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.05), ${DEPTH_HUE.toFixed(2)}), ${DEPTH_MAX.toFixed(3)} * aqPk * smoothstep(${DEPTH_FROM.toFixed(2)}, 1.0, aqWP / max(uWater.z, 1.0))); }\n` +
      'if (uFxAbs > 0.5) { if (uWater.w > 0.0) outgoingLight = outgoingLight * exp(-aqWaterSigma() * (aqWP * aqPk)) + aqWaterVeil() * ((1.0 - exp(-aqWP / ' + WATER_SPAN.toFixed(1) + ')) / 0.632 * aqPk * min(dot(aqLt, vec3(0.2126, 0.7152, 0.0722)), 1.0)); }\n  else if (uWater.w > 0.0) { float aqF = smoothstep(0.0, 0.5, aqWP) * aqPk; outgoingLight = outgoingLight * mix(vec3(1.0), aqWaterFilter(), aqF) + aqWaterVeil() * (aqF * min(dot(aqLt, vec3(0.2126, 0.7152, 0.0722)), 1.0)); }\n' +
      // light map on the substrate (beam overlay on): false colour by level, a dark contour line at each doubling (valued by ui/lightContours), the
      // grain kept faintly so the relief still reads; replaces the lit colour and the water haze
      'if (uMapOn > 0.5 && uSub > 0.5) { float aqI = max(aqIrr(), 1e-6), aqT = log2(aqI / uMapDiv);\n' +
      // contours: every uMapStep (PAR or lux, light.mapStep / mapStepLux), else at each doubling
      '  float aqC = uMapStep > 0.0 ? aqI / uMapStep : aqT, aqW = fwidth(aqC);\n' +
      '  float aqG = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\n' +
      '  outgoingLight = aqRamp(aqT) * (0.75 + 0.45 * aqG) * (aqT < 0.0 ? 0.35 : 1.0);\n' +
      '  outgoingLight *= 1.0 - 0.7 * (1.0 - smoothstep(0.6 * aqW, 1.6 * aqW, abs(fract(aqC + 0.5) - 0.5))) * (uMapStep > 0.0 ? step(0.5, aqC) : step(0.0, aqT)); }\n' +
      '#include <opaque_fragment>')
    .replace('#include <map_fragment>', AQ_MAP)
    .replace('#include <colorspace_fragment>', AQ_TONE + '#include <colorspace_fragment>');
  // shine (plan RR4, fx sheen): only programs of glossy room materials carry this (progKey 'x'); one texture read, Fresnel lifted
  if (this.userData.gloss) {
    Object.assign(shader.uniforms, SHEEN_U, { uGloss: { value: this.userData.gloss } });
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSheenTex; uniform float uGloss, uFxSheen;\n' + SHEEN_GLSL)
      .replace('outgoingLight *= aqLt;', 'outgoingLight *= aqLt;\n  if (uFxSheen > 0.5) { vec3 aqSn = normalize(vAqN), aqSv = normalize(cameraPosition - vAqP); outgoingLight += aqSheen(aqSn, aqSv, vAqP / max(uTankMax, vec3(1.0))) * (uGloss * uRoomK * (0.35 + 0.65 * pow(1.0 - abs(dot(aqSn, aqSv)), 3.0))); }');
  }
  this.userData.post?.(shader); // the material's patch of the lit shader (custom substrate: its grains blended by a mask)
  // frosted film (build `bgMaterial`): with no scene lights, outgoingLight is only the light let through (transmission);
  // keep it aside, light the film's own white share like any surface, then add the transmitted light back unlit
  if (this.userData.frost) shader.fragmentShader = shader.fragmentShader
    .replace('vec3 aqLt = aqLight();', 'vec3 aqTr = outgoingLight; outgoingLight = diffuseColor.rgb * (1.0 - material.transmission);\nvec3 aqLt = aqLight();')
    .replace('#include <opaque_fragment>', 'outgoingLight += aqTr;\n#include <opaque_fragment>');
  // 3D fish body: the side projection smears where the surface turns away from the side (front of the head, back,
  // belly), so there the paint fades to a copy smeared lengthwise (fish3d `bledTexture`): colour fields and lengthwise
  // stripes stay, bars and spots dissolve instead of closing into hoops over the nape and throat (range: `uSide`);
  // and the same where the surface is seen edge-on (a thin body shows its far flank past the head, where both flanks'
  // bars would line up into a ring)
  if (this.userData.plain) {
    (shader.uniforms as Record<string, THREE.IUniform>).uPlain = { value: this.userData.plain };
    (shader.uniforms as Record<string, THREE.IUniform>).uSide = { value: this.userData.side ?? new THREE.Vector2(0.3, 0.75) };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSide; varying float vAqSide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAqSide = aSide;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPlain; uniform vec2 uSide; varying float vAqSide;')
      .replace('vec4 aqTex = texture2D(map, vMapUv);',
      'float aqG = abs(dot(normalize(vAqN), normalize(cameraPosition - vAqP)));\n' +
      'vec4 aqTex = mix(texture2D(uPlain, vMapUv), texture2D(map, vMapUv), smoothstep(uSide.x, uSide.y, vAqSide) * smoothstep(0.08, 0.3, aqG));');
  }
  // an organ seen through a see-through body (fish3d innerMeshes: gut sac, swim bladder): uSoft.x opaque face-on, fading to nothing at its
  // rim over |n.v| 0..uSoft.y, so it has no hard outline (Nathan 2026-11-25: "looks like a sticker")
  if (this.userData.soft) {
    (shader.uniforms as Record<string, THREE.IUniform>).uSoft = { value: this.userData.soft };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uSoft;')
      .replace('#include <opaque_fragment>', 'float aqSf = abs(dot(normalize(vAqN), normalize(cameraPosition - vAqP)));\n' +
      'diffuseColor.a *= uSoft.x * smoothstep(0.0, uSoft.y, aqSf) * smoothstep(0.0, uSoft.y, aqSf);\n#include <opaque_fragment>');
  }
  // see-through body by region (fish3d `clarityMap`, Plan.clear): the mask's solid share is opaque, the rest down to uClearK.x seen
  // face-on; edge-on (more flesh in the sightline) it turns solid again by uClearK.y, which is what makes clear flesh read as a body
  if (this.userData.clear) {
    (shader.uniforms as Record<string, THREE.IUniform>).uClear = { value: this.userData.clear };
    (shader.uniforms as Record<string, THREE.IUniform>).uClearK = { value: this.userData.clearK ?? new THREE.Vector2(0.12, 0.8) };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uClear; uniform vec2 uClearK;')
      .replace('#include <opaque_fragment>',
      'float aqCs = texture2D(uClear, vMapUv).g, aqCe = 1.0 - abs(dot(normalize(vAqN), normalize(cameraPosition - vAqP)));\n' +
      'diffuseColor.a *= mix(mix(uClearK.x, 1.0, aqCs), 1.0, uClearK.y * smoothstep(0.25, 0.95, aqCe));\n' +
      '#include <opaque_fragment>');
  }
}
// one cache key per material kind keeps one compiled program per kind
const progKey = function (this: THREE.Material) { return 'aq' + (this.userData.lips ? 'L' : '') + (this.userData.moLining ? 'M' : '') + (this.userData.card ? 'c' : '') + (this.userData.sub ? 's' : '') + (this.userData.room ? 'r' : '') + (this.userData.gloss ? 'x' : '') + (this.userData.fish ? 'f' : '') + (this.userData.plain ? 'p' : '') + (this.userData.clear ? 'C' : '') + (this.userData.soft ? 'S' : '') + (this.userData.frost ? 'F' : '') + (this.userData.solid ? 'h' : '') + (this.userData.post ? 'b' + (this.userData.ng ?? '') : '') + (this.userData.fishCard ? 'k' + (this.userData.noRing ? 'R' : '') : '') + (this.userData.plantClip ? 'g' : '') + (this.userData.pane ? 'w' : '') + (this.userData.swim ? 'm' : '') + (this.userData.fin ? 'n' : '') + (this.userData.fake ? 'z' + this.userData.fake : ''); };

/** Light every opaque surface inside the tank (substrate, background, fish, plant); glass, rim, lines and the fixture stay unlit. */
export function applyLighting(sc: THREE.Scene) {
  sc.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || o.userData.nolight) return;
    for (const m of ([] as THREE.Material[]).concat(mesh.material)) {
      if (!((m as THREE.MeshBasicMaterial).isMeshBasicMaterial || m.userData.frost) || (m.transparent && !m.userData.cached) || m.userData.aq) continue;
      if (o.userData.room) { m.userData.room = true; const g = o.userData.gloss ?? m.userData.gloss; if (g) m.userData.gloss = g; }
      if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals();
      m.userData.aq = true; m.userData.card = !!m.userData.cached && !m.userData.fish;
      m.onBeforeCompile = aqPatch; m.customProgramCacheKey = progKey; m.needsUpdate = true;
    }
  });
}

/** The lit face of a fixture at colour temperature `kelvin`. */
export const glowColor = (kelvin: number) => new THREE.Color(...kelvinRGB(kelvin)).multiplyScalar(0.7).addScalar(0.35);

export function addFixture(sc: THREE.Scene, T: Tank, l: LightSettings, ceiling?: number, waterTop?: number) {
  if (l.type === 'flat') return;
  const { L, H } = T, y = H + (l.height ?? LAMP_Y);
  const glow = new THREE.MeshBasicMaterial({ color: glowColor(l.kelvin) }); glow.userData.glow = true; // recoloured in place (viewer)
  const dark = new THREE.MeshBasicMaterial({ color: 0x2a2e33 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, yy: number, z: number) => {
    // `overhead`: hidden while the eye is above the fixture (viewer), where it would only cover the tank (audit #20)
    const m = new THREE.Mesh(geo, mat); m.position.set(x, yy, z); m.userData.nolight = true; m.userData.overhead = y; sc.add(m); return m;
  };
  // a catalogued light (2026-10-20): the real product's own shape, size and colours (light3d.ts)
  const pr = lightProduct(l.product);
  if (pr) { addProductLight(sc, T, l, pr, y, add, glow, { barLegs, clipOns }, waterTop ?? H - 20); return; }
  const puck = fixtureOf(l) === 'puck', E = emitters(T, l), tl = l.type === 'tube' ? tubeLayout(T, l) : null, tubeTop = tl ? y + tl.dia / 2 + 16 : 0;
  // a bar (tubes, LED bar): its half length, centre front to back and depth; tubes are as long as their tube (tubeOf)
  const bar = tl ? { hx: tubeOf(l, T).housing / 2, zc: tl.zc, dep: tl.depth } : l.type === 'led' ? { hx: L * 0.48, zc: barZ(T, l, ledBarDepth(T)), dep: ledBarDepth(T) } : null;
  // hung: from the ceiling on thin cables (two per bar, one per spot)
  const mount = mountOf(l);
  if (mount === 'hang' && ceiling != null) {
    const top = puck ? y + 22 : l.type === 'spot' ? y + 45 : tl ? tubeTop : y + 23, len = Math.max(0, ceiling - top), wire = new THREE.MeshBasicMaterial({ color: 0x9aa0a6 });
    const at: [number, number][] = l.type === 'spot' || !bar ? E.map(e => [e[0], e[2]]) : [[L / 2 - bar.hx * 0.7, bar.zc], [L / 2 + bar.hx * 0.7, bar.zc]];
    for (const [x, z] of at) add(new THREE.CylinderGeometry(0.8, 0.8, len, 6), wire, x, top + len / 2, z);
  }
  // on legs (Nathan 2026-10-15, after a clip-on LED bar): at each end a bent-wire bracket, two arms out of the bar's end,
  // down to the rim, a cross-wire resting on it and a lip hooked over the outside of the glass; spots hang under a rail
  // along each row. A bar's legs reach out from its ends to wherever the rim is at their depth (barLegs), so a bar
  // shorter than the tank, moved front to back or over a curved rim gets legs of different lengths.
  if (mount === 'legs' && puck) clipOns(T, E, y, add);
  else if (mount === 'legs' && bar) barLegs(T, bar, tl ? tubeTop - 8 : y + 7, tl ? Math.max(bar.dep / 2 - 10, 6) : bar.dep * 0.32, add);
  else if (mount === 'legs') {
    const wireM = new THREE.MeshBasicMaterial({ color: 0x1c1f23 }), foot = H + 3;
    const rod = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
      const m = add(new THREE.CylinderGeometry(2, 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0), 8), wireM, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      if (x0 !== x1) m.rotation.z = Math.PI / 2; else if (z0 !== z1) m.rotation.x = Math.PI / 2;
    };
    const armY = y + 49, w = 12, inBar = 6; // where the arms leave the rail (inside its end)
    for (const z of [...new Set(E.map(e => e[2]))]) {
      add(new THREE.BoxGeometry(L - 4, 8, 16), dark, L / 2, y + 49, z);
      for (const s of [1, -1]) {
        const at = (dx: number) => (s > 0 ? dx : L - dx), xp = at(4), xo = at(-6);
        for (const zz of [z - w / 2, z + w / 2]) {
          rod(at(inBar), armY, zz, xp, armY, zz); rod(xp, armY, zz, xp, foot, zz);
          rod(xp, foot, zz, xo, foot, zz); rod(xo, foot, zz, xo, foot - 16, zz);
        }
        rod(xp, foot, z - w / 2, xp, foot, z + w / 2);
      }
    }
  }
  // a puck: a flat round head, a dark bezel round the lens and a ball joint on top where the neck (or cable) meets it
  if (puck) for (const e of E) {
    add(new THREE.CylinderGeometry(33, 36, 15, 32), dark, e[0], y + 8, e[2]);
    add(new THREE.CylinderGeometry(36.5, 36.5, 3, 32), new THREE.MeshBasicMaterial({ color: 0x1a1d21 }), e[0], y + 1, e[2]);
    add(new THREE.CylinderGeometry(28, 28, 1.5, 32), glow, e[0], y - 0.5, e[2]);
    add(new THREE.SphereGeometry(7, 16, 10), new THREE.MeshBasicMaterial({ color: 0x3b4047 }), e[0], y + 18, e[2]);
  } else if (l.type === 'spot') for (const e of E) {
    add(new THREE.CylinderGeometry(32, 40, 45, 24), dark, e[0], y + 22, e[2]);
    add(new THREE.CylinderGeometry(30, 30, 2, 24), glow, e[0], y - 1, e[2]);
  }
  if (tl) {
    // a hood like a T5 / T8 fixture (Nathan 2026-10-15): a top plate, front and back skirts down to the lamps' middle,
    // end plates, and under it per tube a socket at each end, capped lamp ends and (T5 with own reflectors) a polished half-pipe reflector; otherwise a white-painted ceiling. LED tubes are half aluminium
    // (they light downward only); a power compact is two thin legs side by side. The housing's depth is the layout's,
    // so more tubes or a wider spacing make a deeper hood. The glow mesh is the lamp; a faint additive halo round it.
    const tech = techOf(l), r = tl.dia / 2, lamp = tubeOf(l, T).lamp, hl = bar!.hx * 2 - 12, dep = tl.depth, zc = tl.zc; // end plates outside hl
    const ceil = y + r + 9, low = y + 1, top = tubeTop; // the skirts end at the lamps' middle: their lower half shows
    const mat = (c: number, side = false) => new THREE.MeshBasicMaterial({ color: c, side: side ? THREE.DoubleSide : THREE.FrontSide });
    const skirt = mat(0x33383e), edge = mat(0x4a5058), endM = mat(0x1e2125), sock = mat(0x16181b);
    const capM = mat(tech === 'led-tube' ? 0xd6d8da : 0xc4c8cc), alu = mat(0xaab0b6);
    const halo = new THREE.MeshBasicMaterial({ color: glowColor(l.kelvin), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending });
    halo.userData.glow = true;
    const along = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, yy: number, z: number) => { const o = add(geo, m, x, yy, z); o.rotation.z = Math.PI / 2; return o; };
    add(new THREE.BoxGeometry(hl, top - ceil, dep), dark, L / 2, (top + ceil) / 2, zc);
    for (const sz of [1, -1]) {
      add(new THREE.BoxGeometry(hl, top - low, 3), skirt, L / 2, (top + low) / 2, zc + sz * (dep / 2 - 1.5));
      add(new THREE.BoxGeometry(hl + 2, 2.5, 5), edge, L / 2, top - 1, zc + sz * (dep / 2 - 2));       // the top edge's highlight
      add(new THREE.BoxGeometry(8, top - low + 2, dep + 4), endM, L / 2 + sz * (hl / 2 + 2), (top + low) / 2, zc);
    }
    add(new THREE.BoxGeometry(hl - 4, 1, dep - 6), mat(tech === 't5-refl' ? 0x8e949a : tech === 'led-tube' ? 0x3a3f45 : 0xb9bec3), L / 2, ceil - 0.5, zc);
    // the reflector: unlit, so its polish is baked in as vertex shades, the lamp's bright reflection straight above it
    // and a second band either side, darker toward the open edges
    const rr = Math.min(tl.wide / 2 + 9, tl.s / 2 - 1), refl = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const reflGeo = () => {
      const g = new THREE.CylinderGeometry(rr, rr, lamp + 20, 32, 1, true, 0, Math.PI), p = g.attributes.position, c: number[] = [];
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getX(i), p.getZ(i)), up = Math.sin(a), k = 0.42 + 0.5 * up ** 8 + 0.22 * Math.sin(2 * a) ** 6 + 0.12 * up;
        c.push(k * 0.97, k * 0.99, Math.min(1, k * 1.03));
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
    };
    for (const e of E) {
      if (tech === 't5-refl') along(reflGeo(), refl, L / 2, y, e[2]);
      const legs = tl.twin ? [e[2] - r - 1.5, e[2] + r + 1.5] : [e[2]];
      for (const z of legs) {
        if (tech === 'led-tube') {
          along(new THREE.CylinderGeometry(r, r, lamp, 20, 1, false, Math.PI, Math.PI), glow, L / 2, y, z);
          along(new THREE.CylinderGeometry(r, r, lamp, 20, 1, false, 0, Math.PI), alu, L / 2, y, z);
        } else along(new THREE.CylinderGeometry(r, r, lamp, 20), glow, L / 2, y, z);
        along(new THREE.CylinderGeometry(r * 1.9, r * 1.9, lamp - r, 20, 1, true), halo, L / 2, y, z);
      }
      for (const sx of [1, -1]) {
        const xe = L / 2 + sx * lamp / 2;
        if (!tl.twin || sx > 0) for (const z of legs) along(new THREE.CylinderGeometry(r + 0.6, r + 0.6, 14, 16), capM, xe + sx * 7, y, z);
        // the socket ("tombstone") holding the lamp's end, from the housing ceiling down past the lamp
        add(new THREE.BoxGeometry(12, ceil - y + r + 4, tl.wide + 10), sock, xe + sx * 20, (ceil + y - r - 4) / 2, e[2]);
      }
      if (tl.twin) along(new THREE.CylinderGeometry(r * 0.8, r * 0.8, tl.wide - 2, 12), glow, L / 2 - lamp / 2 - 1, y, e[2]).rotation.set(Math.PI / 2, 0, 0);
    }
  }
  if (l.type === 'led') {
    // a slim bar like a clip-on LED light: body, raised ribs along the top, end caps, a smoked lens underneath with two
    // rows of small LEDs at each emitter row (the emitters stay the lighting samples; the dots are only the look)
    const bl = bar!.hx * 2, bw = bar!.dep, zc = bar!.zc, rib = new THREE.MeshBasicMaterial({ color: 0x3b4047 });
    const cap = new THREE.MeshBasicMaterial({ color: 0x1e2125 }), lens = new THREE.MeshBasicMaterial({ color: 0x15171a });
    add(new THREE.BoxGeometry(bl - 16, 10, bw), dark, L / 2, y + 7, zc);
    for (const s of [1, -1]) add(new THREE.BoxGeometry(8, 12, bw + 2), cap, L / 2 + s * (bl / 2 - 4), y + 7, zc);
    for (const f of [-0.3, 0, 0.3]) add(new THREE.BoxGeometry(bl - 24, 2, bw * 0.14), rib, L / 2, y + 13, zc + f * bw);
    add(new THREE.BoxGeometry(bl - 24, 1, bw * 0.8), lens, L / 2, y + 1.5, zc);
    const n = Math.max(2, Math.round((bl - 40) / 22)), rows = [...new Set(E.map(e => e[2]))].flatMap(z => [z - 7, z + 7]);
    const dots = new THREE.InstancedMesh(new THREE.CylinderGeometry(3, 3, 1, 10), glow, n * rows.length), mx = new THREE.Matrix4();
    rows.forEach((z, r) => { for (let i = 0; i < n; i++) dots.setMatrixAt(r * n + i, mx.makeTranslation(L / 2 - (bl - 40) / 2 + (bl - 40) * (i + 0.5) / n, y + 0.7, z)); });
    dots.userData.nolight = true; dots.userData.overhead = y; sc.add(dots);
  }
}

/** The LED strips in a hood (Nathan 2026-10-20): how many stick-on strips and each one's length (mm). */
export function hoodStrips(L: number) {
  const n = L <= 450 ? 2 : clamp(Math.round(L / 300), 2, 4);
  return { n, len: Math.min(300, L * 0.85 / n - 30) };
}

/**
 * The lamps inside a hood (Nathan 2026-10-20: "show the lighting in the hood accurate to what type it is"), on the
 * hood's underside at `ceil` (its bottom face). LED: a few stick-on strips in a row joined by a wire, the last one's
 * cord running to the back (`l.hoodLed` 'bar': one full-length bar instead); tubes: the lamps half up in the hood
 * between their sockets; screw-in bulbs: a socket and the bulb; pucks: flush round LEDs. Only the look: the light
 * model's emitters are unchanged.
 */
export function addHoodLamps(sc: THREE.Scene, T: Tank, l: LightSettings, ceil: number) {
  if (l.type === 'flat') return;
  const { L } = T;
  const glow = new THREE.MeshBasicMaterial({ color: glowColor(l.kelvin) }); glow.userData.glow = true;
  const mat = (c: number) => new THREE.MeshBasicMaterial({ color: c });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.userData.nolight = true; sc.add(o); return o;
  };
  const along = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = add(geo, m, x, y, z); o.rotation.z = Math.PI / 2; return o; };
  const dots = (x0: number, x1: number, z: number, y: number, pitch: number, r: number) => {
    const n = Math.max(1, Math.round((x1 - x0) / pitch)), im = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 0.6, 8), glow, n), mx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) im.setMatrixAt(i, mx.makeTranslation(x0 + (x1 - x0) * (i + 0.5) / n, y, z));
    im.userData.nolight = true; sc.add(im);
  };
  const wire = (pts: THREE.Vector3[]) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 1.3, 6), mat(0x111214), 0, 0, 0);
  if (l.type === 'led') {
    const zc = barZ(T, l, ledBarDepth(T));
    if (l.hoodLed === 'bar') {
      // one slim aluminium bar the hood's length, two rows of LEDs behind a clear strip
      const bl = L * 0.9, bw = 22;
      add(new THREE.BoxGeometry(bl, 7, bw), mat(0x8d9399), L / 2, ceil - 3.5, zc);
      for (const s of [1, -1]) add(new THREE.BoxGeometry(6, 8, bw + 1), mat(0x24272b), L / 2 + s * (bl / 2 + 3), ceil - 4, zc);
      add(new THREE.BoxGeometry(bl - 6, 0.6, bw - 6), mat(0x2b2f34), L / 2, ceil - 7.2, zc);
      for (const dz of [-4.5, 4.5]) dots(L / 2 - bl / 2 + 8, L / 2 + bl / 2 - 8, zc + dz, ceil - 7.6, 16, 1.8);
      wire([new THREE.Vector3(L / 2 + bl / 2 + 6, ceil - 4, zc), new THREE.Vector3(L / 2 + bl / 2 + 16, ceil - 3, zc - 12), new THREE.Vector3(L / 2 + bl / 2 + 18, ceil - 2, -T.D + 6)]);
      return;
    }
    // stick-on strips: a white plastic body, end caps, a row of small SMD LEDs; a black wire from each to the next,
    // sagging a little between its adhesive points, and the last one's cord out to the back
    const { n, len } = hoodStrips(L), step = L * 0.9 / n, bw = 12, end = mat(0xb9bdc1);
    const xs = Array.from({ length: n }, (_, i) => L * 0.05 + step * (i + 0.5));
    for (const x of xs) {
      add(new THREE.BoxGeometry(len, 4, bw), mat(0xe4e6e8), x, ceil - 2, zc);
      for (const s of [1, -1]) add(new THREE.BoxGeometry(5, 5, bw + 1), end, x + s * (len / 2 + 2.5), ceil - 2.5, zc);
      add(new THREE.BoxGeometry(len - 2, 0.6, bw - 4), mat(0x3a3e44), x, ceil - 4.2, zc);     // the LEDs' circuit board, seen through the clear face
      dots(x - len / 2 + 4, x + len / 2 - 4, zc, ceil - 4.7, 10, 1.6);
    }
    for (let i = 0; i + 1 < n; i++) {
      const a = xs[i] + len / 2 + 5, b = xs[i + 1] - len / 2 - 5, m = (a + b) / 2;
      wire([new THREE.Vector3(a, ceil - 3, zc + 2), new THREE.Vector3(m, ceil - 9, zc + 4), new THREE.Vector3(b, ceil - 3, zc + 2)]);
    }
    const xe = xs[n - 1] + len / 2 + 5;
    wire([new THREE.Vector3(xe, ceil - 3, zc + 2), new THREE.Vector3(xe + 12, ceil - 6, zc - 15), new THREE.Vector3(Math.min(xe + 20, L - 8), ceil - 2, -T.D + 6)]);
    return;
  }
  if (l.type === 'tube') {
    // the lamps half up in the hood, held at each end in a socket; no housing of their own (the hood is it)
    const tl = tubeLayout(T, l), tech = techOf(l), r = tl.dia / 2, lamp = tubeOf(l, T).lamp, y = ceil - r * 0.4;
    const halo = new THREE.MeshBasicMaterial({ color: glowColor(l.kelvin), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending });
    halo.userData.glow = true;
    for (const zt of tl.zs) {
      const legs = tl.twin ? [zt - r - 1.5, zt + r + 1.5] : [zt];
      for (const z of legs) {
        if (tech === 'led-tube') {
          along(new THREE.CylinderGeometry(r, r, lamp, 20, 1, false, Math.PI, Math.PI), glow, L / 2, y, z);
          along(new THREE.CylinderGeometry(r, r, lamp, 20, 1, false, 0, Math.PI), mat(0xaab0b6), L / 2, y, z);
        } else along(new THREE.CylinderGeometry(r, r, lamp, 20), glow, L / 2, y, z);
        along(new THREE.CylinderGeometry(r * 1.9, r * 1.9, lamp - r, 20, 1, true), halo, L / 2, y, z);
      }
      for (const sx of [1, -1]) {
        const xe = L / 2 + sx * lamp / 2;
        if (!tl.twin || sx > 0) for (const z of legs) along(new THREE.CylinderGeometry(r + 0.6, r + 0.6, 14, 16), mat(0xc4c8cc), xe + sx * 7, y, z);
        const h = ceil - (y - r - 4);
        add(new THREE.BoxGeometry(12, h, tl.wide + 10), mat(0x16181b), xe + sx * 20, ceil - h / 2, zt);
      }
      if (tl.twin) along(new THREE.CylinderGeometry(r * 0.8, r * 0.8, tl.wide - 2, 12), glow, L / 2 - lamp / 2 - 1, y, zt).rotation.set(Math.PI / 2, 0, 0);
    }
    return;
  }
  // spots: a screw-in bulb lies along the hood in its socket (as hood sockets hold them, clear of the water); LED
  // pucks sit flush, a dark ring round the lens
  const bulb = fixtureOf(l) === 'bulb';
  for (const e of emitters(T, l)) {
    if (bulb) {
      const y = ceil - 13;
      add(new THREE.BoxGeometry(22, 13, 24), mat(0x1c1e21), e[0] - 22, ceil - 6.5, e[2]);          // the socket's bracket
      along(new THREE.CylinderGeometry(10, 11, 16, 16), mat(0x1c1e21), e[0] - 18, y, e[2]);
      along(new THREE.CylinderGeometry(8, 8, 9, 16), mat(0xb7bbbf), e[0] - 6, y, e[2]);         // the screw base
      add(new THREE.SphereGeometry(13, 20, 14), glow, e[0] + 9, y, e[2]);
    } else {
      add(new THREE.CylinderGeometry(26, 28, 6, 28), mat(0x1a1d21), e[0], ceil - 3, e[2]);
      add(new THREE.CylinderGeometry(20, 20, 1, 28), glow, e[0], ceil - 6.2, e[2]);
    }
  }
}

/**
 * A bar's legs (Nathan 2026-10-15): at each end, a front and a back arm out of the end plate, out to the rim at that
 * leg's depth (wherever the glass is there: a shorter bar, a bar moved front to back or a curved rim give legs of
 * different lengths), down to the rim, a cross-wire resting on it and a lip hooked over the outside of the glass,
 * square to it. `w` = the two legs' spread front to back.
 */
function barLegs(T: Tank, b: { hx: number; zc: number }, armY: number, w: number, add: (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => THREE.Mesh) {
  const { L, H } = T, foot = H + 3, wireM = new THREE.MeshBasicMaterial({ color: 0x1c1f23 }), up = new THREE.Vector3(0, 1, 0);
  const rod = (a: THREE.Vector3, c: THREE.Vector3) => {
    const v = c.clone().sub(a), n = v.length();
    if (n < 0.5) return;
    add(new THREE.CylinderGeometry(2, 2, n, 8), wireM, (a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2).quaternion.setFromUnitVectors(up, v.divideScalar(n));
  };
  for (const sx of [1, -1]) {
    const feet: THREE.Vector3[] = [];
    for (const dz of [-w / 2, w / 2]) {
      const z = b.zc + dz;
      // the rim's depth: the leg's own, or the nearest the glass reaches at the middle (a bar past a round tank's front)
      let d = -z;
      if (insideBy(T, L / 2, d) < 0) d = clampIn(T, L / 2, d, 1).depth;
      let lo = L / 2, hi = L / 2 + sx * (L / 2 + 60);
      for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (insideBy(T, m, d) >= 0) lo = m; else hi = m; }
      // outward square to the glass there (the footprint's slope)
      const e = 0.5, gx = insideBy(T, lo + e, d) - insideBy(T, lo - e, d), gd = insideBy(T, lo, d + e) - insideBy(T, lo, d - e), gl = Math.hypot(gx, gd) || 1;
      const nx = -gx / gl, nz = gd / gl, rx = lo, rz = -d;
      const p = new THREE.Vector3(rx - 4 * nx, foot, rz - 4 * nz), o = new THREE.Vector3(rx + 6 * nx, foot, rz + 6 * nz);
      const arm = new THREE.Vector3(L / 2 + sx * (b.hx - 4), armY, z), top = new THREE.Vector3(p.x, armY, p.z);
      rod(arm, top); rod(top, p); rod(p, o); rod(o, new THREE.Vector3(o.x, foot - 16, o.z));
      feet.push(p);
    }
    rod(feet[0], feet[1]);
  }
}

/**
 * Clip-on pucks (Nathan 2026-10-15: "craning clip on types rather than the linear bracket that spans the tank"): each
 * puck on its own gooseneck from a clamp on the rim, on the nearest back or side glass (never the front, which it would
 * block): a C-clamp over the glass with a thumb screw outside, and a segmented neck that rises from it, arches over and
 * comes down onto the puck's ball joint.
 */
function clipOns(T: Tank, E: Emitter[], y: number, add: (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => THREE.Mesh) {
  const { D, H } = T, edges = footprint(T).edges.filter(e => (e.a[1] + e.b[1]) / 2 > D * 0.3), rimTop = H + 4;
  const clampM = new THREE.MeshBasicMaterial({ color: 0x24282d }), screwM = new THREE.MeshBasicMaterial({ color: 0x8c9196 });
  const neckM = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const em of E) {
    const x = em[0], d = -em[2];
    // the nearest point on a back or side pane, and that pane's outward normal
    let best = { q: [x, D] as [number, number], n: [0, 1] as [number, number], dist: Infinity };
    for (const e of edges) {
      const dx = e.b[0] - e.a[0], dd = e.b[1] - e.a[1], t = clamp(((x - e.a[0]) * dx + (d - e.a[1]) * dd) / (e.len * e.len), 0.04, 0.96);
      const q: [number, number] = [e.a[0] + dx * t, e.a[1] + dd * t], dist = Math.hypot(q[0] - x, q[1] - d);
      if (dist < best.dist) best = { q, n: e.n, dist };
    }
    const [nx, nd] = best.n, cx = best.q[0] + nx * 5, cz = -(best.q[1] + nd * 5), rot = Math.atan2(nx, -nd);
    // the clamp, built along the outward normal (local +z out of the tank)
    const part = (g: THREE.BufferGeometry, m: THREE.Material, lx: number, ly: number, lz: number) => {
      const c = Math.cos(rot), sn = Math.sin(rot), o = add(g, m, cx + lx * c + lz * sn, ly, cz - lx * sn + lz * c); o.rotation.y = rot; return o;
    };
    part(new THREE.BoxGeometry(26, 7, 30), clampM, 0, rimTop + 3.5, 0);
    part(new THREE.BoxGeometry(26, 28, 4), clampM, 0, rimTop - 14, -11);
    part(new THREE.BoxGeometry(26, 44, 6), clampM, 0, rimTop - 22, 12);
    part(new THREE.CylinderGeometry(4, 4, 14, 12), screwM, 0, rimTop - 34, 20).rotateX(Math.PI / 2);
    part(new THREE.CylinderGeometry(5, 9, 12, 12), clampM, 0, rimTop + 13, 0);
    part(new THREE.CylinderGeometry(9, 9, 2, 12), clampM, 0, rimTop + 7.5, 0);
    // the gooseneck: up from the clamp, over in an arch, down onto the puck (a gooseneck's rings as vertex shades)
    const c0 = new THREE.Vector3(cx, rimTop + 18, cz), c3 = new THREE.Vector3(x, y + 22, em[2]);
    const up = Math.max(c0.y, c3.y) + 35 + 0.2 * best.dist;
    const curve = new THREE.CubicBezierCurve3(c0, new THREE.Vector3(cx, up, cz), new THREE.Vector3(x, up, em[2]), c3);
    const len = curve.getLength(), seg = Math.max(24, Math.round(len / 4)), rad = 8;
    const g = new THREE.TubeGeometry(curve, seg, 3.6, rad, false), col: number[] = [];
    for (let i = 0; i <= seg; i++) { const k = Math.floor(i * len / seg / 5) % 2 ? 0.2 : 0.13; for (let j = 0; j <= rad; j++) col.push(k, k * 1.05, k * 1.12); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    add(g, neckM, 0, 0, 0);
  }
}

/**
 * Beam overlay (Nathan 2026-10-13): where each fixture's light falls to half strength, drawn as a faint solid from the
 * fixture down to the tank floor. A spot's is a cone at its printed beam angle; a tube's (a line source) is a wedge
 * along it with rounded ends; an LED bar's many emitters are drawn as one such wedge per row (the outline of a row of
 * identical cones). The half-strength angle is the middle of the shader's cone ramp, so the overlay matches the light.
 * Fainter or stronger with the Brightness slider. Cut off at the glass like hardscape; the substrate hides the part below it, leaving the footprint on the ground.
 */
/** The overlay's beams: half-strength half-angle, fixture height and one [x centre, z, half-length] per beam (an LED bar: one per row). */
function beamSegs(T: Tank, l: LightSettings, lid: string) {
  const half = Math.acos(0.5 ** (1 / beamExp(l))), top = T.H + lampHeight(l, lid);
  const segs: [number, number, number][] = [];
  const E = emitters(T, l, lampHeight(l, lid));
  if (l.type === 'led') {
    const rows = new Map<number, number[]>();
    for (const e of E) rows.set(e[2], [...(rows.get(e[2]) ?? []), e[0]]);
    for (const [z, xs] of rows) { const a = Math.min(...xs), b = Math.max(...xs); segs.push([(a + b) / 2, z, (b - a) / 2]); }
  } else for (const e of E) segs.push([e[0], e[2], e[3]]);
  return { half, top, segs };
}

export function addBeams(sc: THREE.Scene, T: Tank, l: LightSettings, lid: string) {
  if (l.type === 'flat') return;
  const { half, top, segs } = beamSegs(T, l, lid);
  const bowl = shapeOf(T) === 'bowl', planes: THREE.Plane[] = [];
  if (!bowl) for (const e of footprint(T).edges) planes.push(new THREE.Plane(new THREE.Vector3(-e.n[0], 0, e.n[1]), e.a[0] * e.n[0] + e.a[1] * e.n[1]));
  // a working view, not a look (Nathan 2026-10-13): bold, and the union of the beams drawn once (stencil), so where
  // beams cross on screen it does not darken; how much light reaches the substrate shows on it (the light map, aqIrr)
  const look = {
    color: 0xffe066, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  } as const;
  // above the rim the beam is drawn whole (light that misses the tank shows); inside, it stops at the glass
  // (inside, faint: the light map on the substrate carries the reading there)
  const open = new THREE.MeshBasicMaterial(look), mat = new THREE.MeshBasicMaterial({ ...look, opacity: 0.1, clippingPlanes: planes });
  if (bowl) { // a bowl: inside the sphere
    const b = bowlDims(T), v = (x: number) => x.toFixed(1);
    mat.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 vBeamW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vBeamW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 vBeamW;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
  if (distance(vBeamW, vec3(${v(T.L / 2)}, ${v(b.c)}, ${v(-T.D / 2)})) > ${v(b.R)}) discard;`);
    };
    mat.customProgramCacheKey = () => `beam-bowl-${v(T.L)}-${v(b.c)}`;
  }
  // a stadium (half-length h, radius r) round the line under the emitter: one ring at the fixture (r = 0), one at the floor
  const K = 24, ring = (cx: number, z: number, h: number, r: number, y: number) => {
    const p: number[] = [];
    for (const s of [1, -1]) for (let i = 0; i <= K; i++) {
      const a = (s > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.PI * i / K; // +h end: -90..90°, -h end: 90..270°
      p.push(cx + s * h + r * Math.cos(a), y, z + r * Math.sin(a));
    }
    return p;
  };
  const tan = Math.tan(half), n = 2 * (K + 1);
  for (const [cx, z, h] of segs) for (const [y0, y1, m] of [[top, T.H, open], [T.H, 0, mat]] as const) {
    const pos = [...ring(cx, z, h, (top - y0) * tan, y0), ...ring(cx, z, h, (top - y1) * tan, y1)], idx: number[] = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + i, j, n + j, n + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const o = new THREE.Mesh(g, m); o.userData.nolight = true; o.renderOrder = 5; sc.add(o);
    if (m === open) o.userData.overhead = top; // above the rim: hidden from above the fixture, where it floods the view (audit #20)
  }
}

/**
 * Dev check (lane K: the shader must agree with scene/lightout.ts within 2%): the Light map's aqIrr at world points
 * `pts` with normals `ns`, read back from the GPU with the current LU uniforms (set by the last rendered viewport).
 */
export function irrReadback(r: THREE.WebGLRenderer, pts: number[][], ns: number[][]): number[] {
  const n = pts.length, rt = new THREE.WebGLRenderTarget(n, 1, { type: THREE.FloatType });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((_, i) => [-1 + (2 * i + 1) / n, 0, 0]), 3));
  g.setAttribute('aP', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(ns.flat(), 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...LU, uCard: { value: 0 }, uSub: { value: 1 }, uFish: { value: 0 }, uRoomMat: { value: 0 }, uFishCard: { value: 0 } },
    vertexShader: AQ_VERT + '\nattribute vec3 aP; attribute vec3 aN;\nvoid main() { vAqP = aP; vAqN = aN; gl_PointSize = 1.0; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: AQ_FRAG + '\nvoid main() { gl_FragColor = vec4(aqIrr(), 0.0, 0.0, 1.0); }',
  });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera();
  sc.add(new THREE.Points(g, m));
  const prev = r.getRenderTarget(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam);
  const px = new Float32Array(n * 4); r.readRenderTargetPixels(rt, 0, 0, n, 1, px); r.setRenderTarget(prev);
  rt.dispose(); g.dispose(); m.dispose();
  return Array.from({ length: n }, (_, i) => px[i * 4]);
}

/**
 * Light map slice (Nathan 2026-10-15: see the light at every point in the tank): a see-through layer across the tank at
 * `light.mapSlice` mm above the floor, coloured and contoured like the map on the substrate (the same aqIrr, on a
 * surface facing up), so stepping it up the water shows how the light builds toward the lamps. Kept out of the build:
 * placed in each viewport's scene before it renders, hidden unless the map shows real units and a height is set.
 */
let sliceMat: THREE.ShaderMaterial | null = null;
function sliceMaterial() {
  return sliceMat ??= new THREE.ShaderMaterial({
    uniforms: { ...LU, uCard: { value: 0 }, uSub: { value: 1 }, uFish: { value: 0 }, uRoomMat: { value: 0 }, uFishCard: { value: 0 } },
    vertexShader: AQ_VERT + '\nvoid main() { vec4 w = modelMatrix * vec4(position, 1.0); vAqP = w.xyz; vAqN = vec3(0.0, 1.0, 0.0); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: AQ_FRAG + '\nvoid main() {\n' +
      '  float aqI = max(aqIrr(), 1e-6), aqT = log2(aqI / uMapDiv), aqC = uMapStep > 0.0 ? aqI / uMapStep : aqT, aqW = fwidth(aqC);\n' +
      '  vec3 c = aqRamp(aqT) * (aqT < 0.0 ? 0.35 : 1.0);\n' +
      '  float line = (1.0 - smoothstep(0.6 * aqW, 1.6 * aqW, abs(fract(aqC + 0.5) - 0.5))) * (uMapStep > 0.0 ? step(0.5, aqC) : step(0.0, aqT));\n' +
      '  gl_FragColor = vec4(c * (1.0 - 0.7 * line), 0.78 + 0.2 * line);\n' +
      '  #include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
}
export function placeSlice(sc: THREE.Scene, T: Tank, S: LightScene & { render: { beams: boolean }; substrate: { show: boolean } }, on: boolean) {
  let m = sc.getObjectByName('lightSlice') as THREE.Mesh | undefined;
  const y = S.light.mapSlice ?? 0;
  if (!on || !S.render.beams || !(y > 0)) { if (m) m.visible = false; return; }
  const key = `${shapeOf(T)}|${T.L}|${T.D}|${T.sides}|${T.sideLens}|${T.bowMin}|${T.bowlFloor}|${T.pieDeg}|${T.frontBulge}`;
  if (!m || m.userData.key !== key) {
    if (m) { m.geometry.dispose(); sc.remove(m); }
    const g = new THREE.ShapeGeometry(new THREE.Shape(footprint(T).ring.map(([x, d]) => new THREE.Vector2(x, d)))).rotateX(-Math.PI / 2);
    m = new THREE.Mesh(g, sliceMaterial()); m.name = 'lightSlice'; m.userData = { key, nolight: true }; m.renderOrder = 10; m.frustumCulled = false;
    sc.add(m);
  }
  // a bowl narrows with height: the outline scaled to the bowl's radius there, about its centre
  const k = shapeOf(T) === 'bowl' ? bowlRadius(T, y) / (T.L / 2) : 1;
  m.scale.set(k, 1, k); m.position.set(T.L / 2 * (1 - k), y, -T.D / 2 * (1 - k));
  m.visible = true;
}
