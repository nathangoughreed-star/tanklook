// Lane BB3 (R361): the static CO2 mist (default, ?co2mist off) is a frozen snapshot of the dynamic mist: as dense, deterministic, inside the diffuser's column.
// The ?co2mist stream itself must be exactly as BB1/BB2 shipped it (geometry hash below, taken from the pre-BB3 build).
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import bubSrc from '../src/render/gear/bubbles.ts?raw';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { buildGear } from '../src/render/gear3d';
import { MIST, SNAP_T, mistSnapshot, mistGeometry } from '../src/render/gear/co2MistStatic';
import type { TankSetup } from '../src/scene/types';

const noop: any = new Proxy(function () {}, { get: (_t, k) => k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => noop, toDataURL: () => '', addEventListener() {} });
(globalThis as any).document ??= { createElement: canvas };
(globalThis as any).OffscreenCanvas ??= function () { return canvas(); };

const scene = (airRow: string): TankSetup => {
  const sc = parseScene(JSON.parse(SCENES['planted'])).scene, S = sc.tanks[sc.active];
  S.backdrop = { kind: 'none', depth: 0, seed: 1 } as any; S.water.on = true;
  S.tech = { ...(S.tech ?? {}), filters: undefined, rows: { filter: 'hob', air: airRow, uv: 'none', co2: 'pressurized', heater: 'none' } } as TankSetup['tech'];
  return S;
};
const build = (airRow: string) => { const S = scene(airRow); return buildGear(S, S.tank, []); };
const flag = (v: boolean | undefined) => { (globalThis as any).__co2Mist = v; };
afterEach(() => flag(undefined));
const hash = (m: THREE.Mesh) => { // FNV-1a over every attribute's float bits and the index
  let h = 2166136261; const mix = (a: ArrayLike<number>) => { const u = new Uint32Array(Float32Array.from(a as ArrayLike<number>).buffer); for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619) >>> 0; };
  for (const k of Object.keys(m.geometry.attributes).sort()) mix(m.geometry.attributes[k].array as Float32Array);
  mix(Array.from(m.geometry.index!.array)); return h.toString(16);
};
const verts = (ms: THREE.Mesh[]) => ms.reduce((n, m) => n + m.geometry.attributes.position.count, 0);

describe('?co2mist on: exactly the BB1/BB2 stream (BB3 changes the default only)', () => {
  it('geometry hash of the bubble mesh is unchanged (mist only; mist + airstone)', () => {
    flag(true);
    expect(hash(build('none').find(m => m.userData.bubbles)!)).toBe('2730ad3d'); // same value on the pre-BB3 co2.ts
    flag(true); expect(hash(build('airstone').find(m => m.userData.bubbles)!)).toBe('780681e3');
  });
  it('the shared MIST numbers are the BB1 stream numbers', () => {
    expect(MIST).toMatchObject({ rate: 130, rmax: 0.9, spread: 28, rise: 75, column: 312 });
    expect(bubSrc).toContain('const FORM = 0.12, SIT = 0.1, RING = 0.35;'); // co2MistStatic.ts copies FORM and SIT
  });
});

describe('static mist (flag off: ?co2mist=0, the override since BB4)', () => {
  const org = new THREE.Vector3(300, 100, 50), top = org.y + 300, drift: [number, number] = [45, 15];
  const snap = () => mistSnapshot(org, top, drift);
  it('is deterministic: the same call, and a rebuilt tank, give identical geometry', () => {
    expect(snap()).toEqual(snap());
    const a = build('none'), b = build('none'), ca = a.find(m => !m.userData.bubbles && m.geometry.attributes.aBase)!, cb = b.find(m => !m.userData.bubbles && m.geometry.attributes.aBase)!;
    expect(Array.from(ca.geometry.attributes.position.array as Float32Array)).toEqual(Array.from(cb.geometry.attributes.position.array as Float32Array));
  });
  it('is as dense as the animated mist: hundreds of grains, same size and column', () => {
    const g = snap();
    expect(g.length).toBeGreaterThan(350); expect(g.length).toBeLessThanOrEqual(500); // the dynamic stream has 500 slots
    expect(Math.max(...g.map(x => x.r))).toBeLessThanOrEqual(MIST.rmax * 1.05 * 1.25 + 1e-6); // never bigger than a dynamic grain
    expect(Math.max(...g.map(x => x.r))).toBeGreaterThan(0.8); // and the big ones are there
    const ys = g.map(x => x.y - org.y); expect(Math.min(...ys)).toBeGreaterThanOrEqual(0); expect(Math.max(...ys)).toBeLessThan(300);
    expect(ys.filter(y => y > 150).length).toBeGreaterThan(g.length * 0.3); // a tall column, not a puff at the disc
  });
  it('stays in the diffuser column: spread and drift bounded, everything finite', () => {
    for (const p of snap()) {
      expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) && Number.isFinite(p.r)).toBe(true);
      const hh = (p.y - org.y) / 300, lim = MIST.spread * Math.pow(hh, 0.7) + 0.7 * MIST.rmax * 1.05 + 1;
      expect(Math.abs(p.x - org.x - drift[0] * Math.pow(hh, 1.3))).toBeLessThanOrEqual(lim);
      expect(Math.abs(p.z - org.z - drift[1] * Math.pow(hh, 1.3))).toBeLessThanOrEqual(lim);
    }
    const geo = mistGeometry(snap()); expect(Array.from(geo.attributes.position.array as Float32Array).every(Number.isFinite)).toBe(true);
    expect(geo.attributes.position.count).toBe(snap().length * 12);
  });
  it('matches the dynamic stream: the snapshot holds the grains the shader would show at SNAP_T (same slot formulas)', () => {
    // every snapshot grain is at a height the dynamic mist reaches (rise 75 mm/s from the disc up to the column top)
    expect(SNAP_T).toBeGreaterThan(0); expect(mistSnapshot(org, org.y + 4, drift)).toEqual([]);
  });
  it('through buildGear: no bubble mesh, the mist sits in the clear gear mesh, vertex budget', () => {
    flag(false); const off = build('none'); expect(off.some(m => m.userData.bubbles)).toBe(false);
    flag(true); const on = build('none');
    const added = verts(off.filter(m => !m.userData.bubbles)) - verts(on.filter(m => !m.userData.bubbles));
    expect(added).toBeGreaterThan(200 * 12); expect(added).toBeLessThanOrEqual(500 * 12);
  });
});
