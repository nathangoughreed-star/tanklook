import { afterEach, describe, expect, it } from 'vitest';
import { PLANT3D, type PlantType } from '../src/art/plants';
import { plant3d, plantGeometry } from '../src/render/plant3d';
import { roundStalkOn, roundStalkV1, stalkDia, stalkDims } from '../src/scene/roundstalkFlag';

// Lane PL4 (R356): ?roundstalk draws a petiole leaf's bare stalk as a thin round tube. Off must be byte-identical to origin/main (hashes below were taken from main before the change).
function geoHash(g: { attributes: Record<string, { array: ArrayLike<number>; count: number }>; index: { array: ArrayLike<number> } | null }) {
  let h = 2166136261 >>> 0;
  const eat = (a: ArrayLike<number>) => { const u = new Uint32Array(new Float32Array(a as ArrayLike<number> as number[]).buffer); for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619) >>> 0; } };
  for (const k of Object.keys(g.attributes).sort()) eat(g.attributes[k].array);
  if (g.index) eat(g.index.array);
  return { n: g.attributes.position.count, h };
}
const TYPES: PlantType[] = ['sword', 'crypt', 'anubias', 'fern', 'lotus', 'lettuce'];
const HASHES: Record<string, { n: number; h: number }> = {
  // PL9 (2026-12-13): re-pinned deliberately: the leaf atlas was re-packed (nine new types), so every textured plant's uv moved (sword, crypt, anubias, fern, lettuce: uv only, verified by hashing without uv); lotus and lettuce now carry a texture.
  sword: { n: 10368, h: 4280410564 }, crypt: { n: 7920, h: 1613197833 }, anubias: { n: 2979, h: 3076135387 },
  fern: { n: 3375, h: 2321602650 }, lotus: { n: 3773, h: 3295219368 }, lettuce: { n: 20416, h: 1769244434 },
};
const was = { ...plant3d };
afterEach(() => Object.assign(plant3d, was));
// PL7 (R369): round stalks are the default now, so the 'off' build forces the flag false; the HASHES above are the flat-sheet (flag off) geometry and are unchanged.
const build = (t: PlantType) => { const was0 = plant3d.roundStalk; plant3d.roundStalk = false; try { return geoHash(plantGeometry(t, 7, 300, {}, 1) as never); } finally { plant3d.roundStalk = was0; } };

describe('?roundstalk (PL4, default on since PL7)', () => {
  it('PL7: default is on; ?roundstalk=0|off|false and window.__roundStalk=false turn it off', () => {
    expect(roundStalkOn('')).toBe(true); expect(roundStalkOn('?roundstalk')).toBe(true); expect(roundStalkOn('?roundstalk=1')).toBe(true);
    for (const v of ['0', 'off', 'false']) expect(roundStalkOn('?roundstalk=' + v)).toBe(false);
    (globalThis as { __roundStalk?: boolean }).__roundStalk = false; expect(roundStalkOn('')).toBe(false);
    delete (globalThis as { __roundStalk?: boolean }).__roundStalk;
    expect(roundStalkV1('?roundstalkv1')).toBe(true); expect(roundStalkV1('')).toBe(false);
    expect(plant3d.roundStalk).toBe(true);
  });
  it('flag off: geometry hashes equal main', () => {
    const got: Record<string, unknown> = {};
    for (const t of TYPES) got[t] = build(t);
    console.log('HASHES', JSON.stringify(got));
    for (const t of TYPES) if (HASHES[t]) expect(got[t]).toEqual(HASHES[t]);
  });
  it('flag on: stalks are tubes, geometry finite', () => {
    const rows: Record<string, string> = {};
    for (const t of Object.keys(PLANT3D) as PlantType[]) {
      if (!(PLANT3D[t]!.leaf.pet > 0)) continue;
      const off = build(t);
      (plant3d as { roundStalk?: boolean }).roundStalk = true;
      const g = plantGeometry(t, 7, 300, {}, 1), on = geoHash(g as never);
      expect(on.h).not.toBe(off.h);
      for (const v of g.attributes.position.array) expect(Number.isFinite(v)).toBe(true);
      (plant3d as { roundStalk?: boolean }).roundStalk = false;
      rows[t] = `${off.n} -> ${on.n}`;
    }
    console.log('VERTS', JSON.stringify(rows));
  });
  it('PL6 taper: diameter never increases from crown to blade, top matches the blade base width, floor holds', () => {
    for (const L of [60, 150, 300, 600]) for (const W of [4, 12, 40]) for (const wB of [0.2, 2, 6, 30]) {
      const { d0, d1 } = stalkDims(L, W, 1, wB);
      expect(d0).toBeGreaterThanOrEqual(1.6); expect(d1).toBeLessThanOrEqual(d0); expect(d1).toBeGreaterThanOrEqual(0.4 * d0);
      if (wB >= 0.4 * d0 && wB <= 0.85 * d0) expect(d1).toBe(wB);
      let prev = Infinity;
      for (let k = 0; k <= 40; k++) { const d = stalkDia(d0, d1, k / 40); expect(d).toBeLessThanOrEqual(prev + 1e-9); prev = d; }
      expect(stalkDia(d0, d1, 0)).toBeCloseTo(d0); expect(stalkDia(d0, d1, 1)).toBeCloseTo(d1);
    }
  });
  it('PL6 new vs old tube: finite, and the V1 override still builds', () => {
    const rows: Record<string, string> = {};
    for (const t of Object.keys(PLANT3D) as PlantType[]) {
      if (!(PLANT3D[t]!.leaf.pet > 0)) continue;
      const off = build(t);
      (plant3d as { roundStalk?: boolean }).roundStalk = true;
      (globalThis as { __roundStalkV1?: boolean }).__roundStalkV1 = true; const old = geoHash(plantGeometry(t, 7, 300, {}, 1) as never);
      (globalThis as { __roundStalkV1?: boolean }).__roundStalkV1 = false; const g = plantGeometry(t, 7, 300, {}, 1), nw = geoHash(g as never);
      for (const v of g.attributes.position.array) expect(Number.isFinite(v)).toBe(true);
      expect(nw.h).not.toBe(old.h);
      (plant3d as { roundStalk?: boolean }).roundStalk = false;
      rows[t] = `${off.n} / ${old.n} / ${nw.n}`;
    }
    console.log('VERTS3', JSON.stringify(rows));
  });
});
