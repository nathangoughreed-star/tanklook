// R386 Stage C1: the Keep card's rules (what a press does, what the header says), checked by effect on the pure tree. The component itself is thin: every press runs one of these transitions through store.edit.
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { ensureUids } from '../src/scene/uid';
import { keepTreeOf, setMemberKept, setAreaKept, releaseAll, type KeepRow, type KeepGroup } from '../src/scene/keepTree';
import { lockViolations, locksOf } from '../src/scene/locks';
import { keepSummary, keepsOnPress, pressable, releaseOnly } from '../src/shell/keepTree';
import { shellNames } from '../src/shell/logic/keepFix';
import { allCategories, categoryView, pickLock, itemName } from '../src/shell/logic/equipment';
import { gearOfTank, isLockedItem } from '../src/scene/gearOwn';
import type { TankSetup } from '../src/scene/types';

const base = (): TankSetup => { const t = structuredClone(defaultSetup()); t.items = []; return ensureUids(t); };
const rowOf = (t: TankSetup, id: string): KeepRow => { for (const g of keepTreeOf(t, shellNames).groups) { const walk = (rows: KeepRow[]): KeepRow | undefined => { for (const r of rows) { if (r.id === id) return r; const k = r.kids && walk(r.kids); if (k) return k; } }; const r = walk(g.rows); if (r) return r; } throw new Error(id); };
const group = (t: TankSetup, id: string): KeepGroup => keepTreeOf(t, shellNames).groups.find(g => g.id === id)!;
const press = (t: TankSetup, id: string) => { const r = rowOf(t, id); return setMemberKept(t, id, keepsOnPress(r)); };

describe('the Keep card: what pressing a row does', () => {
  it('the implicit Discover-only tank: one press keeps it everywhere (an explicit lock), the next releases it (free)', () => {
    const t = base(); expect(rowOf(t, 'tank').mark).toBe('discover');
    press(t, 'tank'); expect(rowOf(t, 'tank').mark).toBe('kept'); expect(locksOf(t).objects.some(o => o.target === 'tank')).toBe(true);
    press(t, 'tank'); expect(rowOf(t, 'tank').mark).toBe('free'); expect(locksOf(t).objects.some(o => o.target === 'tank')).toBe(false);
  });
  it('a free species row keeps it (exactly what is there); a kept one releases; the group says "1 of N kept"', () => {
    const t = base(); const sp = t.fish[0].species, id = `species:${sp}`;
    expect(keepsOnPress(rowOf(t, id))).toBe(true); press(t, id);
    expect(rowOf(t, id).mark).toBe('kept'); expect(group(t, 'animals').summary).toMatch(/^1 of \d+ kept$|^all kept$/);
    expect(keepsOnPress(rowOf(t, id))).toBe(false); press(t, id); expect(rowOf(t, id).mark).toBe('free');
  });
  it('a kept animal row blocks a tool that would remove it (the guard reads what the card wrote)', () => {
    const t = base(); const sp = t.fish[0].species; press(t, `species:${sp}`);
    const after = structuredClone(t); after.fish = after.fish.filter(f => f.species !== sp);
    expect(lockViolations(t, after, locksOf(t)).length).toBeGreaterThan(0);
  });
  it('a kept area disables its rows: they are not pressable, and a press is refused', () => {
    const t = base(); setAreaKept(t, 'animals', true);
    const r = rowOf(t, `species:${t.fish[0].species}`); expect(r.disabled).toBe(true); expect(pressable(r)).toBe(false);
    expect(setMemberKept(t, r.id, true)).toBe('blocked');
  });
  it('required products and older per-animal locks can only be released; the tank sub-rows are display only', () => {
    expect(releaseOnly({ id: 'req:co2', label: 'CO2', mark: 'required', note: '' })).toBe(true);
    expect(releaseOnly({ id: 'fish:abc', label: '1 animal kept', mark: 'kept', note: '' })).toBe(true);
    expect(releaseOnly({ id: 'gear:light', label: 'Light', mark: 'free', note: '' })).toBe(false);
    expect(pressable({ id: 'tank:dimensions', label: 'Size and shape', mark: 'kept', note: '' })).toBe(false);
  });
  it('Equipment: keeping an installed light writes the same part lock the guard enforces; pressing again releases it', () => {
    const t = base(); const r = rowOf(t, 'gear:light'); expect(keepsOnPress(r)).toBe(true);
    press(t, 'gear:light'); expect(rowOf(t, 'gear:light').mark).toBe('kept'); expect(locksOf(t).objects.some(o => o.target === 'light')).toBe(true);
    press(t, 'gear:light'); expect(rowOf(t, 'gear:light').mark).not.toBe('kept');
  });
});

describe('the Keep card header', () => {
  it('counts what is kept and names the first two; nothing kept says so', () => {
    const t = base(); releaseAll(t);
    expect(keepSummary(keepTreeOf(t, shellNames).groups)).toEqual({ count: 0, text: 'Nothing kept' });
    const sp = t.fish[0].species; setMemberKept(t, `species:${sp}`, true); setMemberKept(t, 'tank', true); setMemberKept(t, 'gear:light', true);
    const s = keepSummary(keepTreeOf(t, shellNames).groups); expect(s.count).toBe(3); expect(s.text).toMatch(/, \.\.\.$/);
  });
  it('a whole kept area counts once, by name', () => {
    const t = base(); releaseAll(t); setAreaKept(t, 'plants', true);
    expect(keepSummary(keepTreeOf(t, shellNames).groups)).toEqual({ count: 1, text: 'Plants (whole area)' });
  });
  it('the Discover-only tank default counts as kept and says so', () => {
    expect(keepSummary(keepTreeOf(base(), shellNames).groups)).toMatchObject({ count: 1, text: 'Tank (Discover only)' });
  });
});

describe('the Keep card, Equipment branch: requiring a product (C2)', () => {
  // a stand-in for the store: edit runs the change on the tank, like Store.edit without history
  const fake = (t: TankSetup) => ({ get tank() { return t; }, edit: (fn: (s: TankSetup) => void) => { fn(t); } }) as unknown as Pick<import('../src/scene/store').Store, 'tank' | 'edit'>;
  it('"Require another product" lists every category except the three that have their own row, light, filter and heater included in the full list', () => {
    const all = allCategories().map(c => c.id);
    expect(all).toEqual(expect.arrayContaining(['light', 'filter', 'heater', 'co2', 'skimmer', 'flow', 'uv', 'chiller']));
    expect(new Set(all).size).toBe(all.length); expect(all.length).toBeGreaterThan(20);
  });
  it('every category lists products to pick (or the generic row) in "Pick the product to require" mode', () => {
    const t = base();
    for (const c of allCategories()) { const v = categoryView(t, c.id, 'in', { showAll: true }), rows = [...v.owned, ...v.buy]; expect(rows.length, c.id).toBeGreaterThan(0); expect(rows.every(r => r.item && r.name), c.id).toBe(true); }
  });
  it('picking writes the same CatGear.locked the Equipment screen writes, for any category, and shows as a Required row that releases', () => {
    const t = base(), s = fake(t);
    for (const c of ['co2', 'skimmer', 'uv'] as const) {
      const v = categoryView(t, c, 'in', { showAll: true }), item = v.buy[0].item;
      expect(pickLock(s, c, item, true, () => true)).toBe(true);
      expect(isLockedItem(gearOfTank(t), c, item)).toBe(true);
      const r = rowOf(t, `req:${c}`); expect(r.mark).toBe('required'); expect(releaseOnly(r)).toBe(true); expect(keepsOnPress(r)).toBe(false);
      press(t, `req:${c}`); expect(isLockedItem(gearOfTank(t), c, item)).toBe(false);
    }
  });
  it('a required light that is not installed is a Required row, not a padlock; releasing it clears the requirement', () => {
    const t = base(), s = fake(t), v = categoryView(t, 'light', 'in', { showAll: true }), pick = v.buy.find(r => !r.inUse)!;
    pickLock(s, 'light', pick.item, true, () => true);
    const r = rowOf(t, 'gear:light'); expect(r.mark).toBe('required'); expect(r.note).toContain('Discover and Suggest plan around it');
    press(t, 'gear:light'); expect(rowOf(t, 'gear:light').mark).not.toBe('required'); expect(isLockedItem(gearOfTank(t), 'light', pick.item)).toBe(false);
  });
  it('C4: a required product is named as a person reads it, never by its catalogue id', () => {
    const t = base(), s = fake(t), v = categoryView(t, 'light', 'in', { showAll: true }), pick = v.buy.find(r => !r.inUse && /-/.test(r.item))!;
    pickLock(s, 'light', pick.item, true, () => true);
    const r = rowOf(t, 'gear:light'); expect(r.note).toContain(itemName('light', pick.item)); expect(r.note).not.toContain(pick.item);
  });
  it('requiring survives a save and reload', () => {
    const t = base(), s = fake(t), item = categoryView(t, 'co2', 'in', { showAll: true }).buy[0].item; pickLock(s, 'co2', item, true, () => true);
    const back = structuredClone(t); expect(rowOf(back, 'req:co2').mark).toBe('required');
  });
});
