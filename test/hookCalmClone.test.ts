// R406 fix a: hookCalm gives each fish its own copy of every built-in swim material. The copy used to go through Material.clone(), which JSON-copies userData and so
// serializes the Texture a fish body keeps in userData.plain (a canvas PNG encode per fish per build) only for the result to be overwritten on the next statement.
// The result must be identical: same material class and values, same userData (plain still the SAME texture object), no Texture.toJSON call.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { hookCalm, cloneBare } from '../src/render/swim';

const mkRoot = () => {
  const plain = new THREE.Texture(), side = new THREE.Vector2(0.3, 0.75);
  const m = new THREE.MeshBasicMaterial({ color: 0x88aa44, transparent: true, opacity: 0.6, vertexColors: true, alphaToCoverage: true });
  m.userData.swim = true; m.userData.plain = plain; m.userData.side = side; m.userData.clear = 'x';
  const root = new THREE.Group(); for (let k = 0; k < 3; k++) root.add(new THREE.Mesh(new THREE.BufferGeometry(), m));
  return { root, m, plain, side };
};

describe('hookCalm per-fish material copy (R406 fix a)', () => {
  it('does not serialize a texture held in userData', () => {
    const { root, plain } = mkRoot(), spy = vi.spyOn(THREE.Texture.prototype, 'toJSON');
    hookCalm(root);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    const c = (root.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    expect(c.userData.plain).toBe(plain);
  });
  it('gives the same copy as before: one per source material, same values, userData shallow-copied plus perFish', () => {
    const { root, m, plain, side } = mkRoot();
    hookCalm(root);
    const mats = root.children.map(o => (o as THREE.Mesh).material as THREE.MeshBasicMaterial);
    expect(new Set(mats).size).toBe(1);
    const c = mats[0];
    expect(c).not.toBe(m); expect(c.constructor).toBe(m.constructor);
    expect(c.color.getHex()).toBe(m.color.getHex()); expect(c.opacity).toBe(0.6); expect(c.transparent).toBe(true); expect(c.vertexColors).toBe(true); expect(c.alphaToCoverage).toBe(true);
    expect(c.userData).toEqual({ ...m.userData, perFish: true }); expect(c.userData.plain).toBe(plain); expect(c.userData.side).toBe(side);
    expect(m.userData.perFish).toBeUndefined(); // the shared source is not touched
  });
  it('cloneBare leaves the source userData in place (same object) even if clone throws', () => {
    const { m } = mkRoot(), ud = m.userData;
    cloneBare(m); expect(m.userData).toBe(ud);
    const bad = { userData: ud, clone() { throw new Error('x'); } } as unknown as THREE.Material;
    expect(() => cloneBare(bad)).toThrow(); expect(bad.userData).toBe(ud);
  });
  it('the old clone() really did serialize the texture (the test would catch a regression)', () => {
    const { m } = mkRoot(), spy = vi.spyOn(THREE.Texture.prototype, 'toJSON');
    m.clone(); expect(spy).toHaveBeenCalled(); spy.mockRestore();
  });
});
