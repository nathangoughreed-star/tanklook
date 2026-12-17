// Fish swim in place (lane FX1, 2026-11-15): a tail beat and a body wave done in the vertex shader, like the plant sway
// (plant3d SWAY_VERT) and with the same kind of switch. The wave runs along the card / body's own u axis (uv.x: 0 tail ..
// 1 nose, the same on the card and on the solid body, so the two move as one) and out of the card's plane (local z).
// Per geometry `aSwL` = the lateral scale (the card: the fish's width in mm; the unit body: 1; 0 = this fish holds still:
// bottom dwellers, shrimp, fish clinging to glass or hanging under a leaf, split tails). The shared `uSwim` = (time s,
// strength: 0 = the still pose, which is what picking, the selection box and exports see). Every fish part that must
// move with the body shares this code: the card, the body, and the outline shell.
import * as THREE from 'three';
import { FINART_U } from './finArt';
import { DETAIL, detailPrep } from './detailAlloc';
import { LIP_U } from './lipDrive';
import { PO1_FISHU } from './po1';
import { MOUTH, MOUTH_U, MOUTH_DECL, MOUTH_VERT, mouthDraw } from './mouth'; // MG2: articulated mouth, jaw and gill cover (mouth.ts)

/** The shared swim uniform: x time in seconds, y strength (0 = still). The viewer sets it per frame. */
export const SWIM = { ...MOUTH_U, uSwim: { value: new THREE.Vector2(0, 0) }, uCalm: { value: 1 }, uBreath: { value: 0 }, uBeatT: { value: -1 }, uBend: { value: 0 }, uUnd: { value: 0 }, uCurl: { value: 0 }, uSS: { value: 0 }, uDip: { value: 0 }, uFold: { value: 0 }, uFlare: { value: 0 }, uDFold: { value: 0 }, uFnMo: { value: 1 }, uFnRay: { value: 1 }, uThrust: { value: -1 }, uFinAmp: { value: 1 }, uFinCalm: { value: 0 }, uPelvAmp: { value: 1 }, uHeadWhip: { value: new THREE.Vector2(0, 6) }, uContact: { value: 0 }, uContactN: { value: new THREE.Vector3(0, 1, 0) }, uRest: { value: 0.15 }, uSwL: { value: 0 }, uSwO: { value: new THREE.Vector2(0, 0) } }; // uBeatT: this fish's own beat clock, s (roam.ts; quicker in a current), -1 = use the shared time // uCalm (FB1): this fish's tail-beat strength, set per draw by `hookCalm` (1 = the usual beat, near 0 = hovering, above 1 = a wriggle)

/** The uniforms of the body shape (turn bend, whole-body wave, curl, S, head dip; this fish's length and world position for the wave's phase). */
/** R254 review hook (fins1 key 4): a number forces every fish's dorsal fold, undefined = species default / pose */
export const FIN_FORCE: { dfold?: number } = {};
export const SWIM_RIG_UNI = 'uniform float uBend, uUnd, uCurl, uSS, uDip, uSwL, uFold, uThrust, uContact, uRest; uniform vec2 uSwO, uHeadWhip; uniform vec3 uContactN;';
/** R208 S3: the body shape as a lateral (z) and vertical (y) offset, in body lengths, at body position t (0 = nose .. 1 = tail). The body, the face layers, the hull AND the eyes, fins
 *  and barbels (rigged: aRig, positions in the body frame) all call it, so every layer of a fish bends as one (before, the eyes and paired fins stayed put when a kuhli curled). */
export const SWIM_RIG_FN = `vec3 swimRig(float t) {
  float rL = uSwL > 1.0 ? uSwL : 60.0, rHz = clamp(2.6 * pow(60.0 / rL, 0.35), 1.1, 3.4), rPh = dot(uSwO, vec2(0.0173, 0.0291)), dz = 0.0, dx = 0.0;
  if (uUnd > 0.0) dz += uUnd * 0.085 * (0.45 + 0.55 * t) * sin(6.2832 * rHz * (uBeatT >= 0.0 ? uBeatT : uSwim.x) + rPh - 7.5 * t);
  // R241 (kuhli sift): a head-weighted whip, uHeadWhip = (amplitude rad, Hz): the nose swings, falling off over the first quarter of the body, the rest stays still
  if (uHeadWhip.x != 0.0) dz += uHeadWhip.x * 0.2 * pow(1.0 - smoothstep(0.0, 0.25, t), 1.5) * sin(6.2832 * uHeadWhip.y * uSwim.x + rPh);
  // the curl is a true circular arc about the middle (constant curvature k = 6 x uCurl rad per body length, both ends toward +z, the body keeping its length): a parabola put a sharp hook at the ends
  float cs = t - 0.5, ck = uCurl * 6.0;
  if (abs(ck) > 0.01) { dz += (1.0 - cos(ck * cs)) / ck; dx -= sin(ck * cs) / ck - cs; } else dz += 0.5 * ck * cs * cs;
  dz += uSS * sin(6.2832 * t);
  dz += uBend * pow(max(t, 0.0), 1.7) * smoothstep(0.0, 0.25, t);
  return vec3(dz, -uDip * pow(max(1.0 - t, 0.0), 2.2), dx);
}`;
/** R240: a perched fish's fins fold under it instead of clipping into the surface: p (the vertex's own units, s = units per body length) below the belly plane (belly at y = -uRest x s, normal uContactN in the fish's frame) is lifted onto the plane and splayed out along it by uContact (0..1); only belly-down contact (normal up in the fish's frame) acts. */
export const SWIM_CONTACT_FN = `vec3 swimContact(vec3 p, float s) {
  if (uContact <= 0.0 || uContactN.y < 0.3) return p;
  float h = dot(p - vec3(0.0, -uRest * s, 0.0), uContactN);
  if (h < 0.0) { p -= uContactN * (h * uContact); p.z += (p.z < 0.0 ? -1.0 : 1.0) * (-h) * uContact * 0.8; }
  return p;
}`;
export const SWIM_DECL = 'attribute float aSwL; attribute float aFinH; attribute float aFinZ; attribute float aRig; uniform vec2 uSwim; uniform float uCalm, uBreath, uBeatT, uFlare, uDFold, uFnMo, uFinAmp, uFinCalm; ' + SWIM_RIG_UNI + ' ' + SWIM_RIG_FN + ' ' + SWIM_CONTACT_FN + ' ' + MOUTH_DECL; // uBreath (FB2): gill-cover / mouth pulse of a fish resting on the bottom, 0..1

/** Tail-beat peak (fraction of body length) at the tail tip; a head at rest, growing toward the tail. */
export const SWIM_AMP = 0.055;

/** Moves `transformed` (the vertex in local space); put it right after begin_vertex, before anything reads the position. */
export const SWIM_VERT = `${MOUTH_VERT}transformed.z += aFinZ * aSwL; // R239 step 2: the second layer of the dorsal / anal fin (fish3d cardFinLayer; 0 elsewhere)
if (uSwim.y > 0.0 && aSwL > 0.0) {
  float swLen = max(aSwL, length(modelMatrix[0].xyz));
  float swS = 1.0 - uv.x;
  float swHz = clamp(2.6 * pow(60.0 / swLen, 0.35), 1.1, 3.4);
  float swPh = dot(modelMatrix[3].xz, vec2(0.0173, 0.0291));
  float swLo = uThrust >= 0.0 ? mix(0.55, 0.0, uThrust) : 0.32; float swE = smoothstep(swLo, 1.0, swS); swE *= sqrt(swE); // R241 (Nathan: the faster, the more of the body propels): uThrust 0 = only the tail beats, 1 = the whole body; -1 = unset, the usual reach
  float swTa = uThrust >= 0.0 ? mix(0.85, 1.9, uThrust) : 1.0; // the head (front ~third: snout, eye, gill cover) stays rigid; only the aft body flexes (Nathan 2026-11-25)
  float swG = 0.78 + 0.22 * sin(uSwim.x * 0.37 + swPh * 1.7);
  float swW = 6.2832 * swHz * (uBeatT >= 0.0 ? uBeatT : uSwim.x) + swPh - 5.0 * swS;
  float swHd = smoothstep(0.72, 1.0, uv.x), swMo = smoothstep(0.9, 1.0, uv.x), swBr = sin(6.2832 * 1.5 * uSwim.x + swPh * 3.0);
  transformed.z *= 1.0 + uBreath * 0.09 * swHd * swBr; transformed.y *= 1.0 + uBreath * 0.06 * swMo * swBr; // the gill covers swell, the mouth opens a little
  transformed.z += uSwim.y * uCalm * aSwL * ${SWIM_AMP} * swTa * swG * swE * sin(swW);
  if (uThrust > 0.5) transformed.z -= uSwim.y * uCalm * aSwL * ${SWIM_AMP} * 0.3 * (uThrust - 0.5) * swHd * sin(swW); // a small head recoil against the swing
  // R208: the body bends into a turn, undulates along its whole length (eel-shaped fish), curls into a U or S and dips its head: one function for every layer (swimRig)
  vec3 swR = swimRig(swS); transformed.z += aSwL * swR.x; transformed.y += aSwL * swR.y; transformed.x += aSwL * swR.z;
  // hovering (Nathan 2026-11-25): the dorsal and anal fins ripple to hold the fish still and upright; aFinH = height above the
  // back / below the belly (cards only; 0 elsewhere), a wave running tailward along the fin, none while the tail beats
  float swFo = clamp(1.0 - uCalm, 0.0, 1.0);
  // R258 (Nathan 2026-12-01: a hovering betta's fins are too busy; only the pectorals work, with an occasional flick of the main fins): the median fins' motion follows how much the fish moves (uCalm): hovering = a faint
  // tremor plus a short flick every few seconds at irregular times (two slow clocks, a per-fish phase), swimming = as before
  float fnA = smoothstep(0.15, 0.85, uCalm), fnK1 = fract(uSwim.x * 0.13 + swPh * 0.37), fnK2 = fract(uSwim.x * 0.083 + swPh * 0.71 + 0.5);
  float fnFl = max(smoothstep(0.0, 0.03, fnK1) * (1.0 - smoothstep(0.05, 0.13, fnK1)), smoothstep(0.0, 0.03, fnK2) * (1.0 - smoothstep(0.05, 0.13, fnK2)));
  float fnQ = mix(0.1 + 0.9 * fnFl, 1.0, fnA) * (1.0 - 0.9 * uFinCalm); // uFinCalm (BH2, betta): 1 = the main fins held relaxed
  // R208 (Nathan 2026-11-28: "fins are pretty stiff"): the ripple is livelier, two waves of different speed with a slowly changing strength, and the median
  // fins keep a small flutter even while the tail beats (they trim and steer), a bit less on a small fish
  float swFm = 0.75 + 0.25 * sin(uSwim.x * 0.9 + swPh * 4.1);
  transformed.z += uSwim.y * swFo * fnQ * aFinH * aSwL * 0.11 * swFm * (sin(6.2832 * 1.2 * uSwim.x + swPh * 2.3 + 14.0 * uv.x) + 0.45 * sin(6.2832 * 2.9 * uSwim.x + swPh * 5.1 + 9.0 * uv.x));
  // R208 S5: a display flare: the dorsal and anal fins snap up and out (aFinH = their height off the back / belly; the cards' y is up for the dorsal, down for the anal); 0 = every normal fish unchanged
  // R254 (Nathan 2026-12-01): a spiny dorsal / anal fin folds flat along the body (uDFold 1: the spiny front shrinks to 12 % of its height, the soft rear lobe to 50 % (photos: an oscar's folded dorsal is a low ridge rising to a rounded soft lobe at the rear); the rays crumple a little; a flare overrides it), 0 = as before
  transformed.y += (uFlare * 0.32 - uDFold * (1.0 - uFlare) * mix(0.0, 0.9, smoothstep(0.24, 0.5, uv.x))) * aFinH * aSwL * sign(transformed.y);
  transformed.x -= uDFold * (1.0 - uFlare) * aFinH * aSwL * 0.0; // the folded fin lies back along the body
  transformed.z += uDFold * (1.0 - uFlare) * aFinH * aSwL * 0.07 * sin(60.0 * uv.x + swPh * 9.0);
  transformed.z += uSwim.y * (1.0 - swFo) * aFinH * aSwL * 0.035 * sin(6.2832 * 1.7 * uSwim.x + swPh * 1.3 + 11.0 * uv.x);
  // R239 (Nathan 2026-12-01: "fins are constantly moving like a jet fighter's rudder and ailerons, even if slightly"): dorsal and anal fins never lie in plane. A slow cupping curve
  // (the free tip leads, the root holds), a ray-wise travelling ripple and a quicker small flutter, all out of plane, always on; looser hovering (uCalm 0), stiffer cruising (1)
  if (uFnMo > 0.5) {
  float fnW = smoothstep(0.0, 0.12, aFinH), fnH = aFinH * aSwL * uFinAmp * (1.0 - 0.9 * uFinCalm), fnL = mix(fnQ, 0.55, fnA), fnT = uSwim.x;
  transformed.z += uSwim.y * fnW * fnL * fnH * (0.12 + 0.34 * sin(6.2832 * 0.23 * fnT + swPh * 3.7) + 0.14 * sin(6.2832 * 0.9 * fnT + swPh * 1.9 + 17.0 * uv.x) + 0.07 * sin(6.2832 * 2.3 * fnT + swPh * 6.3 + 33.0 * uv.x));
  // the caudal fin's rays ripple up and down the fin (v), strongest at the rear edge
  float fcW = 1.0 - smoothstep(0.02, 0.2, uv.x), fcV = transformed.y / aSwL;
  transformed.z += uSwim.y * fcW * (1.0 - smoothstep(0.0, 0.12, aFinH)) * fnL * aSwL * uFinAmp * 0.03 * (sin(6.2832 * 1.3 * fnT + swPh * 2.1 + 24.0 * fcV) + 0.5 * sin(6.2832 * 0.5 * fnT + swPh * 4.7 - 9.0 * fcV));
  }
  transformed = swimContact(transformed, aSwL); // R240
}
if (uSwim.y > 0.0 && aRig > 0.5) { vec3 swRg = swimRig(0.5 - transformed.x); transformed.z += swRg.x; transformed.y += swRg.y; transformed.x += swRg.z; transformed = swimContact(transformed, 1.0); } // eyes, fins, barbels...: their vertices are in the body frame (fish3d rigParts)
`;


/** Gives every swim-shaded mesh under `root` a per-draw tail strength read from `root.userData.calm` (default 1), so one fish can hover while the next beats on (the materials are shared between fish). */
// uSwO carries a per-fish offset so two fish side by side never undulate in step
const _cq = new THREE.Quaternion();
// The per-mesh uniform push, unchanged from before PX1 (flag `?po1=fishu` off runs exactly this, once per mesh).
function hookDraw(root: THREE.Object3D) { mouthDraw(root.userData); SWIM.uCalm.value = (root.userData.calm as number | undefined) ?? 1; SWIM.uBreath.value = (root.userData.breath as number | undefined) ?? 0; SWIM.uBeatT.value = (root.userData.beatT as number | undefined) ?? -1; SWIM.uBend.value = (root.userData.bend as number | undefined) ?? 0; SWIM.uUnd.value = (root.userData.und as number | undefined) ?? 0; SWIM.uCurl.value = (root.userData.curl as number | undefined) ?? 0; SWIM.uSS.value = (root.userData.ss as number | undefined) ?? 0; SWIM.uDip.value = (root.userData.dip as number | undefined) ?? 0; SWIM.uFold.value = (root.userData.fold as number | undefined) ?? 0; SWIM.uFlare.value = (root.userData.flare as number | undefined) ?? 0; SWIM.uThrust.value = (root.userData.thrust as number | undefined) ?? -1; SWIM.uFinAmp.value = (root.userData.finAmp as number | undefined) ?? 1; SWIM.uFinCalm.value = (root.userData.finCalm as number | undefined) ?? 0; SWIM.uPelvAmp.value = (root.userData.pelvicAmp as number | undefined) ?? 1; SWIM.uHeadWhip.value.set((root.userData.headWhip as number | undefined) ?? 0, (root.userData.headWhipHz as number | undefined) ?? 6); SWIM.uContact.value = (root.userData.contact as number | undefined) ?? 0; { const cn = root.userData.contactN as [number, number, number] | undefined; if (cn && SWIM.uContact.value > 0) SWIM.uContactN.value.set(cn[0], cn[1], cn[2]).applyQuaternion(_cq.copy(root.quaternion).invert()); else SWIM.uContactN.value.set(0, 1, 0); } SWIM.uRest.value = (root.userData.restY as number | undefined) ?? 0.15; SWIM.uSwL.value = ((root.userData.roam ?? root.userData.cling) as { spec: { len: number } } | undefined)?.spec.len ?? 0; { const id = (((root.userData.roam ?? root.userData.cling) as { spec: { id: number } } | undefined)?.spec.id ?? 0); SWIM.uSwO.value.set(root.position.x + id * 137.3, root.position.z + id * 71.1); } }
/** R406 fix a: `Material.clone()` JSON-copies `userData`, which serializes any Texture held there (a fish body keeps its art in `userData.plain`) to a PNG data URL, per fish, per build; the copy is thrown away by the caller's own `userData` assignment. Cloning with an empty `userData` skips the encode and returns the same material (the caller sets `userData` itself). */
export function cloneBare<T extends THREE.Material>(mat: T): T { const ud = mat.userData; mat.userData = {}; try { return mat.clone() as T; } finally { mat.userData = ud; } }
export function hookCalm(root: THREE.Object3D) {
  // R208: three uploads a built-in material's uniforms only when the material CHANGES between two draws (WebGLRenderer refreshMaterial; `uniformsNeedUpdate` is honoured for ShaderMaterial
  // alone). Fish of one species share their materials, and an opaque layer sorts next to the same layer of the next fish, so the second fish was drawn with the FIRST fish's bend, wave
  // and curl: a ghost body in a different pose, jumping from fish to fish as the camera turned (Nathan 2026-11-28: it vanished only when layer 0, the body, was hidden). Each fish
  // therefore gets its own copy of every built-in material it draws with (the compiled program is shared: same patch and cache key), so the uniforms refresh at every fish.
  const own = new Map<THREE.Material, THREE.Material>();
  let rec: FishRec | undefined; // PX1 `?po1=fishu`: this fish's uniform record for the current render call, allocated on first use (flag off allocates nothing)
  root.traverse(o => {
    const mesh = o as THREE.Mesh;
    let mat = mesh.material as THREE.Material | undefined;
    if (!mesh.isMesh || !mat || Array.isArray(mat)) return;
    if (!(mat.userData.swim || mat.userData.fin || (mat as THREE.ShaderMaterial).uniforms?.uCalm)) return; // fin: the pectorals open and beat when hovering (fish3d FLEX_VERT)
    if (!(mat as THREE.ShaderMaterial).isShaderMaterial) {
      let c = own.get(mat);
      if (!c) { c = cloneBare(mat); c.onBeforeCompile = mat.onBeforeCompile; c.customProgramCacheKey = mat.customProgramCacheKey; c.userData = { ...mat.userData, perFish: true }; own.set(mat, c); } // a shallow copy: clone() JSON-copies userData and drops its functions (the fins' flex patch `pre`)
      mesh.material = c; mat = c;
    }
    mesh.onBeforeRender = () => { hookDraw(root); (mat as THREE.ShaderMaterial).uniformsNeedUpdate = true; };
    { const ob = mesh.onBeforeRender; mesh.onBeforeRender = (...a) => { if (DETAIL.on) detailPrep(root, a[0], a[2]); /* AX1 R332 */ if (FISHU.on) { fishuDraw(root, rec ??= newFishRec(), mat, a[0]); return; } SWIM.uDFold.value = (root.userData.dfold as number | undefined) ?? 0; (ob as (...x: unknown[]) => void)(...a); }; } // R254: the folded share of the median fins (roam.ts)
  });
}

// ---- PX1 `?po1=fishu` (default OFF): each fish's uniforms are computed ONCE per render call and copied from a flat record (design: research/programs/px1-fish-uniform-design.md, option A).
// Exact by construction: the first mesh of a fish in a render call runs `hookDraw` itself (the unchanged code), then the resulting shared-uniform values are snapshotted into the fish's record. Later meshes of the
// same fish in the same render call (renderer.info.render.frame) copy the record, or copy nothing when the previous hook call was the same fish (the shared uniforms still hold its values). No shader text changes.
export const FISHU = { on: PO1_FISHU };
if (typeof window !== 'undefined') (window as unknown as { __fishuSet?: (on: boolean) => void }).__fishuSet = on => { FISHU.on = on; };
interface FishRec { f: number; r: unknown; sw: Float64Array; mo: Float64Array; moA: Float32Array | null; wroteMo: boolean }
const newFishRec = (): FishRec => ({ f: -1, r: null, sw: new Float64Array(26), mo: new Float64Array(10), moA: null, wroteMo: false });
const FU = { last: null as FishRec | null, frame: -1, ren: null as unknown, moA: null as Float32Array | null }; // last record pushed to the shared uniforms; the render call it was in; the anatomy array the shared uMoA..uMoH hold
function fishuDraw(root: THREE.Object3D, rec: FishRec, mat: THREE.Material, renderer: unknown) {
  const fr = (renderer as { info?: { render?: { frame?: number } } } | undefined)?.info?.render?.frame;
  if (fr === undefined) { SWIM.uDFold.value = (root.userData.dfold as number | undefined) ?? 0; hookDraw(root); FU.last = null; }
  else {
    if (fr !== FU.frame || FU.ren !== renderer) { FU.frame = fr; FU.ren = renderer; FU.last = null; FU.moA = null; } // a new render call: nothing about the shared uniforms is known
    if (rec.f !== fr || rec.r !== renderer) { // first mesh of this fish in this render call: the unchanged code, then snapshot
      SWIM.uDFold.value = (root.userData.dfold as number | undefined) ?? 0; hookDraw(root); snapRec(rec, root.userData.moA as Float32Array | undefined); rec.f = fr; rec.r = renderer; FU.last = rec;
    } else if (FU.last !== rec) { pushRec(rec); FU.last = rec; }
  }
  (mat as THREE.ShaderMaterial).uniformsNeedUpdate = true;
}
const SW_KEYS = ['uCalm', 'uBreath', 'uBeatT', 'uBend', 'uUnd', 'uCurl', 'uSS', 'uDip', 'uFold', 'uFlare', 'uThrust', 'uFinAmp', 'uFinCalm', 'uPelvAmp', 'uContact', 'uRest', 'uSwL', 'uDFold'] as const;
function snapRec(r: FishRec, a: Float32Array | undefined) {
  const s = r.sw, S = SWIM as unknown as Record<string, { value: number }>;
  for (let i = 0; i < 18; i++) s[i] = S[SW_KEYS[i]].value;
  s[18] = SWIM.uHeadWhip.value.x; s[19] = SWIM.uHeadWhip.value.y; s[20] = SWIM.uContactN.value.x; s[21] = SWIM.uContactN.value.y; s[22] = SWIM.uContactN.value.z; s[23] = SWIM.uSwO.value.x; s[24] = SWIM.uSwO.value.y;
  const m = r.mo, K = MOUTH_U.uMoK.value; m[0] = K.x; m[1] = K.y; m[2] = K.z; m[3] = K.w; m[4] = MOUTH_U.uMoB.value; m[5] = MOUTH_U.uMoM.value; m[6] = FINART_U.uPecBrk.value; m[7] = FINART_U.uPecTurn.value; m[8] = FINART_U.uPecRev.value; m[9] = LIP_U.uBrb.value;
  r.wroteMo = !!a && MOUTH.on; r.moA = a ?? null;
  FU.moA = r.wroteMo ? a! : null; // hookDraw has just written this fish's anatomy into the shared uniforms; with none, the previous fish's stay and nothing is known
}
function pushRec(r: FishRec) {
  const s = r.sw, S = SWIM as unknown as Record<string, { value: number }>;
  for (let i = 0; i < 18; i++) S[SW_KEYS[i]].value = s[i];
  SWIM.uHeadWhip.value.set(s[18], s[19]); SWIM.uContactN.value.set(s[20], s[21], s[22]); SWIM.uSwO.value.set(s[23], s[24]);
  const m = r.mo; MOUTH_U.uMoK.value.set(m[0], m[1], m[2], m[3]); MOUTH_U.uMoB.value = m[4]; MOUTH_U.uMoM.value = m[5]; FINART_U.uPecBrk.value = m[6]; FINART_U.uPecTurn.value = m[7]; FINART_U.uPecRev.value = m[8]; LIP_U.uBrb.value = m[9];
  const a = r.moA;
  if (!r.wroteMo) { MOUTH_U.uMoY.value.w = 0; FU.moA = null; } // no anatomy on this fish: the cut stays off (QA22 block 3)
  if (r.wroteMo && a && FU.moA !== a) {
    MOUTH_U.uMoA.value.fromArray(a, 0); MOUTH_U.uMoJ.value.fromArray(a, 4); MOUTH_U.uMoY.value.fromArray(a, 8);
    const R = MOUTH_U.uMoR.value.elements, H = MOUTH_U.uMoH.value.elements; for (let i = 0; i < 16; i++) { R[i] = a[12 + i]; H[i] = a[28 + i]; }
    FU.moA = a;
  }
}
