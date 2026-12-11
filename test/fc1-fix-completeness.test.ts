// FC1 (Sprint 2, R351): fix completeness. For each live fix, every entry point of the original finding is run against the fix.
// Convention: `it(...)` = the fix reaches that entry point (proof it stays reached). `it.fails(...)` = a KNOWN GAP: the assertion states the
// acceptance criterion, it fails today on purpose (vitest reports it as passing); when the gap is fixed the it.fails turns red and must become `it`.
// Writeup: research/chatgpt/FC1-fix-completeness-writeup-2026-12-11.md (table of fixes x entry points, fix briefs).
import { describe, expect, it, beforeEach } from 'vitest';
import { freshScene } from '../src/scene/freshScene';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { applyProposal, checkProposal, deltaBetween, type Proposal } from '../src/scene/proposal';
import { applyCard } from '../src/ui/discover/logic';
import type { DiscoveryProposal } from '../src/scene/discover';
import { runCommands } from '../src/assistant/execute';
import { chooseCommercial } from '../src/shell/logic/tank';
import { getTankModel } from '../src/data/tanks';
import { TABS, type Tab } from '../src/scene/scope';
import { gearItemOf, gearOfTank, isOwned, keepGear } from '../src/scene/gearOwn';
import { useItem, setOwned } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS, HEATER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { filterUnits, techOf } from '../src/scene/tech';
import { applyOwned, emptyOwned } from '../src/ui/ownedGear';
import { lockObject } from '../src/scene/locks';
import { ensureUids } from '../src/scene/uid';
import { clearPairCache } from '../src/scene/pairGen';
import { saveToLib, listLib } from '../src/scene/library';
import { addOpenedToLibrary } from '../src/ui/logic/files';
import { planOf } from '../src/scene/plan';
import { regenerate } from '../src/scene/starter';
import { IN } from '../src/scene/physics';
import type { TankSetup } from '../src/scene/types';

const [fA, fB] = [FILTER_PRODUCTS[0].id, FILTER_PRODUCTS[1].id], hA = HEATER_PRODUCTS[0].id, [L1, L2] = [LIGHT_PRODUCTS[0].id, LIGHT_PRODUCTS[1].id];
const KIT = 'n_flex_9gal';   // a catalogue product sold with its own light, lid and filter (an `integrated` kit)
beforeEach(() => clearPairCache());
const mk = (lock = false) => { const st = new Store(freshScene()); st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); useItem(s, 'heater', hA); if (lock) keepGear(s, 'filter', fA); }); return st; };
/** the delta a "swap to the kit tank" produces: what the assistant's set_tank_preset and a whole-tank Discover card both write */
const kitDelta = (st: Store) => { const d = structuredClone(st.tank); chooseCommercial(d, { m: getTankModel(KIT)! } as never); return deltaBetween(st.tank, d); };
const kitProposal = (st: Store): Proposal => ({ baseRev: st.rev, scope: [...TABS] as Tab[], delta: kitDelta(st), summary: 'fc1 kit' });
const modelUse = (S: TankSetup, p: 'filter' | 'heater') => gearOfTank(S)[p]?.use;

// ------------------------------------------------------------------------------------------------------------------------------------
describe('R349 / R344 / QA15 28c8cd8cd + QA17 79f3f129d: after an Apply the gear model and the design are one fact', () => {
  it('REACHED: the assistant reaches the reconcile (execute.ts:88 is only the kit-lock scratch clone; the write is applyProposal at :92)', () => {
    const st = mk(); const rev = st.rev;
    const r = runCommands(st, { schemaVersion: 1, expectedRevision: rev, actions: [{ type: 'set_tank_preset', presetId: 'g40b' }] });
    expect(r.ok).toBe(true); expect(r.undoSteps).toBe(1);
    expect(modelUse(st.tank, 'filter')).toBe(gearItemOf(st.tank, 'filter'));   // a plain preset keeps the person's gear and the model agrees
    expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
  });

  // The gap: a kit product's own filter / heater / light are laid on the design by Store.update -> holdIntegrated (scene/integrated.ts:104) AFTER reconcileGearAfterApply
  // ran on the pre-hold tank, so the reconcile sees no change. The design then holds the kit's generic filter while the model still names the old (owned) item.
  const consistent = (st: Store) => { for (const p of ['filter', 'heater'] as const) expect(modelUse(st.tank, p)).toBe(gearItemOf(st.tank, p)); };
  it.fails('GAP G1 (applyProposal, kit tank): the model follows the kit gear the design now holds', () => {
    const st = mk(); expect(applyProposal(st, kitProposal(st)).ok).toBe(true);
    expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearItemOf(st.tank, 'filter')).toBe('generic');   // precondition: the design really took the kit's gear
    consistent(st);
  });
  it.fails('GAP G1 (applyCard, kit tank): same, through the Discover card Apply', () => {
    const st = mk(); const card = { ...kitProposal(st), source: 'test', size: 1, gear: ['integrated kit'] } as unknown as DiscoveryProposal;
    expect(applyCard(st, card, false).ok).toBe(true);
    expect(gearItemOf(st.tank, 'filter')).toBe('generic');
    consistent(st);
  });
  it.fails('GAP G1 (assistant set_tank_preset to a kit tank): same, through the assistant', () => {
    const st = mk(); const r = runCommands(st, { schemaVersion: 1, expectedRevision: st.rev, actions: [{ type: 'set_tank_preset', presetId: KIT }] });
    expect(r.ok).toBe(true); expect(gearItemOf(st.tank, 'filter')).toBe('generic');
    consistent(st);
  });
});

describe('R336 / R341 / QA2 2a16f9b05 + QA5 56bbb5cf7: an Apply never changes a Must-use (model-locked) item', () => {
  const lightProp = (st: Store): Proposal => ({ baseRev: st.rev, scope: [...TABS] as Tab[], delta: { set: { light: { ...structuredClone(st.tank.light), product: L2 } } }, summary: 'light' });
  function withLockedLight(): Store { const t = ensureUids(structuredClone(defaultSetup())); t.light.product = L1; lockObject(t, 'tank', ['dimensions']); keepGear(t, 'light', L1); return new Store({ ...defaultScene(), tanks: [t] }); }
  it('REACHED: applyProposal refuses a kept-light change although an unrelated scene lock exists (QA2)', () => {
    const st = withLockedLight(); const r = applyProposal(st, lightProp(st));
    expect(r.ok).toBe(false); expect(st.tank.light.product).toBe(L1);
  });
  it('REACHED: applyCard (the Discover card path) refuses it too: checkProposal merges the model locks itself', () => {
    const st = withLockedLight(); const card = { ...lightProp(st), source: 'test', size: 1, gear: ['light'] } as unknown as DiscoveryProposal;
    const r = applyCard(st, card, false);
    expect(r.ok).toBe(false); expect(st.tank.light.product).toBe(L1);
  });
  it('REACHED: the assistant batch cannot change a kept light through a plain preset', () => {
    const st = withLockedLight(); const r = runCommands(st, { schemaVersion: 1, expectedRevision: st.rev, actions: [{ type: 'set_tank_preset', presetId: 'g40b' }] });
    expect(st.tank.light.product).toBe(L1); void r;
  });
  // The gap: a kit tank carries its own light / filter / heater, laid on by holdIntegrated in Store.update AFTER checkProposal ran on the delta (which names only tank / product / integrated).
  const keptFilterIntact = (st: Store) => expect(gearItemOf(st.tank, 'filter')).toBe(fA);
  it.fails('GAP G3 (applyProposal, kit tank, Must-use filter): refused, or the kept filter stays', () => {
    const st = mk(true); const r = applyProposal(st, kitProposal(st));
    expect(r.ok === false || gearItemOf(st.tank, 'filter') === fA).toBe(true); if (r.ok) keptFilterIntact(st);
  });
  it.fails('GAP G3 (assistant set_tank_preset to a kit tank, Must-use filter): refused, or the kept filter stays', () => {
    const st = mk(true); const r = runCommands(st, { schemaVersion: 1, expectedRevision: st.rev, actions: [{ type: 'set_tank_preset', presetId: KIT }] });
    expect(r.ok === false || gearItemOf(st.tank, 'filter') === fA).toBe(true);
  });
});

describe('C38 open question: applyCard lacks applyProposal\'s effTank (lock base) and dropHeld', () => {
  // A "held" lock (A/B screen "Keep for Discovery": the lock carries a piece the design does not have yet, PS1) is the only thing effTank / dropHeld exist for.
  function heldDesign() {
    const st = new Store(freshScene()); const ghost = structuredClone(st.tank.items[0] ?? null);
    return { st, ghost };
  }
  it('characterization: with a held-piece lock, a gear-only card applies (applyCard checks against the bare design) where applyProposal against effTank refuses; no held lock = identical', () => {
    // control: no held lock -> both accept the same proposal
    const a = mk(), b = mk();
    const p = (s: Store): Proposal => ({ baseRev: s.rev, scope: ['tank'], delta: { set: { light: { ...structuredClone(s.tank.light), product: L2 } } }, summary: 'x' });
    expect(applyProposal(a, p(a)).ok).toBe(true);
    expect(applyCard(b, { ...p(b), source: 't', size: 1, gear: ['light'] } as unknown as DiscoveryProposal, false).ok).toBe(true);
    // held piece
    const { st } = heldDesign(); const held = { id: 99, kind: 'rock', x: 0, y: 0, z: 0, uid: 'held-rock-1' } as unknown as TankSetup['items'][number];
    st.update(s => { lockObject(s.tanks[s.active], 'held-rock-1', undefined, { item: structuredClone(held) }); }, { history: false });
    const q: Proposal = { baseRev: st.rev, scope: ['tank'], delta: { set: { light: { ...structuredClone(st.tank.light), product: L2 } } }, summary: 'x' };
    const viaProposal = checkProposal(st.tank, q, st.effTank), viaCard = checkProposal(st.tank, q);
    expect(viaProposal.ok).toBe(false);   // the effective design has the held piece; the proposal would drop it
    expect(viaCard.ok).toBe(true);        // applyCard's check: the bare design has no such piece, nothing to break
  });
});

describe('R346 / QA13 0793a40f5: "I own it" is one fact for the cost engine and the gear model', () => {
  it('REACHED: the Equipment screen (setOwned / useItem) syncs the unit flag', () => {
    const st = mk(); expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
  });
  // The other "I own it" entry point is the Guided "What you have" sheet (ui/guided/equipmentStep.ts -> ownedGear.applyOwned): it writes the unit flag only.
  it.fails('GAP G4 (Guided sheet after the Equipment screen made a gear model): the model learns what the sheet says is owned and in use', () => {
    const st = mk(); const st0 = emptyOwned(); st0.on.add('filter'); st0.filterKind = 'hob'; st0.filter = fB;
    st.edit(s => applyOwned(s, st0), { coalesce: 'owned' });
    expect(filterUnits(techOf(st.tank))[0]).toMatchObject({ product: fB, owned: true });   // the engine side works ($0)
    expect(modelUse(st.tank, 'filter')).toBe(fB);   // the model still says the old item is in use
    expect(isOwned(gearOfTank(st.tank), 'filter', fB)).toBe(true);
  });
  it.fails('GAP G4b: a later Equipment action in the same category does not silently un-own what the Guided sheet marked owned', () => {
    const st = mk(); const st0 = emptyOwned(); st0.on.add('filter'); st0.filterKind = 'hob'; st0.filter = fB;
    st.edit(s => applyOwned(s, st0), { coalesce: 'owned' });
    st.edit(s => setOwned(s, 'filter', fA, true));   // an unrelated tap on the old item re-derives the unit flag from the model
    expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
  });
});

describe('R348b / QA15 28c8cd8cd: every cost line is the figure the header adds', () => {
  function project(): TankSetup {
    const t = structuredClone(defaultSetup());
    t.tank = { ...t.tank, L: 36 * IN, D: 18 * IN, H: 16 * IN }; t.water.on = true; t.water.level = 0.9; t.water.salt = false; t.lid = 'glass';
    t.layout = { ...t.layout, id: 'nature' }; regenerate(t, 'all', 1);
    return ensureUids(t);
  }
  it.fails('GAP G5: the printed plan\'s shopping-list rows (scene/plan.ts:171 mean3) add up to the plan\'s own setupUsd (engine total, setupOf x price level)', () => {
    const pl = planOf(project()); const sum = pl.rows.reduce((t, r) => t + r.usd, 0);
    expect(Math.abs(sum - pl.setupUsd)).toBeLessThanOrEqual(pl.rows.length);   // rounding only
  });
});

describe('R340 / QA4 7b5911080 + R345 / QA11 fbb87e01b: the saved-tanks index survives a second writer, from every entry point that saves', () => {
  function shared(onSet?: (k: string, st: Storage) => void) {
    const values = new Map<string, string>(); const st = { get length() { return values.size; }, key: (i: number) => [...values.keys()][i] ?? null, getItem: (k: string) => values.get(k) ?? null, removeItem: (k: string) => { values.delete(k); }, setItem(k: string, v: string) { onSet?.(k, st as unknown as Storage); values.set(k, v); } } as unknown as Storage;
    return st;
  }
  it('REACHED: addOpenedToLibrary (open a file / shared link) while another tab saves keeps both entries', () => {
    let injected = false;
    const st = shared((k, s) => { if (k.startsWith('tanklook.lib.') && !injected) { injected = true; const o = defaultScene(); o.name = 'other-tab'; saveToLib(o, '', 'OTHER', s); } });
    const s1 = defaultScene(); s1.name = 'opened file';
    const r = addOpenedToLibrary(s1, () => '', st);
    expect(r.id).toBeTruthy(); expect(listLib(st).map(x => x.name).sort()).toEqual(['opened file', 'other-tab']);
  });
});
