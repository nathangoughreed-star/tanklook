// A frosted film (render.bg = 'frosted', the Performance level's transmission look) makes three (0.170) draw a transmission pass into a render target it creates
// itself: one 4x multisampled, mipmapped, half-float target per (scene, camera), kept in the scene's render state and NEVER disposed. When a tank is rebuilt the old
// Scene is dropped, its render state is garbage collected, but the target's GL texture, framebuffer and multisampled renderbuffer stay allocated: one more
// renderer texture per rebuild of a frosted tank (found by the PX2 rotation isolation: only the iwagumi scene, whose background is frosted, grew the texture
// count, one per load; black background: flat) and, at a full-size canvas, tens of MB of GPU memory.
// three exposes no handle to that target, so this watches the targets three binds while a scene renders (they have an unmistakable signature) and disposes the
// ones a scene created when the app disposes that scene (`releaseTransmission`, called by build.ts `disposeScene`). Nothing visible changes: the scene is gone.
// If the scene is somehow still drawn after release, three simply sets the target up again on the next draw.
import * as THREE from 'three';

const owned = new WeakMap<object, Set<THREE.WebGLRenderTarget>>();
let current: object | null = null;

/** three's transmission target: samples 4, mipmapped, resolve flags off (none of the app's own targets has this combination). */
export function isTransmissionTarget(rt: THREE.WebGLRenderTarget | null | undefined): rt is THREE.WebGLRenderTarget {
  return !!rt && rt.samples === 4 && rt.texture.generateMipmaps && rt.texture.minFilter === THREE.LinearMipmapLinearFilter && rt.resolveDepthBuffer === false && rt.resolveStencilBuffer === false;
}

type Rendererish = { render: (scene: THREE.Object3D, camera: THREE.Camera) => void; setRenderTarget: (rt: THREE.WebGLRenderTarget | null, face?: number, level?: number) => void };

/** Wrap a renderer once: note which scene is rendering and record the transmission targets bound meanwhile. Idempotent. */
export function trackTransmission(r: Rendererish): void {
  const tagged = r as Rendererish & { __txTracked?: boolean };
  if (tagged.__txTracked) return;
  tagged.__txTracked = true;
  const render = r.render.bind(r), setRT = r.setRenderTarget.bind(r);
  r.render = (scene, camera) => {
    const prev = current; current = scene;
    try { render(scene, camera); } finally { current = prev; }
  };
  r.setRenderTarget = (rt, face, level) => {
    if (current && isTransmissionTarget(rt)) { let s = owned.get(current); if (!s) owned.set(current, s = new Set()); s.add(rt); }
    setRT(rt, face, level);
  };
}

/** Dispose the transmission targets three made for this scene (no-op for a scene that never drew a frosted film). Returns how many. */
export function releaseTransmission(scene: object | undefined | null): number {
  const s = scene ? owned.get(scene) : undefined;
  if (!s) return 0;
  for (const rt of s) rt.dispose();
  const n = s.size; owned.delete(scene!);
  return n;
}
