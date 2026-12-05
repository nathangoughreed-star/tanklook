// SG3 (R304, BACKLOG B-5; L7 D5 + D6): the growth Time preview is closed on every way out, never serialized unconfirmed, and undo marks
// survive the 200-step history cap. Nathan's decision 2 (12-05): Save / Share ask Keep / Discard first, Cancel stays in the preview,
// leaving the panel or a reload restores the last committed design.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Store, STORAGE_KEY, contentKeyOf } from '../src/scene/store';
import { defaultScene } from '../src/scene/defaults';
import { makeItem } from '../src/scene/items';
import { beginGrow, setGrowTime } from '../src/scene/growtime';
import { syncBroods } from '../src/scene/propagate';
import { parseScene } from '../src/scene/validate';
import { readShare } from '../src/scene/share';
import { createGrowth } from '../src/shell/logic/plants';
import { attachAutosave } from '../src/shell/autosave';
import { hashOf } from '../src/shell/logic/files';
import { enterVisit, visitDirty } from '../src/shell/logic/workspace';
import * as P7 from '../src/ui/logic/files';
import type { Scene } from '../src/scene/types';

class FakeStorage {
  data = new Map<string, string>();
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
  clear() { this.data.clear(); }
}
const sync = { raf: (f: () => void) => { f(); return 0; }, cancel: () => {} };
/** One mature sagittaria: a preview past about 30 % makes runner daughters (`brood` items). */
function sceneWithBreedingPlant(): Scene {
  const sc = defaultScene(), s = sc.tanks[0];
  s.items = [makeItem(s.tank, 'sagittaria', 1, 3, 300, 150)]; s.items[0].growth = 0.5;
  return sc;
}
const broods = (st: Store) => st.tank.items.filter(it => it.brood != null).length;
const design = (st: Store) => Store.designKey(st.scene);
const items = (text: string) => (JSON.parse(text) as Scene).tanks[0].items;
const edits = (st: Store, n: number) => { for (let i = 0; i < n; i++) st.update(s => { s.name = 'n' + i; }); };

describe('D5: the growth preview never leaks', () => {
  it('leaving the Plants panel mid-preview leaves no preview state behind (L7 sketch)', () => {
    const store = new Store(sceneWithBreedingPlant()), g = createGrowth(store, () => {}, sync), before = design(store);
    g.move(60); g.release();
    expect(broods(store)).toBeGreaterThan(0);
    expect(store.preview).not.toBeNull();
    g.dispose();
    expect(broods(store)).toBe(0);
    expect(design(store)).toBe(before);   // the committed design, not a half-kept one
    expect(store.preview).toBeNull();
  });
  it('a save taken mid-preview does not turn preview daughters into real plants (L7 sketch)', () => {
    const sc = sceneWithBreedingPlant(), t = sc.tanks[0], n0 = t.items.length;
    beginGrow(t); syncBroods(t, 0.6); setGrowTime(t, 0.6);
    expect(t.items.length).toBeGreaterThan(n0);
    expect(parseScene(JSON.stringify(sc)).scene.tanks[0].items.length).toBe(n0);
  });
  it('Ctrl+Z during the preview discards the whole preview (no half-grown state, nothing to redo)', () => {
    const store = new Store(sceneWithBreedingPlant()), g = createGrowth(store, () => {}, sync), before = design(store);
    g.move(30); g.release(); g.move(70); g.release();
    store.undo();
    expect(design(store)).toBe(before); expect(broods(store)).toBe(0);
    expect(store.preview).toBeNull(); expect(g.state.sess).toBeNull(); expect(store.canRedo).toBe(false);
    g.dispose();
  });
  it('opening another tank mid-preview leaves the committed design (not the grown one) as the undo step', () => {
    const store = new Store(sceneWithBreedingPlant()), g = createGrowth(store, () => {}, sync), before = design(store);
    g.move(60); g.release();
    store.replace(defaultScene());
    store.undo();
    expect(design(store)).toBe(before); expect(broods(store)).toBe(0);
    g.dispose();
  });
  it('the panel button Discard and Keep still work as before', () => {
    const store = new Store(sceneWithBreedingPlant()), g = createGrowth(store, () => {}, sync), before = design(store);
    g.move(60); g.release(); g.discard();
    expect(design(store)).toBe(before);
    g.move(60); g.release(); const n = store.tank.items.length; g.keep();
    expect(store.tank.items.length).toBe(n); expect(broods(store)).toBe(0); expect(store.preview).toBeNull();
    store.undo(); expect(design(store)).toBe(before);
    g.dispose();
  });
});

describe('D5: the autosave never holds preview-only items; a reload boots to the committed design', () => {
  it('while a preview is open the slot keeps the committed text; a reload (or a closed tab) restores it; Keep then saves the grown tank', () => {
    const fs = new FakeStorage(), st = () => fs as unknown as Storage, win = new EventTarget() as unknown as Window;
    const store = new Store(sceneWithBreedingPlant()), raw = store.persistText(); fs.setItem(STORAGE_KEY, raw);   // what boot read
    const a = attachAutosave(store, { raw, storage: st, win, delay: 0 });
    a.flush();
    const committed = fs.getItem(STORAGE_KEY)!;
    expect(items(committed).length).toBe(1);
    const g = createGrowth(store, () => {}, sync);
    g.move(60); g.release();
    expect(broods(store)).toBeGreaterThan(0);
    store.cam(c => { c.az += 10; });   // the framing still moves during a preview
    a.flush(); a.flush(true);            // the debounce and the pagehide write
    const text = fs.getItem(STORAGE_KEY)!;
    expect(text).not.toContain('"brood"'); expect(items(text).some(it => it.planted != null)).toBe(false);
    expect(contentKeyOf(text)).toBe(contentKeyOf(committed));   // the design untouched (only the camera may differ)
    expect(items(text).length).toBe(1); expect(items(text)[0].growth).toBe(0.5);
    // the reload
    const back = Store.loadLocalChecked(st());
    expect(back.scene!.tanks[0].items.length).toBe(1);
    expect(back.scene!.tanks[0].items[0].growth).toBe(0.5);
    expect(back.scene!.tanks[0].items.some(it => it.brood != null || it.planted != null)).toBe(false);
    // Keep: now the grown tank is the design, and it is what is saved
    const n = store.tank.items.length; g.keep(); a.flush();
    const kept = fs.getItem(STORAGE_KEY)!;
    expect(kept).not.toContain('"brood"'); expect(items(kept).length).toBe(n);
    g.dispose(); a.dispose();
  });
  it('leaving the panel with a preview open writes the committed design', () => {
    const fs = new FakeStorage(), st = () => fs as unknown as Storage, win = new EventTarget() as unknown as Window;
    const store = new Store(sceneWithBreedingPlant()), raw = store.persistText(); fs.setItem(STORAGE_KEY, raw);   // what boot read
    const a = attachAutosave(store, { raw, storage: st, win, delay: 0 });
    const g = createGrowth(store, () => {}, sync);
    g.move(80); g.release(); a.flush(); g.dispose(); a.flush();
    const text = fs.getItem(STORAGE_KEY)!;
    expect(text).not.toContain('"brood"'); expect(items(text).length).toBe(1);
    a.dispose();
  });
});

describe('D6: undo marks are sequence numbers', () => {
  it('rollback returns to the marked state when history is at its cap (L7 sketch)', () => {
    const store = new Store(defaultScene());
    edits(store, 205);
    const before = JSON.stringify(store.scene), mark = store.mark;
    store.update(s => { s.name = 'preview 1'; }); store.update(s => { s.name = 'preview 2'; });
    expect(store.rollback(mark)).toBe(true);
    expect(JSON.stringify(store.scene)).toBe(before);
  });
  it('squash past the cap keeps the steps since the mark as one undo step', () => {
    const store = new Store(defaultScene());
    edits(store, 205);
    const before = JSON.stringify(store.scene), mark = store.mark;
    store.update(s => { s.name = 'a'; }); store.update(s => { s.name = 'b'; }); store.update(s => { s.name = 'c'; });
    store.squash(mark);
    store.undo();
    expect(JSON.stringify(store.scene)).toBe(before);
  });
  it('after 205 edits a kept preview leaves canUndo true and one Ctrl+Z returns to the pre-preview state', () => {
    const store = new Store(sceneWithBreedingPlant());
    edits(store, 205);
    const g = createGrowth(store, () => {}, sync), before = design(store);
    g.move(60); g.release(); g.keep();
    expect(store.canUndo).toBe(true);
    store.undo();
    expect(design(store)).toBe(before);
    g.dispose();
  });
  it('after 205 edits Discard and Ctrl+Z on an open preview both return to the pre-preview state', () => {
    const store = new Store(sceneWithBreedingPlant());
    edits(store, 205);
    const g = createGrowth(store, () => {}, sync), before = design(store);
    g.move(60); g.release(); g.discard();
    expect(design(store)).toBe(before); expect(store.canUndo).toBe(true);
    g.move(40); g.release(); store.undo();
    expect(design(store)).toBe(before);
    g.dispose();
  });
  it('a mark the cap has dropped is refused, not applied one step off', () => {
    const store = new Store(defaultScene()), mark = store.mark;
    const err = console.error; const said: unknown[] = []; console.error = (m: unknown) => { said.push(m); };
    try {
      edits(store, 210);
      const now = JSON.stringify(store.scene);
      expect(store.rollback(mark)).toBe(false);
      expect(JSON.stringify(store.scene)).toBe(now);
      expect(said.length).toBe(1);
    } finally { console.error = err; }
  });
  it('a workspace visit is still clean after undoing back to its entry point past the cap', () => {
    const store = new Store(defaultScene());
    edits(store, 205);
    const v = enterVisit(store);
    expect(visitDirty(store, v)).toBe(false);
    store.update(s => { s.name = 'x'; });
    expect(visitDirty(store, v)).toBe(true);
    store.undo();
    expect(visitDirty(store, v)).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------- Save and Share ask Keep / Discard
describe('D5: Save and Share with a preview open ask Keep / Discard; Cancel stays in the preview', () => {
  const g0 = globalThis as unknown as Record<string, unknown>, saved: Record<string, unknown> = {};
  let ls: FakeStorage, prompted: string[] = [];
  beforeAll(() => {
    for (const k of ['window', 'localStorage', 'dispatchEvent', 'prompt', 'location']) saved[k] = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => ls });
    Object.assign(g0, { location: { protocol: 'http:', href: 'http://localhost/' }, window: globalThis, dispatchEvent: () => true, prompt: (_m: string, url: string) => { prompted.push(url); return null; } });
  });
  afterAll(() => {
    for (const k of Object.keys(saved)) { const d = saved[k] as PropertyDescriptor | undefined; if (d) Object.defineProperty(globalThis, k, d); else delete g0[k]; }
  });
  async function setup() {
    ls = new FakeStorage(); prompted = [];
    const { createFiles } = await import('../src/shell/files');
    const store = new Store(sceneWithBreedingPlant()), files = createFiles(store, () => '');
    let answer: string | null = null, asked = 0;
    files.sub(() => { const q = files.get().ask; if (q && answer) { const v = answer; answer = null; asked++; queueMicrotask(() => q.resolve(v)); } });
    const g = createGrowth(store, () => {}, sync);
    g.move(60); g.release();
    const grownN = store.tank.items.length;
    expect(broods(store)).toBeGreaterThan(0);
    return { store, files, g, grownN, answer: (v: string) => { answer = v; }, asked: () => asked };
  }
  const savedItems = () => { const t = P7.savedText(ls as unknown as Storage); return t ? items(t) : null; };
  const tick = () => new Promise(r => setTimeout(r, 0));

  it('Save -> Keep saves the grown tank', async () => {
    const { store, files, g, grownN, answer, asked } = await setup();
    answer('keep'); files.save(); await tick(); await tick();
    expect(asked()).toBe(1);
    expect(savedItems()!.length).toBe(grownN); expect(P7.savedText(ls as unknown as Storage)).not.toContain('"brood"');
    expect(store.preview).toBeNull(); g.dispose();
  });
  it('Save -> Discard saves the ungrown tank and closes the preview', async () => {
    const { store, files, g, answer } = await setup();
    answer('discard'); files.save(); await tick(); await tick();
    expect(savedItems()!.length).toBe(1); expect(savedItems()![0].growth).toBe(0.5);
    expect(store.preview).toBeNull(); expect(broods(store)).toBe(0); expect(store.tank.items.length).toBe(1); g.dispose();
  });
  it('Save -> Cancel saves nothing and keeps the preview', async () => {
    const { store, files, g, answer, asked } = await setup();
    answer('cancel'); files.save(); await tick(); await tick();
    expect(asked()).toBe(1);
    expect(savedItems()).toBeNull();
    expect(store.preview).not.toBeNull(); expect(broods(store)).toBeGreaterThan(0); expect(g.state.sess).not.toBeNull(); g.dispose();
  });
  const sharedItems = async () => { expect(prompted.length).toBe(1); return (await readShare(hashOf(prompted[0])!)).scene.tanks[0].items; };
  it('Share -> Keep shares the grown tank', async () => {
    const { store, files, g, grownN, answer } = await setup();
    answer('keep'); files.run('share'); for (let i = 0; i < 20 && !prompted.length; i++) await tick();
    expect((await sharedItems()).length).toBe(grownN); expect(store.preview).toBeNull(); g.dispose();
  });
  it('Share -> Discard shares the ungrown tank and closes the preview', async () => {
    const { store, files, g, answer } = await setup();
    answer('discard'); files.run('share'); for (let i = 0; i < 20 && !prompted.length; i++) await tick();
    const got = await sharedItems();
    expect(got.length).toBe(1); expect(got[0].growth).toBe(0.5); expect(store.preview).toBeNull(); g.dispose();
  });
  it('Share -> Cancel shares nothing and keeps the preview', async () => {
    const { store, files, g, answer } = await setup();
    answer('cancel'); files.run('share'); for (let i = 0; i < 5; i++) await tick();
    expect(prompted.length).toBe(0); expect(store.preview).not.toBeNull(); expect(broods(store)).toBeGreaterThan(0); g.dispose();
  });
  it('with no preview open Save asks nothing', async () => {
    const { store, files, g, asked } = await setup();
    g.keep(); files.save(); await tick(); await tick();
    expect(asked()).toBe(0); expect(savedItems()!.length).toBe(store.tank.items.length); g.dispose();
  });
});
