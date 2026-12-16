// R386 Stage A: the Keep tree as pure data. One tree over the locks that already exist (object locks, roster locks, the per-tab Discover switches, the gear model's
// required products) plus the one new flag `locks.tankFree`. Nothing here draws or stores anything new: `keepTreeOf` reads a design into rows, the edit functions below
// change a design in place (call them inside a store update, as locks.ts does). Behind `?keeptree`; with the flag off nothing calls this module.
// Design: research/design/R386-keep-tree.md (sections 1 and 4). Pure: no DOM, no shell imports (names are injected).
import type { Fish, Item, RosterLock, TankSetup } from './types';
import { discoverIsOn, setDiscoverTab } from './discoverScope';
import { layerOf } from './items';
import type { Tab } from './scope';
import { editGear, gearOfTank, GENERIC, isLockedItem, lockedGearParts, lockItem, mustUseAll, unkeepGear } from './gearOwn';
import { TANK_PROPS, TANK_SUBGROUPS, emptyLocks, lockObject, lockRoster, locksOf, unlockObject, unlockRoster } from './locks';

export type GroupId = 'tank' | 'hardscape' | 'plants' | 'animals' | 'equipment';
/** How a row reads (the picture's padlock): `area` = whole area kept (the Discover switch), `kept` = this member kept, `part` = ring (some of it kept), `free` = open, `discover` = dashed (Discover only: the implicit tank default), `required` = a product the person requires that is not installed (star). */
export type KeepMark = 'area' | 'kept' | 'part' | 'free' | 'discover' | 'required';
export interface KeepRow {
  /** stable id: 'tank', 'tank:dimensions', 'backdrop', 'substrate', 'item:<uid>', 'species:<id>', 'fish:<uid>', 'gear:<cat>', 'req:<cat>' */
  id: string;
  label: string;
  mark: KeepMark;
  /** short words beside the row: "Exactly 2", "May move", "from your bundle", "with the area" ... */
  note: string;
  /** a bundle's lock: releasing it asks first (the existing kit confirmation) */
  kit?: boolean;
  /** an older per-animal lock, shown under its species with its own release */
  legacy?: boolean;
  /** the area is kept: members follow it and cannot be toggled here */
  disabled?: boolean;
  kids?: KeepRow[];
}
export interface KeepGroup {
  id: GroupId;
  label: string;
  mark: KeepMark;
  /** "whole area kept" | "all kept" | "1 of 4 kept" | "substrate area kept" | "1 kept, 1 required" | '' */
  summary: string;
  /** the group has an area padlock (Equipment has none) */
  areaSwitch: boolean;
  rows: KeepRow[];
}
export interface KeepTree { groups: KeepGroup[] }

/** Display names. Pure code cannot reach the shell's piece names, so the caller passes them; the defaults are plain ids. */
export interface KeepNames {
  item(t: TankSetup, it: Item): string;
  species(id: string): string;
  /** a catalogue item in a gear category */
  gear(cat: string, item: string): string;
  /** a gear category ("Filter", "CO2 kit") */
  cat(cat: string): string;
}
export const defaultNames: KeepNames = { item: (_t, it) => it.variant, species: id => id, gear: (_c, i) => i, cat: c => c };

/** What a kept piece keeps: what it is (look, size, pose, other); it may still move. `position` added pins it. Same as the piece editor's Keep today. */
export const PIECE_KEEP: readonly string[] = ['look', 'size', 'pose', 'other'];
export const PIECE_PINNED: readonly string[] = [...PIECE_KEEP, 'position'];

const GEAR_PARTS = ['light', 'filter', 'heater'] as const;
type GearPart = typeof GEAR_PARTS[number];
const isPart = (c: string): c is GearPart => (GEAR_PARTS as readonly string[]).includes(c);

/** What a requirement of each category really does (section 4, verified against `demand/suggest.ts` OWNED). A test keeps these lists in step with `OWNED`. */
export const REQUIRE_PLANNED: readonly string[] = ['light', 'filter', 'heater'];
export const REQUIRE_SUGGEST: readonly string[] = ['skimmer', 'flow'];
/** Keyed by the OWNED id Suggest reads (`o.id`), not by its rows: the heat lamp group is 'dryheat' there, so a locked 'heatlamp' / 'thermostat' / 'uvb' / 'gauge' category is not read by Suggest at all (design section 4 listed it by rows; the code truth is this). */
export const REQUIRE_LISTED: readonly string[] = ['lid', 'stand', 'testkit', 'siphon', 'net', 'conditioner', 'thermometer', 'bucket', 'dryheat'];
export function requireNote(cat: string): string {
  if (REQUIRE_PLANNED.includes(cat)) return 'Discover and Suggest plan around it';
  if (REQUIRE_SUGGEST.includes(cat)) return 'Suggest plans around it';
  if (REQUIRE_LISTED.includes(cat)) return 'Saved as your requirement; Suggest lists it as a locked item and prices it as bought, no tool checks it';
  return 'Saved as your requirement; no tool checks it yet';
}

/** The tabs each group's area switch covers. Hardscape owns two switches (hardscape and substrate). */
export const AREA_TABS: Record<Exclude<GroupId, 'equipment'>, readonly Tab[]> = { tank: ['tank'], hardscape: ['hardscape', 'substrate'], plants: ['plants'], animals: ['animals'] };
const tabsOf = (g: GroupId): readonly Tab[] => g === 'equipment' ? [] : AREA_TABS[g];
const areaOff = (t: TankSetup, g: GroupId) => tabsOf(g).length > 0 && tabsOf(g).every(x => !discoverIsOn(t, x));
const areaSome = (t: TankSetup, g: GroupId) => tabsOf(g).some(x => !discoverIsOn(t, x));

const lockOn = (t: TankSetup, target: string) => t.locks?.objects.find(o => o.target === target);
const tankLock = (t: TankSetup) => lockOn(t, 'tank');
const TANK_GROUP_LABEL: Record<string, string> = { dimensions: 'Size and shape', room: 'Stand and lid', water: 'Water', stand: 'Stand', lid: 'Lid' };
const tankGroupsHeld = (t: TankSetup): string[] => { const l = tankLock(t); return l ? (l.props?.length ? l.props : Object.keys(TANK_PROPS)) : []; };
/** Is the explicit tank lock holding every group? */
const tankWhole = (t: TankSetup) => { const h = tankGroupsHeld(t); return Object.keys(TANK_PROPS).every(g => h.includes(g) || (g === 'room' && ['stand', 'lid'].every(x => h.includes(x)))); };
/** Discover's implicit tank default: no lock, and the person has not released it. */
export const tankImplicit = (t: TankSetup) => !tankLock(t) && !t.locks?.tankFree;

const speciesRows = (t: TankSetup): Map<string, Fish[]> => { const m = new Map<string, Fish[]>(); for (const f of t.fish) { const l = m.get(f.species); if (l) l.push(f); else m.set(f.species, [f]); } return m; };
const rosterWords = (r: RosterLock) => r.mode === 'exact' ? `Exactly ${r.n}` : r.mode === 'atLeast' ? `At least ${r.n}` : 'Species stays';

/** The tree for a design. Reads `t.locks`, `t.discoverOn` and the gear model; changes nothing. */
export function keepTreeOf(t: TankSetup, names: KeepNames = defaultNames): KeepTree {
  const groups: KeepGroup[] = [];
  const L = t.locks;

  // ---- tank
  {
    const lk = tankLock(t), kids: KeepRow[] = [];
    const whole = areaOff(t, 'tank'), held = tankGroupsHeld(t);
    if (lk) {
      for (const g of Object.keys(TANK_PROPS)) {
        const on = held.includes(g) || (g === 'room' && held.some(x => x in TANK_SUBGROUPS));
        const part = g === 'room' && !held.includes('room') && held.some(x => x in TANK_SUBGROUPS);
        kids.push({ id: `tank:${g}`, label: TANK_GROUP_LABEL[g], mark: whole ? 'area' : part ? 'part' : on ? 'kept' : 'free', note: whole ? 'with the area' : part ? held.filter(x => x in TANK_SUBGROUPS).map(x => TANK_GROUP_LABEL[x].toLowerCase()).join(' and ') + ' kept' : '', disabled: whole });
      }
    }
    const mark: KeepMark = whole ? 'area' : lk ? (tankWhole(t) ? 'kept' : 'part') : t.locks?.tankFree ? 'free' : 'discover';
    const row: KeepRow = { id: 'tank', label: 'Tank', mark, note: whole ? 'whole area kept' : lk ? (tankWhole(t) ? '' : 'part kept') : mark === 'discover' ? 'Discover only' : '', ...(lk?.kit ? { kit: true, note: 'from your bundle' } : {}), disabled: false, ...(kids.length ? { kids } : {}) };
    groups.push({ id: 'tank', label: 'Tank', mark, summary: row.note, areaSwitch: true, rows: [row] });
  }

  // ---- hardscape (hardscape + substrate switches; backdrop, substrate, hard pieces)
  groups.push(itemGroup(t, 'hardscape', 'Hardscape', names, () => {
    const rows: KeepRow[] = [], off = areaOff(t, 'hardscape');
    const bk = lockOn(t, 'backdrop');
    if (bk || (t.backdrop && t.backdrop.kind !== 'none')) rows.push({ id: 'backdrop', label: 'Backdrop', mark: off ? 'area' : bk ? 'kept' : 'free', note: off ? 'with the area' : bk?.kit ? 'from your bundle' : '', ...(bk?.kit ? { kit: true } : {}), disabled: off });
    const sub = lockOn(t, 'substrate'), subOff = !discoverIsOn(t, 'substrate');
    rows.push({ id: 'substrate', label: 'Substrate', mark: subOff ? 'area' : sub ? 'kept' : 'free', note: subOff ? 'substrate area kept' : sub?.kit ? 'from your bundle' : '', ...(sub?.kit ? { kit: true } : {}), disabled: subOff });
    return rows;
  }));

  // ---- plants
  groups.push(itemGroup(t, 'plants', 'Plants', names, () => []));

  // ---- animals
  {
    const off = areaOff(t, 'animals'), by = speciesRows(t), rows: KeepRow[] = [];
    const seen = new Set<string>();
    const order = [...by.keys(), ...(L?.roster.map(r => r.species) ?? [])].filter(s => !seen.has(s) && (seen.add(s), true));
    for (const sp of order) {
      const r = L?.roster.find(x => x.species === sp), fish = by.get(sp) ?? [], legacy = fish.filter(f => f.uid && lockOn(t, f.uid));
      const kids: KeepRow[] = legacy.map(f => ({ id: `fish:${f.uid}`, label: '1 animal kept', mark: off ? 'area' : 'kept', note: 'older lock', legacy: true, disabled: off }));
      rows.push({ id: `species:${sp}`, label: names.species(sp), mark: off ? 'area' : r ? 'kept' : legacy.length ? 'part' : 'free', note: off ? 'with the area' : r ? rosterWords(r) : fish.length ? `${fish.length} in the tank` : '', disabled: off, ...(kids.length ? { kids } : {}) });
    }
    groups.push(groupOf(t, 'animals', 'Animals', rows, off));
  }

  // ---- equipment (no area switch)
  {
    const g = gearOfTank(t), model = new Set(lockedGearParts(g)), rows: KeepRow[] = [];
    let kept = 0, required = 0;
    for (const p of GEAR_PARTS) {
      const mem = lockOn(t, p), installedKept = !!mem || model.has(p), notInstalled = !installedKept && (g[p]?.locked.length ?? 0) > 0;
      if (installedKept) kept++; else if (notInstalled) required++;
      rows.push({ id: `gear:${p}`, label: names.cat(p), mark: installedKept ? 'kept' : notInstalled ? 'required' : 'free', note: mem?.kit ? 'from your bundle' : installedKept ? '' : notInstalled ? `Requires ${names.gear(p, g[p].locked[0])}; ${requireNote(p)}` : '', ...(mem?.kit ? { kit: true } : {}) });
    }
    for (const m of mustUseAll(g)) {
      if (m.cat === 'tank' || isPart(m.cat)) continue;
      required++;
      rows.push({ id: `req:${m.cat}`, label: names.cat(m.cat), mark: 'required', note: `${m.item === GENERIC ? 'A product' : names.gear(m.cat, m.item)}. ${requireNote(m.cat)}` });
    }
    const bits = [kept ? `${kept} kept` : '', required ? `${required} required` : ''].filter(Boolean);
    groups.push({ id: 'equipment', label: 'Equipment', mark: kept || required ? 'part' : 'free', summary: bits.join(', '), areaSwitch: false, rows });
  }
  return { groups };
}

function groupOf(t: TankSetup, id: GroupId, label: string, rows: KeepRow[], off: boolean): KeepGroup {
  const n = rows.length, k = rows.filter(r => r.mark === 'kept' || r.mark === 'part').length;
  if (off) return { id, label, mark: 'area', summary: 'whole area kept', areaSwitch: true, rows };
  const some = areaSome(t, id);
  const summary = some ? 'substrate area kept' : n === 0 ? '' : k === 0 ? '' : k === n ? 'all kept' : `${k} of ${n} kept`;
  return { id, label, mark: some || k ? 'part' : 'free', summary, areaSwitch: true, rows };
}

function itemGroup(t: TankSetup, id: 'hardscape' | 'plants', label: string, names: KeepNames, extra: () => KeepRow[]): KeepGroup {
  const off = areaOff(t, id), rows = extra();
  for (const it of t.items) {
    if ((layerOf(it) === 'plant') !== (id === 'plants')) continue;
    const lk = it.uid ? lockOn(t, it.uid) : undefined, pinned = !!lk?.props?.includes('position'), mask = lk?.props;
    const standard = !mask || mask.length === 0 ? 'whole' : PIECE_KEEP.every(p => mask.includes(p)) && mask.every(p => PIECE_PINNED.includes(p)) ? (pinned ? 'pinned' : 'move') : 'custom';
    rows.push({ id: `item:${it.uid ?? it.id}`, label: names.item(t, it), mark: off ? 'area' : lk ? 'kept' : 'free', note: off ? 'with the area' : !lk ? '' : lk.kit ? 'from your bundle' : standard === 'pinned' ? 'Pinned' : standard === 'move' ? 'May move' : standard === 'custom' ? 'Custom' : 'Kept whole', disabled: off, ...(lk?.kit ? { kit: true } : {}) });
  }
  const g = groupOf(t, id, label, rows, off);
  if (id === 'hardscape') {
    // hardscape's parent is filled only when BOTH switches are off; one off = ring "substrate area kept" / "hardscape area kept"
    const h = !discoverIsOn(t, 'hardscape'), s = !discoverIsOn(t, 'substrate');
    if (h && s) return { ...g, mark: 'area', summary: 'whole area kept' };
    if (h || s) return { ...g, mark: 'part', summary: h ? 'hardscape area kept' : 'substrate area kept' };
    return { ...g, summary: rows.length && rows.every(r => r.mark === 'kept') ? 'all kept' : g.summary === 'substrate area kept' ? '' : g.summary };
  }
  return g;
}

// ------------------------------------------------------------------------------------------------ edits (pure, in place; call inside a store update)
/** What an edit did: `kit` = a bundle's lock stands in the way, nothing changed (the caller shows the existing confirmation, then calls again with `kitOk`); `blocked` = the area is kept, members follow it. */
export type KeepResult = 'ok' | 'kit' | 'blocked' | 'nothing';
export interface EditOpts { /** the person confirmed releasing a bundle's lock */ kitOk?: boolean }

/** The area padlock of a group: on = whole area kept (the Discover switch off), off = Discover may change it again; saved member locks come back as saved. Hardscape sets both switches. */
export function setAreaKept(t: TankSetup, g: GroupId, on: boolean): KeepResult {
  if (g === 'equipment') return 'nothing';
  for (const tab of AREA_TABS[g]) setDiscoverTab(t, tab, !on);
  return 'ok';
}

/** Press the tank row. Implicit default or free -> the explicit whole-tank lock (all groups, as the Tank card does) and `tankFree` cleared: all tools protect it. */
export function keepTank(t: TankSetup): KeepResult {
  if (areaOff(t, 'tank')) return 'blocked';
  lockObject(t, 'tank'); const L = t.locks!; delete L.tankFree; return 'ok';
}
/** Release the tank: a non-kit lock goes and `tankFree` is set (fully free, as "Let Discover pick a different tank"). A bundle's lock asks first. */
export function releaseTank(t: TankSetup, o: EditOpts = {}): KeepResult {
  if (areaOff(t, 'tank')) return 'blocked';
  const lk = tankLock(t);
  if (lk?.kit && !o.kitOk) return 'kit';
  if (lk) unlockObject(t, 'tank');
  (t.locks ??= emptyLocks()).tankFree = true; return 'ok';
}

const targetOf = (rowId: string): { kind: 'item' | 'fish' | 'species' | 'gear' | 'req' | 'backdrop' | 'substrate' | 'tank'; key: string } => {
  const i = rowId.indexOf(':'); if (i < 0) return { kind: rowId as 'tank' | 'backdrop' | 'substrate', key: rowId };
  return { kind: rowId.slice(0, i) as 'item', key: rowId.slice(i + 1) };
};
const groupOfRow = (t: TankSetup, rowId: string): GroupId | undefined => {
  const { kind, key } = targetOf(rowId);
  if (kind === 'tank') return 'tank';
  if (kind === 'backdrop') return 'hardscape';
  if (kind === 'substrate') return 'hardscape';
  if (kind === 'species' || kind === 'fish') return 'animals';
  if (kind === 'item') { const it = t.items.find(i => (i.uid ?? String(i.id)) === key); return it ? (layerOf(it) === 'plant' ? 'plants' : 'hardscape') : undefined; }
  return undefined;
};
const kitOn = (t: TankSetup, target: string) => !!lockOn(t, target)?.kit;

/** Keep or release one member row (not the tank: use keepTank / releaseTank). Refused while its area is kept; a bundle's lock asks first. */
export function setMemberKept(t: TankSetup, rowId: string, on: boolean, o: EditOpts = {}): KeepResult {
  const { kind, key } = targetOf(rowId);
  if (kind === 'tank') return on ? keepTank(t) : releaseTank(t, o);
  if (kind === 'req') return on ? 'nothing' : releaseRequired(t, key);
  if (kind === 'gear') {
    const part = key as GearPart; if (!isPart(part)) return 'nothing';
    if (on) { lockObject(t, part); return 'ok'; }
    if (kitOn(t, part) && !o.kitOk) return 'kit';
    unlockObject(t, part); unkeepGear(t, part); return 'ok';
  }
  const grp = groupOfRow(t, rowId);
  if (kind === 'substrate' ? !discoverIsOn(t, 'substrate') : grp && areaOff(t, grp)) return 'blocked';
  if (kind === 'backdrop' || kind === 'substrate') {
    if (on) lockObject(t, kind); else { if (kitOn(t, kind) && !o.kitOk) return 'kit'; unlockObject(t, kind); }
    return 'ok';
  }
  if (kind === 'item') {
    const it = t.items.find(i => (i.uid ?? String(i.id)) === key); if (!it?.uid) return 'nothing';
    if (on) lockObject(t, it.uid, [...PIECE_KEEP]); else { if (kitOn(t, it.uid) && !o.kitOk) return 'kit'; unlockObject(t, it.uid); }
    return 'ok';
  }
  if (kind === 'fish') { if (on) return 'nothing'; unlockObject(t, key); return 'ok'; }   // legacy per-animal locks are only ever released
  if (kind === 'species') {
    if (on) { const n = t.fish.filter(f => f.species === key).length; if (n < 1) return 'nothing'; lockRoster(t, key, 'exact', n); }
    else unlockRoster(t, key);
    return 'ok';
  }
  return 'nothing';
}

/** Pin a kept piece (position held too) or let it move again. Only the user changing this rewrites props. */
export function setPiecePinned(t: TankSetup, uid: string, pinned: boolean): KeepResult {
  const lk = lockOn(t, uid); if (!lk) return 'nothing';
  const it = t.items.find(i => i.uid === uid); if (it && areaOff(t, layerOf(it) === 'plant' ? 'plants' : 'hardscape')) return 'blocked';
  lockObject(t, uid, [...(pinned ? PIECE_PINNED : PIECE_KEEP)]); if (lk.kit) lockOn(t, uid)!.kit = true; return 'ok';
}

/** Require a product that is not installed (any category; writes the same `CatGear.locked` the Equipment screen does). */
export function requireProduct(t: TankSetup, cat: string, item: string): KeepResult {
  editGear(t, g => isLockedItem(g, cat, item) ? g : lockItem(g, cat, item)); return 'ok';
}
/** Drop every requirement in a category. */
export function releaseRequired(t: TankSetup, cat: string): KeepResult { unkeepGear(t, cat); return 'ok'; }

/** Keep all: area switches off for hardscape, substrate, plants, animals; the explicit tank lock (all groups); light, filter, heater member locks. Bundle locks and required products are untouched. */
export function keepAll(t: TankSetup): void {
  for (const g of ['hardscape', 'plants', 'animals'] as const) setAreaKept(t, g, true);
  lockObject(t, 'tank'); delete t.locks!.tankFree;
  for (const p of GEAR_PARTS) if (!lockOn(t, p)) lockObject(t, p);
}
/** What Release all would leave in place: the bundle's locks (released one by one). */
export const keptByBundle = (t: TankSetup): string[] => t.locks?.objects.filter(o => o.kit).map(o => o.target) ?? [];
/** Release all: area switches on, every ordinary member lock gone (legacy per-animal ones included), the explicit non-kit tank lock gone and `tankFree` set. Kit locks and required products stay. */
export function releaseAll(t: TankSetup): void {
  for (const tab of ['tank', 'hardscape', 'substrate', 'plants', 'animals'] as const) setDiscoverTab(t, tab, true);
  const L = t.locks ??= emptyLocks();
  L.objects = L.objects.filter(o => o.kit); L.roster = [];
  L.tankFree = true;
}
/** Does the design hold any keep at all (for the "Release all" button)? */
export const anyKept = (t: TankSetup): boolean => !!t.discoverOn || locksOf(t).objects.length > 0 || (t.locks?.roster.length ?? 0) > 0;

// ------------------------------------------------------------------------------------------------ release targets and plain names (Stage B)
/** Release the keeps named by `targets`, in place: an object-lock target (a uid, 'tank', 'substrate', 'backdrop', 'light', 'filter', 'heater'), `species:<id>` (a roster lock) or `area:<tab>` (the Discover switch back on).
 *  A gear part also drops its required product (the one lock, as the tree shows it). The ONLY way a tool's edit may drop a keep (keepGuard's `release`, Store.guardedEdit). */
export function releaseKeeps(t: TankSetup, targets: readonly string[]): void {
  for (const x of targets) {
    if (x.startsWith('species:')) unlockRoster(t, x.slice(8));
    else if (x.startsWith('area:')) setDiscoverTab(t, x.slice(5) as Tab, true);
    else { unlockObject(t, x); if (isPart(x)) unkeepGear(t, x); }
  }
}

/** Names a person would use for what a violation touched (the shell passes its richer piece names in Stage C; the scene default is the library label and the species id). */
export const sceneNames = (speciesName: (id: string) => string, itemLabel: (variant: string) => string): KeepNames => ({
  item: (t, it) => `${itemLabel(it.variant)} ${t.items.filter(q => q.variant === it.variant && q.id <= it.id).length}`,
  species: speciesName, gear: (_c, i) => i, cat: c => c,
});
const GEAR_WORD: Record<string, string> = { light: 'Light', filter: 'Filter', heater: 'Heater', stand: 'Stand color' };
const AREA_WORD: Record<string, string> = { tank: 'Tank', hardscape: 'Hardscape', substrate: 'Substrate', plants: 'Plants', animals: 'Animals' };
/** The tree path of what a violation names: "Tank > Size and shape", "Hardscape > River stone 1", "Animals > Kuhli loach", "Equipment > Light". `v.target` is a uid, 'tank', 'substrate', 'backdrop', a gear part, a species (roster) or a tab (area). */
export function keepPath(t: TankSetup, v: { kind: string; target: string; props?: string[] }, names: KeepNames = defaultNames): string {
  if (v.kind === 'locks') return 'Keep';
  if (v.kind === 'area') return `${AREA_WORD[v.target] ?? v.target} (whole area kept)`;
  if (v.kind === 'roster') return `Animals > ${names.species(v.target)}`;
  if (v.target === 'tank') return `Tank > ${(v.props?.length ? v.props : ['dimensions']).map(g => TANK_GROUP_LABEL[g] ?? g).join(', ')}`;
  if (v.target === 'substrate') return 'Hardscape > Substrate';
  if (v.target === 'backdrop') return 'Hardscape > Backdrop';
  if (GEAR_WORD[v.target]) return `Equipment > ${GEAR_WORD[v.target]}`;
  const it = t.items.find(i => i.uid === v.target);
  if (it) return `${layerOf(it) === 'plant' ? 'Plants' : 'Hardscape'} > ${names.item(t, it)}`;
  const f = t.fish.find(x => x.uid === v.target);
  if (f) return `Animals > ${names.species(f.species)} (1 animal kept)`;
  return 'a kept item';
}
/** "Tank > Size and shape is kept" words for a list of violations (distinct, in order). */
export function keepWords(t: TankSetup, vs: readonly { kind: string; target: string; props?: string[] }[], names: KeepNames = defaultNames): string[] {
  return [...new Set(vs.map(v => keepPath(t, v, names)))];
}
/** The release targets that would clear these violations (what "Release X" passes back): the target of each, or `area:<tab>`; a 'locks' violation has none (a tool may never change the Keep settings). */
export const releaseTargetsOf = (vs: readonly { kind: string; target: string }[]): string[] =>
  [...new Set(vs.filter(v => v.kind !== 'locks').map(v => v.kind === 'area' ? `area:${v.target}` : v.kind === 'roster' ? `species:${v.target}` : v.target))];
