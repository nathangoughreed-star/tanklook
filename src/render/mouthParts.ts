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
    const fl = Math.max(0, -p.getY(i) / ry), t = Math.min(1, k + 0.3 * fl);
    const zz = Math.abs(p.getZ(i)) / (ry * 0.55), ao = 0.25 + 0.75 * Math.pow(t, 1.3) * (1 - 0.55 * Math.min(1, zz * zz)) * (1 - 0.35 * Math.max(0, 1 - Math.abs(p.getY(i)) / ry) * 0); // depth occlusion: dark deep in the cavity and toward its sides, lit near the rim and on the floor
    c.push((0.06 + 0.2 * t * t + 0.03 * roof) * ao * 1.0, (0.03 + 0.1 * t * t + 0.02 * roof) * ao * 1.0, (0.034 + 0.1 * t * t + 0.02 * roof) * ao * 1.0);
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
  x.fillStyle = '#2c0509'; x.fillRect(0, 0, 64, 16);
  for (let i = 0; i < 32; i++) { x.fillStyle = i % 3 ? '#5a0e15' : '#40080e'; x.fillRect(i * 2 + 0.3, 0, 1.2, 16); }
  gillTex = new THREE.CanvasTexture(c); gillTex.wrapS = THREE.RepeatWrapping; gillTex.colorSpace = THREE.SRGBColorSpace; return gillTex;
}
/** Adds the mouth lining and the gill chamber to `grp` (the fish's unit-frame group), once; `src` = a body mesh of that group, whose per-draw hook (channels -> uniforms) they reuse.
 *  aRig 0.6 / 0.7 tell the vertex stage (mouth.ts) to collapse the part while the mouth / the cover is shut, so the closed fish is exactly today's. */
export function addMouthParts(grp: THREE.Group, a: MouthAnatomy, src: THREE.Mesh, withMouth = true) {
  if (grp.userData.moParts) return; grp.userData.moParts = true;
  const X = (px: number) => px / a.W - 0.5, Y = (py: number) => (a.H / 2 - py) / a.W;
  const one = (key: string, cx: number, cy: number, rx: number, ry: number, rz: number, rig: number, mat: THREE.MeshBasicMaterial, colours: boolean) => {
    let g = shared.get(key); if (!g) { g = new THREE.SphereGeometry(1, 20, 12); if (colours) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), m = 1 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z), 1e-6), k = 1 + 0.3 * (m - 1); q.setXYZ(i, x * k, y * k, z * k); } }     g.scale(rx, ry, rz); // the mouth lining is a rounded box, not a ball: it fills the corners of the hole (no black slivers)
    g.translate(cx, cy, 0); g.setAttribute('aRig', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(rig), 1)); if (colours) liningColours(g, cx, rx, ry); g.userData.keep = true; shared.set(key, g); }
    mat.userData.swim = true; mat.userData.fish = true; mat.userData.moLining = true;
    const mesh = new THREE.Mesh(g, mat);
    mesh.onBeforeRender = src.onBeforeRender; mesh.frustumCulled = false; grp.add(mesh); return mesh;
  };
  const [lx, ly] = a.lipFront, [cx, cy] = a.corner;
  const km = Math.hypot(lx - cx, ly - cy) / 93; // MG5: every size below was measured on the oscar (lip-to-corner 93 px of its 1024 sheet); other species scale with their own mouth
  // the mouth lining sits behind the lips, between the corner and the front of the head; the gill chamber under the cover, red (gill filaments)
  if (withMouth) one(a.art + ':mouth', X((lx + cx) / 2 - 10 * km), Y((ly + cy) / 2 + 2 * km), 0.071 * km * 1024 / a.W, 0.07 * km * 1024 / a.W, 0.06 * km * 1024 / a.W, 0.6, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), true); // BackSide: we look at the far inner wall of the cavity (concave), not at a pink ball
  const kg = Math.sqrt((a.gillY[1] - a.gillY[0]) / 198); // oscar: the cover is 198 px tall on its sheet
  const gx = (a.gillRear[1] + a.gillHinge[1]) / 2, gy = (a.gillY[0] + a.gillY[1]) / 2;
  const kr = kg; // MG6: kept as kg (a bigger chamber poked out under the belly)
  one(a.art + ':gill', X(gx - 22 * kg), Y(gy), 0.03 * kr * 1024 / a.W, 0.085 * kr * 1024 / a.W, 0.026 * kr * 1024 / a.W, 0.7, new THREE.MeshBasicMaterial({ map: filaments() }), false);
  if (kg < 0.9) { // MG6: on a small fish the slit's low end runs out to the silhouette; a second small chamber there backs it (nothing but water showed through at 25-50 %); the oscar is unchanged
    const bx = a.gillRear[a.gillRear.length - 1], by = a.gillY[0] + 0.8 * (a.gillY[1] - a.gillY[0]);
    one(a.art + ':gill2', X(bx - 6 * kg), Y(by), 0.022 * kr * 1024 / a.W, 0.03 * kr * 1024 / a.W, 0.024 * kr * 1024 / a.W, 0.7, new THREE.MeshBasicMaterial({ map: filaments() }), false);
  }
  if (withMouth && typeof location !== 'undefined' && location.search.includes('teeth=1')) { // teeth (OFF by default for now, review 2026-12-01: details distract from the lips, jaw and cavity): rows along the mouth line (lower row 0.8, upper 0.9)
    const lineY = (x: number) => { const fx = X(lx), fy = Y(ly), sl = (Y(cy) - fy) / (X(cx) - fx), d = x - fx; return fy + 0.5 * sl * d + 0.5 * sl / (X(cx) - fx) * d * d; };
    for (const [up, rig] of [[false, 0.8], [true, 0.9]] as const) {
      const m = new THREE.MeshBasicMaterial({ color: 0xe8dccb }); m.userData.swim = true; m.userData.fish = true; m.userData.moLining = true;
      const t = new THREE.Mesh(teethGeo(X(lx), lineY, up, rig), m); t.onBeforeRender = src.onBeforeRender; t.frustumCulled = false; grp.add(t);
    }
  }
  applyLighting(grp as unknown as THREE.Scene); // lazily added parts miss the viewer's scene-wide lighting + swim patch: the collapse and the lit look come from it
}
