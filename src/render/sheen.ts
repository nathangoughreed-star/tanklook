// RR4 (fx sheen): shine on the things outside the water. One small shared reflection texture (a generic room, equirect
// 64 x 32: a window, a lamp, a lit wall, a dark floor) that glossy room materials read ONCE per pixel in
// lighting.ts aqPatch (programs flagged `userData.gloss` only: no other program gets the code or the sampler), with a
// Fresnel lift toward grazing angles; the front pane reads it too (lighting.ts glassFx). Strength per material from
// GLOSS below. The reflection is in world space, so it moves as the camera orbits. Faint on purpose (VF6: Nathan called
// the first pane reflection "washed out").
import * as THREE from 'three';

/** Reflection strength by material kind (the multiplier on the texture; the Fresnel term lifts it at grazing angles). */
export const GLOSS = { gloss: 0.9, satin: 0.5, plastic: 0.3, hood: 0.6 } as const;
/** Stand / hood finish -> strength (0 = matte, no flag). */
export const glossOf = (sheen: 'matte' | 'satin' | 'gloss' | undefined, fallback = 0) => sheen === 'gloss' ? GLOSS.gloss : sheen === 'satin' ? GLOSS.satin : sheen === 'matte' ? 0 : fallback;

const W = 64, H = 32;
let tex: THREE.DataTexture | undefined;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The room as seen from the middle of it: u = azimuth (0.5 = straight toward the viewer, +x to the right), v = elevation (0 down, 1 up). */
export function sheenTexture() {
  if (tex) return tex;
  const d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W, v = (y + 0.5) / H;
    let c = v < 0.38 ? 0.03 + 0.07 * ss(0.1, 0.38, v) : 0.1 + 0.1 * ss(0.38, 0.55, v) + 0.1 * ss(0.55, 1, v); // dark floor, lit wall at eye level, brighter ceiling
    const wa = ss(0.05, 0.02, Math.abs(u - 0.57)) * ss(0.4, 0.5, v) * ss(0.95, 0.85, v); // a tall window (reached by the left of a stand in front view: the lookup slides with position)
    const wb = Math.exp(-(((u - 0.645) / 0.03) ** 2 + ((v - 0.7) / 0.12) ** 2)); // a lamp
    c = Math.min(1, c + 0.9 * wa + 0.7 * wb);
    const o = (y * W + x) * 4; d[o] = Math.round(c * 255); d[o + 1] = Math.round(c * 250); d[o + 2] = Math.round(c * 240); d[o + 3] = 255;
  }
  tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); tex.wrapS = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}
/** The uniform every sheen program shares. */
export const SHEEN_U = { uSheenTex: { get value() { return sheenTexture(); } } as { value: THREE.Texture } };
/** GLSL: the reflection colour for the unit vector `v` (toward the camera), normal `n` and position `p` as a share of the tank's box (world position / uTankMax). */
export const SHEEN_GLSL = 'vec3 aqSheen(vec3 n, vec3 v, vec3 p) { vec3 r = reflect(-v, n); r.x += p.x * 1.9; r.y += 0.5 + p.y * 0.8; /* the room is near, not at infinity: the highlight slides across a flat face */ return texture2D(uSheenTex, vec2(atan(r.x, r.z) * 0.159155 + 0.5, r.y * 0.5 + 0.5)).rgb; }\n';
