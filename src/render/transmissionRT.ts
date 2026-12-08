// A frosted film (render.bg = 'frosted', the Performance level's transmission look) makes three (0.170) draw a transmission pass into a render target it creates
// itself: one 4x multisampled, mipmapped, half-float target per (scene, camera), kept in the scene's render state and NEVER disposed. When a tank is rebuilt the old
// Scene is dropped, its render state is garbage collected, but the target's GL texture, framebuffer and multisampled renderbuffer stay allocated: one more
// renderer texture per rebuild of a frosted tank (found by the PX2 rotation isolation: only the iwagumi scene, whose background is frosted, grew the texture
// count, one per load; black background: flat) and, at a full-size canvas, tens of MB of GPU memory.
// three exposes no handle to that target, so this watches the targets three binds while a scene renders (they have an unmistakable signature) and disposes the
// ones a scene created when the app disposes that scene (`releaseTransmission`, called by build.ts `disposeScene`). Nothing visible changes: the scene is gone.
// If the scene is somehow still drawn after release, three simply sets the target up again on the next draw.
// The "scene being rendered" is tracked per renderer (a closure in `trackTransmission`), so a second renderer binding a target while the first one is mid-render
// cannot be attributed to the first renderer's scene. The signature is a heuristic about three 0.170: scripts/transmission-guard.mjs drives the real viewer in a
// real browser (frosted scene, repeated replacements, a non-frost control, a two-camera pair) and must be re-run on every three upgrade.
import * as THREE from 'three';

/** Per-renderer counters, readable as `renderer.__tx` (the guard script reads them): transmission targets seen, and released with their scene. */
export type TxStats = { tracked: number; released: number };

// scene -> each transmission target it owns, with the stats of the renderer that bound it (two renderers may draw the same Scene; each is credited for its own targets)
const owned = new WeakMap<object, Map<THREE.WebGLRenderTarget, TxStats>>();

/** three's transmission target: samples 4, mipmapped, resolve flags off (none of the app's own targets has this combination). */
export function isTransmissionTarget(rt: THREE.WebGLRenderTarget | null | undefined): rt is THREE.WebGLRenderTarget {
  return !!rt && rt.samples === 4 && rt.texture.generateMipmaps && rt.texture.minFilter === THREE.LinearMipmapLinearFilter && rt.resolveDepthBuffer === false && rt.resolveStencilBuffer === false;
}

type Rendererish = { render: (scene: THREE.Object3D, camera: THREE.Camera) => void; setRenderTarget: (rt: THREE.WebGLRenderTarget | null, face?: number, level?: number) => void };

/** Wrap a renderer once: note which scene THIS renderer is rendering and record the transmission targets it binds meanwhile. Idempotent. */
export function trackTransmission(r: Rendererish): TxStats {
  const tagged = r as Rendererish & { __tx?: TxStats };
  if (tagged.__tx) return tagged.__tx;
  const stats: TxStats = tagged.__tx = { tracked: 0, released: 0 };
  let current: object | null = null; // this renderer's scene being drawn (per closure, never shared between renderers)
  const render = r.render.bind(r), setRT = r.setRenderTarget.bind(r);
  r.render = (scene, camera) => {
    const prev = current; current = scene;
    try { render(scene, camera); } finally { current = prev; }
  };
  r.setRenderTarget = (rt, face, level) => {
    if (current && isTransmissionTarget(rt)) {
      let o = owned.get(current); if (!o) owned.set(current, o = new Map());
      if (!o.has(rt)) { o.set(rt, stats); stats.tracked++; }
    }
    setRT(rt, face, level);
  };
  return stats;
}

/** Dispose the transmission targets three made for this scene (no-op for a scene that never drew a frosted film). Returns how many. */
export function releaseTransmission(scene: object | undefined | null): number {
  const o = scene ? owned.get(scene) : undefined;
  if (!o) return 0;
  for (const [rt, stats] of o) { rt.dispose(); stats.released++; }
  const n = o.size; owned.delete(scene!);
  return n;
}
