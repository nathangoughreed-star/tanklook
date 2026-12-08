// SG1 (R303, lane SG1): the shell's autosave, and what keeps it from losing work. boot.tsx hands it the Store; it
//  - writes the design 400 ms after the last change and on leaving the page, and tells the truth about it ('ui2:saved' only when the
//    text is in storage; otherwise the dot reads why: full, blocked, held, stale);
//  - writes ONLY what changed: a camera-only change writes the small camera record (CAMERA_KEY), never the design, so a tab that
//    only orbits can never overwrite another tab's work, and the framing is still remembered (the loader lays the record over the
//    autosave's cameras while the record belongs to exactly that design). "Changed" means the saved text minus its cameras, not
//    designKey: designKey leaves out the render settings, locks, brief and constraints, which are edits too;
//  - before every design write checks that the slot still holds what this tab last read or wrote; if another tab wrote since, it does
//    not write: it pauses and offers Reload / Keep mine (a `storage` event pauses it sooner; the check also covers a pending debounce
//    write or a pagehide write that runs before the event is handled). A tab closed in that state leaves its version under OTHER_TAB_KEY.
import { CAMERA_KEY, OTHER_TAB_KEY, STORAGE_KEY, UNREADABLE_KEY, Store, cameraRecordOf, contentKeyOf, storageOf } from '../scene/store';
import { parseScene } from '../scene/validate';
import { sceneFile } from '../ui/logic/files';
import { saveNotice, setSaveState, type NoticeAction, type SaveNotice } from './logic/saveState';
import type { SaveProblem } from './logic/files';
import type { Scene } from '../scene/types';

export interface AutosaveOpts {
  /** the autosave text this tab started from (what loadLocalChecked read); null = none */
  raw: string | null;
  /** an unreadable save was copied aside / could not be (the slot is then held) */
  quarantined?: boolean; held?: boolean;
  /** the review tanks (?scene=...) are never saved */
  disabled?: boolean;
  /** test seams */
  storage?: () => Storage | undefined; win?: Pick<Window, 'addEventListener' | 'removeEventListener' | 'dispatchEvent'>;
  reload?: () => void; download?: (name: string, text: string) => void; delay?: number;
}
export interface Autosave { flush(closing?: boolean): void; keepMine(): void; reloadTheirs(): void; dispose(): void; readonly paused: boolean }

export function downloadText(name: string, text: string) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function attachAutosave(store: Store, o: AutosaveOpts): Autosave {
  const st = o.storage ?? storageOf, win = o.win ?? window, download = o.download ?? downloadText;
  /** the autosave slot's text now; undefined = storage unreachable */
  const slot = (): string | null | undefined => { try { const s = st(); return s ? s.getItem(STORAGE_KEY) : undefined; } catch { return undefined; } };
  const read = (k: string) => { try { return st()?.getItem(k) ?? null; } catch { return null; } };
  const drop = (k: string) => { try { st()?.removeItem(k); } catch { /* blocked */ } };
  let base: string | null = o.raw;   // the slot text this tab last read or wrote
  const first = store.persistText();
  // the design and camera as they are in storage (or as loaded: what a warning dropped stays in the slot until a real edit)
  let lastKey = contentKeyOf(first), lastCam = cameraRecordOf(first);
  // QA-001 (R335): a recovery copy (OTHER_TAB_KEY) that this tab opened is kept until the design it holds is durably saved (or the person discards it).
  // `consumed` = the copy's exact text and the content key of the design it became; `spill` = the text THIS tab put under OTHER_TAB_KEY at pagehide.
  // Both are removed only while the slot still holds those exact bytes, so a newer copy from another tab is never deleted.
  let consumed: { text: string; key: string | null } | null = null, spill: string | null = null;
  let paused = false, timer: ReturnType<typeof setTimeout> | 0 = 0, ended = false;
  const say = (n: SaveNotice | null, problem?: SaveProblem | null) => setSaveState(problem === undefined ? { notice: n } : { problem, notice: n });
  const act = (label: string, run: () => void, primary = false): NoticeAction => ({ label, run, primary });
  const dlScene = () => { const f = sceneFile(JSON.parse(store.persistText()) as Scene); download(f.filename, f.text); };   // the committed design: a growth preview still open is never in a file

  /** remove OTHER_TAB_KEY only while it still holds exactly `text` (never a newer copy written by another tab) */
  const dropIf = (text: string | null) => { if (text != null && read(OTHER_TAB_KEY) === text) drop(OTHER_TAB_KEY); };
  /** the design in the autosave slot is now text with content key `key`: this tab's spill is superseded; a consumed recovery copy is settled only if the recovered design itself is what was saved */
  const persisted = (key: string | null) => {
    if (spill != null) { dropIf(spill); spill = null; }
    if (consumed && key != null && key === consumed.key) { dropIf(consumed.text); consumed = null; }
  };

  /** the autosave is fine now: a problem notice goes; a kept-copy notice (unreadable save, other tab) stays until the person has seen it */
  const clearProblem = () => { const n = saveNotice(); say(n && n.dismissible ? n : null, null); };
  const saved = () => { clearProblem(); win.dispatchEvent(new Event('ui2:saved')); };
  const fail = (why: 'full' | 'blocked' | 'held') => {
    const text = why === 'full' ? 'Not saved: this browser’s storage is full, so your changes are only in this tab. Download keeps this tank as a file.'
      : why === 'blocked' ? 'Not saved: this browser is blocking site storage, so your changes are only in this tab. Download keeps this tank as a file.'
      : 'Your earlier save could not be opened and there is no room to keep a copy, so nothing is being saved: that would overwrite it. Download it, or replace it.';
    const actions = why === 'held'
      ? [act('Download the earlier save', () => { download('tanklook-earlier-save.json', read(STORAGE_KEY) ?? o.raw ?? ''); release(); }, true), act('Replace it', () => release())]
      : [act('Download', dlScene, true)];
    say({ id: why, text, actions, dismissible: false }, why);
  };
  /** the held slot may be written again (its text was downloaded, or the person chose to replace it) */
  const release = () => { store.slotHold = null; flush(); };

  const enterStale = () => {
    paused = true;
    say({ id: 'stale', dismissible: false, text: 'This tank was changed in another tab. Reload shows that version (what you changed here since is lost); Keep mine replaces it with this tab’s version.',
      actions: [act('Reload', () => handle.reloadTheirs(), true), act('Keep mine', () => handle.keepMine())] }, 'stale');
  };

  function flush(closing = false) {
    clearTimeout(timer); timer = 0;
    if (o.disabled || ended) return;
    const text = store.persistText(), key = contentKeyOf(text), cam = cameraRecordOf(text);
    const contentDirty = key == null || key !== lastKey, camDirty = cam !== lastCam;
    if (!contentDirty && !camDirty) {
      if (!paused && store.slotHold == null) { if (consumed && slot() === base) persisted(key); saved(); }   // nothing changed since the last write: a recovered design equal to what is stored is safe
      return;
    }
    const cur = slot();
    if (cur === undefined) { fail('blocked'); return; }
    if (paused || cur !== base) {   // another tab wrote since this tab read or wrote: never write over it
      if (!paused) enterStale();
      if (closing && contentDirty) { try { st()?.setItem(OTHER_TAB_KEY, text); spill = text; } catch { /* full: nothing more to do */ } }
      return;
    }
    if (contentDirty) {
      if (!store.saveLocal(st(), text)) { fail(store.slotHold != null ? 'held' : 'full'); return; }
      base = text; lastKey = key; lastCam = cam; drop(CAMERA_KEY); persisted(key); saved(); return;
    }
    // camera only: the small record, tied to the design in the slot; no design write
    const rec = base == null ? null : cameraRecordOf(text, base);
    if (rec) { try { st()?.setItem(CAMERA_KEY, rec); lastCam = cam; } catch { /* the framing is not remembered; the design is untouched */ } }
    saved();
  }

  const handle: Autosave = {
    flush,
    keepMine() { base = slot() ?? null; paused = false; clearProblem(); flush(); },   // this tab's own kept copy goes only once the write succeeds (persisted); a failed write keeps it
    reloadTheirs() { dropIf(spill); (o.reload ?? (() => location.reload()))(); },
    dispose() { ended = true; clearTimeout(timer); unsub(); win.removeEventListener('pagehide', onHide); win.removeEventListener('storage', onStorage); },
    get paused() { return paused; },
  };
  const unsub = store.subscribe(kind => { if (kind === 'select' || o.disabled) return; clearTimeout(timer); timer = setTimeout(() => flush(), o.delay ?? 400); });
  const onHide = () => flush(true);   // also when no write is pending: a paused tab or a failed save may still hold edits
  const onStorage = (e: Event) => { const k = (e as StorageEvent).key; if (o.disabled || (k != null && k !== STORAGE_KEY) || paused) return; if (slot() !== base) enterStale(); };
  win.addEventListener('pagehide', onHide); win.addEventListener('storage', onStorage);

  // what boot found
  if (o.held) { store.slotHold = o.raw; fail('held'); }
  else if (o.quarantined && o.raw != null) say({ id: 'unreadable', dismissible: true, text: 'Your last saved tank could not be opened. A copy of it is kept in this browser; Download saves it as a file you can send us.',
    actions: [act('Download the copy', () => download('tanklook-unreadable-save.json', read(UNREADABLE_KEY) ?? o.raw ?? ''), true)] });
  else {
    const other = read(OTHER_TAB_KEY);
    if (other) say({ id: 'other-tab', dismissible: true, text: 'A tab you closed had changes that another tab’s save stood in the way of. They are kept here. Open them replaces the tank now open (undo brings it back).',
      actions: [act('Open them', () => { try { store.replace(parseScene(other).scene); /* kept until the recovered design is in the slot (flush -> persisted) */ consumed = { text: other, key: contentKeyOf(store.persistText()) }; say(null); flush(); } catch { say({ id: 'other-tab', dismissible: true, text: 'Those changes could not be opened; Download saves them as a file.', actions: [act('Download', () => download('tanklook-other-tab.json', other), true)] }); } }, true),
        act('Download', () => download('tanklook-other-tab.json', other)), act('Discard', () => { dropIf(other); if (consumed?.text === other) consumed = null; say(null); })] });
  }
  return handle;
}
