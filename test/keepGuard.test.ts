// R386 Stage B: the Keep guard at every tool apply path (keepGuard, Store.guardedEdit, applyFix / applyFixes, applyBundle's scoped release, checkProposal's off-area check, the assistant's named refusal).
// All behind `?keeptree` (setKeepTreeOn): with the flag off every path is exactly as before. Checked by effect on the real store.
import { afterEach, describe, expect, it } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { ensureUids } from '../src/scene/uid';
import { addItem } from '../src/scene/itemEdit';
import { lockKitParts, lockObject, lockRoster } from '../src/scene/locks';
import { keepGuard } from '../src/scene/keepGuard';
import { setKeepTreeOn } from '../src/scene/keepFlag';
import { checkProposal, type Proposal } from '../src/scene/proposal';
import { PIECE_PINNED, setAreaKept, keepTank, keepWords, releaseTargetsOf } from '../src/scene/keepTree';
import { applyFix, applyFixes } from '../src/shell/logic/keepFix';
import type { FixPlan } from '../src/shell/logic/noteFixes';
import { runCommands } from '../src/assistant/execute';
import { freshScene } from '../src/scene/freshScene';
import type { TankSetup } from '../src/scene/types';

afterEach(() => setKeepTreeOn(null));
const fish = (id: number, species: string) => ({ id, species, x: 100 + id, y: 100, depth: 100, yaw: 0, pitch: 0, roll: 0, bend: 0 });
function base(): TankSetup {
  const t = structuredClone(defaultSetup());
  t.items = []; t.fish = [fish(1, 'kuhli'), fish(2, 'kuhli'), fish(3, 'neon-tetra')];
  addItem(t, 'river', 1, 11); addItem(t, 'seiryu', 2, 22);
  return ensureUids(t);
}
const storeOf = (t: TankSetup = base()) => new Store({ ...defaultScene(), tanks: [t] });
const plan = (what: string, apply: (t: TankSetup) => void): FixPlan => ({ kind: 'lid' as never, label: what, what, count: 1, ids: [], describe: what, apply });
const stone = (t: TankSetup) => t.items.find(i => i.variant === 'river')!;
const moveStone = (t: TankSetup) => { stone(t).x += 40; };
const widen = (t: TankSetup) => { t.tank = { ...t.tank, L: t.tank.L + 100 }; };
const say = () => { const log: { text: string; bad?: boolean }[] = []; return Object.assign((text: string, bad?: boolean) => { log.push({ text, bad }); }, { log }); };

describe('keepGuard (pure)', () => {
  it('a change that breaks nothing is allowed; each kind of keep is named by its tree path', () => {
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); keepTank(t); lockRoster(t, 'kuhli', 'exact', 2);
    const a = structuredClone(t); expect(keepGuard(t, a)).toEqual([]);
    a.items.find(i => i.variant === 'river')!.x += 40; a.tank = { ...a.tank, L: a.tank.L + 100 }; a.fish = a.fish.filter(f => f.id !== 1);
    const v = keepGuard(t, a);
    expect(v.map(x => x.kind).sort()).toEqual(['changed', 'roster', 'tank']);
    expect(keepWords(t, v)).toEqual(expect.arrayContaining(['Tank > Size and shape', 'Animals > kuhli', 'Hardscape > river']));
  });
  it('a tool may never edit the Keep settings; releasing is only by name', () => {
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]);
    const a = structuredClone(t); a.locks = { objects: [], roster: [] };
    expect(keepGuard(t, a).map(v => v.kind)).toContain('locks');
    const b = structuredClone(t); b.discoverOn = ['tank'];
    expect(keepGuard(t, b).map(v => v.kind)).toContain('locks');
    // the same change with the lock released by name, the stone moved: only that keep is dropped
    const c = structuredClone(t); c.locks = { objects: [], roster: [] }; moveStone(c);
    expect(keepGuard(t, c, { release: [stone(t).uid!] })).toEqual([]);
  });
  it('an area whose switch is off is kept whole: additions count; an untouched area does not', () => {
    const t = base(); setAreaKept(t, 'plants', true);
    const a = structuredClone(t); addItem(a, 'fern', 9, 99); ensureUids(a);
    expect(keepGuard(t, a).map(v => `${v.kind}:${v.target}`)).toEqual(['area:plants']);
    const b = structuredClone(t); moveStone(b); expect(keepGuard(t, b)).toEqual([]);
    expect(releaseTargetsOf(keepGuard(t, a))).toEqual(['area:plants']);
    expect(keepGuard(t, a, { release: ['area:plants'] })).toEqual([]);
  });
  it('bundle mode: its own new kit locks are fine, loosening a keep that was there is not', () => {
    const t = base(); const a = structuredClone(t); lockKitParts(a, ['light']);
    expect(keepGuard(t, a)).not.toEqual([]);                                   // default: any lock edit refused
    expect(keepGuard(t, a, { addLocks: true })).toEqual([]);                  // a bundle adds its own
    keepTank(t); const b = structuredClone(t); lockKitParts(b, ['tank']);     // a kit tank lock (dimensions only) replaces the whole-tank keep
    expect(keepGuard(t, b, { addLocks: true }).map(v => v.kind)).toEqual(['locks']);
  });
});

describe('Store.guardedEdit', () => {
  it('flag off: exactly editTank (a kept piece moves, nothing checked)', () => {
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); const x0 = stone(t).x, s = storeOf(t);
    expect(s.guardedEdit(0, moveStone)).toEqual({ ok: true });
    expect(stone(s.tank).x).toBe(x0 + 40);
  });
  it('flag on: a kept piece blocks the change, nothing changes, the violation names it', () => {
    setKeepTreeOn(true);
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); const s = storeOf(t), rev = s.rev, x0 = stone(s.tank).x;
    const r = s.guardedEdit(0, moveStone);
    expect(r.ok).toBe(false); if (!r.ok) expect(r.violations.map(v => v.target)).toEqual([stone(t).uid]);
    expect(stone(s.tank).x).toBe(x0); expect(s.rev).toBe(rev);
  });
  it('an indirect change is caught: a tank resize that nudges a kept stone is judged on the landed design', () => {
    setKeepTreeOn(true);
    const t = base(); const st = stone(t); st.x = t.tank.L - 5; lockObject(t, st.uid!, [...PIECE_PINNED]);
    const s = storeOf(ensureUids(t));
    const shrink = (x: TankSetup) => { x.tank = { ...x.tank, L: x.tank.L - 200 }; };
    expect(s.guardedEdit(0, shrink).ok).toBe(false);
  });
  it('release then edit is ONE undo step and undo restores the keep; another keep stays enforced', () => {
    setKeepTreeOn(true);
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); keepTank(t); const x0 = stone(t).x, uid = stone(t).uid!, s = storeOf(t), marks = s.mark;
    const both = (x: TankSetup) => { moveStone(x); widen(x); };
    const r = s.guardedEdit(0, both, { release: [stone(t).uid!] });
    expect(r.ok).toBe(false); if (!r.ok) expect(r.violations.map(v => v.kind)).toEqual(['tank']);   // the tank keep still blocks
    expect(s.mark).toBe(marks);
    const ok = s.guardedEdit(0, moveStone, { release: [stone(t).uid!] });
    expect(ok.ok).toBe(true); expect(s.mark).toBe(marks + 1);
    expect(s.tank.locks!.objects.some(o => o.target === stone(t).uid)).toBe(false);
    s.undo();
    expect(s.tank.locks!.objects.some(o => o.target === uid)).toBe(true); expect(stone(s.tank).x).toBe(x0);
  });
});

describe('Fix and Fix all', () => {
  it('single Fix: refused with the kept item named; unprotected succeeds; flag off applies as today', () => {
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]);
    let s = storeOf(structuredClone(t)), log = say();
    expect(applyFix(s, plan('Move the stone', moveStone), log)).toBe(true);   // flag off
    setKeepTreeOn(true);
    s = storeOf(structuredClone(t)); log = say();
    expect(applyFix(s, plan('Move the stone', moveStone), log)).toBe(false);
    expect(log.log[0].bad).toBe(true); expect(log.log[0].text).toContain('Hardscape > River stone 1 is kept'); expect(log.log[0].text).toContain('Not applied');
    expect(applyFix(s, plan('Widen', widen), log)).toBe(true);                // not kept: fine
  });
  it('Fix all: plans judged one by one, conflicts skipped and named, the rest applied in one undo group, never reported as fully fixed', () => {
    setKeepTreeOn(true);
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); const s = storeOf(t), log = say(), marks = s.mark;
    const res = applyFixes(s, [plan('Move the stone', moveStone), plan('Widen the tank', widen), plan('Lower the light', x => { x.light = { ...x.light, count: x.light.count + 1 }; })], log);
    expect(res.applied.map(p => p.what)).toEqual(['Widen the tank', 'Lower the light']); expect(res.skipped.map(x => x.plan.what)).toEqual(['Move the stone']);
    expect(log.log[0].text).toBe('2 of 3 applied. Skipped: Move the stone (Hardscape > River stone 1 is kept).');
    expect(s.mark).toBe(marks + 1);   // one undo group
    s.undo(); expect(s.tank.tank.L).toBe(base().tank.L);
  });
  it('a later plan is judged against the state the earlier ones produced', () => {
    setKeepTreeOn(true);
    const t = base(); keepTank(t); const s = storeOf(t), log = say();
    const res = applyFixes(s, [plan('Widen the tank', widen), plan('Widen again', widen)], log);
    expect(res.applied).toEqual([]); expect(res.skipped.length).toBe(2);
  });
});

describe('proposal paths', () => {
  const prop = (t: TankSetup): Proposal => ({ baseRev: 0, scope: ['tank', 'animals', 'plants', 'hardscape', 'substrate'], delta: { items: { add: [{ ...structuredClone(t.items[0]), id: 0, uid: undefined, variant: 'fern', kind: 'plant' } as never] } }, summary: 'add a plant' });
  it('checkProposal refuses a change to an area that is off only with the flag on', () => {
    const t = base(); setAreaKept(t, 'plants', true);
    expect(checkProposal(t, { ...prop(t), scope: ['plants'] }).violations).toEqual([]);   // flag off: as today (scope says it is allowed here)
    setKeepTreeOn(true);
    expect(checkProposal(t, { ...prop(t), scope: ['plants'] }).violations.map(v => v.kind)).toEqual(['area']);
  });
  it('the assistant batch stays atomic and the refusal names the kept item (flag on); the old words with the flag off', () => {
    const t = base(); keepTank(t);
    const run = () => { const s = new Store({ ...freshScene(), tanks: [structuredClone(t)] }); return { s, r: runCommands(s, { schemaVersion: 1, expectedRevision: s.rev, actions: [{ type: 'set_tank_preset', presetId: 'g40b', confirm: true }] }) }; };
    let o = run(); expect(o.r.ok).toBe(false); expect(JSON.stringify(o.r.actions)).toContain('A locked item would change');
    setKeepTreeOn(true); o = run();
    expect(o.r.ok).toBe(false); expect(JSON.stringify(o.r.actions)).toContain('Tank > Size and shape');
  });
});
