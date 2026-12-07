// AX1 (R328) run 7: BARBEL SWEEP for sifting / grazing bottom fish (cory, kuhli, loach, any fish with p.barbels) behind a flag, DEFAULT OFF (`?lips=1`; read at page load, like ?finart).
// Mechanism only; EVERY NUMBER IS AN ESTIMATED PLACEHOLDER until RR-AX-6 (research/programs/requests/RR-AX-6.md: lips, barbels and sucker mouths) is answered.
// Compile-out contract (same as finArt): flag off = no `aBrb` attribute, no `uBrb` uniform, no material patch, no program-key change, so the barbel shader and geometry are main's, byte for byte (test/lipDrive.test.ts).
// Flag on: fish3d.ts gives each barbel vertex `aBrb` = sweep direction (body frame, sideways of the barbel) x length x (distance along the barbel)^2; the material patch adds `transformed += aBrb * uBrb`.
// uBrb = amplitude x sin(2 pi f t + phase), set per fish in mouthDraw before its meshes draw (lipDraw).
// Trigger: READ-ONLY, existing state only. `userData.dig` (tailSim: a cory / kuhli sifting the sand, 0..1+) or `userData.breath` (crawlSim / cling: mouth working while it grazes or sucks, 0..1). Nothing is written to BV1 / LO1 files.
// Sucker mouths (pleco, oto) are NOT built: they need lip and disc landmarks from photos (RR-AX-6); the existing `breath` mouth working keeps driving what it drives today.
import * as THREE from 'three';
import { dk, skip } from './detailAlloc'; // AX1 R332: detail by projected size (default off)

export const LIPS = { on: false, now: () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 };
if (typeof location !== 'undefined') LIPS.on = new URLSearchParams(location.search).get('lips') === '1';
if (typeof window !== 'undefined') { const W = window as unknown as { __lipsForce?: (v: number | null) => void; __lipsT?: (s: number | null) => void }; W.__lipsForce = v => { LIPS_FORCE.v = v; }; W.__lipsT = s => { LIPS.now = s == null ? () => performance.now() / 1000 : () => s; }; }
export const LIPS_FORCE = { v: null as number | null };
export const LIP_U = { uBrb: { value: 0 } };

export const SWEEP = { hz: 1.6, amp: 0.45 }; // placeholders: barbels sweep about 1.6 times a second, tip travel 0.45 of the barbel length at full activity

/** Per draw (called from mouthDraw): the barbel sweep offset factor for this fish, from its existing sifting / grazing state. */
export function lipDraw(ud: Record<string, unknown>) {
  if (!LIPS.on) return;
  if (skip('lips')) { LIP_U.uBrb.value = 0; return; } // AX1 R332: weight 0, nothing to draw
  const act = Math.min(1, Math.max(0, LIPS_FORCE.v ?? Math.max((ud.dig as number | undefined) ?? 0, (ud.breath as number | undefined) ?? 0)));
  let ph = ud.lpPh as number | undefined; if (ph === undefined) { ph = Math.random() * 6.2832; ud.lpPh = ph; }
  LIP_U.uBrb.value = act < 0.02 ? 0 : dk('lips') * SWEEP.amp * act * Math.sin(6.2832 * SWEEP.hz * LIPS.now() + ph);
}

/** The barbel material's own shader patch (set as material.userData.pre only when LIPS.on; lighting.ts runs it first). */
export function barbelPatch(shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) {
  shader.uniforms.uBrb = LIP_U.uBrb;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aBrb; uniform float uBrb;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += aBrb * uBrb;');
}

/** Gives one barbel mesh geometry its per-vertex sweep offset (body frame): direction sideways of the barbel axis, scaled by length and the squared distance along it. */
export function addSweepAttr(geo: THREE.BufferGeometry, axis: THREE.Vector3, len: number): THREE.BufferGeometry {
  const g = geo.clone(), pos = g.attributes.position, up = new THREE.Vector3(0, 1, 0);
  let side = new THREE.Vector3().crossVectors(axis, up); if (side.lengthSq() < 1e-6) side.set(0, 0, 1); side.normalize();
  const a = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const y = Math.min(1, Math.max(0, pos.getY(i))), w = y * y * len; a[i * 3] = side.x * w; a[i * 3 + 1] = side.y * w; a[i * 3 + 2] = side.z * w; }
  g.setAttribute('aBrb', new THREE.BufferAttribute(a, 3));
  return g;
}

// ---- sucker-mouth oral disc: NOT a mechanism here (run 9) ----
// The pleco / oto models already carry a photo-textured oral disc (papillose pad, rim, teeth patches, corner tabs; see research/bio/sucker-mouth-photos.md and the ventral strip),
// and the swim shader's existing `uBreath` term (swim.ts, driven by userData.breath from crawlSim / cling) already works the mouth region while the fish grazes. A drawn extra disc (run 8) covered the real one and was removed.
