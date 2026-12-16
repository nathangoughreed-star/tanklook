// Real surfaces for the room (plan RR3, fx `roomtex`): a faint paint texture on the wall and a floor material (wood plank,
// carpet or tile). Build-time DataTextures only (no image files, no per-frame work): they ride the material's `map`, which the
// room lighting (aqPatch) already multiplies like any other map, so there is no shader change, no new program and no draw call.
// World-space: the UVs are written in millimetres over a fixed tile size, so a surface never stretches with ROOM_SPAN.
// Seamless (every noise is periodic over the tile), mipmapped, anisotropic. The stand's grain lives in woodGrain.ts.
import * as THREE from 'three';
import { hash, noise, smooth } from './woodGrain';
import { FX } from './fx';

export type FloorKind = 'wood' | 'carpet' | 'tile';
/** The floor material. Wood by default; `?floor=carpet|tile` previews the others (a UI choice is Nathan's call, not a default). */
export const roomFloor: { kind: FloorKind } = { kind: 'wood' };
try { const q = new URLSearchParams(globalThis.location?.search ?? '').get('floor'); if (q === 'carpet' || q === 'tile' || q === 'wood') roomFloor.kind = q; } catch { /* no page address */ }

/** Tile sizes, mm: the texture repeats every this far. */
const WALL_MM = 1600, WOOD_MM = 1120, CARPET_MM = 500, TILE_MM = 1200;
const cache = new Map<string, THREE.DataTexture>();

function make(key: string, n: number, mm: number, px: (u: number, v: number, x: number, y: number) => [number, number, number]) {
  let t = cache.get(key); if (t) return t;
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [r, g, b] = px((x + 0.5) / n, (y + 0.5) / n, x, y), o = (y * n + x) * 4;
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.userData.mm = mm; t.needsUpdate = true;
  cache.set(key, t); return t;
}
const byte = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v)));
/** A multiplier map (white = no change): the surface colour of the material stays as chosen, the texture only varies it. */
const grey = (k: number): [number, number, number] => [byte(k), byte(k), byte(k)];

/** Wall paint: broad, very faint cloudiness (roller marks / uneven coverage) plus a barely-there speckle. Never lighter than 1, at most ~5 % darker. */
export function wallTexture() {
  return make('wall', 256, WALL_MM, (u, v, x, y) => {
    const cloud = noise(u, v, 3, 3, 11) * 0.6 + noise(u, v, 7, 7, 12) * 0.3 + noise(u, v, 17, 17, 13) * 0.1;
    const roller = noise(u, v, 2, 24, 14) * 0.5; // faint soft streaks across the roll
    const fleck = (hash(x, y, 15) - 0.5) * 0.018;
    return grey(1 - 0.045 * (cloud * 0.8 + roller * 0.2) + fleck - 0.004);
  });
}

/** Floor: the colours themselves (the floor material's colour is white). Wood planks 140 mm wide, staggered butt joints, a warm mid oak. */
export function floorTexture(kind: FloorKind = roomFloor.kind) {
  if (kind === 'carpet') {
    return make('carpet', 256, CARPET_MM, (u, v, x, y) => {
      const k = 0.5 + 0.5 * noise(u, v, 40, 40, 21) * 0.6 + (hash(x, y, 22) - 0.5) * 0.22 + (noise(u, v, 4, 4, 23) - 0.5) * 0.12, base = [150, 140, 128];
      return [byte(base[0] / 255 * (0.62 + 0.5 * k)), byte(base[1] / 255 * (0.62 + 0.5 * k)), byte(base[2] / 255 * (0.62 + 0.5 * k))];
    });
  }
  if (kind === 'tile') {
    return make('tile', 512, TILE_MM, (u, v) => {
      const cells = 2, cu = (u * cells) % 1, cv = (v * cells) % 1, ti = Math.floor(u * cells) * 7 + Math.floor(v * cells) * 13;
      const edge = Math.min(cu, 1 - cu, cv, 1 - cv), grout = 1 - smooth(0.006, 0.011, edge);
      const tone = 0.9 + (hash(ti, 3, 31) - 0.5) * 0.08 + (noise(u, v, 6, 6, 32) - 0.5) * 0.06 + (noise(u, v, 90, 90, 33) - 0.5) * 0.04, k = tone * (1 - grout) + 0.55 * grout;
      return [byte(k * 0.8), byte(k * 0.79), byte(k * 0.77)];
    });
  }
  if (FX.roomwood) { // ER1 (fx roomwood): restrained plank floor: same plank width, much lower seam / gap / tone contrast, fine grain along the plank
    return make('wood-rw', 512, WOOD_MM, (u, v) => {
      const planks = 8, pi = Math.floor(v * planks), pv = (v * planks) % 1, stagger = hash(pi, 5, 41), pu = (u + stagger) % 1;
      const joint = 1 - smooth(0.0, 0.003, Math.min(pu, 1 - pu));
      const plankTone = 0.94 + hash(pi, 6, 42) * 0.12;
      const grain = noise(u, v, 10, planks * 60, 45) * 0.07 + noise(u, v, 3, planks * 14, 46) * 0.05 + noise(u, v, 2, planks * 3, 43 + pi) * 0.04; // long soft streaks
      const gap = 1 - smooth(0.0, 0.02, Math.min(pv, 1 - pv));
      const k = Math.max(0.2, plankTone * (1 - grain) * (1 - 0.28 * joint) * (1 - 0.3 * gap));
      return [byte(k * 0.71), byte(k * 0.57), byte(k * 0.41)];
    });
  }
  return make('wood', 512, WOOD_MM, (u, v) => {
    const planks = 8, pi = Math.floor(v * planks), pv = (v * planks) % 1, stagger = hash(pi, 5, 41), pu = (u + stagger) % 1;
    const joint = 1 - smooth(0.0, 0.004, Math.min(pu, 1 - pu)); // one butt joint per plank per tile, staggered
    const plankTone = 0.86 + hash(pi, 6, 42) * 0.26;
    const warp = noise(u, v, 3, planks, 43 + pi) * 0.6;
    const rings = smooth(0.4, 0.8, (pv * 3 + warp + hash(pi, 7, 44)) % 1) * 0.1;
    const streak = noise(u, v, 18, planks * 40, 45) * 0.12 + noise(u, v, 5, planks * 10, 46) * 0.08;
    const gap = 1 - smooth(0.0, 0.035, Math.min(pv, 1 - pv));
    const k = Math.max(0.2, plankTone * (1 - rings - streak * 0.9) * (1 - 0.6 * joint) * (1 - 0.75 * gap));
    return [byte(k * 0.71), byte(k * 0.57), byte(k * 0.41)];
  });
}

/** World-space UVs for a flat part: positions (x, y or z in mm, after the part's own scale) over the tile size. */
export function setWorldUV(geo: THREE.BufferGeometry, tex: THREE.Texture, scale = 1) {
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2), mm = tex.userData.mm as number;
  // a wall plane stands in x / y, a floor plane (before it is turned flat) also in x / y: u along x, v along y
  for (let i = 0; i < pos.count; i++) { uv[i * 2] = (pos.getX(i) * scale) / mm; uv[i * 2 + 1] = (pos.getY(i) * scale) / mm; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
