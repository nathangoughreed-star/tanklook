// QA22 block 3: a fish with no registered mouth anatomy must not run the lip / gill cut (the shader cut runs when uMoY.w > 0; the
// default Vector4 has w = 1, so a fish with no anatomy used to draw a long pale line across its flank from all-zero landmarks).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { MOUTH_U, mouthDraw } from '../src/render/mouth';
import { FISHU, hookCalm } from '../src/render/swim';

describe('mouth cut is off without anatomy', () => {
  it('the uniform starts with the cut off', () => {
    expect(MOUTH_U.uMoY.value.w).toBe(0);
  });
  it('a fish with anatomy switches it on, the next fish without anatomy switches it off again', () => {
    const a = new Float32Array(45); a[11] = 0.01; a[44] = 1;
    mouthDraw({ moA: a });
    expect(MOUTH_U.uMoY.value.w).toBeCloseTo(0.01);
    mouthDraw({});
    expect(MOUTH_U.uMoY.value.w).toBe(0);
  });
  it('replayed records (later meshes of a fish in one render call) clear the cut and then upload the same anatomy again', () => {
    const on = FISHU.on; FISHU.on = true;
    try {
      const ren = { info: { render: { frame: 1 } } }, a = Float32Array.from({ length: 45 }, (_, i) => i + 1);
      const fish = (moA?: Float32Array) => {
        const g = new THREE.Group(); if (moA) g.userData.moA = moA;
        for (let k = 0; k < 3; k++) { const m = new THREE.MeshBasicMaterial(); m.userData.swim = true; g.add(new THREE.Mesh(new THREE.BufferGeometry(), m)); }
        hookCalm(g); return (k: number) => (g.children[k] as unknown as { onBeforeRender: (r: unknown) => void }).onBeforeRender(ren);
      };
      const withMouth = fish(a), without = fish();
      withMouth(0); without(0);                       // first mesh of each: the direct path, recorded
      withMouth(1); expect(MOUTH_U.uMoY.value.toArray()).toEqual([...a.slice(8, 12)]);
      without(1); expect(MOUTH_U.uMoY.value.w).toBe(0);
      MOUTH_U.uMoA.value.set(0, 0, 0, 0);             // the same anatomy has to be written again, not assumed to be there still
      withMouth(2); expect(MOUTH_U.uMoY.value.toArray()).toEqual([...a.slice(8, 12)]); expect(MOUTH_U.uMoA.value.toArray()).toEqual([...a.slice(0, 4)]);
    } finally { FISHU.on = on; }
  });
});
