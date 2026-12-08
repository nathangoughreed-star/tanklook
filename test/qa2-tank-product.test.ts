// QA2 (R336, DQA-02B finding): on a Kept catalogue tank, accepting a Discover proposal whose scope excludes the tank dropped the tank's catalogue `product`
// (the Tank section then read "Custom tank" beside the real size). `product` / `integrated` / `customTank` say WHICH tank this is: they travel with the tank tab, so a run that does not
// open the tank (or a held tank) gets them back from the original, in confine (scene/discover.ts), the one boundary every generator's candidate passes.
import { describe, expect, it } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { regenerate } from '../src/scene/starter';
import { ensureUids } from '../src/scene/uid';
import { lockObject } from '../src/scene/locks';
import { emptyBrief } from '../src/scene/brief';
import { getTankModel, tankFromModel } from '../src/data/tanks';
import { productLabel } from '../src/scene/integrated';
import { confine, propose } from '../src/scene/discover';
import { finishSetup, nextCandidates } from '../src/scene/candidates';
import { applyProposal, deltaBetween } from '../src/scene/proposal';
import type { Fish } from '../src/scene/types';
import type { Tab } from '../src/scene/scope';

const M = getTankModel('g20l')!;
const fishOf = (sp: string, n: number, from: number): Fish[] => Array.from({ length: n }, (_, i) => ({ id: from + i, species: sp, x: 200 + i * 25, y: 100, depth: 150, yaw: 0, pitch: 0, roll: 0, bend: 0 } as Fish));
function kept(): Store {
  const t = structuredClone(defaultSetup());
  t.tank = tankFromModel(M); t.product = { model: M.id }; t.water.on = true; t.water.level = 0.9; t.water.salt = false; t.lid = 'glass';
  t.layout = { ...t.layout, id: 'nature' }; regenerate(t, 'all', 1); t.fish = fishOf('ember', 6, 201);
  lockObject(t, 'tank');   // Keep the tank
  const s = new Store({ ...defaultScene(), tanks: [ensureUids(t)] }); s.update(() => {}, { history: false });   // the store's own pass fills the product's sig
  return s;
}
const PLANTS: Tab[] = ['plants'];

describe('a catalogue tank product survives a run that does not open the tank', () => {
  it('fixture: the Kept tank reads as a ready-made standard tank', () => {
    const s = kept(); expect(s.tank.product?.model).toBe(M.id); expect(productLabel(s.tank)).toMatch(/^Ready-made/);
  });
  it('confine: a candidate that lost its product (or carries another tank\'s) gets the original\'s back when the tank tab is not in scope', () => {
    const s = kept(), orig = ensureUids(structuredClone(s.tank));
    const lost = structuredClone(orig); delete lost.product;
    expect(confine(orig, lost, PLANTS)!.product).toEqual(orig.product);
    const other = structuredClone(orig); other.product = { model: 'g10' };
    expect(confine(orig, other, PLANTS)!.product).toEqual(orig.product);
    const kit = structuredClone(orig); kit.customTank = { name: 'x' } as never; expect(confine(orig, kit, PLANTS)!.customTank).toEqual(orig.customTank);
  });
  it('confine: a run that opens the tank is free to change it (the product follows the candidate)', () => {
    const s = kept(), orig = ensureUids(structuredClone(s.tank)), cand = structuredClone(orig); cand.product = { model: 'g10' };
    expect(confine(orig, cand, ['tank', 'plants'])!.product).toEqual({ model: 'g10' });
  });
  it('propose() (scope: plants): no proposal carries a product change, and applying one keeps the product, the size and the lock; undo is one step', () => {
    const s = kept(), before = JSON.stringify(s.tank.product), L = s.tank.tank.L;
    const d = propose(s, emptyBrief(), { scope: PLANTS, objective: 'explore' }, 5);
    expect(d.proposals.length).toBeGreaterThan(0);
    for (const p of d.proposals) expect('product' in (p.delta.set ?? {})).toBe(false);
    const r = applyProposal(s, d.proposals[0]);
    expect(r.ok).toBe(true); expect(JSON.stringify(s.tank.product)).toBe(before); expect(s.tank.tank.L).toBe(L); expect(s.tank.locks?.objects.some(o => o.target === 'tank')).toBe(true);
    s.undo(); expect(JSON.stringify(s.tank.product)).toBe(before);
  });
  it('the Discover shell path (nextCandidates with the tank fixed, deltaBetween, applyProposal): the delta never sets product; the applied design keeps it', () => {
    const s = kept(), before = JSON.stringify(s.tank.product);
    const r = nextCandidates({ tank: s.effTank, rev: s.rev }, emptyBrief(), { objective: 'explore', breadth: 0.5, tankFixed: true, n: 3 }, {});
    expect(r.ok).toBe(true); if (!r.ok) return;
    for (const rec of r.candidates) {
      const delta = deltaBetween(s.tank, rec.snapshot);
      expect('product' in (delta.set ?? {})).toBe(false); expect('integrated' in (delta.set ?? {})).toBe(false); expect(JSON.stringify(rec.snapshot.product)).toBe(before);
      expect(rec.snapshot.tank).toEqual(s.tank.tank);
    }
    const rev0 = s.rev, p = { baseRev: s.rev, scope: ['tank', 'animals', 'plants', 'hardscape', 'substrate'] as Tab[], delta: deltaBetween(s.tank, r.candidates[0].snapshot), summary: 't' };
    delete (p.delta.set as Record<string, unknown> | undefined)?.locks;
    const a = applyProposal(s, p); expect(a.ok).toBe(true); expect(s.rev).toBeGreaterThan(rev0);
    expect(JSON.stringify(s.tank.product)).toBe(before); expect(productLabel(s.tank)).toMatch(/^Ready-made/);
  });
  it('finishSetup (scope: plants) keeps the product too', () => {
    const s = kept(), r = finishSetup({ tank: s.effTank, rev: s.rev }, emptyBrief(), { scope: PLANTS, n: 1 }, {});
    if (r.ok) expect(JSON.stringify(r.candidates[0].snapshot.product)).toBe(JSON.stringify(s.tank.product));
  });
});
