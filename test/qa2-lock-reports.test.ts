// QA2 follow-up (R336, QA-002): the two report-only lock readers must see the UNION of scene locks and equipment-model locks, like checkProposal.
//   src/ui/ab/logic.ts lockConflicts / championConflicts   (the favourite's "does it still honour the locks" banner)
//   src/scene/proposalHistory.ts reEvaluate().lockConflicts (a saved design judged against the project now)
// Before the fix an explicit scene-lock object (any lock, e.g. Keep tank dimensions) hid a model-kept light / filter / heater change from both.
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { ensureUids } from '../src/scene/uid';
import { emptyBrief } from '../src/scene/brief';
import { lockObject } from '../src/scene/locks';
import { keepGear } from '../src/scene/gearOwn';
import { techOf, withUnits } from '../src/scene/tech';
import { FILTER_PRODUCTS, HEATER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import type { TankSetup } from '../src/scene/types';
import type { CandidateRecord } from '../src/scene/discoveryTypes';
import { championConflicts, lockConflicts } from '../src/ui/ab/logic';
import { reEvaluate } from '../src/scene/proposalHistory';

const [L1, L2] = [LIGHT_PRODUCTS[0].id, LIGHT_PRODUCTS[1].id];
const [F1, F2] = [FILTER_PRODUCTS[0].id, FILTER_PRODUCTS[1].id];
const [H1, H2] = [HEATER_PRODUCTS[0].id, HEATER_PRODUCTS[1].id];

function base(): TankSetup {
  const t = structuredClone(defaultSetup());
  t.light.product = L1;
  t.tech = withUnits(withUnits(techOf(t), 'filter', [{ kind: 'hob', product: F1 }]), 'heater', [{ product: H1, w: 100 }]);
  return ensureUids(t);
}
const swap = {
  light: (t: TankSetup) => { t.light = { ...t.light, product: L2 }; },
  filter: (t: TankSetup) => { t.tech = withUnits(t.tech!, 'filter', [{ kind: 'hob', product: F2 }]); },
  heater: (t: TankSetup) => { t.tech = withUnits(t.tech!, 'heater', [{ product: H2, w: 100 }]); },
} as const;
const itemOf = { light: L1, filter: F1, heater: H1 } as const;
const record = (snapshot: TankSetup): CandidateRecord => ({
  id: 'r', sessionId: 's', createdAt: 1, baseRev: 1, purpose: 'first', snapshot, key: 'k', assumptions: [],
  facts: { title: 'T', habitat: 'Freshwater planted', gallons: 20, newSpendUsd: { lo: 1, mean: 1, hi: 1 }, weeklyMin: { lo: 1, mean: 1, hi: 1 }, difficulty: 'Beginner', toBuy: [], reused: [], mustUse: [], stocking: [], plants: [], hardscape: [], substrate: [] },
  verdict: { gates: [], hard: [], targets: [], advisories: [], feasible: true },
});

for (const part of ['light', 'filter', 'heater'] as const) {
  for (const mode of ['model + unrelated scene lock', 'model + empty scene-lock object', 'model only'] as const) {
    describe(`${mode}: a kept ${part}`, () => {
      const project = () => { const t = base(); keepGear(t, part, itemOf[part]); if (mode.includes('unrelated')) lockObject(t, 'tank', ['dimensions']); else if (mode.includes('empty')) t.locks = { objects: [], roster: [] }; return t; };
      const changed = () => { const s = structuredClone(project()); swap[part](s); return s; };
      it('lockConflicts / championConflicts name the changed part', () => {
        expect(lockConflicts(project(), changed()).length).toBeGreaterThan(0);
        expect(championConflicts(project(), record(changed())).length).toBeGreaterThan(0);
      });
      it('reEvaluate lists the violation and the design is not usable', () => {
        const r = reEvaluate(record(changed()), project(), emptyBrief());
        expect(r.lockConflicts.some(v => v.target === part)).toBe(true); expect(r.usable).toBe(false);
      });
      it('a design that keeps the part reports no lock conflict', () => {
        expect(lockConflicts(project(), structuredClone(project()))).toEqual([]);
        expect(reEvaluate(record(structuredClone(project())), project(), emptyBrief()).lockConflicts).toEqual([]);
      });
    });
  }
}

describe('unrelated scene locks are still reported', () => {
  it('a kept tank size changed in the design is a conflict, with and without model-kept gear', () => {
    const t = base(); keepGear(t, 'light', L1); lockObject(t, 'tank', ['dimensions']);
    const d = structuredClone(t); d.tank = { ...d.tank, L: d.tank.L + 100 };
    expect(lockConflicts(t, d).length).toBeGreaterThan(0);
    expect(reEvaluate(record(d), t, emptyBrief()).lockConflicts.some(v => v.target === 'tank')).toBe(true);
  });
});
