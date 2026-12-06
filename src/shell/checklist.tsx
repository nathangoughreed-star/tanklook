// UI2 shell step 10 (lane S10): the Get started card (screen map 1a; decision 4 replaces the Guided flow). Five ticks read from the design; each opens the real
// section. Shown over the viewer on a new tank; the × hides it for this tank only; the ⋯ menu brings it back. A phone shows it as one line that opens.
import { render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { TankSetup } from '../scene/types';
import { checklistOf, showChecklist, isNewTank, hideChecklist, hideState, subscribeHide, dockState, setDock } from './logic/checklist';
import type { SectionId } from './logic/sections';
import { Icon } from './ui';

export function GetStarted({ tank, open, onOpen, onAnimal, phone: _phone }: { tank: TankSetup; open: SectionId | null; onOpen: (s: SectionId) => void; onAnimal: () => void; phone: boolean }) {
  const [, bump] = useState(0);
  useEffect(() => subscribeHide(() => bump(n => n + 1)), []);
  const { hidden: off, forced } = hideState();
  const isNew = isNewTank(tank), { folded, started: was } = dockState();   // B-24: kept in logic/checklist.ts, so a remount keeps them
  const started = was ?? isNew;
  useEffect(() => { if (isNew && was !== true) setDock({ started: true }); }, [isNew, was]);   // a New project (or an emptied tank) brings it back; placing a piece does not take it away
  if (!showChecklist(tank, off, started, forced)) return null;
  const c = checklistOf(tank);
  return (
    <div class={`gsdock${folded ? ' folded' : ''}`} role="region" aria-label="Setup steps">
      <div class="gshead">
        <button type="button" class="gstitle" aria-expanded={!folded} onClick={() => setDock({ folded: !folded })}><b>{c.done} of {c.steps.length}</b><span class="dim"> setup steps done</span></button>
        <button type="button" class="btn icon ghost" title="Hide for this tank (bring it back from the ⋯ menu)" aria-label="Hide setup steps" onClick={hideChecklist}><Icon name="x" /></button>
      </div>
      {folded ? null : <>
        <ol class="gslist">{c.steps.map(s => (
          <li class={s.done ? 'done' : ''}><button type="button" class={open === s.section ? 'on' : ''} onClick={() => onOpen(s.section)}>
            <span class="tick" aria-hidden="true">{s.done ? '✓' : null}</span>
            <span class="gst"><b>{s.label}</b><span class="dim">{s.hint}</span></span><span class="sr">{s.done ? 'done' : 'to do'}</span></button></li>))}</ol>
        <button type="button" class="link gsanimal" onClick={onAnimal}>Or start from an animal I want</button>
      </>}
    </div>
  );
}

/** FD unit 2 (R162): the checklist docked as a line under the open panel's header (it used to float over the tank). It still reads lifeSupportOf through checklistOf (logic/checklist.ts).
 *  Renders nothing itself: it puts a slot after `.panel .sec-head` and draws the line there (the same technique as the Ideas button). */
export function ChecklistDock(p: { tank: TankSetup; open: SectionId | null; onOpen: (s: SectionId) => void; onAnimal: () => void; phone: boolean; on: boolean }) {
  const slotRef = useRef<HTMLElement | null>(null);
  const drop = () => { const s = slotRef.current; slotRef.current = null; if (s) { render(null, s); s.remove(); } document.querySelectorAll('.gsslot').forEach(n => { render(null, n); n.remove(); }); };
  // B-24: runs after every App render (the tank is edited in place, so the card must be drawn again), but draws into the SAME root while its slot is still where it belongs, so the card keeps its state.
  useLayoutEffect(() => {
    if (!p.on) { drop(); return; }
    const head = document.querySelector<HTMLElement>('.panel .sec-head'), bar = head ? null : document.querySelector<HTMLElement>('.wsbar'); if (!head && !bar) { drop(); return; }
    let slot = slotRef.current;
    const placed = !!slot && slot.isConnected && (head ? slot.previousElementSibling === head : slot.parentElement === bar);
    if (!placed) {
      drop();
      slot = document.createElement('div'); slot.className = `gsslot${bar ? ' inbar' : ''}`;
      if (head) head.after(slot); else bar!.insertBefore(slot, bar!.querySelector('.grow'));   // a side panel: a line under its header; a workspace: a compact line in its bar
      slotRef.current = slot;
    }
    render(<GetStarted tank={p.tank} open={p.open} onOpen={p.onOpen} onAnimal={p.onAnimal} phone={p.phone} />, slot!);
  });
  useEffect(() => drop, []);   // the dock itself goes away
  return null;
}
