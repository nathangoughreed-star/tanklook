// R386 Stage A: the Keep tree as pure data (src/scene/keepTree.ts) and the new `locks.tankFree` flag. Every row of the transition table in
// research/design/R386-keep-tree.md section 1, checked by EFFECT (lockViolations, locksOf, discoverIsOn), not by icon.
import { describe, expect, it } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { ensureUids } from '../src/scene/uid';
import { addItem } from '../src/scene/itemEdit';
import { discoverIsOn } from '../src/scene/discoverScope';
import { lockObject, lockRoster, lockViolations, locksOf, parseLocks, lockKitParts } from '../src/scene/locks';
import { editGear, gearOfTank, isLockedItem, lockedGearParts } from '../src/scene/gearOwn';
import { parseScene } from '../src/scene/validate';
import {
  PIECE_KEEP, REQUIRE_LISTED, REQUIRE_PLANNED, REQUIRE_SUGGEST, anyKept, keepAll, keepTank, keepTreeOf, keptByBundle, releaseAll, releaseRequired, releaseTank, requireNote, requireProduct,
  setAreaKept, setMemberKept, setPiecePinned, tankImplicit, type KeepGroup, type KeepRow,
} from '../src/scene/keepTree';
import { OWNED } from '../src/demand/suggest';
import { FILTER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import type { TankSetup } from '../src/scene/types';

const fish = (id: number, species: string) => ({ id, species, x: 100 + id, y: 100, depth: 100, yaw: 0, pitch: 0, roll: 0, bend: 0 });
function base(): TankSetup {
  const t = structuredClone(defaultSetup());
  t.fish = [fish(1, 'kuhli'), fish(2, 'kuhli'), fish(3, 'neon-tetra')]; t.items = [];
  addItem(t, 'river', 1, 11); addItem(t, 'seiryu', 2, 22); addItem(t, 'fern', 3, 33);
  return ensureUids(t);
}
const group = (t: TankSetup, id: string): KeepGroup => keepTreeOf(t).groups.find(g => g.id === id)!;
const row = (t: TankSetup, gid: string, rid: string): KeepRow => { const find = (rs: KeepRow[]): KeepRow | undefined => { for (const r of rs) { if (r.id === rid) return r; const k = r.kids && find(r.kids); if (k) return k; } }; return find(group(t, gid).rows)!; };
const stoneUid = (t: TankSetup) => t.items.find(i => i.variant === 'river')!.uid!;
const itemRow = (_t: TankSetup, uid: string) => `item:${uid}`;
/** a copy of `t` with the first stone moved, the tank widened, and a kuhli removed: every change the member locks could object to */
const moved = (t: TankSetup) => { const a = structuredClone(t); a.items.find(i => i.variant === 'river')!.x += 50; return a; };
const stretched = (t: TankSetup) => { const a = structuredClone(t); a.tank = { ...a.tank, L: a.tank.L + 100 }; return a; };
const fewerKuhli = (t: TankSetup) => { const a = structuredClone(t); a.fish = a.fish.filter(f => f.id !== 1); return a; };

describe('locks.tankFree: saved state', () => {
  it('a lone tankFree survives parseLocks (it used to return undefined)', () => {
    expect(parseLocks({ objects: [], roster: [], tankFree: true })).toEqual({ objects: [], roster: [], tankFree: true });
    expect(parseLocks({ objects: [], roster: [] })).toBeUndefined();
    expect(parseLocks({ objects: [], roster: [], tankFree: 'yes' })).toBeUndefined();
  });
  it('round-trips through save and load, alone and next to real locks', () => {
    const t = base(); releaseTank(t);
    expect(t.locks).toEqual({ objects: [], roster: [], tankFree: true });
    let back = parseScene(JSON.parse(JSON.stringify({ ...defaultScene(), tanks: [t] }))).scene.tanks[0];
    expect(back.locks?.tankFree).toBe(true);
    lockObject(t, stoneUid(t), [...PIECE_KEEP]); lockRoster(t, 'kuhli', 'atLeast', 2);
    back = parseScene(JSON.parse(JSON.stringify({ ...defaultScene(), tanks: [t] }))).scene.tanks[0];
    expect(back.locks).toEqual(t.locks);
    expect(back.locks?.roster[0].mode).toBe('atLeast');   // saved modes other than exact are preserved untouched
  });
  it('an old save with no flag is the implicit default (not free)', () => {
    const t = base(); expect(tankImplicit(t)).toBe(true);
    expect(group(t, 'tank').rows[0].mark).toBe('discover');
  });
});

describe('tank row', () => {
  it('implicit -> explicit whole-tank lock (all groups) clears tankFree; protection gets stronger in every tool', () => {
    const t = base(); t.locks = { objects: [], roster: [], tankFree: true };
    expect(group(t, 'tank').rows[0].mark).toBe('free');
    expect(keepTank(t)).toBe('ok');
    expect(t.locks!.tankFree).toBeUndefined();
    expect(lockViolations(t, stretched(t)).map(v => v.kind)).toEqual(['tank']);
    expect(group(t, 'tank').rows[0].mark).toBe('kept');
    expect(group(t, 'tank').rows[0].kids!.map(k => k.label)).toEqual(['Size and shape', 'Stand and lid', 'Water']);
  });
  it('release removes the lock and sets tankFree (fully free)', () => {
    const t = base(); keepTank(t);
    expect(releaseTank(t)).toBe('ok');
    expect(locksOf(t).objects.some(o => o.target === 'tank')).toBe(false);
    expect(t.locks!.tankFree).toBe(true);
    expect(lockViolations(t, stretched(t))).toEqual([]);
  });
  it('a bundle tank lock asks first and is released only when confirmed (unlockTank used to remove it silently)', () => {
    const t = base(); lockKitParts(t, ['tank', 'stand']);
    expect(releaseTank(t)).toBe('kit');
    expect(t.locks!.objects.some(o => o.target === 'tank')).toBe(true);
    expect(group(t, 'tank').rows[0].kit).toBe(true);
    expect(releaseTank(t, { kitOk: true })).toBe('ok');
    expect(t.locks!.objects.some(o => o.target === 'tank')).toBe(false);
  });
  it('tankFree plus a lock: the lock wins', () => {
    const t = base(); t.locks = { objects: [], roster: [], tankFree: true }; lockObject(t, 'tank', ['dimensions']);
    expect(lockViolations(t, stretched(t)).length).toBe(1);
    expect(group(t, 'tank').rows[0].mark).toBe('part');
  });
  it('a part-kept tank (Apply and keep writes dimensions only) shows Size and shape kept, not the whole tank', () => {
    const t = base(); lockObject(t, 'tank', ['dimensions']);
    const r = group(t, 'tank').rows[0];
    expect(r.mark).toBe('part');
    expect(r.kids!.map(k => [k.label, k.mark])).toEqual([['Size and shape', 'kept'], ['Stand and lid', 'free'], ['Water', 'free']]);
  });
});

describe('area keep (the Discover switch)', () => {
  it('area off: whole area kept, children show "with the area" and cannot be toggled; saved member locks come back as saved', () => {
    const t = base(); const u = stoneUid(t); setMemberKept(t, itemRow(t, u), true);
    const saved = JSON.stringify(t.locks);
    expect(setAreaKept(t, 'hardscape', true)).toBe('ok');
    expect(discoverIsOn(t, 'hardscape')).toBe(false); expect(discoverIsOn(t, 'substrate')).toBe(false);
    const g = group(t, 'hardscape');
    expect(g.mark).toBe('area'); expect(g.summary).toBe('whole area kept');
    expect(g.rows.every(r => r.mark === 'area' && r.disabled)).toBe(true);
    expect(setMemberKept(t, itemRow(t, u), false)).toBe('blocked');
    expect(JSON.stringify(t.locks)).toBe(saved);   // nothing changed underneath
    setAreaKept(t, 'hardscape', false);
    expect(JSON.stringify(t.locks)).toBe(saved); expect(t.discoverOn).toBeUndefined();
    expect(row(t, 'hardscape', itemRow(t, u)).mark).toBe('kept');
  });
  it('hardscape owns two switches: parent filled only when both are off; one off shows a ring', () => {
    const t = base();
    setAreaKept(t, 'hardscape', true); expect(group(t, 'hardscape').mark).toBe('area');
    setAreaKept(t, 'hardscape', false);
    t.discoverOn = ['tank', 'animals', 'plants', 'hardscape'];   // substrate switch off alone
    const g = group(t, 'hardscape'); expect(g.mark).toBe('part'); expect(g.summary).toBe('substrate area kept');
    expect(row(t, 'hardscape', 'substrate').mark).toBe('area');
    expect(row(t, 'hardscape', itemRow(t, stoneUid(t))).mark).toBe('free');   // the hardscape switch is still on
  });
  it('an area off is also an effect: scope excludes the tab', () => {
    const t = base(); setAreaKept(t, 'animals', true); setAreaKept(t, 'plants', true);
    expect(discoverIsOn(t, 'animals')).toBe(false); expect(discoverIsOn(t, 'plants')).toBe(false); expect(discoverIsOn(t, 'tank')).toBe(true);
    expect(group(t, 'animals').mark).toBe('area'); expect(group(t, 'plants').mark).toBe('area');
  });
  it('equipment has no area switch', () => {
    const t = base(); expect(group(t, 'equipment').areaSwitch).toBe(false);
    expect(setAreaKept(t, 'equipment', true)).toBe('nothing'); expect(t.discoverOn).toBeUndefined();
  });
});

describe('members, counts, empty groups', () => {
  it('some members kept: ring and "1 of 2 kept"; releasing one child removes only that lock', () => {
    const t = base(); const a = t.items.filter(i => i.variant !== 'fern').map(i => i.uid!);
    setMemberKept(t, itemRow(t, a[0]), true);
    let g = group(t, 'hardscape');   // 2 stones + substrate = 3 members
    expect(g.mark).toBe('part'); expect(g.summary).toBe('1 of 3 kept');
    setMemberKept(t, itemRow(t, a[1]), true); setMemberKept(t, 'substrate', true);
    g = group(t, 'hardscape'); expect(g.summary).toBe('all kept'); expect(g.mark).toBe('part');   // all kept is a ring, never "whole area"
    expect(discoverIsOn(t, 'hardscape')).toBe(true);
    setMemberKept(t, itemRow(t, a[0]), false);
    expect(t.locks!.objects.map(o => o.target).sort()).toEqual([a[1], 'substrate'].sort());
    expect(group(t, 'hardscape').summary).toBe('2 of 3 kept');
  });
  it('a new member under member locks is free; the count updates', () => {
    const t = base(); setMemberKept(t, itemRow(t, stoneUid(t)), true);
    addItem(t, 'dragon', 9, 99); ensureUids(t);
    const g = group(t, 'hardscape'); expect(g.summary).toBe('1 of 4 kept');
    expect(g.rows.find(r => r.label === 'dragon')!.mark).toBe('free');
  });
  it('an empty group never shows "all kept"', () => {
    const t = base(); t.items = []; t.fish = [];
    expect(group(t, 'plants').rows).toEqual([]); expect(group(t, 'plants').summary).toBe(''); expect(group(t, 'plants').mark).toBe('free');
    expect(group(t, 'animals').summary).toBe('');
    setAreaKept(t, 'plants', true); expect(group(t, 'plants').summary).toBe('whole area kept');   // an empty kept area stops Discover filling it
  });
  it('a kept piece: may move by default, Pinned when position is added, Custom for any other mask, back by the user only', () => {
    const t = base(); const u = stoneUid(t); setMemberKept(t, itemRow(t, u), true);
    expect(row(t, 'hardscape', itemRow(t, u)).note).toBe('May move');
    expect(lockViolations(t, moved(t))).toEqual([]);                        // it may move
    expect(setPiecePinned(t, u, true)).toBe('ok');
    expect(row(t, 'hardscape', itemRow(t, u)).note).toBe('Pinned');
    expect(lockViolations(t, moved(t)).map(v => v.kind)).toEqual(['changed']);   // pinned: the move is refused
    setPiecePinned(t, u, false); expect(row(t, 'hardscape', itemRow(t, u)).note).toBe('May move');
    t.locks!.objects.find(o => o.target === u)!.props = ['size'];
    expect(row(t, 'hardscape', itemRow(t, u)).note).toBe('Custom');
    expect(t.locks!.objects.find(o => o.target === u)!.props).toEqual(['size']);   // reading never rewrites props
  });
  it('plants and hard pieces sit in their own groups', () => {
    const t = base();
    expect(group(t, 'hardscape').rows.filter(r => r.id.startsWith('item:')).length).toBe(2);
    expect(group(t, 'plants').rows.length).toBe(1);
  });
});

describe('animals', () => {
  it('keep a species = Exactly N (the current count), checked through lockViolations; release removes only it', () => {
    const t = base(); expect(setMemberKept(t, 'species:kuhli', true)).toBe('ok');
    expect(t.locks!.roster).toEqual([{ species: 'kuhli', mode: 'exact', n: 2 }]);
    expect(row(t, 'animals', 'species:kuhli').note).toBe('Exactly 2');
    expect(lockViolations(t, fewerKuhli(t)).map(v => v.kind)).toEqual(['roster']);
    expect(group(t, 'animals').summary).toBe('1 of 2 kept');
    setMemberKept(t, 'species:kuhli', false); expect(t.locks!.roster).toEqual([]);
  });
  it('saved roster modes are shown and preserved untouched', () => {
    const t = base(); lockRoster(t, 'kuhli', 'atLeast', 2); lockRoster(t, 'neon-tetra', 'speciesOnly', 1);
    expect(row(t, 'animals', 'species:kuhli').note).toBe('At least 2');
    expect(row(t, 'animals', 'species:neon-tetra').note).toBe('Species stays');
    expect(t.locks!.roster.map(r => r.mode)).toEqual(['atLeast', 'speciesOnly']);
  });
  it('a legacy fish-uid lock is a grey sub-row under its species with its own release, never a species-count lock', () => {
    const t = base(); const f = t.fish[0]; lockObject(t, f.uid!);
    const r = row(t, 'animals', 'species:kuhli');
    expect(r.mark).toBe('part'); expect(r.kids!.length).toBe(1); expect(r.kids![0]).toMatchObject({ legacy: true, label: '1 animal kept' });
    expect(t.locks!.roster).toEqual([]);
    expect(setMemberKept(t, `fish:${f.uid}`, true)).toBe('nothing');   // no new per-animal control
    expect(setMemberKept(t, `fish:${f.uid}`, false)).toBe('ok');
    expect(t.locks!.objects).toEqual([]);
  });
  it('a roster lock for a species no longer in the tank still shows', () => {
    const t = base(); lockRoster(t, 'honey-gourami', 'exact', 2);
    expect(row(t, 'animals', 'species:honey-gourami').note).toBe('Exactly 2');
    expect(setMemberKept(t, 'species:honey-gourami', true)).toBe('nothing');   // none present: nothing to count
  });
});

describe('equipment branch', () => {
  const [L1] = LIGHT_PRODUCTS.map(p => p.id), [F1] = FILTER_PRODUCTS.map(p => p.id);
  it('keep an installed light = a member lock, enforced; release removes it', () => {
    const t = base(); setMemberKept(t, 'gear:light', true);
    expect(row(t, 'equipment', 'gear:light').mark).toBe('kept');
    const a = structuredClone(t); a.light = { ...a.light, product: L1 };
    expect(lockViolations(t, a).map(v => v.target)).toEqual(['light']);
    setMemberKept(t, 'gear:light', false); expect(row(t, 'equipment', 'gear:light').mark).toBe('free');
  });
  it('a required product that is not installed is a Required row and enforces nothing; once installed it becomes kept and enforced', () => {
    const t = base(); requireProduct(t, 'filter', F1);
    expect(isLockedItem(gearOfTank(t), 'filter', F1)).toBe(true);
    const r = row(t, 'equipment', 'gear:filter');
    expect(r.mark).toBe('required'); expect(r.note).toContain('Discover and Suggest plan around it');
    expect(lockedGearParts(gearOfTank(t))).toEqual([]);
    expect(group(t, 'equipment').summary).toBe('1 required');
    editGear(t, g => ({ ...g, filter: { ...g.filter, use: F1 } }));   // the item is now in use
    expect(row(t, 'equipment', 'gear:filter').mark).toBe('kept');
    expect(group(t, 'equipment').summary).toBe('1 kept');
    expect(locksOf(t).objects.some(o => o.target === 'filter')).toBe(true);
    setMemberKept(t, 'gear:filter', false);   // release removes the lock in either state
    expect(row(t, 'equipment', 'gear:filter').mark).toBe('free'); expect(isLockedItem(gearOfTank(t), 'filter', F1)).toBe(false);
  });
  it('the same requirement on a skimmer is saved, listed as Required, never enforced after installation', () => {
    const t = base(); requireProduct(t, 'skimmer', 'some-skimmer');
    expect(row(t, 'equipment', 'req:skimmer').mark).toBe('required'); expect(row(t, 'equipment', 'req:skimmer').note).toContain('Suggest plans around it');
    editGear(t, g => ({ ...g, skimmer: { ...g.skimmer, use: 'some-skimmer' } }));
    expect(locksOf(t).objects).toEqual([]);                       // no guard target exists for it
    expect(row(t, 'equipment', 'req:skimmer').mark).toBe('required');   // the row keeps saying so
    expect(setMemberKept(t, 'req:skimmer', false)).toBe('ok');
    expect(group(t, 'equipment').rows.some(r => r.id === 'req:skimmer')).toBe(false);
  });
  it('a required co2 writes the same CatGear.locked as the Equipment screen and survives save and load', () => {
    const t = base(); requireProduct(t, 'co2', 'kit-a'); requireProduct(t, 'co2', 'kit-a');   // twice: no duplicate
    expect(gearOfTank(t).co2.locked).toEqual(['kit-a']);
    const back = parseScene(JSON.parse(JSON.stringify({ ...defaultScene(), tanks: [t] }))).scene.tanks[0];
    expect(gearOfTank(back).co2.locked).toEqual(['kit-a']);
    expect(row(back, 'equipment', 'req:co2').note).toContain('no tool checks it yet');
    releaseRequired(back, 'co2'); expect(group(back, 'equipment').rows.some(r => r.id === 'req:co2')).toBe(false);
  });
  it('honest lines per category agree with what OWNED really checks', () => {
    const checked = OWNED.filter(o => o.check).map(o => o.id).sort(), unchecked = OWNED.filter(o => !o.check).map(o => o.id).sort();
    expect(checked).toEqual([...REQUIRE_PLANNED, ...REQUIRE_SUGGEST].sort());
    expect(unchecked).toEqual([...REQUIRE_LISTED].sort());
    expect(requireNote('skimmer')).not.toBe(requireNote('co2'));
  });
  it('a bundle light is tagged and asks before release', () => {
    const t = base(); lockKitParts(t, ['light']);
    expect(row(t, 'equipment', 'gear:light')).toMatchObject({ mark: 'kept', kit: true, note: 'from your bundle' });
    expect(setMemberKept(t, 'gear:light', false)).toBe('kit'); expect(isLockedKit(t, 'light')).toBe(true);
    expect(setMemberKept(t, 'gear:light', false, { kitOk: true })).toBe('ok');
  });
});
const isLockedKit = (t: TankSetup, target: string) => !!t.locks?.objects.find(o => o.target === target)?.kit;

describe('Keep all and Release all', () => {
  it('Keep all: hardscape, substrate, plants, animals areas kept; the explicit tank lock; light, filter, heater locks', () => {
    const t = base(); releaseTank(t); keepAll(t);
    for (const tab of ['hardscape', 'substrate', 'plants', 'animals'] as const) expect(discoverIsOn(t, tab)).toBe(false);
    expect(discoverIsOn(t, 'tank')).toBe(true);
    expect(t.locks!.tankFree).toBeUndefined();
    expect(locksOf(t).objects.map(o => o.target).sort()).toEqual(['filter', 'heater', 'light', 'tank']);
    expect(lockViolations(t, stretched(t)).length).toBe(1);
    for (const g of ['hardscape', 'plants', 'animals']) expect(group(t, g).mark).toBe('area');
  });
  it('Keep all does not touch kit locks or required products', () => {
    const t = base(); lockKitParts(t, ['light']); requireProduct(t, 'co2', 'kit-a'); keepAll(t);
    expect(isLockedKit(t, 'light')).toBe(true); expect(gearOfTank(t).co2.locked).toEqual(['kit-a']);
  });
  it('Release all: switches on, ordinary member locks (legacy fish-uid included) and explicit tank lock gone, tankFree set; kit locks and required products stay', () => {
    const t = base(); setMemberKept(t, itemRow(t, stoneUid(t)), true); setMemberKept(t, 'species:kuhli', true); lockObject(t, t.fish[2].uid!);
    keepTank(t); setAreaKept(t, 'plants', true); lockKitParts(t, ['light', 'filter']); requireProduct(t, 'co2', 'kit-a');
    expect(keptByBundle(t).sort()).toEqual(['filter', 'light']);
    releaseAll(t);
    expect(t.discoverOn).toBeUndefined();
    expect(t.locks!.roster).toEqual([]);
    expect(t.locks!.objects.map(o => o.target).sort()).toEqual(['filter', 'light']);
    expect(t.locks!.tankFree).toBe(true);
    expect(gearOfTank(t).co2.locked).toEqual(['kit-a']);
    expect(group(t, 'hardscape').mark).toBe('free');
    expect(lockViolations(t, stretched(t))).toEqual([]);
  });
  it('Release all on a design with nothing kept leaves nothing to release (and the switch is on)', () => {
    const t = base(); expect(anyKept(t)).toBe(false);
    keepAll(t); expect(anyKept(t)).toBe(true);
    releaseAll(t); expect(t.discoverOn).toBeUndefined();
  });
});
