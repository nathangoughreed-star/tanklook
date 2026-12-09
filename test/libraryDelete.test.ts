// QA-007 (gh#10): deleting a saved tank swallowed storage errors and reported success. Injected storage failures (a MODEL: real
// browsers rarely fail removeItem); the outcome must be truthful, current identity kept while the payload remains, B preserved.
import { describe, expect, it } from 'vitest';
import { defaultScene } from '../src/scene/defaults';
import { LIB_KEY, deleteFromLib, listLib, loadFromLib, saveToLib } from '../src/scene/library';
import { deleteSaved, libId, saveHere } from '../src/ui/logic/files';

const scene = (name: string) => { const s = defaultScene(); s.name = name; return s; };
function store(failRemove?: string, failIndexSet = false) {
  const values = new Map<string, string>(); const arm = { failRemove, failIndexSet };
  const st = {
    get length() { return values.size; }, key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (k: string) => values.get(k) ?? null,
    removeItem: (k: string) => { if (k === arm.failRemove) throw new Error('injected removeItem failure'); values.delete(k); },
    setItem: (k: string, v: string) => { if (k === LIB_KEY && arm.failIndexSet) throw new Error('injected index write failure'); values.set(k, v); },
  } as unknown as Storage;
  return { st, values, arm };
}
const setup = (failRemove?: string) => {
  const t = store(failRemove);
  const a = saveHere(scene('QA-A'), '', t.st), b = saveHere(scene('QA-B'), '', t.st);
  if (!a.ok || !b.ok) throw new Error('save');
  return { ...t, a: a.entry.id, b: b.entry.id };
};

describe('delete a saved tank: truthful outcome (QA-007)', () => {
  it('control: a healthy delete removes payload and index entry, stays gone after list repair', () => {
    const { st, values, a, b } = setup();
    const r = deleteSaved(a, st);
    expect(r).toMatchObject({ ok: true, status: 'deleted' });
    expect(values.has(`tanklook.lib.${a}`)).toBe(false);
    expect(JSON.parse(values.get(LIB_KEY)!).map((x: { id: string }) => x.id)).toEqual([b]);
    expect(listLib(st).map(x => x.id)).toEqual([b]); expect(listLib(st).map(x => x.id)).toEqual([b]);
  });
  it('payload removeItem throws: reports failure, A still saved and listed and current, B preserved', () => {
    const { st, values, a, b } = setup();
    expect(libId(st)).toBe(b); // B was saved last; make A current to show it is not cleared
    st.setItem('tanklook.libCurrent', a);
    const key = `tanklook.lib.${a}`; const real = st.removeItem.bind(st);
    (st as unknown as { removeItem: (k: string) => void }).removeItem = (k: string) => { if (k === key) throw new Error('injected'); real(k); };
    const r = deleteSaved(a, st);
    expect(r.ok).toBe(false); expect(r.status).toBe('failed'); expect(r.message).toMatch(/still saved/);
    expect(values.has(key)).toBe(true);
    expect(libId(st)).toBe(a);
    expect(listLib(st).map(x => x.id).sort()).toEqual([a, b].sort());
    expect(() => loadFromLib(a, st)).not.toThrow(); expect(() => loadFromLib(b, st)).not.toThrow();
  });
  it('removeItem throws but the key is in fact gone: treated as deleted', () => {
    const { st, values, a } = setup();
    const real = st.removeItem.bind(st);
    (st as unknown as { removeItem: (k: string) => void }).removeItem = (k: string) => { real(k); throw new Error('threw after removing'); };
    expect(deleteSaved(a, st).ok).toBe(true); expect(values.has(`tanklook.lib.${a}`)).toBe(false);
  });
  it('index write fails after payload removal: partial, never offered as an entry, not resurrected, current cleared, B preserved', () => {
    const { st, values, arm, a, b } = setup();
    st.setItem('tanklook.libCurrent', a);
    arm.failIndexSet = true;
    const r = deleteSaved(a, st);
    expect(r).toMatchObject({ ok: true, status: 'partial' }); expect(r.message).toMatch(/could not update the saved list/);
    expect(values.has(`tanklook.lib.${a}`)).toBe(false);
    expect(JSON.parse(values.get(LIB_KEY)!).some((x: { id: string }) => x.id === a)).toBe(true);   // the stale entry is still stored...
    expect(listLib(st).map(x => x.id)).toEqual([b]);                                                // ...but never listed
    expect(libId(st)).toBeNull();
    arm.failIndexSet = false;   // storage recovers: a later delete/save tidies, A stays gone
    expect(deleteFromLib(a, st)).toBe('deleted');
    expect(listLib(st).map(x => x.id)).toEqual([b]); expect(() => loadFromLib(b, st)).not.toThrow();
  });
  it('deleting something that is not there is "missing", and no storage at all is "failed"', () => {
    const { st } = setup();
    expect(deleteFromLib('nope', st)).toBe('missing'); expect(deleteSaved('nope', st).ok).toBe(false);
    expect(deleteFromLib('x', undefined as unknown as Storage)).toBe('failed');
  });
  it('an index entry whose payload vanished (stale) is hidden by listLib', () => {
    const { st } = store();
    const e = saveToLib(scene('QA-A'), '', 'A', st); saveToLib(scene('QA-B'), '', 'B', st);
    st.removeItem(`tanklook.lib.${e.id}`);
    expect(listLib(st).map(x => x.id)).toEqual(['B']);
  });
});
