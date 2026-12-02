// Substrate test dish (lane TV1, R265; Nathan 2026-12-02: dragging a custom blend's sliders redrew the whole tank, ~1 s a tick
// on a 24 x 12 in tank with 3D gravel). A small round dish of the draft blend on its own renderer, orbited by dragging, redrawn
// as the sliders move; Apply writes the blend to the tank (shell/testDish.tsx). Loaded only when the dish is opened.
//
// The dish is built with the tank's own ground code (render/build.ts addSubstrate: the painted ground, the blend shader, the 3D
// grains, the cut face at the glass) for a round "tank" the size of the dish, then set down at the middle of the real tank's
// floor, in the real tank's coordinates. The lit shader's uniforms (LU) are the real tank's, set for it just before each draw,
// so the dish is lit by the same lamps from the same place and filtered by the same water colour as the tank's centre: what
// Apply gives is what the dish showed. Cast shadows are off while the dish draws (the tank's rocks are not in the dish).
import * as THREE from 'three';
import { addSubstrate, disposeScene } from './build';
import { applyLighting, setLightUniforms, setWaterUniforms } from './lighting';
import { CAST } from './castShadow';
import { groundHeight } from '../scene/terrain';
import type { SubstrateBlend, Tank, TankSetup } from '../scene/types';

const IN = 25.4, FOV = 30, PITCH_MIN = 0.12, PITCH_MAX = 1.45, YAW0 = 0, PITCH0 = 0.62;

/** Dish diameter (mm): 6 in, or 9 in when the blend has grains of 5/8 in and up (a few dozen pebbles would not read as a bed). */
export function dishSize(b: SubstrateBlend) {
  const big = Math.max(...b.grains.map(g => (g.size ? Math.max(...g.size) : g.grain === 'pebble' ? 16 : 0)));
  return big >= 15 ? 9 * IN : 6 * IN;
}

/** The ruler beside the dish: `inches` long, 3/4 in wide, 1/8 in ticks, numbered every inch (US units). */
function ruler(inches: number): THREE.Mesh {
  const ppi = 96, w = inches * ppi + 24, h = 0.75 * ppi, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1b1b1b'; g.fillStyle = '#1b1b1b'; g.lineWidth = 2;
  for (let k = 0; k <= inches * 8; k++) {
    const x = 12 + k * ppi / 8, len = k % 8 === 0 ? 0.45 : k % 4 === 0 ? 0.3 : k % 2 === 0 ? 0.2 : 0.12;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, len * ppi); g.stroke();
  }
  g.font = `bold ${Math.round(ppi * 0.2)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom';
  for (let i = 0; i <= inches; i++) g.fillText(String(i), 12 + i * ppi + (i === 0 ? 4 : 0), h - 6);
  g.textAlign = 'left'; g.fillText('in', 12 + inches * ppi - ppi * 0.42, h - 6);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / ppi * IN, h / ppi * IN), new THREE.MeshBasicMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2;
  m.userData.ruler = true;
  return m;
}

/** The glass dish: a clear wall a little taller than the bed, a brighter rim, and its base. Unlit, like the tank's glass. */
function dishGlass(d: number, bed: number): THREE.Object3D {
  const g = new THREE.Group(), r = d / 2 + 1.5, h = bed + 0.5 * IN;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xe6f2f4, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }));
  wall.position.y = h / 2; wall.renderOrder = 5;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 1.2, 8, 96), new THREE.MeshBasicMaterial({ color: 0xf4fbfc, transparent: true, opacity: 0.45, depthWrite: false }));
  rim.rotation.x = Math.PI / 2; rim.position.y = h; rim.renderOrder = 6;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r + 1, r + 1, 2, 96), new THREE.MeshBasicMaterial({ color: 0xcfe2e6, transparent: true, opacity: 0.3, depthWrite: false }));
  base.position.y = -1; base.renderOrder = 4;
  for (const o of [wall, rim, base]) { o.userData.nolight = true; g.add(o); }
  return g;
}

export class TestDish {
  readonly canvas = document.createElement('canvas');
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(FOV, 1, 1, 20000);
  private bed?: THREE.Scene;
  private extras = new THREE.Group();
  private centre = new THREE.Vector3();
  private size = 6 * IN;
  yaw = YAW0;
  pitch = PITCH0;
  zoom = 1;
  private queued = false;
  private S?: TankSetup;
  private T?: Tank;
  private ro: ResizeObserver;
  /** How long the last redraw of the bed took (ms): the build, then the first draw. */
  lastMs = { build: 0, draw: 0 };

  /** Throws if WebGL is unavailable. */
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;
    this.renderer.setClearColor(0x1d2328);
    this.canvas.className = 'dishcanvas';
    this.canvas.title = 'Drag to turn, scroll to zoom, double-click for the starting view';
    this.scene.add(this.extras);
    let drag: { x: number; y: number; id: number } | null = null;
    this.canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      this.yaw -= (e.clientX - drag.x) * 0.01;
      this.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, this.pitch + (e.clientY - drag.y) * 0.01));
      drag.x = e.clientX; drag.y = e.clientY; this.draw();
    });
    const end = () => { drag = null; };
    this.canvas.addEventListener('pointerup', end); this.canvas.addEventListener('pointercancel', end);
    this.canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoom = Math.max(0.3, Math.min(2.2, this.zoom * Math.exp(e.deltaY * 0.0012))); this.draw(); }, { passive: false });
    this.canvas.addEventListener('dblclick', () => { this.yaw = YAW0; this.pitch = PITCH0; this.zoom = 1; this.draw(); });
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(this.canvas);
  }

  /**
   * Lay the bed afresh with blend `b`, for tank setup S (its lights, water, roughness and depth at the middle of the floor).
   * Synchronous; returns the build time (ms).
   */
  setBlend(S: TankSetup, b: SubstrateBlend): number {
    const t0 = performance.now(), T = S.tank, d = dishSize(b);
    // the bed as deep as the tank's ground at the middle (the lamps are as far above it), 3/4 to 2 in
    const depth = Math.min(2 * IN, Math.max(0.75 * IN, groundHeight(S, T, T.L / 2, T.D / 2)));
    const mT: Tank = { L: d, D: d, H: 6 * IN, shape: 'round' };
    const mS: TankSetup = {
      ...S, tank: mT, items: [], fish: [], patches: [], terrain: { ...S.terrain, on: false },
      substrate: { ...S.substrate, show: true, type: 'custom', custom: b, fl: depth, fr: depth, bl: depth, br: depth, litter: undefined },
      render: { ...S.render, beams: false },
    };
    const bed = new THREE.Scene();
    addSubstrate(bed, mS, mT);
    applyLighting(bed);
    // into the real tank's frame: the dish's middle on the middle of the real floor
    const off = new THREE.Vector3(T.L / 2 - d / 2, 0, -(T.D / 2 - d / 2));
    bed.position.copy(off);
    if (this.bed) { this.scene.remove(this.bed); disposeScene(this.bed); }
    this.bed = bed; this.scene.add(bed);
    if (d !== this.size || !this.extras.children.length || this.S?.tank !== T) {
      this.extras.traverse(o => ((o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined)?.map?.dispose()); disposeScene(this.extras); this.extras.clear();
      const glass = dishGlass(d, depth); glass.position.set(T.L / 2, 0, -T.D / 2); this.extras.add(glass);
      const r = ruler(d >= 9 * IN ? 4 : 3); r.position.set(T.L / 2, 0.3, -T.D / 2 + d / 2 + 0.75 * IN); this.extras.add(r);
      applyLighting(this.scene);
    }
    this.size = d; this.S = S; this.T = T;
    this.centre.set(T.L / 2, depth * 0.5, -T.D / 2 + 0.18 * d); // a little toward the ruler, so both are in frame
    this.lastMs.build = performance.now() - t0;
    this.draw();
    return this.lastMs.build;
  }

  /** Draw on the next frame (coalesces drags and slider ticks). */
  draw() {
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => { this.queued = false; const t = performance.now(); this.render(); this.lastMs.draw = performance.now() - t; });
  }

  private render() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, S = this.S, T = this.T;
    if (!S || !T || !w || !h) return;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    const dist = this.size * 2.4 * this.zoom / Math.min(1, this.cam.aspect), cp = Math.cos(this.pitch);
    this.cam.position.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp).multiplyScalar(dist).add(this.centre);
    this.cam.lookAt(this.centre);
    this.cam.near = Math.max(1, dist * 0.05); this.cam.far = dist * 20;
    this.cam.updateProjectionMatrix();
    // the real tank's lamps and water (the viewer sets them per view each frame; set here for this tank), no cast shadows
    setLightUniforms(T, S.light, S.lid, false, S); setWaterUniforms(T, S.water, S.render.pop, S.condition);
    const cast = CAST.uCastOn.value; CAST.uCastOn.value = 0;
    try { this.renderer.render(this.scene, this.cam); } finally { CAST.uCastOn.value = cast; }
  }

  dispose() {
    this.ro.disconnect();
    if (this.bed) disposeScene(this.bed);
    disposeScene(this.extras);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

