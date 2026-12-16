// R386 Stage C1: the Keep card (behind ?keeptree). ONE hierarchical view over every existing lock: Tank, Hardscape (substrate, backdrop, pieces), Plants, Stocking (animals), Equipment (installed light, filter, heater).
// A padlock on a group is the whole-area switch (Discover's per-tab switch); a padlock on a row keeps that one thing. Every edit is the pure transition in scene/keepTree.ts run through store.edit (one undo step).
// A bundle's lock asks before it is released (the existing kit confirmation). Nothing here changes the design, only what tools may change. Requiring a product that is not installed arrives in C2.
import { useEffect, useState } from 'preact/hooks';
import type { Store } from '../scene/store';
import type { TankSetup } from '../scene/types';
import { keepTreeOf, setAreaKept, setMemberKept, setPiecePinned, keepAll, releaseAll, anyKept, type KeepGroup, type KeepRow, type KeepResult, type GroupId } from '../scene/keepTree';
import { shellNames } from './logic/keepFix';
import { Icon } from './ui';

const ON = new Set(['area', 'kept']);
const isOn = (m: string) => ON.has(m);
/** pressing a row: keep it when it is free or only the Discover-only default, else release it */
export const keepsOnPress = (r: KeepRow) => !releaseOnly(r) && (r.mark === 'free' || r.mark === 'discover');
/** Rows that can be pressed to keep (a free row) or release (a kept row). Required products and older per-animal locks are release-only; the tank's sub-rows are display only. */
export const pressable = (r: KeepRow) => !r.disabled && !r.id.startsWith('tank:');
export const releaseOnly = (r: KeepRow) => r.id.startsWith('req:') || r.id.startsWith('fish:') || r.mark === 'required';

/** How many keeps there are, and the first few named, for the collapsed header. */
export function keepSummary(groups: readonly KeepGroup[]): { count: number; text: string } {
  const names: string[] = []; let count = 0;
  for (const g of groups) {
    if (g.mark === 'area') { count++; names.push(`${g.label} (whole area)`); continue; }
    const walk = (rows: readonly KeepRow[]) => { for (const r of rows) { if (r.id.startsWith('req:') || r.mark === 'required') continue; if (r.mark === 'kept' || r.mark === 'discover' || r.mark === 'part') { if (!r.id.startsWith('tank:')) { count++; names.push(r.mark === 'discover' ? `${r.label} (Discover only)` : r.label); } } if (r.kids) walk(r.kids); } };
    walk(g.rows);
  }
  return { count, text: names.length ? names.slice(0, 2).join(', ') + (names.length > 2 ? ', ...' : '') : 'Nothing kept' };
}

export interface KeepCardProps { store: Store; say: (text: string, bad?: boolean) => void; open: boolean; onOpen: (open: boolean) => void }

export function KeepCard({ store, say, open, onOpen }: KeepCardProps) {
  const [, bump] = useState(0);
  /** a bundle's lock waiting for the person's yes */
  const [kit, setKit] = useState<{ label: string; run: () => void } | undefined>();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ animals: true });
  useEffect(() => store.subscribe(k => { if (k === 'view' || k === 'select') return; bump(n => n + 1); }), [store]);
  const t = store.tank, tree = keepTreeOf(t, shellNames), sum = keepSummary(tree.groups);

  /** Run one transition as ONE undo step; a bundle's lock asks first, a kept area says why a member cannot move. */
  const apply = (label: string, fn: (t: TankSetup, kitOk: boolean) => KeepResult | void, kitOk = false) => {
    const probe = structuredClone(store.tank), res = fn(probe, kitOk);
    if (res === 'kit') { setKit({ label, run: () => { setKit(undefined); apply(label, fn, true); } }); return; }
    if (res === 'blocked') { say(`${label}: its whole area is kept, so release the area first.`, true); return; }
    if (res === 'nothing') return;
    store.edit(s => { fn(s, kitOk); });
  };
  const press = (r: KeepRow) => apply(r.label, (s, kitOk) => setMemberKept(s, r.id, keepsOnPress(r), { kitOk }));
  const pin = (r: KeepRow) => apply(r.label, s => setPiecePinned(s, r.id.slice(5), r.note !== 'Pinned'));
  const area = (g: KeepGroup) => apply(g.label, s => setAreaKept(s, g.id as GroupId, g.mark !== 'area'));

  const rowView = (r: KeepRow, depth: number) => {
    const on = isOn(r.mark) || r.mark === 'part', can = pressable(r), verb = keepsOnPress(r) ? 'Keep' : 'Release';
    return (
      <li class={`krow m-${r.mark}`} style={{ '--d': depth } as never}>
        {can ? <button type="button" class="klock" aria-pressed={r.mark === 'discover' ? 'mixed' : on} aria-label={`${verb} ${r.label}`} title={`${verb} ${r.label}`} onClick={() => press(r)}><Icon name="lock" /></button>
          : <span class="klock static" aria-hidden="true"><Icon name="lock" /></span>}
        <span class="kname"><b>{r.label}</b>{r.note ? <span class="knote">{r.note}</span> : null}</span>
        {r.id.startsWith('item:') && r.mark === 'kept' && !r.kit ? <button type="button" class="btn sm ghost kpin" onClick={() => pin(r)} title={r.note === 'Pinned' ? 'Let it move again' : 'Hold its position too'}>{r.note === 'Pinned' ? 'Pinned' : 'May move'}</button> : null}
        {r.kids?.length ? <ul class="kkids">{r.kids.map(k => rowView(k, depth + 1))}</ul> : null}
      </li>
    );
  };
  const groupView = (g: KeepGroup) => {
    const ex = expanded[g.id] ?? false, whole = g.mark === 'area', n = g.rows.length;
    return (
      <li class={`kgroup m-${g.mark}`}>
        <div class="khead">
          {g.areaSwitch ? <button type="button" class="klock" aria-pressed={whole} aria-label={`${whole ? 'Release' : 'Keep'} the whole ${g.label} area`} title={whole ? `Let Discover change ${g.label} again` : `Keep all of ${g.label}: tools leave it alone`} onClick={() => area(g)}><Icon name="lock" /></button>
            : <span class="klock static" aria-hidden="true"><Icon name="lock" /></span>}
          <button type="button" class="kname kexp" aria-expanded={ex} disabled={!n} onClick={() => setExpanded({ ...expanded, [g.id]: !ex })}><b>{g.label}</b>{g.summary ? <span class="knote">{g.summary}</span> : null}</button>
        </div>
        {ex && n ? <ul class="kkids">{g.rows.map(r => rowView(r, 1))}</ul> : null}
      </li>
    );
  };

  return (
    <section class="card keepcard" aria-label="Keep" data-keep={sum.count}>
      <button type="button" class="khead top" aria-expanded={open} onClick={() => onOpen(!open)}>
        <span class="klock static" aria-hidden="true"><Icon name="lock" /></span>
        <span class="kname"><b>Keep</b><span class="knote">{sum.text}</span></span>
        <span class="kcount">{sum.count} kept</span><Icon name="chev" />
      </button>
      {open ? <div class="kbody">
        <div class="kbulk"><button type="button" class="btn sm ghost" onClick={() => apply('Keep all', s => { keepAll(s); })}>Keep all</button>
          <button type="button" class="btn sm ghost" disabled={!anyKept(t)} onClick={() => apply('Release all', s => { releaseAll(s); })}>Release all</button></div>
        <ul class="ktree">{tree.groups.map(groupView)}</ul>
        {kit ? <div class="card dnote" role="alertdialog" aria-label="Release a bundle lock"><b class="t">{kit.label} came with your bundle</b><span class="m">Releasing it lets tools change what the bundle set up. Release it?</span>
          <div class="acts"><button type="button" class="btn" onClick={kit.run}>Release it</button><button type="button" class="btn ghost" onClick={() => setKit(undefined)}>Keep it</button></div></div> : null}
        <p class="hint">A padlock means tools leave it alone: Discover, Fix, the assistant, bundles. Your own edits are never blocked. The tank is kept in Discover only, until you press its padlock to keep it everywhere.</p>
      </div> : null}
    </section>
  );
}
