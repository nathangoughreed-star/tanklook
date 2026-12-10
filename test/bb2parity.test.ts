// Lane BB2 (R350): with ?co2mist off (or no CO2 diffuser) the bubble mesh and shader must be the pre-BB1 ones, byte for byte.
// The reference is test/fixtures/bubblesPreBB1.ts = src/render/gear/bubbles.ts at aaf21658b^ (only its import path changed).
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { buildGear } from '../src/render/gear3d';
import { bubbleMesh, type BubbleStream } from '../src/render/gear/bubbles';
import { bubbleMesh as refMesh } from './fixtures/bubblesPreBB1';
import type { TankSetup } from '../src/scene/types';

const noop: any = new Proxy(function () {}, { get: (_t, k) => k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => noop, toDataURL: () => '', addEventListener() {} });
(globalThis as any).document ??= { createElement: canvas };
(globalThis as any).OffscreenCanvas ??= function () { return canvas(); };

const air = (x: number, k = 1): BubbleStream => ({ p: new THREE.Vector3(x, 30, 20), top: 400, rate: 9, rmax: 2.2, spread: 40, k });
const mist: BubbleStream = { p: new THREE.Vector3(150, 60, 10), top: 380, rate: 130, rmax: 0.9, spread: 28, k: 1, mist: { rise: 75, drift: [30, 5] } };
const ATTRS = ['position', 'aOrg', 'aA', 'aB'];
const same = (a: THREE.Mesh, b: THREE.Mesh) => {
  expect(Object.keys(a.geometry.attributes).sort()).toEqual(Object.keys(b.geometry.attributes).sort());
  for (const k of Object.keys(b.geometry.attributes)) expect(Array.from(a.geometry.attributes[k].array as Float32Array), k).toEqual(Array.from(b.geometry.attributes[k].array as Float32Array));
  expect(Array.from(a.geometry.index!.array)).toEqual(Array.from(b.geometry.index!.array));
  expect(a.geometry.boundingBox).toEqual(b.geometry.boundingBox);
  const ma = a.material as THREE.ShaderMaterial, mb = b.material as THREE.ShaderMaterial;
  expect(ma.vertexShader).toBe(mb.vertexShader); expect(ma.fragmentShader).toBe(mb.fragmentShader);
};

describe('BB2: air-only bubbles are exactly the pre-BB1 path', () => {
  for (const valve of [0, 0.4, 1]) it(`air-only tank, valve ${valve}: attributes, indices and shader identical`, () => {
    const st = [air(100), air(260, 0.7)];
    same(bubbleMesh(st, valve)!, refMesh(st, valve)!);
  });
  it('no 12 extra bytes a vertex: no aC attribute without mist', () => {
    expect(bubbleMesh([air(100)], 1)!.geometry.attributes.aC).toBeUndefined();
  });
  it('mixed tank: the airstone stream keeps its seed and vertices; the mist follows it', () => {
    const m = bubbleMesh([air(100), mist], 0.5)!, r = refMesh([air(100)], 0.5)!;
    for (const k of ATTRS) {
      const a = m.geometry.attributes[k].array as Float32Array, b = r.geometry.attributes[k].array as Float32Array;
      expect(Array.from(a.slice(0, b.length)), k).toEqual(Array.from(b));
    }
    const nI = r.geometry.index!.count; expect(Array.from(m.geometry.index!.array.slice(0, nI))).toEqual(Array.from(r.geometry.index!.array));
    expect(m.geometry.attributes.position.count).toBeGreaterThan(r.geometry.attributes.position.count);
    expect(m.geometry.attributes.aC).toBeDefined();
  });
  it('no streams: no mesh, as before', () => { expect(bubbleMesh([], 1)).toBeNull(); expect(refMesh([], 1)).toBeNull(); });
});

const scene = (airRow: string): TankSetup => {
  const sc = parseScene(JSON.parse(SCENES['planted'])).scene, S = sc.tanks[sc.active];
  S.backdrop = { kind: 'none', depth: 0, seed: 1 } as any; S.water.on = true;
  S.tech = { ...(S.tech ?? {}), filters: undefined, rows: { filter: 'hob', air: airRow, uv: 'none', co2: 'pressurized', heater: 'none' } } as TankSetup['tech'];
  return S;
};
const flag = (v: boolean | undefined) => { (globalThis as any).__co2Mist = v; };
afterEach(() => flag(undefined));
const build = (airRow: string) => { const S = scene(airRow); return buildGear(S, S.tank, []); };

describe('BB2: through buildGear, flag off', () => {
  it('airstone tank: the bubble mesh has the original attributes and shader', () => {
    flag(false); const m = build('airstone').find(x => x.userData.bubbles)!;
    expect(m.geometry.attributes.aC).toBeUndefined();
    expect((m.material as THREE.ShaderMaterial).vertexShader).toBe(((refMesh([air(1)], 1)!).material as THREE.ShaderMaterial).vertexShader);
    expect((m.material as THREE.ShaderMaterial).fragmentShader).toBe(((refMesh([air(1)], 1)!).material as THREE.ShaderMaterial).fragmentShader);
  });
  it('no-airstone tank: no bubble draw at all (same draw count as before); flag on adds exactly the one mist draw', () => {
    flag(false); const off = build('none'); expect(off.filter(x => x.userData.bubbles).length).toBe(0);
    flag(true); const on = build('none'); expect(on.filter(x => x.userData.bubbles).length).toBe(1);
  });
  it('mixed tank, flag on: still one bubble draw, airstone vertices unchanged', () => {
    flag(false); const a = build('airstone').find(x => x.userData.bubbles)!;
    flag(true); const ms = build('airstone'); const b = ms.filter(x => x.userData.bubbles);
    expect(b.length).toBe(1);
    const n = a.geometry.attributes.position.count;
    for (const k of ATTRS) expect(Array.from((b[0].geometry.attributes[k].array as Float32Array).slice(0, n * a.geometry.attributes[k].itemSize)), k).toEqual(Array.from(a.geometry.attributes[k].array as Float32Array));
  });
});
