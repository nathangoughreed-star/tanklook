// lane HS (R213): driftwood as one eroded solid (render/woodsdf.ts)
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { woodLimbs } from '../src/scene/items';
import { woodSolid } from '../src/render/woodsdf';

const radAt = (L: { r0: number; r1: number }, t: number) => L.r0 + (L.r1 - L.r0) * t;
const look = (seed: number) => ({ flute: 0.3, gnarl: 0.3, holes: 0.6, seed, base: new THREE.Color('#7a4632'), light: new THREE.Color('#93583f'), deep: new THREE.Color('#2a1208'), s0: 0 });

describe('woodSolid', () => {
  for (const [variant, size] of [['malaysian', 360], ['mopani', 300], ['redmoor', 420], ['spider', 420]] as const) {
    it(`${variant}: a closed mesh for the thick limbs, thin ones handed back as tubes`, () => {
      const limbs = woodLimbs(variant, 1103, size);
      const { geo, rest, ms } = woodSolid(limbs, radAt, look(1103));
      console.log(variant, 'limbs', limbs.length, 'tubes', rest.length, 'verts', geo?.attributes.position.count, 'tris', (geo?.index?.count ?? 0) / 3, 'ms', Math.round(ms));
      expect(geo).not.toBeNull();
      const p = geo!.attributes.position, n = geo!.attributes.normal;
      for (let i = 0; i < p.count; i += 97) { expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))).toBe(true); expect(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1)).toBeLessThan(1e-3); }
      expect(geo!.index!.count).toBeGreaterThan(3000);
      expect(rest.length).toBeLessThan(limbs.length + 1);
    });
  }
  it('the field is continuous (a jump shows as grid-aligned steps in the mesh)', () => {
    const res = woodSolid(woodLimbs('malaysian', 1103, 360), radAt, look(1103)), f = res.field!, [lo, hi] = res.box!;
    let worst = 0, seed = 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let L = 0; L < 60; L++) {
      const y = lo[1] + (hi[1] - lo[1]) * rnd(), z = lo[2] + (hi[2] - lo[2]) * rnd();
      let prev = f(lo[0], y, z);
      for (let x = lo[0] + 0.05; x < hi[0]; x += 0.05) { const d = f(x, y, z); if (Math.abs(d) < 3) worst = Math.max(worst, Math.abs(d - prev)); prev = d; }
    }
    expect(worst).toBeLessThan(2.5);
  });
});
