// The substrate test dish (lane TV1, R265; Nathan 2026-12-02): a pop-up with a small dish of the custom blend, orbitable, that
// redraws as the blend's sliders move. The sliders edit a draft shown only in the dish; Apply writes it to the tank (one undo
// step; the tank's slower rebuild happens once), Cancel drops it. Its own lazy chunk (shell/scape.tsx loadDish), with the dish
// renderer (render/testDish.ts), so none of it loads before the first tank.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Store } from '../scene/store';
import type { SubstrateBlend, TankSetup } from '../scene/types';
import { TestDish, dishSize } from '../render/testDish';
import type { ComponentType } from 'preact';
import './testDish.css';

const copy = (b: SubstrateBlend): SubstrateBlend => JSON.parse(JSON.stringify(b));

/** `Editor`: the blend editor (shell/scape.tsx BlendEditor), passed in rather than imported, so this chunk does not split scape.tsx out of the shell chunk. */
export function TestDishDialog({ store, onClose, onPour, Editor }: { store: Store; onClose: () => void; onPour: () => void; Editor: ComponentType<{ store: Store }> }) {
  const [draft, setDraft] = useState<SubstrateBlend>(() => copy(store.tank.substrate.custom));
  const draftRef = useRef(draft); draftRef.current = draft;
  const box = useRef<HTMLDivElement>(null), dish = useRef<TestDish | null>(null);
  const [ms, setMs] = useState<number | null>(null), [noGl, setNoGl] = useState(false);
  // the blend editor's host: reads and edits the draft, never the tank (the editor calls host.edit(s => s.substrate.custom...))
  const host = useMemo(() => ({
    get tank() { return { substrate: { custom: draftRef.current } }; },
    edit(fn: (s: TankSetup) => void) {
      const s = { substrate: { custom: copy(draftRef.current) } } as unknown as TankSetup;
      fn(s); draftRef.current = s.substrate.custom; setDraft(s.substrate.custom);
    },
    seal() { /* the draft has no undo of its own: Apply is one step on the tank */ },
  }) as unknown as Store, []);

  useEffect(() => {
    let d: TestDish;
    try { d = new TestDish(); } catch { setNoGl(true); return; }
    box.current?.append(d.canvas); dish.current = d;
    if (import.meta.env.DEV) Object.assign(window, { __dish: d }); // for scripts: the dish's camera and timings
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', key, true);
    return () => { window.removeEventListener('keydown', key, true); d.dispose(); d.canvas.remove(); dish.current = null; };
  }, []);
  // one rebuild per frame however fast the slider moves: the last value wins
  useEffect(() => {
    const id = requestAnimationFrame(() => { const d = dish.current; if (d) setMs(d.setBlend(store.tank, draftRef.current)); });
    return () => cancelAnimationFrame(id);
  }, [draft]);

  const changed = JSON.stringify(draft) !== JSON.stringify(store.tank.substrate.custom);
  const put = () => {
    const b = copy(draftRef.current);
    store.edit(s => { s.substrate.show = true; s.substrate.type = 'custom'; s.substrate.custom = b; });
    store.seal();
  };
  const apply = () => { put(); onClose(); };
  /** Put the blend on the tank (if it changed), then hand over to the pour brush (its Brush and Flow sliders), which pours the substrate now on the tank. */
  const pour = () => { if (changed) put(); onClose(); onPour(); };
  const inches = Math.round(dishSize(draft) / 25.4);
  return (
    <div class="scrim" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="dlg dish" role="dialog" aria-modal="true" aria-label="Substrate test dish" data-dishdlg>
        <div class="sec-head"><h2>Test dish</h2><span class="hint">Your blend in a {inches} in dish, lit and tinted like the middle of your tank</span></div>
        <div class="dishbody">
          <div class="dishview" ref={box}>
            {noGl ? <div class="hint dishnote">This browser cannot draw 3D here. Apply still puts the blend on the tank.</div> : null}
            <div class="dishnote" data-dishms>{ms == null ? 'Drawing…' : `Redrawn in ${Math.round(ms)} ms`} · drag to turn, scroll to zoom · ruler in inches</div>
          </div>
          <div class="dishside"><Editor store={host} /></div>
        </div>
        <div class="dlgfoot sticky">
          <div class="acts">
            <span class="hint dishstate">{changed ? 'Not on the tank yet. Either choice redraws the tank once, which can take a few seconds.' : 'Same as the tank.'}</span>
            <button type="button" class="btn" data-dishcancel onClick={onClose}>Cancel</button>
            <button type="button" class="btn" data-dishpour title="Put this blend on the tank, then pour it where you want it with the pour brush (you pick the brush size)" onClick={pour}>Pour it with the brush</button>
            <button type="button" class="btn primary" data-dishapply disabled={!changed} title="Cover the whole floor with this blend" onClick={apply}>Apply to whole tank</button>
          </div>
        </div>
      </div>
    </div>
  );
}
