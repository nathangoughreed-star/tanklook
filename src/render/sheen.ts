// RR4 (fx sheen): shine on the things outside the water. One small shared reflection texture (a generic room, equirect
// 64 x 32: a window, a lamp, a lit wall, a dark floor) that glossy room materials read ONCE per pixel in
// lighting.ts aqPatch (programs flagged `userData.gloss` only: no other program gets the code or the sampler), with a
// Fresnel lift toward grazing angles; the front pane reads it too (lighting.ts glassFx). Strength per material from
// GLOSS below. The reflection is in world space, so it moves as the camera orbits. Faint on purpose (VF6: Nathan called
// the first pane reflection "washed out").
import * as THREE from 'three';

/** Reflection strength by material kind (the multiplier on the texture; the Fresnel term lifts it at grazing angles). */
export const GLOSS = { gloss: 0.55, satin: 0.28, plastic: 0.18, hood: 0.35 } as const;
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
    let c = v < 0.38 ? 0.1 + 0.15 * ss(0.1, 0.38, v) : 0.3 + 0.25 * ss(0.38, 0.55, v) + 0.2 * ss(0.55, 1, v); // dark floor, lit wall at eye level, brighter ceiling
    const wa = ss(0.1, 0.04, Math.abs(u - 0.33)) * ss(0.36, 0.42, v) * ss(0.72, 0.62, v); // a window down the left, at eye level and a little below (what a vertical face shows from a front view)
    const wb = Math.exp(-(((u - 0.66) / 0.09) ** 2 + ((v - 0.5) / 0.08) ** 2)); // a lamp on the right
    c = Math.min(1, c + 0.8 * wa + 0.6 * wb);
    const o = (y * W + x) * 4; d[o] = Math.round(c * 255); d[o + 1] = Math.round(c * 250); d[o + 2] = Math.round(c * 240); d[o + 3] = 255;
  }
  tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); tex.wrapS = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}
/** The uniform every sheen program shares. */
export const SHEEN_U = { uSheenTex: { get value() { return sheenTexture(); } } as { value: THREE.Texture } };
/** GLSL: the reflection colour for the unit view-to-surface vector `v` (toward the camera) and normal `n`. */
export const SHEEN_GLSL = 'vec3 aqSheen(vec3 n, vec3 v) { vec3 r = reflect(-v, n); return texture2D(uSheenTex, vec2(atan(r.x, r.z) * 0.159155 + 0.5, r.y * 0.5 + 0.5)).rgb; }\n';
