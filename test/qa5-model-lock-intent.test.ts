// QA5 (R341, QA-002 follow-up, gh#10 comment 7518315706): a proposal never silently creates, drops or replaces the equipment model's lock intent (brief.project.gear[cat].locked), with physical gear unchanged.
import { describe, expect, it } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { ensureUids } from '../src/scene/uid';
import type { TankSetup } from '../src/scene/types';
import type { Tab } from '../src/scene/scope';
import { lockObject } from '../src/scene/locks';
import { applyProposal, checkProposal, deltaBetween, type Proposal } from '../src/scene/proposal';
import { editGear, keepGear, unkeepGear, lockItem, unlockItem, mustUseOf } from '../src/scene/gearOwn';
import { parseScene } from '../src/scene/validate';
import { FILTER_PRODUCTS, HEATER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { techOf, withUnits } from '../src/scene/tech';

const ALL: Tab[] = ['tank', 'animals', 'plants', 'hardscape', 'substrate'];
const [L1, L2] = [LIGHT_PRODUCTS[0].id, LIGHT_PRODUCTS[1].id];
const F1 = FILTER_PRODUCTS[0].id, F2 = FILTER_PRODUCTS[1].id, H1 = HEATER_PRODUCTS[0].id;

function base(): TankSetup {
  const t = structuredClone(defaultSetup());
  t.light.product = L1;
  t.tech = withUnits(withUnits(techOf(t), 'filter', [{ kind: 'hob', product: F1 }]), 'heater', [{ product: H1, w: 100 }]);
  return ensureUids(t);
}
const storeOf = (t: TankSetup) => new Store({ ...defaultScene(), tanks: [t] });
/** a proposal that changes ONLY the brief (physical gear and scene locks untouched) */
const briefProp = (s: Store, fn: (t: TankSetup) => void): Proposal => { const a = structuredClone(s.tank); fn(a); return { baseRev: s.rev, scope: ALL, summary: 'qa5', delta: deltaBetween(s.tank, a) }; };
const snap = (s: Store) => ({ scene: JSON.stringify(s.scene), rev: s.rev, canUndo: s.canUndo, mark: s.mark });

describe('QA-002 follow-up: model lock intent is held at the shared gate', () => {
  for (const [name, part, item, other] of [['light', 'light', L1, L2], ['filter', 'filter', F1, F2]] as const) {
    for (const withScene of [false, true]) {
      const tag = `${name}${withScene ? ' + tank-dimensions scene lock' : ''}`;
      const kept = () => { const t = base(); keepGear(t, part, item); if (withScene) lockObject(t, 'tank', ['dimensions']); return t; };
      it(`${tag}: clearing the model lock is rejected, nothing mutates`, () => {
        const s = storeOf(kept()), b = snap(s);
        const p = briefProp(s, t => { t.brief!.project!.gear![part]!.locked = []; });
        expect(checkProposal(s.tank, p).violations.some(v => v.kind === 'locks')).toBe(true);
        expect(applyProposal(s, p)).toMatchObject({ ok: false, reason: 'locks' });
        expect(snap(s)).toEqual(b);
      });
      it(`${tag}: replacing the model lock is rejected`, () => {
        const s = storeOf(kept()), b = snap(s);
        const p = briefProp(s, t => { t.brief!.project!.gear![part]!.locked = [other]; });
        expect(applyProposal(s, p)).toMatchObject({ ok: false, reason: 'locks' });
        expect(snap(s)).toEqual(b);
      });
    }
    it(`${name}: adding a model lock to an unlocked tank is rejected`, () => {
      const t = base(); t.locks = { objects: [], roster: [] }; const s = storeOf(t), b = snap(s);
      const p = briefProp(s, a => { keepGear(a, part, item); });
      expect(applyProposal(s, p)).toMatchObject({ ok: false, reason: 'locks' });
      expect(snap(s)).toEqual(b);
    });
  }
  it('a non-lock brief change still passes', () => {
    const t = base(); keepGear(t, 'light', L1); lockObject(t, 'tank', ['dimensions']);
    const s = storeOf(t);
    const p = briefProp(s, a => { (a.brief as unknown as { note?: string }).note = 'x'; a.brief!.project!.gear!.filter = { owned: [F2], locked: [] }; });
    expect(checkProposal(s.tank, p).violations).toEqual([]);
    expect(applyProposal(s, p).ok).toBe(true);
    expect(s.tank.brief!.project!.gear!.light!.locked).toEqual([L1]);
  });
  it('explicit user lock / unlock (Equipment screen edit, not a proposal) still works, one undo step each', () => {
    const t = base(); keepGear(t, 'light', L1); const s = storeOf(t);
    s.edit(a => unkeepGear(a, 'light')); expect(s.tank.brief!.project!.gear!.light?.locked ?? []).toEqual([]);
    s.undo(); expect(s.tank.brief!.project!.gear!.light!.locked).toEqual([L1]);
    s.edit(a => editGear(a, g => unlockItem(g, 'light', L1))); expect(mustUseOf(s.tank, 'light')).toBeUndefined();
    s.edit(a => editGear(a, g => lockItem(g, 'light', L1))); expect(s.tank.brief!.project!.gear!.light!.locked).toEqual([L1]);
  });
  it('model lock state survives Save / reload and is still enforced', () => {
    const t = base(); keepGear(t, 'light', L1); t.fish = [];
    const back = parseScene(JSON.parse(JSON.stringify({ ...defaultScene(), tanks: [t] }))).scene.tanks[0];
    expect(back.brief?.project?.gear?.light?.locked).toEqual([L1]);
    const s = storeOf(back);
    expect(applyProposal(s, briefProp(s, a => { a.brief!.project!.gear!.light!.locked = []; }))).toMatchObject({ ok: false, reason: 'locks' });
  });
});
