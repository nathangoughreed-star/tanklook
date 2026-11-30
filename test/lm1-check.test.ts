// @ts-nocheck (uses node:fs; the repo tsconfig has no node types)
// Lane LM1 (R229): runs every scenario of research/light/lm1-reference.json through lightEnv (the model as shipped, generic
// fixture, no PAR override) and writes research/light/lm1-sim.json. Validation only: no model number is tuned or asserted.
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { WATERLINE_GAP } from '../src/scene/physics';
import { bandsAt, lightEnv, lightOut, parOf } from '../src/scene/lightout';
import type { TankSetup } from '../src/scene/types';

const IN = 25.4;
interface Sc { id: string; compare: number; fixture: string; group: string; parLow: number; parHigh: number; sim: { type: 'led' | 'tube' | 'spot'; tech: string; watts: number; count?: number; tankIn: [number, number, number]; waterDepthIn: number; heightAboveWaterIn: number; measure: 'center' | 'substrate-mean' | 'center-at-depth' | 'center-in-air'; atDepthIn?: number; cone?: number } }

describe('LM1 sim vs reference', () => {
  it('runs every scenario', () => {
    const ref = JSON.parse(readFileSync('research/light/lm1-reference.json', 'utf8')) as { scenarios: Sc[] };
    const base = parseScene(SCENES.planted).scene.tanks[0] as TankSetup;
    const out = ref.scenarios.map(s => {
      const m = s.sim, [L, D] = [m.tankIn[0] * IN, m.tankIn[1] * IN];
      const H = m.waterDepthIn * IN + WATERLINE_GAP;
      const S: TankSetup = structuredClone(base);
      S.tank = { L, D, H, shape: 'rect' } as TankSetup['tank']; S.lid = m.lid ?? 'open'; S.water = { ...S.water, on: m.measure !== 'center-in-air', level: 1, opacity: 0 };
      S.substrate = { ...S.substrate, show: false }; S.items = []; delete (S as { terrain?: unknown }).terrain;
      Object.assign(S.light, { type: m.type, tech: m.tech, watts: m.watts, count: m.count ?? 1, rows: 1, pattern: 'grid', spacing: 0, height: m.heightAboveWaterIn * IN - WATERLINE_GAP, mount: 'legs' });
      delete S.light.product; delete S.light.par; if (m.cone) S.light.cone = m.cone;
      const env = lightEnv(S)!, ys = env.ys, mid: [number, number, number] = [L / 2, 0, -D / 2];
      let ours: number;
      if (m.measure === 'center') ours = parOf(bandsAt(env, [L / 2, 0.5, -D / 2]));
      else if (m.measure === 'substrate-mean') ours = lightOut(S)!.mean;
      else if (m.measure === 'center-at-depth') ours = parOf(bandsAt(env, [L / 2, ys - (m.atDepthIn ?? 0) * IN, -D / 2]));
      else { env.walls = null; ours = parOf(bandsAt(env, [L / 2, H + m.heightAboveWaterIn * IN - WATERLINE_GAP - (m.atDepthIn ?? 0) * IN, -D / 2])); } // in air: atDepthIn = distance below the lamp plane, no glass
      const mean = lightOut(S)?.mean ?? NaN, exp = s.compare, errPct = Math.round((ours / exp - 1) * 100);
      const inRange = ours >= s.parLow && ours <= s.parHigh;
      void mid;
      return { id: s.id, group: s.group, fixture: s.fixture, watts: m.watts, tech: m.tech, depthIn: m.atDepthIn ?? m.waterDepthIn, ours: Math.round(ours * 10) / 10, substrateMean: Math.round(mean * 10) / 10, expected: [s.parLow, s.parHigh], errPct, inRange };
    });
    writeFileSync('research/light/lm1-sim.json', JSON.stringify(out, null, 1));
    expect(out.every(o => Number.isFinite(o.ours))).toBe(true);
  });
});
