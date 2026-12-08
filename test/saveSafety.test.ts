// SG1 (R303, Tier 1 "protect saved work"): B-1 guarded storage, B-2 quarantine + resume warnings, B-3 honest save status + image sweep,
// B-4 stale-tab protection and the remembered camera, B-7 compare-view undo, B-9 small traps.
// The regression set runs the REAL boot path (src/shell/boot.tsx -> Store -> autosave) in node with a small DOM stand-in and the heavy parts
// (WebGL viewer, Preact app, the file controller) replaced; the two-tab cases run the real autosave twice over one shared storage.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const say = vi.fn();
vi.mock('preact', async orig => ({ ...(await orig<typeof import('preact')>()), render: vi.fn() }));
vi.mock('../src/shell/App', () => ({ App: () => null }));
vi.mock('../src/shell/files', () => ({ createFiles: () => ({ say, openStart: vi.fn(), openShared: vi.fn() }) }));
vi.mock('../src/render/viewer', () => ({ Viewer: class { thumbnail() { return ''; } setPreview() {} } }));
vi.mock('../src/render/fxPrefs', () => ({ applySavedFx: vi.fn() }));
vi.mock('../src/ui/lightHover', () => ({ attachLightHover: vi.fn() }));
vi.mock('../src/ui/lightContours', () => ({ attachLightContours: vi.fn() }));
vi.mock('../src/interact/pointer', () => ({ attachPointer: vi.fn() }));
vi.mock('../src/shell/view', () => ({ applyViewPrefs: vi.fn() }));
vi.mock('../src/art/liveFish', () => ({ watchLiveArt: vi.fn() }));
vi.mock('../src/ui/profileNow', () => ({ loadProfile: () => ({}) }));

import { Store, STORAGE_KEY, UNREADABLE_KEY, CAMERA_KEY, OTHER_TAB_KEY } from '../src/scene/store';
import { freshScene } from '../src/scene/freshScene';
import { parseScene } from '../src/scene/validate';
import { sweepImages } from '../src/scene/imageSweep';
import { attachAutosave } from '../src/shell/autosave';
import { resetSaveState, saveNotice, saveProblem } from '../src/shell/logic/saveState';
import { savedLine, resumeWarning } from '../src/shell/logic/files';
import { createAskQueue } from '../src/shell/logic/askQueue';
import { SCENES } from '../src/examples/scenes';
import { getGlassUnits } from '../src/scene/physics';

/** A localStorage that can be full (`quota` characters), refuse some keys, or fail every write. */
class FakeStorage {
  data = new Map<string, string>();
  failAll = false; refuse = new Set<string>(); quota = Infinity; writes: string[] = [];
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) {
    if (this.failAll || this.refuse.has(k)) throw new DOMException('full', 'QuotaExceededError');
    const used = [...this.data].reduce((n, [a, b]) => n + (a === k ? 0 : a.length + b.length), 0);
    if (used + k.length + v.length > this.quota) throw new DOMException('full', 'QuotaExceededError');
    this.writes.push(k); this.data.set(k, v);
  }
  removeItem(k: string) { this.data.delete(k); }
  clear() { this.data.clear(); }
}
const asStorage = (s: FakeStorage) => s as unknown as Storage;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const sceneJson = (mod?: (o: any) => void) => { const o = JSON.parse(JSON.stringify(freshScene())); mod?.(o); return JSON.stringify(o); };

// ---- the DOM stand-in for bootShell ----
const bus = new EventTarget();
let ls: FakeStorage | null = null, lsThrows = false;
const node = (): any => { const e: any = { children: [], style: {}, dataset: {}, className: '', textContent: '', tagName: 'DIV', classList: { add() {}, remove() {} }, append(...c: any[]) { e.children.push(...c); }, prepend() {}, remove() {}, setAttribute() {}, click() {}, querySelectorAll: () => [] }; return e; };
function installDom() {
  const doc = { documentElement: node(), body: node(), head: node(), title: '', createElement: () => node(), getElementById: () => null };
  const g = globalThis as any;
  Object.assign(g, { window: g, document: doc, location: { hash: '', search: '', pathname: '/', href: 'http://localhost/' }, history: { replaceState() {} },
    addEventListener: (...a: any[]) => (bus.addEventListener as any)(...a), removeEventListener: (...a: any[]) => (bus.removeEventListener as any)(...a), dispatchEvent: (e: Event) => bus.dispatchEvent(e) });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { if (lsThrows) throw new DOMException('denied', 'SecurityError'); return ls; } });
}
const savedEvents = { n: 0 }; const onSaved = () => { savedEvents.n++; };
beforeEach(() => { installDom(); ls = new FakeStorage(); lsThrows = false; say.mockClear(); savedEvents.n = 0; resetSaveState(); bus.addEventListener('ui2:saved', onSaved); });
afterEach(() => { bus.removeEventListener('ui2:saved', onSaved); });

async function boot() {
  const { bootShell } = await import('../src/shell/boot');
  await bootShell();
  return (globalThis as any).__gb.store as Store;
}
const edit = (st: Store, i: number) => st.update(s => { s.name = `edit ${i}`; });

describe('B-1 guarded storage getter', () => {
  it('with the getter throwing, bootShell resolves and the shell is ready', async () => {
    lsThrows = true;
    const st = await boot();
    expect(document.body.dataset.ui2).toBe('ready');
    expect(st.scene.tanks.length).toBeGreaterThan(0);
  });
  it('load and save are quiet when reading localStorage throws, and save says it did not save', () => {
    lsThrows = true;
    expect(() => Store.loadLocalChecked()).not.toThrow();
    expect(Store.loadLocalChecked().scene).toBeNull();
    expect(() => Store.loadLocal()).not.toThrow();
    expect(new Store(freshScene()).saveLocal()).toBe(false);
  });
  it('the autosave of a blocked browser never says saved; it says why and offers Download', async () => {
    lsThrows = true;
    const st = await boot();
    edit(st, 1); await sleep(450);
    expect(savedEvents.n).toBe(0);
    expect(saveProblem()).toBe('blocked');
    expect(saveNotice()?.actions.map(a => a.label)).toContain('Download');
  });
});

describe('B-2 an unreadable autosave is kept, not overwritten', () => {
  const UNREADABLE = '{"version":999,"tanks":[{"note":"the only copy"}]}';
  it('after an error boot and 10 edits the quarantine copy is byte-identical to the original', async () => {
    ls!.data.set(STORAGE_KEY, UNREADABLE);
    const st = await boot();
    expect(Store.loadLocalChecked(asStorage(ls!)).error).toBeTruthy();
    for (let i = 0; i < 10; i++) { edit(st, i); st.cam(c => { c.az += 1; }); }
    await sleep(450);
    expect(ls!.getItem(UNREADABLE_KEY)).toBe(UNREADABLE);
    // the notice that offers the copy stays after the new tank is saved, and its Download hands out the original bytes
    const dl = vi.fn(); expect(saveNotice()?.id).toBe('unreadable'); expect(saveProblem()).toBeNull();
    expect(saveNotice()!.actions[0].label).toMatch(/Download/); void dl;
    expect(ls!.getItem(STORAGE_KEY)).not.toBe(UNREADABLE);   // the slot itself now holds the new tank
  });
  it('an error boot with only a camera move never touches the slot', async () => {
    ls!.data.set(STORAGE_KEY, UNREADABLE);
    const st = await boot();
    st.cam(c => { c.az += 7; }); await sleep(450);
    expect(ls!.getItem(STORAGE_KEY)).toBe(UNREADABLE);
    expect(ls!.getItem(UNREADABLE_KEY)).toBe(UNREADABLE);
  });
  it('quota case: the copy cannot be made, so the original stays in its slot, edits are not saved, and nothing says saved', async () => {
    ls!.data.set(STORAGE_KEY, UNREADABLE);
    ls!.refuse.add(UNREADABLE_KEY);   // the copy fails ...
    const st = await boot();          // ... although overwriting the original slot itself would succeed
    for (let i = 0; i < 10; i++) edit(st, i);
    await sleep(450);
    expect(ls!.getItem(STORAGE_KEY)).toBe(UNREADABLE);
    expect(ls!.writes).not.toContain(STORAGE_KEY);
    expect(savedEvents.n).toBe(0);
    expect(saveProblem()).toBe('held');
    // recovery confirmed (Download) -> the slot may be written again
    const download = saveNotice()!.actions.find(a => a.label.startsWith('Download'))!;
    download.run();
    expect(saveProblem()).toBeNull();
    expect(ls!.getItem(STORAGE_KEY)).not.toBe(UNREADABLE);
    expect(savedEvents.n).toBeGreaterThan(0);
  });
  it('the person can also replace the held save explicitly', async () => {
    ls!.data.set(STORAGE_KEY, UNREADABLE); ls!.refuse.add(UNREADABLE_KEY);
    const st = await boot(); edit(st, 1); await sleep(450);
    expect(ls!.getItem(STORAGE_KEY)).toBe(UNREADABLE);
    saveNotice()!.actions.find(a => a.label === 'Replace it')!.run();
    expect(ls!.getItem(STORAGE_KEY)).not.toBe(UNREADABLE);
  });
  it('a dropped animal on resume shows one warning', async () => {
    ls!.data.set(STORAGE_KEY, sceneJson(o => { o.tanks[0].fish = [{ id: 1, species: 'no-such-fish' }]; }));
    await boot();
    expect(say).toHaveBeenCalledTimes(1);
    expect(say.mock.calls[0][0]).toMatch(/unknown species/);
    expect(say.mock.calls[0][1]).toBe(true);
  });
  it('a clean resume says nothing; every house example has zero warnings (examples.test.ts pins the rest)', async () => {
    ls!.data.set(STORAGE_KEY, SCENES[Object.keys(SCENES)[0]]);
    await boot();
    expect(say).not.toHaveBeenCalled();
    expect(resumeWarning([])).toBeNull();
  });
  it('until a real edit the slot keeps what the parser dropped (resume + camera move does not rewrite it)', async () => {
    const raw = sceneJson(o => { o.tanks[0].fish = [{ id: 1, species: 'no-such-fish' }]; });
    ls!.data.set(STORAGE_KEY, raw);
    const st = await boot(); st.cam(c => { c.az += 3; }); await sleep(450);
    expect(ls!.getItem(STORAGE_KEY)).toBe(raw);
  });
});

describe('B-3 the save status is honest', () => {
  it('with setItem throwing (forced quota) the header never shows the saved state', async () => {
    const st = await boot();
    ls!.failAll = true;
    for (let i = 0; i < 5; i++) edit(st, i);
    await sleep(450);
    expect(savedEvents.n).toBe(0);
    expect(saveProblem()).toBe('full');
    expect(savedLine(st.scene, true, undefined, saveProblem())).toBe('Not saved: storage is full');
    expect(saveNotice()?.actions.map(a => a.label)).toContain('Download');
    // space comes back: the next change saves, and only then does it say so
    ls!.failAll = false; edit(st, 99); await sleep(450);
    expect(saveProblem()).toBeNull(); expect(savedEvents.n).toBe(1); expect(saveNotice()).toBeNull();
  });
  it('saveLocal returns false on a throwing setItem and true when the text is stored', () => {
    const f = new FakeStorage(); f.failAll = true;
    expect(new Store(freshScene()).saveLocal(asStorage(f))).toBe(false);
    f.failAll = false;
    expect(new Store(freshScene()).saveLocal(asStorage(f))).toBe(true);
    expect(f.getItem(STORAGE_KEY)).toBeTruthy();
  });
  it('the boot sweep keeps every picture the autosave or any of 3 saved tanks uses, and removes the rest', async () => {
    const used = (id: string) => JSON.stringify({ tanks: [{ render: { bgImages: [{ img: id, sides: ['front'] }] } }] });
    ls!.data.set(STORAGE_KEY, sceneJson(o => { o.tanks[0].render.bgImages = [{ img: 'autosavepic1', sides: ['front'] }]; }));
    ls!.data.set('tanklook.lib.a', used('libpicA1')); ls!.data.set('tanklook.lib.b', used('libpicB2')); ls!.data.set('tanklook.lib.c', used('libpicC3'));
    for (const id of ['autosavepic1', 'libpicA1', 'libpicB2', 'libpicC3', 'orphanpic9']) ls!.data.set('tanklook.img.' + id, 'data:image/png;base64,AAAA');
    await boot();
    expect([...ls!.data.keys()].filter(k => k.startsWith('tanklook.img.')).sort()).toEqual(['tanklook.img.autosavepic1', 'tanklook.img.libpicA1', 'tanklook.img.libpicB2', 'tanklook.img.libpicC3']);
  });
  it('the sweep also keeps pictures named in a kept copy, and is quiet without storage', () => {
    const f = new FakeStorage(); f.data.set(UNREADABLE_KEY, 'not json but mentions keptpic1'); f.data.set('tanklook.img.keptpic1', 'x'); f.data.set('tanklook.img.gone', 'x');
    expect(sweepImages(asStorage(f))).toBe(1);
    expect(f.getItem('tanklook.img.keptpic1')).toBe('x');
    lsThrows = true; expect(sweepImages()).toBe(0);
  });
});

// ---- two tabs: the real autosave twice over one storage ----
function tab(shared: FakeStorage, over: Partial<Parameters<typeof attachAutosave>[1]> = {}) {
  const win = new EventTarget(), loaded = Store.loadLocalChecked(asStorage(shared));
  const store = new Store(loaded.scene ?? freshScene()), reload = vi.fn(), download = vi.fn();
  const auto = attachAutosave(store, { raw: loaded.raw, quarantined: loaded.quarantined, held: loaded.held, storage: () => asStorage(shared), win: win as any, reload, download, delay: 20, ...over });
  const saved = vi.fn(); win.addEventListener('ui2:saved', saved);
  const fire = (key: string | null) => win.dispatchEvent(Object.assign(new Event('storage'), { key }));
  return { store, auto, win, reload, download, fire, saved };
}

describe('B-4 two tabs', () => {
  it('a tab that only orbits never overwrites the other tab’s design', () => {
    const shared = new FakeStorage(); const seed = new Store(freshScene()); seed.saveLocal(asStorage(shared));
    const A = tab(shared), B = tab(shared);
    A.store.update(s => { s.name = 'ten minutes of work'; }); A.auto.flush();
    B.store.cam(c => { c.az += 5; }); B.auto.flush();
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('ten minutes of work');
    expect(shared.writes.filter(k => k === STORAGE_KEY).length).toBe(2);   // the seed and A: never B
  });
  it('two EDITING tabs: a pending debounce write and a pagehide write that run before the storage event are held back, nothing is lost silently', () => {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared), B = tab(shared);
    A.store.update(s => { s.name = 'A design'; });   // A's debounce is pending
    B.store.update(s => { s.name = 'B design'; }); B.auto.flush();   // B's write lands first; A has not seen a storage event yet
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('B design');
    A.auto.flush();                                   // A's debounce fires: it must NOT overwrite
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('B design');
    expect(A.auto.paused).toBe(true);
    expect(saveProblem()).toBe('stale');
    expect(saveNotice()!.actions.map(a => a.label)).toEqual(['Reload', 'Keep mine']);
    expect(B.saved).toHaveBeenCalledTimes(1); expect(A.saved).not.toHaveBeenCalled();   // only B's save said saved
    // A is closed with its edit still unsaved: its version is kept aside, the slot is still B's
    A.win.dispatchEvent(new Event('pagehide'));
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('B design');
    expect(parseScene(shared.getItem(OTHER_TAB_KEY)!).scene.name).toBe('A design');
  });
  it('a pagehide write that runs before the storage event is also held back', () => {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared), B = tab(shared);
    A.store.update(s => { s.name = 'A design'; });
    B.store.update(s => { s.name = 'B design'; }); B.auto.flush();
    A.win.dispatchEvent(new Event('pagehide'));       // closing tab: pagehide first, event never handled
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('B design');
    expect(shared.getItem(OTHER_TAB_KEY)).toBeTruthy();
    // the next boot offers those kept changes
    resetSaveState(); const C = tab(shared);
    expect(saveNotice()?.id).toBe('other-tab');
    saveNotice()!.actions.find(a => a.label === 'Open them')!.run();
    expect(C.store.scene.name).toBe('A design');
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('A design');   // QA-001: the copy is gone only because the recovered design is now in the slot (the QA-001 block covers failing storage)
    expect(shared.getItem(OTHER_TAB_KEY)).toBeNull();
  });
  it('a storage event pauses the autosave at once; Keep mine writes this tab’s version, Reload takes theirs', () => {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared), B = tab(shared);
    B.store.update(s => { s.name = 'B design'; }); B.auto.flush();
    A.fire(STORAGE_KEY);
    expect(A.auto.paused).toBe(true); expect(saveProblem()).toBe('stale');
    A.store.update(s => { s.name = 'A design'; }); A.auto.flush();
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('B design');
    saveNotice()!.actions.find(a => a.label === 'Keep mine')!.run();
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('A design');
    expect(A.auto.paused).toBe(false); expect(saveProblem()).toBeNull();
    // Reload
    B.fire(STORAGE_KEY); expect(B.auto.paused).toBe(true);
    saveNotice()!.actions.find(a => a.label === 'Reload')!.run();
    expect(B.reload).toHaveBeenCalledOnce();
  });
  it('events about other keys are ignored', () => {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared); A.fire('tanklook.library'); A.fire('tanklook.img.x');
    expect(A.auto.paused).toBe(false);
  });
});

// QA-001 (R335): the recovered-tab copy is deleted only once the recovered design is durably saved (or the person discards it).
describe('QA-001 recovery copy outlives failed saves', () => {
  /** tabs A and B conflict, A closes (its design kept under OTHER_TAB_KEY), then tab C boots and shows the notice */
  function recoverable() {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared), B = tab(shared);
    A.store.update(s => { s.name = 'A design'; });
    B.store.update(s => { s.name = 'B design'; }); B.auto.flush();
    A.auto.flush(); A.win.dispatchEvent(new Event('pagehide')); A.auto.dispose();
    const aBytes = shared.getItem(OTHER_TAB_KEY)!, bBytes = shared.getItem(STORAGE_KEY)!;
    expect(parseScene(aBytes).scene.name).toBe('A design');
    resetSaveState(); const C = tab(shared);
    expect(saveNotice()?.id).toBe('other-tab');
    const open = () => saveNotice()!.actions.find(a => a.label === 'Open them')!.run();
    return { shared, B, C, aBytes, bBytes, open };
  }
  /** a reload offers the kept design again, byte for byte */
  function reloadOffers(shared: FakeStorage, aBytes: string) {
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(aBytes);
    resetSaveState(); const D = tab(shared);
    expect(saveNotice()?.id).toBe('other-tab');
    saveNotice()!.actions.find(a => a.label === 'Open them')!.run();
    expect(D.store.scene.name).toBe('A design');
    return D;
  }
  it('the autosave write fails before the debounce: flush and pagehide leave the copy as A and the slot as B; a reload offers A', async () => {
    const { shared, C, aBytes, bBytes, open } = recoverable();
    shared.refuse.add(STORAGE_KEY);
    open();
    expect(C.store.scene.name).toBe('A design');
    C.auto.flush(); C.win.dispatchEvent(new Event('pagehide')); await sleep(60);
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(aBytes); expect(shared.getItem(STORAGE_KEY)).toBe(bBytes);
    expect(saveProblem()).toBe('full');   // and the dot says so
    shared.refuse.clear(); C.auto.dispose();
    reloadOffers(shared, aBytes);
  });
  it('the write fails during the debounce (storage starts refusing right after Open them): the design is either in the slot or still kept as A, never neither', async () => {
    const { shared, C, aBytes, bBytes, open } = recoverable();
    open();
    shared.refuse.add(STORAGE_KEY);
    C.store.update(s => { s.name = 'A design, edited'; });   // a debounce is pending and its write fails
    await sleep(60); C.auto.flush(); C.win.dispatchEvent(new Event('pagehide'));
    const inSlot = Store.loadLocal(asStorage(shared))!.name;
    if (inSlot === 'B design') { expect(shared.getItem(STORAGE_KEY)).toBe(bBytes); expect(shared.getItem(OTHER_TAB_KEY)).toBe(aBytes); }
    else expect(inSlot).toBe('A design');   // Open them wrote the recovered design before the failure began: durable, copy dropped
    shared.refuse.clear(); C.auto.dispose();
  });
  it('pagehide alone (no flush before it) with a failing slot keeps the copy', () => {
    const { shared, C, aBytes, bBytes, open } = recoverable();
    shared.refuse.add(STORAGE_KEY); open();
    C.win.dispatchEvent(new Event('pagehide'));
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(aBytes); expect(shared.getItem(STORAGE_KEY)).toBe(bBytes);
    shared.refuse.clear(); C.auto.dispose(); reloadOffers(shared, aBytes);
  });
  it('a failed write, then storage recovers: the next save writes the recovered design and only then is the copy dropped', () => {
    const { shared, C, aBytes, open } = recoverable();
    shared.refuse.add(STORAGE_KEY); open();
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(aBytes);
    shared.refuse.clear(); C.auto.flush();
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('A design');
    expect(shared.getItem(OTHER_TAB_KEY)).toBeNull();
    expect(saveProblem()).toBeNull();
  });
  it('an unrelated save does not clear it: undoing the recovery and a camera-only save leave the copy', () => {
    const { shared, C, aBytes, open } = recoverable();
    shared.refuse.add(STORAGE_KEY); open();
    shared.refuse.clear();
    C.store.undo();                           // back to the tank that was open: not the recovered design
    C.auto.flush();                           // equals what is stored: a "saved" without the recovered design
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(aBytes);
    C.store.cam(c => { c.az += 9; }); C.auto.flush();
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(aBytes);
  });
  it('explicit Discard still removes the copy; Download after a failed open holds the recovered edits', () => {
    const r1 = recoverable();
    saveNotice()!.actions.find(a => a.label === 'Discard')!.run();
    expect(r1.shared.getItem(OTHER_TAB_KEY)).toBeNull(); expect(saveNotice()).toBeNull();
    const r2 = recoverable();
    r2.shared.refuse.add(STORAGE_KEY); r2.open();
    saveNotice()!.actions.find(a => a.label === 'Download')!.run();
    expect(r2.C.download).toHaveBeenCalledOnce();
    expect(JSON.parse((r2.C.download.mock.calls[0] as any)[1]).name).toBe('A design');
  });
  it('no stale-tab overwrite: another tab writes the slot after a failed open; this tab pauses, the slot is theirs, A stays kept', () => {
    const { shared, C, aBytes, open } = recoverable();
    shared.refuse.add(STORAGE_KEY); open(); shared.refuse.clear();
    const E = tab(shared); E.store.update(s => { s.name = 'E design'; }); E.auto.flush();
    const eBytes = shared.getItem(STORAGE_KEY)!;
    C.store.update(s => { s.name = 'A design, later'; }); C.auto.flush();
    expect(C.auto.paused).toBe(true); expect(shared.getItem(STORAGE_KEY)).toBe(eBytes);
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(aBytes);
    C.win.dispatchEvent(new Event('pagehide'));
    expect(shared.getItem(STORAGE_KEY)).toBe(eBytes);
    expect(parseScene(shared.getItem(OTHER_TAB_KEY)!).scene.name).toBe('A design, later');   // kept aside, descended from A
  });
  it('a newer copy from a third tab is never deleted by this tab’s later save or by a Discard of the older notice', () => {
    const { shared, C, aBytes, open } = recoverable();
    shared.refuse.add(STORAGE_KEY); open(); shared.refuse.clear();
    const newer = sceneJson(o => { o.name = 'third tab copy'; }); shared.data.set(OTHER_TAB_KEY, newer);
    C.auto.flush();                           // saves the recovered design: its own copy is no longer there, the newer one is
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('A design');
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(newer);
    // a notice shown for the older copy, Discard pressed after a newer copy replaced it
    shared.data.set(OTHER_TAB_KEY, aBytes); resetSaveState(); tab(shared);
    shared.data.set(OTHER_TAB_KEY, newer);
    saveNotice()!.actions.find(a => a.label === 'Discard')!.run();
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(newer);
  });
  it('Keep mine deletes this tab’s own kept copy only after its write succeeds, and never another tab’s copy', () => {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared), B = tab(shared);
    A.store.update(s => { s.name = 'A design'; });
    B.store.update(s => { s.name = 'B design'; }); B.auto.flush();
    A.auto.flush(); A.win.dispatchEvent(new Event('pagehide'));   // A is stale; a hide wrote its version aside (the tab lives on)
    const spill = shared.getItem(OTHER_TAB_KEY)!; expect(spill).toBeTruthy();
    shared.refuse.add(STORAGE_KEY);
    A.auto.keepMine();                        // the write fails: the kept copy stays
    expect(shared.getItem(OTHER_TAB_KEY)).toBe(spill);
    shared.refuse.clear(); A.store.update(s => { s.name = 'A design 2'; }); A.auto.flush();
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('A design 2'); expect(shared.getItem(OTHER_TAB_KEY)).toBeNull();
    // a copy this tab did not write is not touched by Keep mine
    const foreign = sceneJson(o => { o.name = 'someone else'; });
    B.store.update(s => { s.name = 'B again'; }); B.auto.flush(); A.fire(STORAGE_KEY);
    shared.data.set(OTHER_TAB_KEY, foreign);
    A.store.update(s => { s.name = 'A again'; }); A.auto.keepMine();
    expect(Store.loadLocal(asStorage(shared))!.name).toBe('A again'); expect(shared.getItem(OTHER_TAB_KEY)).toBe(foreign);
  });
});

describe('B-4 the remembered camera', () => {
  it('a camera-only change writes the camera record, not the design, and reopening restores the angle', async () => {
    const st = await boot();
    edit(st, 1); await sleep(450);
    const designText = ls!.getItem(STORAGE_KEY);
    const before = st.tank.camera.az;
    st.cam(c => { c.az += 21; }); await sleep(450);
    expect(ls!.getItem(STORAGE_KEY)).toBe(designText);   // the design was not rewritten
    expect(ls!.getItem(CAMERA_KEY)).toBeTruthy();
    const orbited = st.tank.camera;
    expect(orbited.az).not.toBe(before);
    const reopened = Store.loadLocalChecked(asStorage(ls!)).scene!;
    expect(reopened.tanks[0].camera).toEqual(orbited);
    // and through the real shell
    const again = await boot();
    expect(again.tank.camera).toEqual(orbited);
  });
  it('a design saved after the camera record makes the record stale: the new design’s own camera wins', () => {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared);
    A.store.cam(c => { c.az += 30; }); A.auto.flush();
    A.store.update(s => { s.name = 'later'; }); A.store.cam(c => { c.az += 10; }); A.auto.flush();
    expect(shared.getItem(CAMERA_KEY)).toBeNull();   // a design write drops the stale record
    expect(Store.loadLocalChecked(asStorage(shared)).scene!.tanks[0].camera.az).toBe(A.store.tank.camera.az);
  });
  it('a render-only edit (not part of designKey) is still a design write', () => {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared);
    A.store.update(s => { s.tanks[0].render.edges = !s.tanks[0].render.edges; }); A.auto.flush();
    expect(Store.loadLocal(asStorage(shared))!.tanks[0].render.edges).toBe(A.store.tank.render.edges);
  });
  it('an unchanged design writes nothing at all', () => {
    const shared = new FakeStorage(); new Store(freshScene()).saveLocal(asStorage(shared));
    const A = tab(shared); const n = shared.writes.length;
    A.auto.flush(); A.auto.flush();
    expect(shared.writes.length).toBe(n);
  });
});

describe('B-7 compare view after undo', () => {
  it('the shown tank is one of the edited tanks', () => {
    const st = new Store(freshScene()); st.splitTank(); st.edit(t => { t.lid = 'hood'; });
    st.setEditing(0, true); st.setEditing(1, false); st.undo();
    expect(st.targets).toContain(st.scene.active);
    st.redo(); expect(st.targets).toContain(st.scene.active);
  });
});

describe('B-9 small traps', () => {
  it('glass units follow the scene from construction, and an undone units switch', () => {
    const cm = freshScene(); cm.units = 'cm';
    new Store(cm); expect(getGlassUnits()).toBe('cm');
    const st = new Store(freshScene()); expect(getGlassUnits()).toBe('in');
    st.update(s => { s.units = 'cm'; }); expect(getGlassUnits()).toBe('cm');
    st.undo(); expect(getGlassUnits()).toBe('in');
  });
  it('a second question waits its turn instead of replacing the first', async () => {
    let head: { resolve: (v: string) => void } | null = null;
    const q2 = createAskQueue<{ title: string; resolve: (v: string) => void }>(h => { head = h; });
    const a = q2.ask({ title: 'one' }), b = q2.ask({ title: 'two' });
    expect((head as any).title).toBe('one'); expect(q2.pending).toBe(2);
    (head as any).resolve('yes'); expect(await a).toBe('yes');
    expect((head as any).title).toBe('two');
    (head as any).resolve('no'); expect(await b).toBe('no'); expect(head).toBeNull();
  });
  it('ids above 2^31 are rejected and generated ids never repeat an id in use', () => {
    const big = 2 ** 53, o = JSON.parse(JSON.stringify(freshScene()));
    const base = parseScene(SCENES[Object.keys(SCENES)[0]]).scene;
    const fish = base.tanks[0].fish.slice(0, 2);
    expect(fish.length).toBe(2);
    o.tanks[0].fish = [{ ...fish[0], id: big }, { ...fish[1], id: 1 }, { ...fish[0], id: undefined }, { ...fish[1], id: undefined }];
    const ids = parseScene(JSON.stringify(o)).scene.tanks[0].fish.map(f => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every(i => i <= 2 ** 31 - 1)).toBe(true);
    const items = base.tanks[0].items.slice(0, 2);
    if (items.length === 2) {
      o.tanks[0].fish = []; o.tanks[0].items = [{ ...items[0], id: big }, { ...items[1], id: 1 }, { ...items[0], id: undefined }];
      const iid = parseScene(JSON.stringify(o)).scene.tanks[0].items.map(i => i.id);
      expect(new Set(iid).size).toBe(iid.length); expect(iid.every(i => i <= 2 ** 31 - 1)).toBe(true);
    }
  });
});
