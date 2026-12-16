import { afterEach, describe, expect, it } from 'vitest';
import { PLANT3D, type PlantType } from '../src/art/plants';
import { plant3d, plantGeometry } from '../src/render/plant3d';

// R369: turning the round stalk on must not rearrange a plant. A leaf's texture cell and droop hash on the vertex count before it; the builder keeps that count as the flat stalk would have made it.
const was = { ...plant3d };
afterEach(() => Object.assign(plant3d, was));
const verts = (t: PlantType, on: boolean) => {
  plant3d.roundStalk = on;
  const g = plantGeometry(t, 7, 300, {}, 1), p = g.attributes.position.array, uv = g.attributes.uv?.array;
  const withUv = new Set<string>(), bare = new Set<string>();
  for (let i = 0; i < p.length / 3; i++) {
    const k = `${p[i * 3].toFixed(3)},${p[i * 3 + 1].toFixed(3)},${p[i * 3 + 2].toFixed(3)}`;
    bare.add(k); withUv.add(uv ? `${k},${uv[i * 2].toFixed(4)},${uv[i * 2 + 1].toFixed(4)}` : k);
  }
  return { bare, withUv, n: g.attributes.position.count };
};
describe('round stalk keeps every leaf as it was (R369)', () => {
  const types = (Object.keys(PLANT3D) as PlantType[]).filter(t => PLANT3D[t]!.leaf.pet > 0);
  it.each(types)('%s: blade vertices (position and texture) are the same on and off', t => {
    const off = verts(t, false), on = verts(t, true);
    let hitP = 0, wrongUv = 0;
    for (const k of off.bare) if (on.bare.has(k)) hitP++;
    for (const k of off.withUv) if (on.bare.has(k.split(',').slice(0, 3).join(',')) && !on.withUv.has(k)) wrongUv++;
    expect(hitP / off.bare.size).toBeGreaterThan(0.4); // (the flat strip rows are what is replaced; a tiny leaf is mostly stalk)
    expect(wrongUv).toBe(0); // the same blade vertex carries the same texture coordinate: no leaf got another cell
  });
});
