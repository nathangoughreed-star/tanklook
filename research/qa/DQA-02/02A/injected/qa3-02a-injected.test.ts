// QA3 / DQA-02A, INJECTED (crafted-delta harness, labeled): the final-gate check of QA-002 on the unmodified main code, with the real Store.
// Not part of the product suite. To run: copy to test/qa3-02a-injected.test.ts and `npx vitest run test/qa3-02a-injected.test.ts`, then delete the copy.
// It records (does not assert) what checkProposal / applyProposal do, so the result is a measurement of the CURRENT code, before QA-002's fix lands.
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { emptyScene } from '../src/scene/defaults';
import { LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { keepGear } from '../src/scene/gearOwn';
import { lockObject, lockViolations, locksOf } from '../src/scene/locks';
import { checkProposal, applyProposal, type Proposal } from '../src/scene/proposal';
import { Store } from '../src/scene/store';

const [L1, L2] = [LIGHT_PRODUCTS[0].id, LIGHT_PRODUCTS[1].id];
const ALL = ['tank', 'animals', 'plants', 'hardscape', 'substrate'] as const;
const base = () => { const t = structuredClone(emptyScene().tanks[0]); t.light.product = L1; return t; };
const prop = (t: ReturnType<typeof base>, rev: number): Proposal => ({ baseRev: rev, scope: [...ALL], summary: 'crafted: swap the light', delta: { set: { light: { ...t.light, product: L2 } } } });
const out: Record<string, unknown> = {};

describe('QA-002 crafted-delta final gate (injected)', () => {
  for (const [name, setup] of [
    ['model-only (Must-use light, no scene lock)', (t: ReturnType<typeof base>) => { keepGear(t, 'light', L1); }],
    ['scene-only (Keep tank dimensions, no gear lock)', (t: ReturnType<typeof base>) => { lockObject(t, 'tank', ['dimensions']); }],
    ['mixed (Must-use light + Keep tank dimensions)', (t: ReturnType<typeof base>) => { keepGear(t, 'light', L1); lockObject(t, 'tank', ['dimensions']); }],
    ['control (no locks at all)', () => {}],
  ] as const) {
    it(name, () => {
      const t = base(); setup(t);
      const p = prop(t, 0);
      const direct = lockViolations(t, { ...structuredClone(t), light: { ...t.light, product: L2 } }).map(v => v.target);
      const c = checkProposal(t, p);
      // real Store: apply through the same gate the UI uses
      const store = new Store(); store.replace({ ...emptyScene(), tanks: [t] } as never);
      const rev = store.rev, pr = { ...prop(t, rev) };
      const before = JSON.stringify(store.tank.light), undoBefore = (store as unknown as { past?: unknown[] }).past?.length;
      const r = applyProposal(store, pr);
      out[name] = { modelLockTargets: locksOf(t).objects.map(o => o.target), directLockViolations: direct, checkProposalOk: c.ok, checkViolations: c.violations.map(v => v.target), applyResult: r.ok ? 'ACCEPTED' : (r as { reason: string }).reason, lightAfterApply: store.tank.light.product === L2 ? 'L2 (CHANGED)' : 'L1 (kept)', lightBefore: JSON.parse(before).product === L1 ? 'L1' : '?', undoDepthBefore: undoBefore };
      expect(true).toBe(true);
    });
  }
  it('writes the measurement', () => { writeFileSync(process.env.QA3_OUT ?? 'qa3-02a-injected-result.json', JSON.stringify({ sha: process.env.QA3_SHA, results: out }, null, 1)); expect(true).toBe(true); });
});
