// Lane BB1 (R350): ?co2mist. Off: the CO2 diffuser keeps its 60 still grains. On: one fine, dense, slow mist stream from the shared bubble mesh.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { buildGear } from '../src/render/gear3d';
import { co2MistOn } from '../src/scene/co2mistFlag';
import type { TankSetup } from '../src/scene/types';

const noop: any = new Proxy(function () {}, { get: (_t, k) => k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => noop, toDataURL: () => '', addEventListener() {} });
(globalThis as any).document ??= { createElement: canvas };
(globalThis as any).OffscreenCanvas ??= function () { return canvas(); };

const scene = (air: string): TankSetup => {
  const sc = parseScene(JSON.parse(SCENES['planted'])).scene, S = sc.tanks[sc.active];
  S.backdrop = { kind: 'none', depth: 0, seed: 1 } as any; S.water.on = true;
  S.tech = { ...(S.tech ?? {}), filters: undefined, rows: { filter: 'hob', air, uv: 'none', co2: 'pressurized', heater: 'none' } } as TankSetup['tech'];
  return S;
};
const meshes = (S: TankSetup) => buildGear(S, S.tank, []);
const bub = (ms: THREE.Mesh[]) => ms.find(m => m.userData.bubbles);
const clearVerts = (ms: THREE.Mesh[]) => ms.reduce((n, m) => n + (m.userData.bubbles ? 0 : m.geometry.attributes.position.count), 0);
const flag = (v: boolean | undefined) => { (globalThis as any).__co2Mist = v; };
afterEach(() => flag(undefined));

describe('?co2mist (BB1, R350)', () => {
  it('is ON by default (BB4, R363) and reads the URL: ?co2mist=0 / false / off turn it off', () => {
    expect(co2MistOn('')).toBe(true); expect(co2MistOn('?co2mist')).toBe(true); expect(co2MistOn('?x=1')).toBe(true);
    for (const v of ['0', 'false', 'off']) expect(co2MistOn('?co2mist=' + v)).toBe(false);
    flag(false); expect(co2MistOn('?co2mist')).toBe(false); flag(true); expect(co2MistOn('?co2mist=0')).toBe(true);
  });
  it('off: no stream, the 60 still grains stay in the gear mesh', () => {
    flag(false); const off = meshes(scene('none'));
    expect(bub(off)).toBeUndefined();
    flag(true); const on = meshes(scene('none'));
    expect(clearVerts(off)).toBeGreaterThan(clearVerts(on)); // the grains are gone from the merged gear when the stream replaces them
  });
  it('on: a stream much finer, denser and slower than an airstone, rising toward the outlet flow', () => {
    flag(true); const m = bub(meshes(scene('none')))!;
    expect(m).toBeDefined();
    const g = m.geometry, A = g.attributes.aA, B = g.attributes.aB, C = g.attributes.aC;
    expect(A.getW(0)).toBe(2); // mist kind
    expect(B.getY(0)).toBeLessThanOrEqual(1); // grain radius, mm: about 1 mm or less
    expect(C.getX(0)).toBeLessThan(100); // rise, mm/s (an airstone's bubbles: 230)
    const grains = new Set<number>(); for (let i = 0; i < A.count; i++) grains.add(A.getX(i));
    expect(grains.size).toBeGreaterThan(300); // many grains
    expect(g.boundingBox!.max.y).toBeGreaterThan(g.boundingBox!.min.y + 100); // a column up toward the flow
  });
  it('on with an airstone: both streams share the one mesh, the airstone is unchanged', () => {
    flag(false); const a = bub(meshes(scene('airstone')))!; flag(true); const b = bub(meshes(scene('airstone')))!;
    expect(b.geometry.attributes.position.count).toBeGreaterThan(a.geometry.attributes.position.count);
    let kind0a = 0, kind0b = 0; for (let i = 0; i < a.geometry.attributes.aA.count; i++) if (a.geometry.attributes.aA.getW(i) < 2) kind0a++;
    for (let i = 0; i < b.geometry.attributes.aA.count; i++) if (b.geometry.attributes.aA.getW(i) < 2) kind0b++;
    expect(kind0b).toBe(kind0a);
  });
});
