// QA7 (R343, DQA-02B observation): a plants-only Discover accept also changed light, filter/heater rows and layout style. Contract: a proposal whose scope is plants only changes plants only.
import { describe, expect, it } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { regenerate } from '../src/scene/starter';
import { ensureUids } from '../src/scene/uid';
import { emptyBrief } from '../src/scene/brief';
import { getTankModel, tankFromModel } from '../src/data/tanks';
import { nextCandidates } from '../src/scene/candidates';
import { applyProposal, deltaBetween } from '../src/scene/proposal';
import { layerOf } from '../src/scene/items';
import type { Tab } from '../src/scene/scope';

const M = getTankModel('g20l')!;
function design(): Store {
  const t = structuredClone(defaultSetup());
  t.tank = tankFromModel(M); t.product = { model: M.id }; t.water.on = true; t.water.level = 0.9; t.water.salt = false; t.lid = 'glass';
  t.layout = { ...t.layout, id: 'nature' }; regenerate(t, 'all', 1); t.fish = Array.from({ length: 6 }, (_, i) => ({ id: 201 + i, species: 'ember', x: 200 + i * 25, y: 100, depth: 150, yaw: 0, pitch: 0, roll: 0, bend: 0 } as never));
  t.light = { ...(t.light ?? {}), type: 'flat', count: 2 } as never;
  t.tech = { ...(t.tech ?? {}), rows: { ...(t.tech?.rows ?? {}), filter: 'hob', heater: 'in-tank' } } as never;
  const s = new Store({ ...defaultScene(), tanks: [ensureUids(t)] }); s.update(() => {}, { history: false });
  return s;
}
const PLANTS: Tab[] = ['plants'];
// the plants-only look style (layout.id / comp / ground) is the plants' own arrangement and stays free; everything else, gear included, must be unchanged
const nonPlant = (s: Store) => JSON.stringify(s.tank.items.filter(i => layerOf(i) !== 'plant').map(i => ({ ...i })));
const rest = (s: Store) => { const t = structuredClone(s.tank) as unknown as Record<string, unknown>; for (const k of ['items', 'fish', 'pairs', 'uids', 'rev']) delete t[k]; const l = t.layout as Record<string, unknown>; delete l.id; delete l.comp; delete l.ground; delete l.plantSeed; delete l.animalSeed; delete l.seed; delete l.dens; return JSON.stringify(t); };

describe('a plants-only Discover accept changes plants only', () => {
  it('the Discover shell path (nextCandidates, scope plants): every candidate leaves light, equipment, feed, non-plant items and fish as they were', () => {
    const s = design(), items0 = nonPlant(s), rest0 = rest(s), fish0 = JSON.stringify(s.tank.fish);
    const r = nextCandidates({ tank: s.effTank, rev: s.rev }, emptyBrief(), { objective: 'explore', scope: PLANTS, breadth: 0.5, n: 4 }, {});
    if (!r.ok) throw new Error(JSON.stringify([r.conflicts, r.relaxations].flat()).slice(0, 1500)); 
    expect(r.candidates.length).toBeGreaterThan(0);
    for (const rec of r.candidates) {
      const c = new Store(structuredClone(s.scene));
      const a = applyProposal(c, { baseRev: c.rev, scope: PLANTS, delta: deltaBetween(c.tank, rec.snapshot), summary: 't' }); expect(a.ok).toBe(true);
      expect(nonPlant(c)).toBe(items0); expect(JSON.stringify(c.tank.fish)).toBe(fish0); expect(rest(c)).toBe(rest0);
    }
  });
});
