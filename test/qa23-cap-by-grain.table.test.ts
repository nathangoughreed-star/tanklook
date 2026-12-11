// @ts-nocheck
// QA23 block 2 measurement script (not a gate): where the 30000-grain cap binds, by grain size AND footprint, over EVERY catalogue tank.
// Run: QA23_TABLE=1 npx vitest run test/qa23-cap-by-grain.table.test.ts   -> research/chatgpt/data/QA23-gravel/cap-by-grain.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { grainLooks, grainMeshes } from '../src/render/grains';
import { blendFrom } from '../src/scene/blend';
import { defaultScene } from '../src/scene/defaults';
import { footprint } from '../src/scene/shape';
import { TANK_MODELS, tankFromModel } from '../src/data/tanks';

const noop: object = new Proxy(function () { /* */ }, { get: (_t, k) => (k === 'data' ? new Uint8ClampedArray(4096) : noop), apply: () => noop, set: () => true });
(globalThis as unknown as { document: object }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const grounds: [string, string, object][] = [['gravel', 'gravel', {}], ['pea', 'pea gravel', {}], ['blue', 'blue gravel', {}], ['onyx', 'black gravel', {}], ['custom', 'custom gravel', blendFrom('gravel', '#b8b8b4')]];
it.skipIf(!process.env.QA23_TABLE)('cap by grain (set QA23_TABLE=1)', () => {
  const rows: object[] = [], grades: object[] = [];
  for (const [type, label, custom] of grounds) {
    const S0 = JSON.parse(JSON.stringify(defaultScene().tanks[0])); S0.substrate.type = type; Object.assign(S0.substrate.custom, custom);
    const g = grainLooks(S0.substrate)[0], mean = (g.size[0] + g.size[1]) / 2, foot = Math.PI * (mean / 2) ** 2 * 0.8;
    grades.push({ ground: label, meanMm: +mean.toFixed(2), footprintMm2: +foot.toFixed(1), maxAreaNoBindMm2: Math.round(30000 * foot / 1.6), maxAreaNoBindSqIn: Math.round(30000 * foot / 1.6 / 645.16), grainsPerSqIn1p6: +(1.6 * 645.16 / foot).toFixed(1) });
  }
  for (const m of TANK_MODELS) {
    const T = tankFromModel(m), area = footprint(T).area;
    for (const [type, label, custom] of grounds) {
      const S = JSON.parse(JSON.stringify(defaultScene().tanks[0])); S.substrate.type = type; Object.assign(S.substrate.custom, custom);
      const g = grainLooks(S.substrate)[0], mean = (g.size[0] + g.size[1]) / 2, foot = Math.PI * (mean / 2) ** 2 * 0.8, want = Math.round(1.6 * area / foot);
      const base = { tank: m.id, gal: m.ratedGal, L_in: +(T.L / 25.4).toFixed(1), D_in: +(T.D / 25.4).toFixed(1), areaSqIn: Math.round(area / 645.16), ground: label, meanMm: +mean.toFixed(2), want };
      if (want <= 30000) { rows.push({ ...base, placed: want, covers: 1.6, capBinds: false }); continue; }
      const placed = grainMeshes(S, T, (x, d) => [x, 12, -d]).reduce((a, k) => a + k.count, 0);
      rows.push({ ...base, placed, covers: +(placed * foot / area).toFixed(2), capBinds: true });
    }
  }
  mkdirSync('research/chatgpt/data/QA23-gravel', { recursive: true });
  writeFileSync('research/chatgpt/data/QA23-gravel/cap-by-grain.json', JSON.stringify({ note: 'cap 30000; target 1.6 covers; covers = placed*footprint/floor area; floor areas in sq in; binding rows use the real placer', grades, tanks: TANK_MODELS.length, rows: rows.length, binding: rows.filter(r => r.capBinds) }, null, 1));
});
