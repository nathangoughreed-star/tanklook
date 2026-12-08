// R340 / QA-003 (gh#10 comment 7518315271): concurrent named saves from two tabs can drop a tank from the saved-tanks index.
// saveToLib reads listLib once, writes the payload, then writes the index from that stale list. The injected storage below schedules
// B's whole save inside A's payload write (after A captured the old index): a deterministic MODEL of a cross-tab interleaving,
// not browser evidence. The failing case is `it.fails` so main stays green; when the fix lands (R340 phase 2) flip it to `it`.
import { describe, expect, it } from 'vitest';
import { defaultScene } from '../src/scene/defaults';
import { listLib, saveToLib } from '../src/scene/library';

const scene = (name: string) => { const s = defaultScene(); s.name = name; return s; };

function store(onSet?: (k: string, st: Storage) => void) {
  const values = new Map<string, string>();
  const st = {
    getItem: (k: string) => values.get(k) ?? null,
    removeItem: (k: string) => { values.delete(k); },
    setItem(k: string, v: string) { values.set(k, v); onSet?.(k, st as unknown as Storage); },
  } as unknown as Storage;
  return { st, values };
}

describe('saved tanks: two near-simultaneous saves (R340 / QA-003)', () => {
  it('control: sequential saves list both', () => {
    const { st, values } = store();
    saveToLib(scene('QA-A'), '', 'A', st);
    saveToLib(scene('QA-B'), '', 'B', st);
    expect(values.has('tanklook.lib.A') && values.has('tanklook.lib.B')).toBe(true);
    expect(listLib(st).map(x => x.id).sort()).toEqual(['A', 'B']);
  });

  // Currently FAILS (index lists only A while both payloads exist). Remove `.fails` with the R340 fix.
  it.fails('interleaved: B saved during A\'s payload write must stay listed', () => {
    let injected = false;
    const { st, values } = store((k, s) => {
      if (k === 'tanklook.lib.A' && !injected) { injected = true; saveToLib(scene('QA-B'), '', 'B', s); }
    });
    saveToLib(scene('QA-A'), '', 'A', st);
    expect(values.has('tanklook.lib.A') && values.has('tanklook.lib.B')).toBe(true);   // both payloads exist (true today)
    expect(listLib(st).map(x => x.id).sort()).toEqual(['A', 'B']);                       // today: ['A']
  });
});
