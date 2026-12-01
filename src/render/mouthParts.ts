// MG2: the dark linings behind the mouth slit and the gill slit (what you see THROUGH the hole in the skin), built from the same landmarks. Two ellipsoids inside the head, rigged
// (aRig = 1: they follow the body's turn and bend), carrying the swim patch so the jaw's swing moves the mouth lining with it. Lazy: only a fish with anatomy loads this.
import * as THREE from 'three';
import type { MouthAnatomy } from '../data/mouthAnatomy';

const shared = new Map<string, THREE.BufferGeometry>();
/** Adds the mouth lining and the gill chamber to `grp` (the fish's unit-frame group), once; `src` = a body mesh of that group, whose per-draw hook (channels -> uniforms) they reuse. */
export function addMouthParts(grp: THREE.Group, a: MouthAnatomy, src: THREE.Mesh) {
  if (grp.userData.moParts) return; grp.userData.moParts = true;
  const X = (px: number) => px / a.W - 0.5, Y = (py: number) => (a.H / 2 - py) / a.W;
  const one = (key: string, cx: number, cy: number, rx: number, ry: number, rz: number, col: number) => {
    let g = shared.get(key); if (!g) { g = new THREE.SphereGeometry(1, 14, 10); g.scale(rx, ry, rz); g.translate(cx, cy, 0); g.setAttribute('aRig', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); g.userData.keep = true; shared.set(key, g); }
    const m = new THREE.MeshBasicMaterial({ color: col }); m.userData.swim = true; m.userData.fish = true;
    const mesh = new THREE.Mesh(g, m); mesh.onBeforeRender = src.onBeforeRender; mesh.frustumCulled = false; grp.add(mesh); return mesh;
  };
  const [lx, ly] = a.lipFront, [cx, cy] = a.corner;
  // the mouth lining sits behind the lips, between the corner and the front of the head; the gill chamber under the cover, red (gill filaments)
  one(a.art + ':mouth', X((lx + cx) / 2 - 12), Y((ly + cy) / 2 + 14), 0.05, 0.045, 0.032, 0x3a1612);
  const gx = (a.gillRear[1] + a.gillHinge[1]) / 2, gy = (a.gillY[0] + a.gillY[1]) / 2;
  one(a.art + ':gill', X(gx - 8), Y(gy), 0.05, 0.1, 0.034, 0x4a0f10);
}
