// @ts-nocheck
// QA23 measurement script (not a gate): the 30000-grain cap table. Run: npx vitest run test/qa23-cap.table.test.ts
// Writes research/chatgpt/data/QA23-gravel/cap-table.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { grainLooks, grainMeshes } from '../src/render/grains';
import { blendFrom } from '../src/scene/blend';
import { defaultScene } from '../src/scene/defaults';
import { footprint } from '../src/scene/shape';
import { getTankModel, tankFromModel } from '../src/data/tanks';

// a no-op canvas, so the textures can be built in node (only counts are read here)
const noop: object = new Proxy(function () { /* */ }, { get: (_t, k) => (k === 'data' ? new Uint8ClampedArray(4096) : noop), apply: () => noop, set: () => true });
(globalThis as unknown as { document: object }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const ids =['g5_5', 'g10', 'g20l', 'g29', 'g40b', 'g55', 'g75', 'g90', 'g125'];
const grounds: [string, string, object][] = [['gravel', 'preset gravel', {}], ['pea', 'preset pea', {}], ['blue', 'preset blue', {}], ['onyx', 'preset black', {}],
  ['custom', 'custom gravel grey', blendFrom('gravel', '#b8b8b4')], ['custom', 'custom pebble grey', blendFrom('pebble', '#b8b8b4')]];
it.skipIf(!process.env.QA23_TABLE)('cap table (set QA23_TABLE=1)', () => {
  const rows: object[] = [];
  for (const id of ids) {
    const m = getTankModel(id)!, T = tankFromModel(m), area = footprint(T).area;
    for (const [type, label, custom] of grounds) {
      const S = JSON.parse(JSON.stringify(defaultScene().tanks[0])); S.substrate.type = type; Object.assign(S.substrate.custom, custom);
      const gs = grainLooks(S.substrate); if (!gs.length) continue;
      const g = gs[0], mean = (g.size[0] + g.size[1]) / 2, foot = Math.PI * (mean / 2) ** 2 * 0.8, want = Math.round(1.6 * area / foot);
      const solid = mean >= 8;
      const ms = grainMeshes(S, T, (x, d) => [x, 12, -d]); const placed = ms.reduce((a, k) => a + k.count, 0);
      rows.push({ tank: id, gal: m.ratedGal, L_in: +(T.L / 25.4).toFixed(1), D_in: +(T.D / 25.4).toFixed(1), ground: label, meanMm: +mean.toFixed(2), packed: solid, want, cap: 30000, placed,
        wantedCovers: 1.6, placedCovers: +(placed * foot / area).toFixed(2), capBinds: !solid && want > 30000, areaMm2: Math.round(area) });
    }
  }
  mkdirSync('research/chatgpt/data/QA23-gravel', { recursive: true });
  writeFileSync('research/chatgpt/data/QA23-gravel/cap-table.json', JSON.stringify(rows, null, 1));
});
