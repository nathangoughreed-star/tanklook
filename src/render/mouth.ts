// MG2 gate 1 (2026-12-01): articulated mouth, jaw and gill cover, ONE generic construction for every fish (brief: research/mg2-articulated-anatomy-brief.md).
// Anatomy is DATA (src/data/mouthAnatomy.ts: landmarks marked on the sheet, family defaults, per-species numbers); this file is the generic function: a vertex part (jaw hinge, protrusion,
// throat, opercular flap, all in the unit body frame) and a fragment part (the mouth slit and the gill slit are DISCARDED out of the skin and the lining is tinted), plus the five per-draw channels.
// Channels (pose inputs, same style as `flare` / `headWhip`): userData.gape 0..1, .oper 0..1, .protr 0..1, .throat 0..1 (branchio, the betta beard, joins at gate 2). Species without
// userData.moA (the packed anatomy) skip everything: the vertex branch is one uniform compare, the fragment test is one varying read.
// Reversible on purpose: flag `?mouth=off` (or __mouthSet(false)) turns the whole layer off; closed mouth (all channels 0) takes no branch, so the fish is bit-identical to before.
import * as THREE from 'three';
import { dk, skip } from './detailAlloc'; // AX1 R332: detail by projected size (default off)
import { BREATHE, breathChannels, breathPhase } from './breathDrive'; // AX1: opt-in idle breathing (default off)
import { finDraw } from './finArt'; // AX1: pectoral braking flare (default off)
import { lipDraw } from './lipDrive'; // AX1: barbel sweep (default off)
import { STRIKE, strikeChannels } from './strikeDrive'; // AX1: feeding strike (default off)

export const MOUTH = { on: true };
if (typeof location !== 'undefined') MOUTH.on = new URLSearchParams(location.search).get('mouth') !== 'off';
if (typeof window !== 'undefined') (window as unknown as { __mouthSet?: (on: boolean) => void }).__mouthSet = on => { MOUTH.on = on; };

const MDBG = typeof location !== 'undefined' && new URLSearchParams(location.search).get('mdbg') === '1';
const DBG = typeof location !== 'undefined' ? +(new URLSearchParams(location.search).get('mf') ?? 9) : 9;
const v4 = () => ({ value: new THREE.Vector4() });
/** uMoK = channels (gape, oper, protr, throat); uMoA = mouth line (x of the lip front, y there, slope); uMoJ = jaw hinge (x, y), max gape angle (rad), slit softness;
 *  uMoR / uMoH = x of the gill cover's rear edge / front hinge at 4 heights; uMoY = (top y, bottom y, flare lift, slit softness). All in the unit body frame (nose x = +0.5, y up, z across). */
export const MOUTH_U = { uMoB: { value: 0 }, uMoM: { value: 1 }, uMoK: v4(), uMoA: v4(), uMoJ: v4(), uMoR: { value: new THREE.Matrix4() }, uMoH: { value: new THREE.Matrix4() }, uMoY: v4() };
// QA22 block 3: a fish with no registered anatomy must draw NONE of the lip / gill cut. The cut runs when uMoY.w > 0, and Vector4 starts at w = 1, so a fish with no anatomy ran it on all-zero landmarks (a lip line along y = 0, gill edge at 0/0).
MOUTH_U.uMoY.value.w = 0;

export const MOUTH_DECL = DBG === -1 ? '' : `uniform vec4 uMoK, uMoA, uMoJ, uMoY; uniform float uMoB, uMoM; uniform mat4 uMoR, uMoH; varying vec3 vMoR, vMoL; varying float vMoV, vMoG;
float moAt(mat4 a, int i) { return a[i / 4][i - 4 * (i / 4)]; }
float moSm(mat4 a, float f) { f = clamp(f, 0.0, 1.0) * 15.0; int i = int(min(floor(f), 14.0)); float t = f - float(i), p0 = moAt(a, max(i - 1, 0)), p1 = moAt(a, i), p2 = moAt(a, i + 1), p3 = moAt(a, min(i + 2, 15)); // Catmull-Rom through the 16 samples
  return 0.5 * (2.0 * p1 + (p2 - p0) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t * t + (3.0 * p1 - p0 - 3.0 * p2 + p3) * t * t * t); }`;

/** Vertex: the lower jaw swings about its hinge (weight 1 below the mouth line, ahead of the hinge; softness uMoJ.w = about one ring of the loft, so no skin tears), the upper jaw slides
 *  forward (protrusion), the throat swells, the gill cover lifts off the flank about its front hinge and its REAR EDGE steps away from the body behind it (that step is the slit). */
export const MOUTH_VERT = DBG === -1 ? '' : `vMoR = aRig > 0.5 ? vec3(9.0) : transformed; // rigged parts (eyes, the lining meshes) are never cut
vMoL = transformed; vMoG = aRig; { vec3 mwp = (modelMatrix * vec4(transformed, 1.0)).xyz; vMoV = abs(dot(normalize(cameraPosition - mwp), normalize(modelMatrix[2].xyz))); } // for the lining: how side-on the view is
if ((aRig > 0.55 && aRig < 0.65 && uMoK.x < 0.04) || (aRig > 0.65 && aRig < 0.75 && uMoK.y < 0.04)) transformed = vec3(0.0); // MG3: the linings exist only while the opening does (closed = today's fish, nothing under the skin shows)
if (aRig > 0.55 && aRig < 0.65) { float mls = smoothstep(0.04, 0.22, uMoK.x) * (0.4 + 0.5 * smoothstep(0.04, 0.9, uMoK.x)), mly = uMoA.y + 0.35 * (uMoJ.y - uMoA.y); transformed.y = mly + (transformed.y - mly) * mls * (transformed.y > mly ? 1.15 : 1.2); transformed.z *= 0.55 + 0.45 * mls; transformed.x -= 0.02 * (1.0 - smoothstep(0.04, 0.3, uMoK.x)); } // the mouth lining grows with the gape
if (uMoK.x < 0.04 && aRig > 0.75 && aRig < 0.95) transformed = vec3(0.0); // teeth: only while the mouth is open
else if (aRig > 0.75 && aRig < 0.85) { float mta = uMoK.x * uMoJ.z, mtc = cos(mta), mts = sin(mta); vec2 mtr = transformed.xy - uMoJ.xy; transformed.xy = vec2(mtr.x * mtc + mtr.y * mts, -mtr.x * mts + mtr.y * mtc) + uMoJ.xy; } // the lower row swings with the jaw
else if (aRig > 0.85 && aRig < 0.95) transformed.x += uMoK.z * 0.02; // the upper row slides with the protrusion
if (aSwL > 0.0 && aRig < 0.5 && dot(uMoK, vec4(1.0)) + uMoB > 0.0005) {
  float mx = transformed.x, my = transformed.y, mz = transformed.z, mdd = uMoA.y + (uMoA.z + uMoA.w * (mx - uMoA.x)) * (mx - uMoA.x) - my;
  float mwd = smoothstep(-uMoJ.w, uMoJ.w, mdd), mwx = smoothstep(uMoJ.x, uMoJ.x + 0.035, mx), mw = mwd * mwx;
  float ma = uMoK.x * uMoJ.z, mc = cos(ma), ms = sin(ma); vec2 mr = vec2(mx - uMoJ.x, my - uMoJ.y);
  vec2 mj = vec2(mr.x * mc + mr.y * ms, -mr.x * ms + mr.y * mc) + uMoJ.xy;
  transformed.xy = mix(transformed.xy, mj, mw);
  { float mlw = exp(-pow(mdd / 0.024, 2.0)) * mwx * smoothstep(0.03, 0.2, uMoK.x); transformed += normalize(normal) * 0.016 * mlw; } // fleshy lips: the skin bulges out along its normal round the opening
  transformed.x += uMoK.z * 0.02 * (1.0 - mwd) * mwx;
  transformed.z *= 1.0 + uMoK.w * 0.12 * mwd * (1.0 - smoothstep(uMoJ.x - 0.03, uMoJ.x + 0.02, mx));
  float mf = (uMoY.x - my) / (uMoY.x - uMoY.y), mxe = moSm(uMoR, mf), mxh = moSm(uMoH, mf);
  float mfl = smoothstep(-0.12, 0.0, mf) * (1.0 - smoothstep(1.0, 1.12, mf)) * smoothstep(mxe - uMoY.w, mxe + uMoY.w, mx);
  { float mbw = smoothstep(uMoJ.y + 0.012, uMoJ.y - 0.03, my) * smoothstep(moAt(uMoR, 15) - 0.01, moAt(uMoR, 15) + 0.03, mx) * (1.0 - smoothstep(uMoJ.x - 0.02, uMoJ.x + 0.02, mx)); transformed.z *= 1.0 + 0.4 * uMoB * mbw; transformed.y -= 0.012 * uMoB * mbw; } // MG5 branchio: the throat (branchiostegal) membranes flare out sideways under the head: the betta's beard
  transformed.z += clamp(mz * 120.0, -1.0, 1.0) * uMoK.y * uMoY.z * clamp((mxh - mx) / max(mxh - mxe, 0.01), 0.0, 1.0) * mfl;
}
`;

/** Fragment, A (start of main): cut the mouth slit and the gill slit out of the skin. The slit is the strip of rest-pose skin on the mouth line whose half-width b grows with the gape
 *  (so the lips part from a hairline), and the strip along the gill cover's rear edge. Rest position comes from the vertex stage (vMoR), so the cut follows the moving lips. */
export const MOUTH_FRAG_CUT = DBG === -1 ? '' : DBG === 0 ? 'float moB = 0.0, moE = 9.0, moOr = 9.0, moBell = 0.0, moCov = 1.0, moSg = 0.0;' : `float moB = 0.0, moE = 9.0, moOr = 9.0, moBell = 0.0, moCov = 1.0, moSg = 0.0;
if (vMoG > 0.55 && vMoG < 0.65 && vMoV > 0.85 && (abs(vMoL.z) > 0.026 || vMoL.x > 0.5 * (uMoA.x + uMoJ.x) + 0.004)) discard; // side-on: the lining keeps only its back wall, roof and floor (no cheek walls, no front end standing across the opening as a pink bar) // seen from the side the mouth lining has no cheek walls: you look through the open mouth to the water behind it
if (uMoY.w > 0.0) { // a species with anatomy: closed it keeps a faint lip line and gill edge (no pop when the mouth shuts); the cuts below are zero-width then
  float mdd = uMoA.y + (uMoA.z + uMoA.w * (vMoR.x - uMoA.x)) * (vMoR.x - uMoA.x) - vMoR.y, mwx = smoothstep(uMoJ.x, uMoJ.x + 0.035, vMoR.x);
  float mfx = (vMoR.x - uMoJ.x) / (uMoA.x - uMoJ.x), msx = (mfx - 0.5) / 0.62, mzz = vMoR.z / 0.07, msx2 = msx * msx, mzz2 = mzz * mzz; // the sides narrow the hole only at the front (the O seen head-on), not along the flank
  moB = uMoJ.w * (0.25 + 0.8 * smoothstep(0.05, 0.6, uMoK.x)) * min(1.0, uMoK.x * 6.0) * sqrt(max(1.0 - msx2 * msx2, 0.0)) * sqrt(max(1.0 - mzz2 * mzz2, 0.0)) ;  // an oval hole: round at the front and the sides (seen head-on it is the O of the photos), pointed at the corner
  moE = abs(mdd);
  if (mwx > 0.5 && moB > 0.0006) { moCov = smoothstep(0.0, 0.0022, moE - moB); if (moCov <= 0.0) discard; }; // MG5: shut (hole under 0.0006) nothing is discarded: the old else-branch cut one-pixel holes along the closed lip line (the dotted line, hull showing through) // MG4: the cut edge is ANTIALIASED (alpha-to-coverage: coverage ramps over 0.2 % of the head), not a pixel staircase
  float mf = (uMoY.x - vMoR.y) / (uMoY.x - uMoY.y), mxe = moSm(uMoR, mf), mb = 0.8 * uMoY.w * min(1.0, uMoK.y * 1.5) * smoothstep(0.12, 0.6, mf) * (1.0 - smoothstep(0.95, 1.05, mf));
  moBell = smoothstep(0.08, 0.3, mf) * (1.0 - smoothstep(0.95, 1.05, mf)); moOr = vMoR.x - mxe; moSg = moOr; if (mb > 0.0004 && abs(moOr) < mb) discard; // a crescent opening on the drawn rear edge of the cover: widest low, pointed at both ends
  if (mwx > 0.5 && moE < moB + 0.007) moE = moE - moB; else moE = 9.0;
  moOr = moBell > 0.01 ? abs(moOr) - mb : 9.0;
}
`;
/** Fragment, B (after the paint is read): the lips and the gill rim take the lining colour (dark pink), so the opening has an edge, not a cut. */
export const MOUTH_FRAG_TINT = DBG === -1 ? '' : `${MDBG ? 'if (uMoY.w > 0.0) { float dmf = (uMoY.x - vMoR.y) / (uMoY.x - uMoY.y); if (dmf > 0.0 && dmf < 1.0 && abs(vMoR.x - moSm(uMoR, dmf)) < 0.0012) diffuseColor.rgb = vec3(1.0, 0.0, 1.0); }' : ''}diffuseColor.a *= moCov; { float mrw = (0.0022 + 0.0105 * min(1.0, uMoK.x * 4.0)) * uMoM * (0.0 + 1.0 * smoothstep(0.1, 0.5, (vMoR.x - uMoJ.x) / (uMoA.x - uMoJ.x))), /* MG4: the rim thins to nothing toward the mouth corner (no pink patch there) */ mgw = 0.002 + 0.003 * min(1.0, uMoK.y * 3.0);
  if (moE < mrw) { float mq = 1.0 - min(moE / mrw, 1.0); float mst = (0.38 + 0.27 * min(1.0, dot(uMoK.xy, vec2(1.0)) * 3.0)) * mq * mq * (3.0 - 2.0 * mq); vec3 mpk = vec3(0.56, 0.27, 0.25), mdk = vec3(0.34, 0.13, 0.13); float mr = moE / mrw; /* MG4: a rounded fleshy rim: pale at the crown, deeper pink toward the opening, a soft sheen on the crown */ vec3 mcol = mix(mdk, mpk, smoothstep(0.0, 0.55, mr)); mcol += vec3(0.16, 0.09, 0.07) * exp(-pow((mr - 0.6) / 0.22, 2.0)) * min(1.0, uMoK.x * 4.0); diffuseColor.rgb = mix(diffuseColor.rgb, mcol, mst); }
  if (moOr < 0.016 && moBell > 0.01) { /* MG5: the gill cover edge is SHADING on the skin, not a pink stripe: the flap's own rim catches the light (brighter skin, a thin dark line on the very edge), the flank behind it falls into shadow */
    float mo = 0.3 + 0.7 * min(1.0, uMoK.y * 3.0);
    if (moSg > 0.0) { float hl = smoothstep(0.006, 0.0008, moOr), ed = smoothstep(0.0018, 0.0, moOr); diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + 0.5 * hl * mo), diffuseColor.rgb * 0.35, ed * mo * 0.8); }
    else diffuseColor.rgb *= 1.0 - 0.45 * mo * smoothstep(0.016, 0.0015, moOr); }
} // a soft wet rim; shut, it stays as a faint line
`;

/** Sets the six uniforms for this fish just before it draws (swim.ts hookCalm): the channels from userData, the packed anatomy (Float32Array(20): A, J, R, H, Y) or all zero. */
const Z = new THREE.Vector4(), BR = [0, 0, 0], ST = [0, 0, 0, 0];
export function mouthDraw(ud: Record<string, unknown>) {
  finDraw(ud); lipDraw(ud);
  const a = ud.moA as Float32Array | undefined, K = MOUTH_U.uMoK.value;
  if (!a || !MOUTH.on) { K.copy(Z); MOUTH_U.uMoB.value = 0; MOUTH_U.uMoM.value = 1; MOUTH_U.uMoY.value.w = 0; return; } // w 0 = no anatomy: the shader skips the lip / gill cut (the previous fish's landmarks used to stay)
  MOUTH_U.uMoB.value = (ud.branchio as number | undefined) ?? 0;
  const mo = a.length > 44 ? a[44] : 1; MOUTH_U.uMoM.value = mo; // MG6: gills-only fish (mo 0) never open the mouth or protrude
  let g = (ud.gape as number | undefined) ?? 0, o = (ud.oper as number | undefined) ?? 0, t = (ud.throat as number | undefined) ?? 0;
  if (BREATHE.on && skip('gill')) breathPhase(ud); // AX1 R332: weight 0: no sines, no channel mix, but the phase keeps integrating (identical to a drawn fish)
  else if (BREATHE.on) { breathChannels(ud, BR); { const k = dk('gill'); g = Math.max(g, BR[0] * k); o = Math.max(o, BR[1] * k); t = Math.max(t, BR[2] * k); } } // AX1: idle pump under any real pose input
  let pr = (ud.protr as number | undefined) ?? 0;
  if (STRIKE.on && !skip('jaw') && strikeChannels(ud, ST)) { const k = dk('jaw'); g = Math.max(g, ST[0] * k); o = Math.max(o, ST[1] * k); pr = Math.max(pr, ST[2] * k); t = Math.max(t, ST[3] * k); } // AX1: feeding strike (placeholder profile), real pose input still wins via max()
  K.set(g * mo, o, pr * mo, t);
  MOUTH_U.uMoA.value.fromArray(a, 0); MOUTH_U.uMoJ.value.fromArray(a, 4); MOUTH_U.uMoY.value.fromArray(a, 8); MOUTH_U.uMoR.value.elements.splice(0, 16, ...a.subarray(12, 28)); MOUTH_U.uMoH.value.elements.splice(0, 16, ...a.subarray(28, 44));
}
