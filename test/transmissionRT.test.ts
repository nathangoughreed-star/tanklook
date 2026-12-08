// A frosted film's transmission target (made by three per scene and camera, never disposed by it) is freed with its scene. A fake renderer drives the same
// calls three makes: render(scene) -> setRenderTarget(<transmission target>) -> setRenderTarget(null).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { trackTransmission, releaseTransmission, isTransmissionTarget } from '../src/render/transmissionRT';

// the target three 0.170 builds in renderTransmissionPass (renderer.ts source: samples 4, mipmapped, resolve flags off)
const txTarget = () => new THREE.WebGLRenderTarget(1, 1, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4, resolveDepthBuffer: false, resolveStencilBuffer: false });

const fake = (draw: (scene: THREE.Object3D, bind: (rt: THREE.WebGLRenderTarget | null) => void) => void) => {
  const bound: (THREE.WebGLRenderTarget | null)[] = [];
  const r = { setRenderTarget: (rt: THREE.WebGLRenderTarget | null) => { bound.push(rt); }, render: (scene: THREE.Object3D, _c: THREE.Camera) => draw(scene, rt => r.setRenderTarget(rt)) };
  return { r, bound };
};
const disposals = (rt: THREE.WebGLRenderTarget) => { let n = 0; rt.addEventListener('dispose', () => n++); return () => n; };

describe('transmission target release', () => {
  it('recognises three\'s transmission target and nothing else the app creates', () => {
    expect(isTransmissionTarget(txTarget())).toBe(true);
    expect(isTransmissionTarget(null)).toBe(false);
    expect(isTransmissionTarget(new THREE.WebGLRenderTarget(1, 1))).toBe(false); // viewer.primeRT, plant3d upTarget
    expect(isTransmissionTarget(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, stencilBuffer: true, type: THREE.UnsignedByteType }))).toBe(false); // surface.ts
    expect(isTransmissionTarget(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }))).toBe(false); // arPhoto
  });

  it('disposes the targets a scene made, once, when the scene is released', () => {
    const t1 = txTarget(), t2 = txTarget(), mk = (t: THREE.WebGLRenderTarget) => (scene: THREE.Object3D, bind: (rt: THREE.WebGLRenderTarget | null) => void) => { bind(t); bind(null); void scene; };
    const a = new THREE.Scene(), b = new THREE.Scene(), d1 = disposals(t1), d2 = disposals(t2);
    let which = t1; const { r } = fake((s, bind) => mk(which)(s, bind));
    trackTransmission(r);
    r.render(a, new THREE.PerspectiveCamera()); which = t2; r.render(b, new THREE.PerspectiveCamera());
    which = t1; r.render(a, new THREE.PerspectiveCamera()); // the same scene again binds the same target: recorded once
    expect(releaseTransmission(a)).toBe(1); expect(d1()).toBe(1); expect(d2()).toBe(0); // only scene a's target
    expect(releaseTransmission(a)).toBe(0); expect(d1()).toBe(1); // second release: nothing left
    expect(releaseTransmission(b)).toBe(1); expect(d2()).toBe(1);
  });

  it('ignores the app\'s own targets, targets bound outside a render, and scenes with no film; passes every call through', () => {
    const own = new THREE.WebGLRenderTarget(8, 8), tx = txTarget(), dOwn = disposals(own), dTx = disposals(tx);
    const { r, bound } = fake((_s, bind) => { bind(own); bind(null); });
    trackTransmission(r); trackTransmission(r); // idempotent: one wrapper
    const s = new THREE.Scene();
    r.render(s, new THREE.PerspectiveCamera());
    r.setRenderTarget(tx); // outside any render: not attributed to a scene
    expect(bound).toEqual([own, null, tx]);
    expect(releaseTransmission(s)).toBe(0); expect(dOwn()).toBe(0); expect(dTx()).toBe(0);
    expect(releaseTransmission(undefined)).toBe(0);
  });

  it('two renderers: a target bound on one while the other is mid-render is never attributed to the other\'s scene; counters are per renderer', () => {
    const tA = txTarget(), tB = txTarget(), sceneA = new THREE.Scene(), sceneB = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
    const b = fake((_s, bind) => { bind(tB); bind(null); });
    const a = fake((_s, bind) => { b.r.render(sceneB, cam); bind(tA); bind(null); }); // renderer B runs synchronously inside renderer A's render
    // a stray bind on renderer B while A is rendering (B not rendering anything): must not land on A's scene
    const stray = txTarget(), dStray = disposals(stray);
    const a2 = fake((_s, bind) => { b.r.setRenderTarget(stray); bind(tA); bind(null); });
    const sA = trackTransmission(a.r), sB = trackTransmission(b.r), sA2 = trackTransmission(a2.r);
    a.r.render(sceneA, cam);
    expect(sA.tracked).toBe(1); expect(sB.tracked).toBe(1);
    expect(releaseTransmission(sceneA)).toBe(1); expect(releaseTransmission(sceneB)).toBe(1);
    expect(sA.released).toBe(1); expect(sB.released).toBe(1);
    const sceneA2 = new THREE.Scene(); a2.r.render(sceneA2, cam);
    expect(releaseTransmission(sceneA2)).toBe(1); expect(dStray()).toBe(0); expect(sA2.tracked).toBe(1); // only tA (bound by A2 itself); B's stray bind was outside any B render
  });

  it('nested renders attribute a target to the scene being drawn at that moment', () => {
    const t = txTarget(), inner = new THREE.Scene(), outer = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
    const { r } = fake((s, bind) => { if (s === outer) r.render(inner, cam); else { bind(t); bind(null); } });
    trackTransmission(r);
    r.render(outer, cam);
    expect(releaseTransmission(outer)).toBe(0); expect(releaseTransmission(inner)).toBe(1);
  });

  it('two renderers drawing the same Scene: each renderer allocations and releases are credited to its own stats', () => {
    const tA = txTarget(), tB = txTarget(), shared = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), dA = disposals(tA), dB = disposals(tB);
    const a = fake((_s, bind) => { bind(tA); bind(null); }), b = fake((_s, bind) => { bind(tB); bind(null); });
    const sA = trackTransmission(a.r), sB = trackTransmission(b.r);
    a.r.render(shared, cam); b.r.render(shared, cam);
    expect(sA.tracked).toBe(1); expect(sB.tracked).toBe(1);
    expect(releaseTransmission(shared)).toBe(2); expect(dA()).toBe(1); expect(dB()).toBe(1);
    expect(sA.released).toBe(1); expect(sB.released).toBe(1); // before the fix: A 2, B 0
    expect(releaseTransmission(shared)).toBe(0);
  });
});
