// R406 fix b: handleAt / standAt (called on every mouse move with no button, only to choose the pointer cursor over a cabinet door handle) need only the ray and the stand,
// not the pick. They used to run hitTest (the ray against every fish and item mesh, no BVH: 50-165 ms per move in the dogfooding trace) and discard it.
// Answers must be unchanged, and the pick must not run.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { Viewer } from '../src/render/viewer';

const mk = (stand: { show: boolean; style: string }) => {
  const cam = new THREE.PerspectiveCamera(40, 1, 1, 5000); cam.position.set(0, 0, 1000); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  const scene = new THREE.Scene(), handle = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20)); handle.userData.handle = true; scene.add(handle);
  const standObj = new THREE.Mesh(new THREE.BoxGeometry(300, 300, 300)); standObj.userData.stand = true; standObj.position.set(0, 0, -200); scene.add(standObj);
  scene.updateMatrixWorld(true);
  const vp = { x: 0, w: 100, y: 0, h: 100, cam, scene, S: { stand } };
  const v = Object.create(Viewer.prototype) as Record<string, unknown>;
  v.host = { getBoundingClientRect: () => ({ left: 0, top: 0 }) }; v.vps = [vp]; v.store = { scene: { tanks: [{}] } }; v.ray = new THREE.Raycaster(); v.pair = null;
  const spy = vi.fn(() => { throw new Error('pick must not run'); }); v.hitTest0 = spy; v.hitTest = spy;
  return { v: v as unknown as Viewer, spy };
};

describe('handleAt / standAt run no pick (R406 fix b)', () => {
  it('centre of the view: on the handle and the stand', () => {
    const { v, spy } = mk({ show: true, style: 'cabinet' });
    expect(v.handleAt(50, 50)).toBe(true); expect(v.standAt(50, 50)).toBe(true); expect(spy).not.toHaveBeenCalled();
  });
  it('off the handle, still on the stand box', () => {
    const { v, spy } = mk({ show: true, style: 'cabinet' });
    expect(v.handleAt(50, 40)).toBe(false); expect(v.standAt(50, 40)).toBe(true); expect(spy).not.toHaveBeenCalled();
  });
  it('no stand shown, a non-cabinet style, or outside every viewport: false', () => {
    expect(mk({ show: false, style: 'cabinet' }).v.handleAt(50, 50)).toBe(false);
    expect(mk({ show: false, style: 'cabinet' }).v.standAt(50, 50)).toBe(false);
    expect(mk({ show: true, style: 'table' }).v.standAt(50, 50)).toBe(false);
    expect(mk({ show: true, style: 'cabinet' }).v.handleAt(500, 50)).toBe(false);
    expect(mk({ show: true, style: 'cabinet' }).v.standAt(500, 50)).toBe(false);
  });
});
