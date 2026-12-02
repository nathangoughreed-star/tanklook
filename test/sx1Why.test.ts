// SX1 (R152): the per-species working under each Habitat bar adds up to the bar (the engine's own numbers, split by species).
import { describe, it, expect } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { stockingOf } from '../src/scene/stocking';
import { whyOf } from '../src/shell/logic/why';
import type { TankSetup } from '../src/scene/types';

const base = (): TankSetup => { const sc = parseScene(JSON.parse(SCENES[Object.keys(SCENES).find(k => { const t = parseScene(JSON.parse(SCENES[k])).scene; return t.tanks[t.active].water.on; })!])).scene; return sc.tanks[sc.active]; };
describe('whyOf', () => {
  const b = base(), f0 = b.fish[0];
  const S: TankSetup = { ...b, items: [], fish: [...Array.from({ length: 6 }, () => ({ ...f0, species: 'neon' })), ...Array.from({ length: 6 }, () => ({ ...f0, species: 'harlequin' })), { ...f0, species: 'bristlenose' }] };
  const r = stockingOf(S);
  for (const key of ['water', 'floor', 'filter'] as const) it(`${key}: species points sum to the bar`, () => {
    const w = whyOf(S, r, key, 'in'), pct = key === 'water' ? r.waterPercent : key === 'floor' ? r.floorPercent : r.filtrationPercent;
    expect(w.rows.length).toBeGreaterThan(0);
    expect(w.rows.reduce((t, x) => t + x.pts, 0)).toBeCloseTo(pct, 5);
    for (const row of w.rows) expect(row.notes.join(' ')).not.toMatch(/NaN|undefined/);
  });
});
