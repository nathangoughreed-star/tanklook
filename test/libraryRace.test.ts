// R340 / QA-003 (gh#10 comment 7518315271): concurrent named saves from two tabs dropped a tank from the saved-tanks index
// (saveToLib wrote the index from a list read before the payload write). Fixed in library.ts: the index is re-read and merged just
// before the write, verified after it, rollback touches only this save's own keys, and listLib puts payload-backed orphans back.
// The injected storage schedules B's whole save inside A's payload write: a deterministic MODEL of a cross-tab interleaving
// (browser evidence is in research/chatgpt/QA4-QA-003-library-race-2026-12-08.md).
import { describe, expect, it } from 'vitest';
import { defaultScene } from '../src/scene/defaults';
import { LIB_KEY, deleteFromLib, listLib, loadFromLib, saveToLib } from '../src/scene/library';
import { planSave, saveHere } from '../src/ui/logic/files';

const scene = (name: string) => { const s = defaultScene(); s.name = name; return s; };

function store(onSet?: (k: string, v: string, st: Storage) => void) {
  const values = new Map<string, string>();
  const st = {
    get length() { return values.size; }, key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (k: string) => values.get(k) ?? null,
    removeItem: (k: string) => { values.delete(k); },
    setItem(k: string, v: string) { onSet?.(k, v, st as unknown as Storage); values.set(k, v); },
  } as unknown as Storage;
  return { st, values };
}
const ids = (st: Storage) => listLib(st).map(x => x.id).sort();

describe('saved tanks: two near-simultaneous saves (R340 / QA-003)', () => {
  it('control: sequential saves list both', () => {
    const { st, values } = store();
    saveToLib(scene('QA-A'), '', 'A', st);
    saveToLib(scene('QA-B'), '', 'B', st);
    expect(values.has('tanklook.lib.A') && values.has('tanklook.lib.B')).toBe(true);
    expect(ids(st)).toEqual(['A', 'B']);
  });

  it('interleaved: B saved during A\'s payload write stays listed', () => {
    let injected = false;
    const { st, values } = store((k, _v, s) => {
      if (k === 'tanklook.lib.A' && !injected) { injected = true; saveToLib(scene('QA-B'), '', 'B', s); }
    });
    saveToLib(scene('QA-A'), '', 'A', st);
    expect(values.has('tanklook.lib.A') && values.has('tanklook.lib.B')).toBe(true);
    expect(ids(st)).toEqual(['A', 'B']);
  });

  it('an index write that another tab clobbers is merged again (verify + retry), and the entry sticks', () => {
    const { st } = store();
    saveToLib(scene('QA-B'), '', 'B', st);
    const real = st.setItem.bind(st);
    let n = 0;
    st.setItem = (k: string, v: string) => { real(k, k === LIB_KEY && ++n === 1 ? '[]' : v); };   // first index write is overwritten
    saveToLib(scene('QA-A'), '', 'A', st);
    expect(n).toBe(2);
    expect(ids(st)).toEqual(['A', 'B']);   // A sticks; B (dropped by the clobbering write) is recovered by the orphan repair
  });

  it('an index that never keeps our entry throws (no false success) and leaves the other tab\'s tank and payload alone', () => {
    const { st, values } = store();
    saveToLib(scene('QA-B'), '', 'B', st);
    const real = st.setItem.bind(st);
    // another tab keeps replacing the index with its own list: our entry never sticks
    const other = JSON.stringify(listLib(st));
    st.setItem = (k: string, v: string) => { real(k, k === LIB_KEY ? other : v); };
    expect(() => saveToLib(scene('QA-A'), '', 'A', st)).toThrow(/storage is full/);
    expect(values.has('tanklook.lib.A')).toBe(false);          // our payload removed
    expect(values.has('tanklook.lib.B')).toBe(true);            // theirs untouched
    expect(ids(st)).toEqual(['B']);
  });

  it('index-write failure never reports success; rollback keeps another tab entry and payload, and the earlier version of a replaced tank', () => {
    const { st, values } = store();
    saveToLib(scene('QA-A'), '', 'A', st);
    const before = values.get('tanklook.lib.A'), real = st.setItem.bind(st);
    let stage = 0;
    st.setItem = (k: string, v: string) => {
      if (k === LIB_KEY && stage === 2) { stage = 3; throw new DOMException('full', 'QuotaExceededError'); }   // our index write fails once
      real(k, v);
      if (k === 'tanklook.lib.A' && stage === 0) { stage = 1; saveToLib(scene('QA-B'), '', 'B', st); stage = 2; }   // B lands in between
    };
    const edited = scene('QA-A'); edited.tanks[0].fish = [];
    expect(() => saveToLib(edited, '', 'A', st)).toThrow(/storage is full/);
    expect(values.get('tanklook.lib.A')).toBe(before);   // our payload put back
    expect(values.has('tanklook.lib.B')).toBe(true);     // B's payload untouched
    expect(ids(st)).toEqual(['A', 'B']);                  // B's entry survives, A's old entry is back
  });

  it('a deletion in another tab is not resurrected by a stale save of a different tank', () => {
    const { st, values } = store();
    saveToLib(scene('QA-A'), '', 'A', st);
    saveToLib(scene('QA-C'), '', 'C', st);
    let injected = false;
    const real = st.setItem.bind(st);
    st.setItem = (k: string, v: string) => {
      real(k, v);
      if (k === 'tanklook.lib.B' && !injected) { injected = true; deleteFromLib('C', st); }   // other tab deletes C mid-save
    };
    saveToLib(scene('QA-B'), '', 'B', st);
    expect(ids(st)).toEqual(['A', 'B']);
    expect(values.has('tanklook.lib.C')).toBe(false);
  });

  it('a deleted tank (payload and entry removed) is not brought back by the orphan repair', () => {
    const { st } = store();
    saveToLib(scene('QA-A'), '', 'A', st);
    saveToLib(scene('QA-B'), '', 'B', st);
    deleteFromLib('B', st);
    expect(ids(st)).toEqual(['A']);
    expect(ids(st)).toEqual(['A']);
  });

  it('orphan repair: a valid payload without an entry is listed again (own name, found time), idempotently; corrupt payloads are skipped and kept', () => {
    const { st, values } = store();
    saveToLib(scene('QA-A'), '', 'A', st);
    values.set('tanklook.lib.O', JSON.stringify(scene('Orphan tank')));
    values.set('tanklook.lib.BAD', '{ not json');
    const first = listLib(st);
    expect(first.map(x => x.id).sort()).toEqual(['A', 'O']);
    expect(first.find(x => x.id === 'O')!.name).toBe('Orphan tank');
    expect(loadFromLib('O', st).scene.name).toBe('Orphan tank');
    const index1 = values.get(LIB_KEY);
    expect(listLib(st).map(x => x.id).sort()).toEqual(['A', 'O']);
    expect(values.get(LIB_KEY)).toBe(index1);                    // idempotent: second listing writes nothing new
    expect(values.get('tanklook.lib.BAD')).toBe('{ not json');   // never touched or deleted
    expect(values.has('tanklook.lib.O')).toBe(true);
  });

  it('duplicate-name / replace confirmation is unchanged', () => {
    const { st } = store();
    expect(saveHere(scene('Reef'), '', st).ok).toBe(true);
    const other = scene('Reef');
    // a different project (no current id) saving under the same name still asks to replace
    st.removeItem('tanklook.libCurrent');
    expect(planSave(other, st).kind).toBe('replace');
    const r = saveHere(scene('Planted'), '', st);
    expect(r.ok && r.count).toBe(2);
    expect(listLib(st).filter(x => x.name === 'Reef')).toHaveLength(1);
  });
});
