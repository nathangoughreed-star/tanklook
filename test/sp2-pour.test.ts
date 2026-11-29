// SP2 / R194 (2026-11-27): the Pour brush over the custom terrain grid (src/scene/pour.ts).
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { POUR_COLS, falloff, pourDab, pourGrid, pourMesh, pourStep, pressTool, reposeDeg, settle, smoothAll } from '../src/scene/pour';
import { groundHeight, sampleTerrain, terrainHeight } from '../src/scene/terrain';
import { parseScene } from '../src/scene/validate';
import type { TankSetup } from '../src/scene/types';

const setup = (tank: Partial<TankSetup['tank']> = {}): TankSetup => {
  const s = defaultSetup();
  s.tank = { ...s.tank, L: 900, D: 450, H: 450, ...tank };
  s.substrate = { ...s.substrate, show: true, type: 'white', fl: 25, fr: 25, bl: 25, br: 25 };
  return s;
};
const vol = (h: number[]) => h.reduce((a, v) => a + v, 0);
/** Steepest slope between neighbouring points, degrees. */
const steepest = (t: TankSetup['terrain'], T: TankSetup['tank']) => {
  const { nb } = pourMesh(t, T); let m = 0;
  t.h.forEach((h, i) => { for (const q of nb[i]) m = Math.max(m, Math.atan(Math.abs(h - t.h[q.j]) / q.d) * 180 / Math.PI); });
  return m;
};
/** Pour at one spot for `sec` seconds at 60 frames a second. */
const pile = (s: TankSetup, sec: number, x = 450, d = 225) => {
  const t = pourGrid(s, s.tank), st = { on: true, tool: 'pour' as const, size: 60, flow: 100 };
  for (let k = 0; k < sec * 60; k++) pourStep(t, s.tank, s.substrate, x, d, st, 'pour', 1 / 60);
  return t;
};

describe('Pour brush', () => {
  it('refines the ground onto the pouring grid without changing its shape', () => {
    const s = setup(); s.substrate = { ...s.substrate, fl: 20, fr: 30, bl: 60, br: 80 };
    const t = pourGrid(s, s.tank);
    expect(t.on).toBe(true); expect(t.cols).toBe(POUR_COLS);
    for (const [x, d] of [[100, 50], [450, 225], [800, 400]]) expect(terrainHeight(t, s.tank, x, d)).toBeCloseTo(groundHeight(s, s.tank, x, d), 0);
  });

  it('a dab raises the centre most, easing to nothing at the rim', () => {
    const s = setup(), t = pourGrid(s, s.tank), before = t.h.slice();
    pourDab(t, s.tank, 450, 225, 60, 10);
    const g = (x: number, d: number) => terrainHeight(t, s.tank, x, d) - terrainHeight({ ...t, h: before }, s.tank, x, d);
    expect(g(450, 225)).toBeGreaterThan(8);
    expect(g(480, 225)).toBeLessThan(g(450, 225));
    expect(Math.abs(g(600, 225))).toBeLessThan(0.5);
    expect(falloff(0, 10)).toBe(1); expect(falloff(10, 10)).toBe(0);
  });

  it('scoop lowers the ground but never below a thin layer', () => {
    const s = setup(), t = pourGrid(s, s.tank);
    for (let k = 0; k < 50; k++) pourDab(t, s.tank, 450, 225, 60, 10, true);
    expect(Math.min(...t.h)).toBeGreaterThanOrEqual(0);
    expect(terrainHeight(t, s.tank, 450, 225)).toBeLessThan(10);
  });

  it('settling keeps the volume and holds slopes to the angle of repose', () => {
    const s = setup(), t = pourGrid(s, s.tank);
    for (let k = 0; k < 10; k++) pourDab(t, s.tank, 450, 225, 30, 20); // a steep spike
    const v0 = vol(t.h);
    expect(steepest(t, s.tank)).toBeGreaterThan(50);
    settle(t, s.tank, 30, 400);
    expect(vol(t.h)).toBeCloseTo(v0, 3);
    expect(steepest(t, s.tank)).toBeLessThan(33);
  });

  it('sand slumps flatter than gravel, soil holds the steepest bank', () => {
    const sand = setup(), gravel = setup(), soil = setup();
    gravel.substrate.type = 'gravel'; soil.substrate.type = 'soil';
    expect(reposeDeg(sand.substrate)).toBeLessThan(reposeDeg(gravel.substrate));
    expect(reposeDeg(gravel.substrate)).toBeLessThan(reposeDeg(soil.substrate));
    const peak = (s: TankSetup) => terrainHeight(pile(s, 3), s.tank, 450, 225);
    expect(peak(sand)).toBeLessThan(peak(gravel));
    expect(peak(gravel)).toBeLessThan(peak(soil));
  });

  it('a custom blend settles by its grains, weighted by share', () => {
    const s = setup(); s.substrate.type = 'custom';
    s.substrate.custom = { grains: [{ grain: 'sand', color: '#ccbb99', share: 50 }, { grain: 'gravel', color: '#887766', share: 50 }], mix: 0.5 };
    expect(reposeDeg(s.substrate)).toBeCloseTo(34, 0);
  });

  it('smoothing lowers a peak and keeps roughly the volume', () => {
    const s = setup(), t = pourGrid(s, s.tank);
    pourDab(t, s.tank, 450, 225, 40, 40);
    const p0 = Math.max(...t.h), v0 = vol(t.h);
    smoothAll(t, s.tank);
    expect(Math.max(...t.h)).toBeLessThan(p0);
    expect(Math.abs(vol(t.h) - v0) / v0).toBeLessThan(0.02);
  });

  it('Shift flips pour and scoop, never smooth', () => {
    expect(pressTool('pour', true)).toBe('scoop'); expect(pressTool('scoop', true)).toBe('pour');
    expect(pressTool('smooth', true)).toBe('smooth'); expect(pressTool('pour', false)).toBe('pour');
  });

  it('pours on round, bowl and pie tanks (radial grids) with finite heights', () => {
    for (const tk of [{ L: 600, D: 600, H: 600, shape: 'round' }, { L: 400, D: 400, H: 350, shape: 'bowl' }, { L: 700, D: 500, H: 450, shape: 'pie' }] as const) {
      const s = setup(tk as never), t = pile(s, 1, tk.L / 2, tk.D / 2);
      expect(t.h.every(Number.isFinite)).toBe(true);
      expect(Math.max(...t.h)).toBeGreaterThan(30);
    }
  });

  it('a poured file saves and loads its fine grid; a 25-point file loads unchanged', () => {
    const s = setup(); s.terrain = pile(s, 1);
    const back = parseScene({ version: 9, tanks: [s] }).scene.tanks[0].terrain;
    expect(back.cols).toBe(POUR_COLS); expect(back.h.length).toBe(s.terrain.h.length);
    const old = setup(); old.terrain = sampleTerrain(old, old.tank, 25);
    const back2 = parseScene({ version: 9, tanks: [old] }).scene.tanks[0].terrain;
    expect(back2.cols).toBe(25); expect(back2.h).toEqual(old.terrain.h);
  });
});
