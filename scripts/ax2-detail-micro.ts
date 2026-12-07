// AX2 R332 micro-timing (JS only, node, no GPU): cost of detailPrep per mesh, uncached (the first build: every mesh recomputes) vs cached (once per fish per render call). Not a benchmark of the app (PX2 owns those).
// Run: npx vite-node scripts/ax2-detail-micro.ts
import * as THREE from 'three';
import { DETAIL, detailPrep, DSTAT } from '../src/render/detailAlloc';
DETAIL.on = true;
const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 1000); cam.position.set(0, 0, 100); cam.updateMatrixWorld();
const scene = new THREE.Scene(); const fish: THREE.Group[] = [];
for (let i = 0; i < 100; i++) { const g = new THREE.Group(); g.position.set(i % 10, i / 10, 0); g.userData = { moTl: 100, roam: { spec: { len: 100 } } }; scene.add(g); fish.push(g); }
scene.updateMatrixWorld(true);
const mk = (frame: number) => ({ info: { render: { frame } }, getViewport: (v: THREE.Vector4) => v.set(0, 0, 986, 802), getPixelRatio: () => 1 });
const MESHES = 11, FR = 400;
for (const uncached of [true, false]) {
  const t0 = performance.now(); DSTAT.full = DSTAT.hit = 0;
  for (let f = 0; f < FR; f++) {
    const r = mk(f + 1);
    for (let m = 0; m < MESHES; m++) for (const g of fish) { if (uncached) (g.userData as Record<string, unknown>).dpxF = undefined; detailPrep(g, r, cam); }
  }
  const ms = (performance.now() - t0) / FR;
  console.log(uncached ? 'uncached' : 'cached  ', ms.toFixed(3), 'ms per frame (100 fish x 11 meshes),', ((ms * 1000) / 100).toFixed(1), 'us per fish; full', DSTAT.full / FR, 'hit', DSTAT.hit / FR);
}
