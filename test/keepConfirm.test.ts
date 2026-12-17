// R386 Stage C3: the Fix confirm and the bundle confirm under ?keeptree. A plan a keep blocks is named and judged BEFORE Confirm (judgePlan); "Release X, then check again" passes the release into
// the one undo step (applyFixes with releases); a second blocker is named in turn; the bundle confirm lists every keep it clears by tree name and names the keep it may not change.
import { afterEach, describe, expect, it } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { ensureUids } from '../src/scene/uid';
import { addItem } from '../src/scene/itemEdit';
import { lockObject } from '../src/scene/locks';
import { setKeepTreeOn } from '../src/scene/keepFlag';
import { PIECE_PINNED } from '../src/scene/keepTree';
import { applyFixes, judgePlan, applyRefusal } from '../src/shell/logic/keepFix';
import { bundleBlockers, bundleClears, applyPlan } from '../src/shell/logic/deals';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { defaultProfile } from '../src/demand';
import type { FixPlan } from '../src/shell/logic/noteFixes';
import type { TankSetup } from '../src/scene/types';

afterEach(() => setKeepTreeOn(null));
const base = (): TankSetup => { const t = structuredClone(defaultSetup()); t.items = []; t.fish = []; addItem(t, 'river', 1, 11); addItem(t, 'seiryu', 2, 22); return ensureUids(t); };
const storeOf = (t: TankSetup = base()) => new Store({ ...defaultScene(), tanks: [t] });
const plan = (what: string, apply: (t: TankSetup) => void): FixPlan => ({ kind: 'lid' as never, label: what, what, count: 1, ids: [], describe: what, apply });
const stone = (t: TankSetup) => t.items.find(i => i.variant === 'river')!, other = (t: TankSetup) => t.items.find(i => i.variant === 'seiryu')!;
const moveStone = (t: TankSetup) => { stone(t).x += 40; };
const moveBoth = (t: TankSetup) => { stone(t).x += 40; other(t).x += 40; };
const noop = () => { /* say */ };

describe('Fix confirm: judging a plan before Confirm', () => {
  it('flag off: nothing is ever blocked; flag on: a plan a keep blocks is named, an allowed plan is not', () => {
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]);
    expect(judgePlan(storeOf(structuredClone(t)), plan('Move the stone', moveStone))).toBeUndefined();
    setKeepTreeOn(true);
    const s = storeOf(structuredClone(t)), b = judgePlan(s, plan('Move the stone', moveStone))!;
    expect(b.words).toContain('Hardscape > River stone 1 is kept'); expect(b.names).toEqual(['Hardscape > River stone 1']); expect(b.targets).toEqual([stone(t).uid]);
    expect(judgePlan(s, plan('Widen', x => { x.tank = { ...x.tank, L: x.tank.L + 100 }; }))).toBeUndefined();
  });
  it('judging changes nothing', () => {
    setKeepTreeOn(true); const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); const s = storeOf(t), rev = s.rev, before = JSON.stringify(s.scene);
    judgePlan(s, plan('Move the stone', moveStone)); expect(s.rev).toBe(rev); expect(JSON.stringify(s.scene)).toBe(before);
  });
  it('"Release X, then check again": the release clears that keep; a second blocker is named in turn', () => {
    setKeepTreeOn(true); const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); lockObject(t, other(t).uid!, [...PIECE_PINNED]); const s = storeOf(t), p = plan('Move both', moveBoth);
    const first = judgePlan(s, p)!; expect(first.targets.length).toBe(2);   // both are in the way: one button releases both
    const only = judgePlan(s, p, [stone(t).uid!])!; expect(only.names).toEqual(['Hardscape > Seiryu 1']); expect(only.targets).toEqual([other(t).uid]);   // after releasing one, the other is named
    expect(judgePlan(s, p, first.targets)).toBeUndefined();
  });
});

describe('Fix confirm: Confirm with a release', () => {
  it('the released keep is dropped and the plan applied as ONE undo step; undo restores the keep; other keeps stay', () => {
    setKeepTreeOn(true); const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); lockObject(t, other(t).uid!, [...PIECE_PINNED]);
    const s = storeOf(t), p = plan('Move the stone', moveStone), x0 = stone(s.tank).x, marks = s.mark;
    const res = applyFixes(s, [p], noop, new Map([[p, [stone(t).uid!]]]));
    expect(res.applied).toEqual([p]); expect(stone(s.tank).x).toBe(x0 + 40);
    expect(s.tank.locks!.objects.some(o => o.target === stone(t).uid)).toBe(false); expect(s.tank.locks!.objects.some(o => o.target === other(t).uid)).toBe(true);
    expect(s.mark).toBe(marks + 1);
    s.undo(); expect(stone(s.tank).x).toBe(x0); expect(s.tank.locks!.objects.some(o => o.target === stone(t).uid)).toBe(true);
  });
  it('without the release the same plan is skipped and named, and nothing changes', () => {
    setKeepTreeOn(true); const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]); const s = storeOf(t), log: string[] = [], p = plan('Move the stone', moveStone);
    const res = applyFixes(s, [p], (x: string) => { log.push(x); });
    expect(res.skipped.length).toBe(1); expect(log[0]).toContain('River stone 1 is kept');
  });
});

describe('bundle confirm', () => {
  const NOW = Date.parse('2026-11-18'), P = defaultProfile();
  const mk = () => { const s = new Store(parseScene(JSON.parse(SCENES.clownnano)).scene); s.update(() => {}, { history: false }); return s; };
  it('lists every keep it clears by tree name (a kept light), and nothing when none is kept', () => {
    setKeepTreeOn(true); const s = mk(), none = applyPlan(s.tank, P, 'petsmart-top-fin-essentials-20', NOW)!;
    expect(bundleClears(s.tank, none)).toEqual([]);
    s.update(sc => { lockObject(sc.tanks[sc.active], 'light'); });
    const p = applyPlan(s.tank, P, 'petsmart-top-fin-essentials-20', NOW)!;
    expect(bundleClears(s.tank, p)).toEqual(['Equipment > Light (you kept it) is released']);
  });
  it('nothing blocks a bundle when nothing it may not clear is kept', () => {
    setKeepTreeOn(true); const s = mk(), p = applyPlan(s.tank, P, 'petsmart-top-fin-essentials-20', NOW)!;
    expect(bundleBlockers(s, p)).toEqual([]);
    expect(p.deal.includes).toEqual(expect.arrayContaining(['light']));
  });
  it('flag off: no blockers are ever reported', () => {
    const s = mk(), p = applyPlan(s.tank, P, 'petsmart-top-fin-essentials-20', NOW)!; expect(bundleBlockers(s, p)).toEqual([]);
  });
});

describe('Equipment row labels (C3 polish)', () => {
  it('read "Light", "Filter", "Heater" in the Keep card, not the lowercase part ids', async () => {
    const { keepTreeOf } = await import('../src/scene/keepTree'), { shellNames } = await import('../src/shell/logic/keepFix');
    const rows = keepTreeOf(base(), shellNames).groups.find(g => g.id === 'equipment')!.rows;
    expect(rows.map(r => r.label)).toEqual(expect.arrayContaining(['Light', 'Filter', 'Heater']));
  });
});

describe('C4: an Apply a kept item refused names that item', () => {
  const refused = (reason: 'locks' | 'scope', violations: Parameters<typeof applyRefusal>[1] extends infer R ? (R extends { violations: infer V } ? V : never) : never) => ({ ok: false as const, reason, outside: [], violations });
  it('flag on: a locks refusal names the kept piece; a stale or scope refusal keeps the old words; flag off keeps the old words', () => {
    const t = base(); lockObject(t, stone(t).uid!, [...PIECE_PINNED]);
    setKeepTreeOn(true);
    const s = storeOf(t), v = s.guardCheck(s.scene.active, x => moveStone(x));
    expect(v.length).toBeGreaterThan(0);
    setKeepTreeOn(false); expect(applyRefusal(s, refused('locks', v), 'OLD')).toBe('OLD');   // flag off
    setKeepTreeOn(true);
    expect(applyRefusal(s, refused('locks', v), 'OLD')).toBe('Not applied: Hardscape > River stone 1 is kept.');
    expect(applyRefusal(s, refused('scope', []), 'OLD')).toBe('OLD');
    expect(applyRefusal(s, refused('locks', []), 'OLD')).toBe('OLD');
  });
});
