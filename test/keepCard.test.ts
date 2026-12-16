// R386 Stage C1: the Keep card's rules (what a press does, what the header says), checked by effect on the pure tree. The component itself is thin: every press runs one of these transitions through store.edit.
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { ensureUids } from '../src/scene/uid';
import { keepTreeOf, setMemberKept, setAreaKept, releaseAll, type KeepRow, type KeepGroup } from '../src/scene/keepTree';
import { lockViolations, locksOf } from '../src/scene/locks';
import { keepSummary, keepsOnPress, pressable, releaseOnly } from '../src/shell/keepTree';
import { shellNames } from '../src/shell/logic/keepFix';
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
