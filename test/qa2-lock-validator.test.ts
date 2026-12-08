// QA2 (R336, QA-002, gh#10): checkProposal must validate against the UNION of the persistent scene locks (T.locks) and the equipment-model locks (T.brief.project.gear locked items).
// Before the fix an explicit scene-lock object (any lock at all, e.g. Keep tank dimensions) bypassed the model merge, so a kept light / filter / heater could change.
import { describe, expect, it } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { ensureUids } from '../src/scene/uid';
import type { TankSetup } from '../src/scene/types';
import type { Tab } from '../src/scene/scope';
import { lockObject, lockRoster, parseLocks } from '../src/scene/locks';
import { applyProposal, checkProposal, type Proposal } from '../src/scene/proposal';
import { keepGear } from '../src/scene/gearOwn';
import { parseScene } from '../src/scene/validate';
import { FILTER_PRODUCTS, HEATER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { techOf, withUnits } from '../src/scene/tech';

const ALL: Tab[] = ['tank', 'animals', 'plants', 'hardscape', 'substrate'];
const [L1, L2] = [LIGHT_PRODUCTS[0].id, LIGHT_PRODUCTS[1].id];
const [F1, F2] = [FILTER_PRODUCTS[0].id, FILTER_PRODUCTS[1].id];
const [H1, H2] = [HEATER_PRODUCTS[0].id, HEATER_PRODUCTS[1].id];

function base(): TankSetup {
  const t = structuredClone(defaultSetup());
  t.light.product = L1;
  t.tech = withUnits(withUnits(techOf(t), 'filter', [{ kind: 'hob', product: F1 }]), 'heater', [{ product: H1, w: 100 }]);
  t.fish = [{ id: 1, species: 'kuhli', x: 100, y: 100, depth: 100, yaw: 0, pitch: 0, roll: 0, bend: 0 }, { id: 2, species: 'kuhli', x: 120, y: 100, depth: 100, yaw: 0, pitch: 0, roll: 0, bend: 0 }];
  return ensureUids(t);
}
const storeOf = (t: TankSetup) => new Store({ ...defaultScene(), tanks: [t] });
const prop = (rev: number, set: NonNullable<Proposal['delta']['set']>, scope: Tab[] = ALL): Proposal => ({ baseRev: rev, scope, delta: { set }, summary: 'qa2' });
const newLight = (t: TankSetup) => ({ light: { ...structuredClone(t.light), product: L2 } });
const newFilter = (t: TankSetup) => ({ tech: withUnits(t.tech!, 'filter', [{ kind: 'hob', product: F2 }]) });
const newHeater = (t: TankSetup) => ({ tech: withUnits(t.tech!, 'heater', [{ product: H2, w: 100 }]) });
const PARTS = { light: newLight, filter: newFilter, heater: newHeater } as const;
const itemOf = { light: L1, filter: F1, heater: H1 } as const;

type Mode = 'model-only' | 'scene-only' | 'mixed' | 'empty-scene-locks';
function kept(part: keyof typeof PARTS, mode: Mode): TankSetup {
  const t = base();
  if (mode === 'model-only') keepGear(t, part, itemOf[part]);
  else if (mode === 'scene-only') lockObject(t, part);
  else if (mode === 'mixed') { keepGear(t, part, itemOf[part]); lockObject(t, 'tank', ['dimensions']); }
  else { keepGear(t, part, itemOf[part]); t.locks = { objects: [], roster: [] }; }
  return t;
}

describe('QA-002: checkProposal enforces model and scene locks together', () => {
  it('the QA lane repro: model-kept light + a tank-dimensions scene lock -> a light change is rejected', () => {
    const t = base(); keepGear(t, 'light', L1); lockObject(t, 'tank', ['dimensions']);
    const c = checkProposal(t, prop(1, newLight(t)));
    expect(c.ok).toBe(false); expect(c.violations.map(v => v.target)).toContain('light');
  });
  it('applyProposal through a real Store: the rejection leaves design, rev and undo history unchanged', () => {
    const t = base(); keepGear(t, 'light', L1); lockObject(t, 'tank', ['dimensions']);
    const s = storeOf(t), before = JSON.stringify(s.scene), rev = s.rev, canUndo = s.canUndo, mark = s.mark;
    const r = applyProposal(s, prop(s.rev, newLight(s.tank)));
    expect(r).toMatchObject({ ok: false, reason: 'locks' });
    expect(JSON.stringify(s.scene)).toBe(before); expect(s.rev).toBe(rev); expect(s.canUndo).toBe(canUndo); expect(s.mark).toBe(mark);
  });
  for (const part of ['light', 'filter', 'heater'] as const) for (const mode of ['model-only', 'scene-only', 'mixed', 'empty-scene-locks'] as Mode[]) {
    it(`${mode}: a kept ${part} cannot be changed by a proposal`, () => {
      const t = kept(part, mode), c = checkProposal(t, prop(1, PARTS[part](t)));
      expect(c.ok).toBe(false); expect(c.violations.some(v => v.target === part)).toBe(true);
      const s = storeOf(t), before = JSON.stringify(s.scene);
      expect(applyProposal(s, prop(s.rev, PARTS[part](s.tank)))).toMatchObject({ ok: false, reason: 'locks' });
      expect(JSON.stringify(s.scene)).toBe(before);
    });
  }
  it('unkept gear still changes (a kept light does not hold the filter), as ONE undo step', () => {
    const t = kept('light', 'mixed'), s = storeOf(t), rev = s.rev;
    const r = applyProposal(s, prop(s.rev, newFilter(s.tank)));
    expect(r.ok).toBe(true); expect(s.rev).toBeGreaterThan(rev);
    expect(JSON.stringify(s.tank.tech)).not.toBe(JSON.stringify(t.tech));
    s.undo(); expect(JSON.stringify(s.tank.tech)).toBe(JSON.stringify(t.tech)); expect(s.canUndo).toBe(false);   // exactly one step
    expect(s.tank.light.product).toBe(L1);
  });
  it('a change to wholly unlocked gear with an empty scene-lock object succeeds', () => {
    const t = base(); t.locks = { objects: [], roster: [] };
    expect(checkProposal(t, prop(1, newLight(t))).ok).toBe(true);
  });
  it('unrelated scene locks stay enforced: tank dimensions and a roster floor', () => {
    const t = kept('light', 'mixed'); lockRoster(t, 'kuhli', 'exact', 2);
    const dims = checkProposal(t, prop(1, { tank: { ...t.tank, L: t.tank.L + 100 } }));
    expect(dims.ok).toBe(false); expect(dims.violations.some(v => v.target === 'tank')).toBe(true);
    const s = storeOf(t);
    expect(applyProposal(s, { baseRev: s.rev, scope: ALL, summary: 'x', delta: { fish: { remove: [s.tank.fish[0].uid!] } } })).toMatchObject({ ok: false, reason: 'locks' });
  });
  it('stale revisions and out-of-scope changes still reject', () => {
    const t = base(), s = storeOf(t);
    expect(applyProposal(s, prop(s.rev - 1, newLight(s.tank)))).toMatchObject({ ok: false, reason: 'stale' });
    const c = checkProposal(t, prop(1, { tank: { ...t.tank, L: t.tank.L + 100 } }, ['animals']));
    expect(c.ok).toBe(false); expect(c.outside).toContain('tank');
  });
  it('Discovery held values still work: a held light (scene lock with a held patch) is checked against the held design', () => {
    const t = base(), held = structuredClone(t.light); held.product = L2;
    lockObject(t, 'light', undefined, { patch: { light: held } as never });   // the design says L1, the held value says L2
    const s = storeOf(t);
    expect(checkProposal(s.tank, prop(s.rev, { light: held }), s.effTank).violations.filter(v => v.target === 'light')).toEqual([]);
    expect(checkProposal(s.tank, prop(s.rev, { light: { ...held, product: L1 } }), s.effTank).violations.some(v => v.target === 'light')).toBe(true);
  });
  it('a proposal never changes locks, model-kept gear included', () => {
    const t = kept('light', 'mixed');
    expect(checkProposal(t, prop(1, { locks: { objects: [], roster: [] } })).violations.some(v => v.target === 'locks')).toBe(true);
  });
  it('saved locks round-trip with valid product IDs', () => {
    const t = kept('light', 'mixed'); t.fish = [];
    const back = parseScene(JSON.parse(JSON.stringify({ ...defaultScene(), tanks: [t] }))).scene.tanks[0];
    expect(back.brief?.project?.gear?.light?.locked).toEqual([L1]); expect(back.light.product).toBe(L1);
    expect(parseLocks(JSON.parse(JSON.stringify(back.locks)))?.objects.map(o => o.target)).toEqual(['tank']);
    expect(checkProposal(back, prop(1, newLight(back))).ok).toBe(false);   // still enforced after the round trip
  });
});
