// ER2 experiment E1 (research/programs/env-realism-2/E1-design.md): two ways to light the opaque ROOM surfaces (stand, table, wall, floor,
// skirting, hood, gear outside the water) per pixel, each behind its own fx key and OFF by default:
//   B  fx roomshader: a small dedicated shader program family ('rsB', patched onto the same MeshBasicMaterial). No caustics, no fish /
//      plant / light-map code. Shading = albedo * (roomLevel * (hemisphere(N) * AO + key * visibility * max(N.L, 0)) + tank spill), then
//      the same water filter every other surface gets (a wall seen through the tank must still be tinted).
//   C  fx roomstd: the room mesh gets a stock MeshStandardMaterial (roughness by kind, one shared curated environment as envMap),
//      lit by the SAME key / hemisphere / spill numbers injected into three's own light model (no scene lights, so the frosted
//      film's physical material, which renders with zero scene lights, is untouched), then the same water filter.
// Neither touches fish, plants, glass, water or the substrate: they apply only to meshes tagged userData.room whose material is an opaque,
// uncached MeshBasicMaterial (the person card and the contact-shadow mesh are not: they keep the old path). The default path is unchanged.
// AO and visibility are constants (plus a small analytic foot term) so experiment E2 can feed cached maps into the same inputs.
// GLSL strings are built lazily (inside functions) because lighting.ts and this file import each other.
import * as THREE from 'three';
import { FXU } from './fx';
import { FORM, ROOM_KEY } from './roomLight';
import { SHEEN_GLSL, SHEEN_U } from './sheen';
import { WATER_FILTER_GLSL, WATER_SPAN } from './waterTint';
import { BOW_GLSL, DEPTH_FROM, DEPTH_HUE, DEPTH_MAX, DEPTH_SAT, LU } from './lighting';

import { buildArm, type RoomArm } from './roomArmChoice';
export type { RoomArm };
/** Which arm the room is drawn with: the build-scoped choice (roomArmChoice.ts), never the live flags. */
export const roomArm = (): RoomArm => buildArm();

/** Arm numbers. foot: analytic contact (darkening of upright faces within footMm of the floor); ao / vis: constants E2 replaces with cached maps. */
export const ROOM_SHADER = { key: FORM.key, sky: FORM.ambUp, side: FORM.ambSide, ground: FORM.ambDown, bounce: FORM.bounce, ao: 1, vis: 1, foot: 0.25, footMm: FORM.aoFootMm };
/** Arm C: how the ambient is split between the hemisphere term and the environment, the env's strength, roughness by kind. */
export const ROOM_STD = { hemiShare: 0.5, env: 0.5, rough: { wall: 0.9, floor: 0.45, stand: 0.55 }, glossRough: 0.3 };

/** Uniforms of both arms (values set once from the constants above; uRsFoot.x = the floor's world y, set when the scene is lit). */
export const RSU = {
  uRsKeyDir: { value: ROOM_KEY.clone() },
  uRsHemi: { value: new THREE.Vector4(ROOM_SHADER.sky, ROOM_SHADER.side, ROOM_SHADER.ground, ROOM_SHADER.bounce) },
  uRsK: { value: new THREE.Vector4(ROOM_SHADER.key, ROOM_SHADER.ao, ROOM_SHADER.vis, ROOM_SHADER.foot) },
  uRsFoot: { value: new THREE.Vector2(0, ROOM_SHADER.footMm) },
  uRsStd: { value: ROOM_STD.hemiShare },
};

const LUMA = 'vec3(0.2126, 0.7152, 0.0722)';
function commonGlsl() {
  return `
varying vec3 vAqP; varying vec3 vAqN;
uniform float uRoomK, uSpillR, uTankRound, uFxDepth, uFxAbs, uRsStd; uniform vec3 uSpill, uTankMin, uTankMax, uRsKeyDir; uniform vec4 uWater, uWTint, uCausK, uRsHemi, uRsK; uniform vec2 uRsFoot;
${BOW_GLSL}
${WATER_FILTER_GLSL}
float aqWaterPath() {
  vec3 o = cameraPosition, dv = vAqP - o;
  dv = mix(dv, vec3(1e-3), step(abs(dv), vec3(1e-3)));
  vec3 t0 = (vec3(0.0, 0.0, -uWater.z) - o) / dv, t1 = (vec3(uWater.x, uWater.y, 0.0) - o) / dv;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  float a = max(max(tn.x, tn.y), max(tn.z, 0.0)), b = min(min(tf.x, tf.y), min(tf.z, 1.0));
  aqBow(o, dv, a, b);
  return max(b - a, 0.0) * length(vAqP - o);
}
// hemisphere fill: the ER1 numbers (sky above, side, ground below) with the warm floor bounce on undersides and the foot
vec3 aqRsHemi(vec3 n) {
  float up = max(n.y, 0.0), dn = max(-n.y, 0.0), side = 1.0 - abs(n.y);
  float a = uRsHemi.y + (uRsHemi.x - uRsHemi.y) * up + (uRsHemi.z - uRsHemi.y) * dn;
  float warm = clamp(dn + side * (1.0 - smoothstep(0.0, 300.0, vAqP.y - uRsFoot.x)) * 0.6, 0.0, 1.0) * uRsHemi.w;
  return vec3(a) * vec3(1.0 + 0.55 * warm, 1.0 - 0.05 * warm, 1.0 - 0.6 * warm);
}
// occlusion input: a constant (uRsK.y) times the analytic foot contact on upright faces; E2 replaces this with a cached map
float aqRsAO(vec3 n) { return uRsK.y * (1.0 - uRsK.w * (1.0 - abs(n.y)) * (1.0 - smoothstep(0.0, uRsFoot.y, vAqP.y - uRsFoot.x))); }
// key (window) light: max(N.L, 0) times the visibility input (a constant, E2: a cached projection)
float aqRsKey(vec3 n) { return uRsK.x * uRsK.z * max(dot(n, uRsKeyDir), 0.0); }
// the light leaving the tank (the same as aqLight's room branch)
vec3 aqRsSpill(vec3 n) {
  vec3 q = clamp(vAqP, uTankMin, uTankMax);
  if (uTankRound > 0.5) { vec2 c = 0.5 * (uTankMin.xz + uTankMax.xz), rr = 0.5 * (uTankMax.xz - uTankMin.xz), o = vAqP.xz - c; float k = length(o / rr); q.xz = c + o / max(k, 1.0); }
  vec3 tl = q - vAqP; float d = length(tl);
  vec3 ld = d > 1.0 ? tl / d : vec3(0.0, 1.0, 0.0); float r = d / uSpillR;
  return uSpill * ((0.3 + 0.7 * max(dot(n, ld), 0.0)) / (1.0 + r * r));
}
// total light on the surface (what multiplies the albedo in arm B; in arm C only the veil's weight)
vec3 aqRsLt(vec3 n) { return vec3(uRoomK) * (aqRsHemi(n) * aqRsAO(n) + vec3(aqRsKey(n))) + aqRsSpill(n); }
// the water in front of the surface (copied from aqPatch's tail: depth shift, then the flat filter + veil; fx absorb too)
vec3 aqRsWater(vec3 oc, vec3 lt) {
  float wp = uWater.w > 0.0 || (uFxDepth > 0.5 && uCausK.z > 0.5) ? aqWaterPath() : 0.0;
  if (wp > 0.0 && uFxDepth > 0.5 && uCausK.z > 0.5 && uFxAbs < 0.5) { float y = dot(oc, ${LUMA});
    oc = max(mix(vec3(y), oc, ${(1 + DEPTH_SAT).toFixed(2)}), 0.0);
    oc = mix(oc, y * mix(vec3(1.0), uWTint.rgb / max(dot(uWTint.rgb, ${LUMA}), 0.05), ${DEPTH_HUE.toFixed(2)}), ${DEPTH_MAX.toFixed(3)} * smoothstep(${DEPTH_FROM.toFixed(2)}, 1.0, wp / max(uWater.z, 1.0))); }
  if (uFxAbs > 0.5) { if (uWater.w > 0.0) oc = oc * exp(-aqWaterSigma() * wp) + aqWaterVeil() * ((1.0 - exp(-wp / ${WATER_SPAN.toFixed(1)})) / 0.632 * min(dot(lt, ${LUMA}), 1.0)); }
  else if (uWater.w > 0.0) { float f = smoothstep(0.0, 0.5, wp); oc = oc * mix(vec3(1.0), aqWaterFilter(), f) + aqWaterVeil() * (f * min(dot(lt, ${LUMA}), 1.0)); }
  return oc;
}`;
}

const VERT_NORMALS = (v: string) => v.replace('#include <common>', '#include <common>\nvarying vec3 vAqP; varying vec3 vAqN;')
  .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAqP = (modelMatrix * vec4(transformed, 1.0)).xyz; vAqN = normalize(mat3(modelMatrix) * normal);');

/** onBeforeCompile of arm B (a MeshBasicMaterial). Returns false if an anchor was missing (tests use it). */
export function roomPatchMin(this: THREE.Material, shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) {
  Object.assign(shader.uniforms, LU, FXU, RSU);
  shader.vertexShader = VERT_NORMALS(shader.vertexShader);
  const gloss = !!this.userData.gloss;
  if (gloss) Object.assign(shader.uniforms, SHEEN_U, { uGloss: { value: this.userData.gloss } });
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + commonGlsl() + (gloss ? '\nuniform sampler2D uSheenTex; uniform float uGloss, uFxSheen;\n' + SHEEN_GLSL : ''))
    .replace('#include <opaque_fragment>', 'vec3 aqRn = normalize(vAqN); vec3 aqLt = aqRsLt(aqRn);\noutgoingLight *= aqLt;\n' +
      (gloss ? 'if (uFxSheen > 0.5) { vec3 aqSv = normalize(cameraPosition - vAqP); outgoingLight += aqSheen(aqRn, aqSv, vAqP / max(uTankMax, vec3(1.0))) * (uGloss * uRoomK * (0.35 + 0.65 * pow(1.0 - abs(dot(aqRn, aqSv)), 3.0))); }\n' : '') +
      'float aqRm = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b); if (aqRm > 1.0) outgoingLight /= aqRm;\n' + // the room keeps out of the tone curve: hue-keeping normalise, as aqPatch does for uRoomMat
      'outgoingLight = aqRsWater(outgoingLight, aqLt);\n#include <opaque_fragment>');
}
export function roomPatchStd(this: THREE.Material, shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) {
  Object.assign(shader.uniforms, LU, FXU, RSU);
  shader.vertexShader = VERT_NORMALS(shader.vertexShader);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + commonGlsl())
    // three's own light model, fed the room's key (a directional IncidentLight in view space) and hemisphere + spill (irradiance); PI because
    // three divides the diffuse BRDF by PI, so an irradiance of PI x (the light level) gives albedo x level, as arm B
    .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' +
      'vec3 aqRn = normalize(vAqN);\n' +
      '#if defined( RE_IndirectDiffuse )\nirradiance += (vec3(uRoomK * uRsStd) * aqRsHemi(aqRn) * aqRsAO(aqRn) + aqRsSpill(aqRn)) * PI;\n#endif\n' +
      '{ IncidentLight aqKey; aqKey.direction = normalize((viewMatrix * vec4(uRsKeyDir, 0.0)).xyz); aqKey.color = vec3(uRoomK * uRsK.x * uRsK.z) * PI; aqKey.visible = true;\n' +
      '  RE_Direct( aqKey, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }\n')
    .replace('#include <opaque_fragment>', 'float aqRm = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b); if (aqRm > 1.0) outgoingLight /= aqRm;\n' +
      'outgoingLight = aqRsWater(outgoingLight, aqRsLt(aqRn));\n#include <opaque_fragment>');
}
export const roomKeyMin = function (this: THREE.Material) { return 'rsB' + (this.userData.gloss ? 'x' : ''); };
export const roomKeyStd = function (this: THREE.Material) { return 'rsS'; };

// ---- arm C: environment and material -------------------------------------------------------------------------------------------
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Radiance of the curated room environment toward unit direction (x, y, z): the hemisphere fill's sky / side / ground (warm below) plus a soft window lobe toward the key. */
export function roomEnvRadiance(x: number, y: number, z: number): [number, number, number] {
  const S = ROOM_SHADER, up = Math.max(y, 0), dn = Math.max(-y, 0), a = S.side + (S.sky - S.side) * up + (S.ground - S.side) * dn, warm = dn * S.bounce * 6;
  const win = 1.3 * sst(Math.cos(0.5), Math.cos(0.22), x * ROOM_KEY.x + y * ROOM_KEY.y + z * ROOM_KEY.z);
  return [a * (1 + 0.55 * warm) + win, a * (1 - 0.05 * warm) + win * 0.97, a * (1 - 0.6 * warm) + win * 0.9];
}
let envTex: THREE.DataTexture | undefined;
/** One small equirect half-float texture; the renderer prefilters it (PMREM) the first time a material uses it, and caches that: shared by every room material. */
export function roomEnvTexture() {
  if (envTex) return envTex;
  const W = 128, H = 64, d = new Uint16Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const phi = ((i + 0.5) / W - 0.5) * 2 * Math.PI, th = ((j + 0.5) / H - 0.5) * Math.PI, c = Math.cos(th);
    const [r, g, b] = roomEnvRadiance(c * Math.cos(phi), Math.sin(th), c * Math.sin(phi)), o = (j * W + i) * 4;
    d[o] = THREE.DataUtils.toHalfFloat(r); d[o + 1] = THREE.DataUtils.toHalfFloat(g); d[o + 2] = THREE.DataUtils.toHalfFloat(b); d[o + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  envTex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.magFilter = envTex.minFilter = THREE.LinearFilter; envTex.generateMipmaps = false; envTex.needsUpdate = true;
  return envTex;
}

const stdMats = new Set<THREE.MeshStandardMaterial>();
const stdOf = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
/** The room-only standard material for a room mesh's basic material (shared when the basic one is shared). */
export function standardFor(mesh: THREE.Mesh, m: THREE.MeshBasicMaterial): THREE.MeshStandardMaterial {
  let s = stdOf.get(m);
  if (s) return s;
  const wide = (mesh.geometry as THREE.PlaneGeometry).parameters?.width === 8000;
  const kind = m.userData.wallPaint ? 'wall' : wide ? 'floor' : 'stand', g = (mesh.userData.gloss ?? m.userData.gloss) as number | undefined;
  const rough = kind === 'stand' && g ? Math.max(0.15, ROOM_STD.rough.stand - ROOM_STD.glossRough * g) : ROOM_STD.rough[kind];
  s = new THREE.MeshStandardMaterial({ color: m.color.clone(), map: m.map, vertexColors: m.vertexColors, side: m.side, roughness: rough, metalness: 0, envMap: roomEnvTexture(), envMapIntensity: ROOM_STD.env });
  s.polygonOffset = m.polygonOffset; s.polygonOffsetFactor = m.polygonOffsetFactor; s.polygonOffsetUnits = m.polygonOffsetUnits; s.name = m.name;
  s.userData = { ...m.userData, room: true, aq: true, roomArm: 'std' }; // wallPaint / gloss stay: patchLook and ar.ts find the wall by wallPaint
  s.onBeforeCompile = roomPatchStd as unknown as THREE.Material['onBeforeCompile']; s.customProgramCacheKey = roomKeyStd;
  stdOf.set(m, s); stdMats.add(s);
  return s;
}

/**
 * Put one room material onto the active arm. Returns the material to use (the same one patched for arm B, a standard copy for arm C) or null
 * when it is not eligible (the old path then applies). `o` is the mesh.
 */
export function applyRoomArm(o: THREE.Mesh, m: THREE.Material): THREE.Material | null {
  const arm = roomArm();
  if (arm === 'cur' || !o.userData.room || !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial || m.transparent || m.userData.cached || m.userData.frost || m.userData.aq) return null;
  if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
  if ((o.geometry as THREE.PlaneGeometry).parameters?.width === 8000) RSU.uRsFoot.value.x = o.position.y + 0.5; // the floor: its world y (build.ts addFloor puts it 0.5 mm under the floor level)
  if (arm === 'std') return standardFor(o, m as THREE.MeshBasicMaterial);
  m.userData.room = true; m.userData.aq = true; m.userData.roomArm = 'min';
  m.onBeforeCompile = roomPatchMin as unknown as THREE.Material['onBeforeCompile']; m.customProgramCacheKey = roomKeyMin; m.needsUpdate = true;
  return m;
}

// ---- tuning (E1 results: "reasonably tuned" arms; every value used is listed in E1-design.md) --------------------------------------
/** Live tuning for the experiment: scales the arm constants. key x ROOM_SHADER.key; hemi x sky / side / ground; env = arm C's envMapIntensity; share = arm C's hemisphere share. `tune()` resets. */
export function tuneRoom(t: { key?: number; hemi?: number; env?: number; share?: number } = {}) {
  const S = ROOM_SHADER, h = t.hemi ?? 1;
  RSU.uRsK.value.x = S.key * (t.key ?? 1);
  RSU.uRsHemi.value.set(S.sky * h, S.side * h, S.ground * h, S.bounce);
  RSU.uRsStd.value = t.share ?? ROOM_STD.hemiShare;
  ROOM_STD.env = t.env ?? 0.5; for (const s of stdMats) s.envMapIntensity = ROOM_STD.env;
}
if (typeof window !== 'undefined') (window as unknown as { __rsu: unknown }).__rsu = { tune: tuneRoom, RSU, ROOM_SHADER, ROOM_STD };
