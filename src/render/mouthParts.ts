// MG2: the dark linings behind the mouth slit and the gill slit (what you see THROUGH the hole in the skin), built from the same landmarks. Two ellipsoids inside the head, rigged
// (aRig = 1: they follow the body's turn and bend), carrying the swim patch so the jaw's swing moves the mouth lining with it. Lazy: only a fish with anatomy loads this.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { applyLighting } from './lighting';
import type { MouthAnatomy } from '../data/mouthAnatomy';

const shared = new Map<string, THREE.BufferGeometry>();
/** Vertex colours for the mouth lining: pink at the rim (front, where the lips are), dark red-brown inside (the throat), a paler pink roof. */
function liningColours(g: THREE.BufferGeometry, cx: number, rx: number, ry: number) {
  const p = g.attributes.position, c: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const f = Math.min(1, Math.max(0, ((p.getX(i) - cx) / rx + 1) / 2)), roof = Math.max(0, (p.getY(i) / ry)) * 0.4, k = Math.pow(f, 1.6); // f 1 = front (rim)
    const fl = Math.max(0, -p.getY(i) / ry), t = Math.min(1, k + 0.45 * fl); // the floor (tongue) is pale like the rim; only the throat behind is dark
    c.push(0.05 + 0.17 * t * t + 0.03 * roof, 0.028 + 0.1 * t * t + 0.02 * roof, 0.03 + 0.1 * t * t + 0.02 * roof);   // pinkish-grey flesh, paler to the front and on the floor, darker in the throat (Nathan's open-mouth photo search, research/screens/MG3/ref)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
}

/** A U of small cone teeth just inside the lips (lower row points up, upper row down): the jaw rows of the photos (tiny pale teeth). `rig` 0.8 = lower (swings with the jaw), 0.9 = upper. */
function teethGeo(xf: number, yl: (x: number) => number, up: boolean, rig: number) {
  const parts: THREE.BufferGeometry[] = [], N = 15;
  for (let i = 0; i < N; i++) {
    const ph = (i / (N - 1) - 0.5) * 2.5, x = xf - 0.028 + 0.024 * Math.cos(ph), z = 0.034 * Math.sin(ph), c = new THREE.ConeGeometry(0.0015, 0.0055, 5, 1);
    if (!up) c.rotateZ(Math.PI); c.translate(x, yl(x) + (up ? -0.003 : 0.003) * (up ? -1 : -1) + (up ? 0.0035 : -0.0035), z); parts.push(c);
  }
  const g = mergeGeometries(parts)!; g.setAttribute('aRig', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(rig), 1)); g.userData.keep = true; return g;
}
let gillTex: THREE.CanvasTexture | undefined;
/** Gill filaments: bright red combs on dark red, thin gaps between (a 64 x 16 canvas wrapped round the chamber, so the lines run like the filaments of the arch). */
function filaments() {
  if (gillTex) return gillTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 16; const x = c.getContext('2d')!;
  x.fillStyle = '#5a0c10'; x.fillRect(0, 0, 64, 16);
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#d02a2c' : '#a01a1e'; x.fillRect(i * 4 + 0.5, 0, 2.6, 16); }
  gillTex = new THREE.CanvasTexture(c); gillTex.wrapS = THREE.RepeatWrapping; gillTex.colorSpace = THREE.SRGBColorSpace; return gillTex;
}
/** Adds the mouth lining and the gill chamber to `grp` (the fish's unit-frame group), once; `src` = a body mesh of that group, whose per-draw hook (channels -> uniforms) they reuse.
 *  aRig 0.6 / 0.7 tell the vertex stage (mouth.ts) to collapse the part while the mouth / the cover is shut, so the closed fish is exactly today's. */
export function addMouthParts(grp: THREE.Group, a: MouthAnatomy, src: THREE.Mesh) {
  if (grp.userData.moParts) return; grp.userData.moParts = true;
  const X = (px: number) => px / a.W - 0.5, Y = (py: number) => (a.H / 2 - py) / a.W;
  const one = (key: string, cx: number, cy: number, rx: number, ry: number, rz: number, rig: number, mat: THREE.MeshBasicMaterial, colours: boolean) => {
    let g = shared.get(key); if (!g) { g = new THREE.SphereGeometry(1, 20, 12); if (colours) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), m = 1 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z), 1e-6), k = 1 + 0.3 * (m - 1); q.setXYZ(i, x * k, y * k, z * k); } } g.scale(rx, ry, rz); // the mouth lining is a rounded box, not a ball: it fills the corners of the hole (no black slivers)
    g.translate(cx, cy, 0); g.setAttribute('aRig', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(rig), 1)); if (colours) liningColours(g, cx, rx, ry); g.userData.keep = true; shared.set(key, g); }
    mat.userData.swim = true; mat.userData.fish = true; mat.userData.moLining = true;
    const mesh = new THREE.Mesh(g, mat);
    mesh.onBeforeRender = src.onBeforeRender; mesh.frustumCulled = false; grp.add(mesh); return mesh;
  };
  const [lx, ly] = a.lipFront, [cx, cy] = a.corner;
  // the mouth lining sits behind the lips, between the corner and the front of the head; the gill chamber under the cover, red (gill filaments)
  one(a.art + ':mouth', X((lx + cx) / 2 - 14), Y((ly + cy) / 2 + 2), 0.066, 0.07, 0.04, 0.6, new THREE.MeshBasicMaterial({ vertexColors: true }), true);
  const gx = (a.gillRear[1] + a.gillHinge[1]) / 2, gy = (a.gillY[0] + a.gillY[1]) / 2;
  one(a.art + ':gill', X(gx - 22), Y(gy), 0.03, 0.085, 0.026, 0.7, new THREE.MeshBasicMaterial({ map: filaments() }), false);
  { // teeth: rows along the mouth line (lower row 0.8, upper 0.9)
    const lineY = (x: number) => { const fx = X(lx), fy = Y(ly), sl = (Y(cy) - fy) / (X(cx) - fx), d = x - fx; return fy + 0.5 * sl * d + 0.5 * sl / (X(cx) - fx) * d * d; };
    for (const [up, rig] of [[false, 0.8], [true, 0.9]] as const) {
      const m = new THREE.MeshBasicMaterial({ color: 0xe8dccb }); m.userData.swim = true; m.userData.fish = true; m.userData.moLining = true;
      const t = new THREE.Mesh(teethGeo(X(lx), lineY, up, rig), m); t.onBeforeRender = src.onBeforeRender; t.frustumCulled = false; grp.add(t);
    }
  }
  applyLighting(grp as unknown as THREE.Scene); // lazily added parts miss the viewer's scene-wide lighting + swim patch: the collapse and the lit look come from it
}
