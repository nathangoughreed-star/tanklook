// ER1, "Correction after R387-result-1": the pure and no-browser parts of the three check sets (door rule, saved prefs and the URL off switch, the AR floor lookup).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { isDoorFront, buildTank } from '../src/render/build';
import { addProductStand } from '../src/render/standModel';
import { STAND_PRODUCTS } from '../src/data/stands';
import { roomObjects } from '../src/render/ar';
import { FX, FX_DEFAULT, setFx } from '../src/render/fx';
import { applySavedFx, chooseFx, readPrefs } from '../src/render/fxPrefs';

const noop: any = new Proxy(function () {}, { get: (_t, k) => k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => noop, toDataURL: () => '', addEventListener() {} });
(globalThis as any).document ??= { createElement: canvas };
(globalThis as any).OffscreenCanvas ??= function () { return canvas(); };
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const FOUR = ['noink', 'roomform', 'roomwood', 'roomsoft'] as const;

describe('soft door gap: door fronts only', () => {
  it('the rule needs the caller to say it is a door, and a thin large panel', () => {
    expect(isDoorFront(400, 600, 18, true)).toBe(true);
    expect(isDoorFront(400, 600, 18, false)).toBe(false);      // a back panel, side panel or shelf of the same size
    expect(isDoorFront(400, 600, 30, true)).toBe(false);       // too deep to be a door slab
    expect(isDoorFront(100, 600, 18, true)).toBe(false);       // a bar, not a front
  });
  it('every catalogue stand: only the door slabs are marked; back panels (8 mm), inner shelves and side panels never are', () => {
    let doorsSeen = 0, thinUnmarked = 0;
    for (const p of STAND_PRODUCTS) {
      if (!p.look || p.shape === 'bow') continue;
      const calls: { w: number; h: number; d: number; door: boolean }[] = [];
      const mk = (w: number, h: number, d: number, _c: number, _g?: unknown, door?: boolean) => { calls.push({ w, h, d, door: !!door }); return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); };
      const [L, D] = p.fits[0], sp = { L: L * 25.4, D: D * 25.4, top: p.heightIn * 25.4, h: p.heightIn * 25.4 - 20 };
      addProductStand(new THREE.Scene(), p.kind, p.look, sp, mk as never);
      for (const c of calls) {
        if (c.door) { doorsSeen++; expect(c.d, `${p.id}: a marked piece is a thin slab`).toBeLessThanOrEqual(24); }
        else if (c.d <= 24 && c.w >= 120 && c.h >= 120) thinUnmarked++;   // back panels, insets: the old rule would have darkened these edges too
      }
    }
    expect(doorsSeen).toBeGreaterThan(20);
    expect(thinUnmarked).toBeGreaterThan(5);   // the old rule's false positives exist in the catalogue; none of them is marked now
  });
});

describe('saved graphics preferences and the combined URL off switch', () => {
  beforeEach(() => { (globalThis as any).localStorage = mem(); setFx({ ...FX_DEFAULT }); });
  afterEach(() => { delete (globalThis as any).localStorage; delete (globalThis as any).location; vi.resetModules(); });
  it('an explicit off value is saved (it differs from the new default) and is back after a reload; the others stay on', () => {
    chooseFx({ roomform: false, roomwood: false });
    expect(readPrefs()).toMatchObject({ roomform: false, roomwood: false });
    setFx({ ...FX_DEFAULT });                      // a fresh page: the defaults
    expect(FX.roomform).toBe(true);
    applySavedFx();                                // what the app does once at start
    expect(FX.roomform).toBe(false); expect(FX.roomwood).toBe(false); expect(FX.noink).toBe(true); expect(FX.roomsoft).toBe(true);
  });
  it('a person who saved an experiment ON before the flip keeps it; a saved "on" equal to the default is not stored', () => {
    localStorage.setItem('tanklook.fx', JSON.stringify({ roomform: true }));
    expect(readPrefs()).toMatchObject({ roomform: true });
    chooseFx({ noink: true }); expect(readPrefs().noink).toBeUndefined();
  });
  it('?fx=-noink,-roomform,-roomwood,-roomsoft turns all four off at load and beats a saved "on"', async () => {
    (globalThis as any).location = { search: '?fx=-noink,-roomform,-roomwood,-roomsoft' };
    localStorage.setItem('tanklook.fx', JSON.stringify({ noink: true, roomform: true, roomwood: true, roomsoft: true }));
    vi.resetModules();
    const fx = await import('../src/render/fx'), pr = await import('../src/render/fxPrefs');
    for (const k of FOUR) expect(fx.FX[k], k + ' off from the address').toBe(false);
    expect(pr.lockedByUrl()).toEqual(expect.arrayContaining([...FOUR]));
    pr.applySavedFx();
    for (const k of FOUR) expect(fx.FX[k], k + ' still off after the saved prefs are applied').toBe(false);
    expect(fx.FX.caustics).toBe(fx.FX_DEFAULT.caustics);   // nothing else changed
  });
});

describe('AR floor lookup (render/ar.ts finds the room floor by its geometry width 8000)', () => {
  const setup = () => { const sc = parseScene(JSON.parse(SCENES['planted'])).scene, S = sc.tanks[sc.active]; S.person.show = true; S.wall.show = true; S.stand.show = true; return S; };
  it('the floor is found, and the room-only set is the same size, with roomform on and off', () => {
    const found: Record<string, { floors: number; room: number }> = {};
    for (const on of [false, true]) {
      setFx({ roomform: on, noink: on, roomwood: on, roomsoft: on });
      const S = setup(), sc = buildTank({ ...S, units: 'cm' }, S.tank, null).scene, room = roomObjects(sc);
      const floors = room.filter(o => ((o as THREE.Mesh).geometry as unknown as { parameters?: { width?: number } } | undefined)?.parameters?.width === 8000);
      found[String(on)] = { floors: floors.length, room: room.length };
      expect(floors.length, 'roomform ' + on).toBe(1);
    }
    expect(found.true).toEqual(found.false);
  });
});
