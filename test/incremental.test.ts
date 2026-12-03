// Audit #52-53: which edits may skip the full rebuild. envKey must change for anything the meshes outside the fish and
// items depend on, and stay put for fish / item edits and the values patched in place (lookKey) or set as uniforms.
// That the incremental path then draws the same pixels as a full rebuild is checked in the browser
// (src/render/incrementalCheck.ts: 144 edits over the six examples + a split view, 0 pixels differ).
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildTank, envKey, lookKey, patchLook } from '../src/render/build';
import { emptyScene } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import type { TankSetup } from '../src/scene/types';

const tank = () => structuredClone(emptyScene().tanks[0]);
const changed = (fn: (t: TankSetup) => void) => { const a = tank(), b = tank(); fn(b); return { env: envKey(a) !== envKey(b), look: lookKey(a) !== lookKey(b) }; };

describe('PF3 A6a: planning-only fields', () => {
  it.each([
    ['plantBuy', (t: TankSetup) => { t.plantBuy = { java_fern: 3 }; }],
    ['discoverOn', (t: TankSetup) => { t.discoverOn = ['plants']; }],
    ['constraints', (t: TankSetup) => { t.constraints = { startupUsd: { on: true, value: 500 } }; }],
  ])('%s leaves env and look keys equal', (_n, fn) => expect(changed(fn)).toEqual({ env: false, look: false }));
  it('through a real Store.edit, the key holds for plantBuy / discoverOn / constraints and moves for tank size', () => {
    const st = new Store(), k0 = envKey(st.tank);
    st.edit(t => { t.plantBuy = { java_fern: 2 }; t.discoverOn = ['plants', 'tank']; t.constraints = { monthlyUsd: { on: true, value: 40 } }; });
    expect(envKey(st.tank)).toBe(k0);
    st.edit(t => { t.tank.L += 100; });
    expect(envKey(st.tank)).not.toBe(k0);
  });
  it('locks and the geometry fields still change the env key', () => {
    for (const fn of [
      (t: TankSetup) => { t.locks = { objects: [{ target: 'tank' }] } as never; },
      (t: TankSetup) => { t.tank.L += 100; },
      (t: TankSetup) => { t.water.level -= 0.1; },
      (t: TankSetup) => { t.substrate.type = t.substrate.type === 'tsand' ? 'gravel' as never : 'tsand'; },
      (t: TankSetup) => { t.stand.show = !t.stand.show; },
      (t: TankSetup) => { t.light.height += 50; },
      (t: TankSetup) => { t.brief = { ...(t.brief as object), items: { 'constraints.roomTempC': { value: 22, status: 'hard' } } } as never; }, // room temperature lives in the brief, which stays in the key },
    ]) expect(changed(fn).env).toBe(true);
  });
});

describe('envKey / lookKey', () => {
  it('ignores fish, items, the camera and the uniform-only values', () => {
    for (const fn of [
      (t: TankSetup) => t.fish.push({ id: 1, species: 'neon', x: 100, y: 50, depth: 80, yaw: 0, pitch: 0, roll: 0, bend: 0 }),
      (t: TankSetup) => t.items.push({ id: 1, kind: 'stone', variant: 'seiryu', seed: 1, x: 100, depth: 80, lift: 0, yaw: 0, pitch: 0, tilt: 0, size: 80 }),
      (t: TankSetup) => { t.camera.az += 10; },
      (t: TankSetup) => { t.light.kelvin += 500; t.light.bright = 0.5; t.light.room = 0.2; },
      (t: TankSetup) => { t.light.watts = 45; t.light.tech = 'led-planted'; t.light.par = 120; t.light.mapUnit = 'lux'; },
      (t: TankSetup) => { t.render.pop = 0.9; },
    ]) expect(changed(fn)).toEqual({ env: false, look: false });
  });
  it('sends the colours patched in place to lookKey', () => {
    expect(changed(t => { t.water.color = '#336633'; })).toEqual({ env: false, look: true });
    expect(changed(t => { t.wall.color = '#123456'; })).toEqual({ env: false, look: true });
    expect(changed(t => { t.substrate.custom.grains[0].color = '#123456'; t.substrate.custom.mix = 0.9; })).toEqual({ env: false, look: true });
  });
  it('patches the water volume in and out (built at opacity 0 too, hidden; lane EF2: no rebuild off 0)', () => {
    const a = tank(); a.water.opacity = 0.3;
    for (const o of [0.5, 0]) {
      const b = structuredClone(a); b.water.opacity = o;
      expect(envKey(a)).toBe(envKey(b));
      expect(lookKey(a)).not.toBe(lookKey(b));
    }
    const S = tank(); S.water.opacity = 0;
    const sc = buildTank({ ...S, units: 'cm' }, S.tank, null).scene, vol = () => { let v: THREE.Object3D | undefined; sc.traverse(o => { if (o.userData.waterVol) v = o; }); return v!; };
    // drawn in the first frame (alpha 0, so its program links with the build), hidden after it
    expect(vol().visible).toBe(true); expect(vol().userData.waterVol).toBe('off');
    vol().onAfterRender(null!, sc, null!, null!, null!, null!); expect(vol().visible).toBe(false);
    S.water.opacity = 0.2; patchLook(sc, S); expect(vol().visible).toBe(true);
    S.water.opacity = 0; patchLook(sc, S); expect(vol().visible).toBe(false);
  });
  it('rebuilds for geometry: water level, tank size, substrate grain, stand, light height', () => {
    for (const fn of [
      (t: TankSetup) => { t.water.level = 0.5; },
      (t: TankSetup) => { t.tank.L += 10; },
      (t: TankSetup) => { const c = t.substrate.custom; c.grains = c.grains.length > 1 ? [{ ...c.grains[0], share: 100 }] : [{ ...c.grains[0], share: 70 }, { grain: 'gravel', color: '#6f6556', share: 30 }]; },
      (t: TankSetup) => { t.stand.height += 10; },
      (t: TankSetup) => { t.light.height += 50; },
      (t: TankSetup) => { t.render.beams = !t.render.beams; },
    ]) expect(changed(fn).env).toBe(true);
  });
});
