// LI1 (R339): lazyC draws the shared loading indicator while a chunk loads, says so with a Retry when the fetch fails (and fetches again on Retry),
// and the Busy line shows its "still working" sentence after the long-wait threshold. runBusy announces and clears a wait.
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { render, h } from 'preact';
import { act } from 'preact/test-utils';
import { el, installDom, resetDom, type MNode } from './helpers/miniDom';
import { lazyC } from '../src/shell/lazy';
import { Busy, runBusy, busyBegin, BUSY_DELAY_MS, LONG_WAIT_MS, LONG_LINE } from '../src/shell/busy';

type G = Record<string, any>;
const g = globalThis as unknown as G;
beforeAll(() => {
  installDom();
  // a tiny event bus for runBusy (the node environment has none)
  const ls: [string, (e: unknown) => void][] = [];
  g.addEventListener ??= (t: string, f: (e: unknown) => void) => { ls.push([t, f]); };
  g.dispatchEvent ??= (e: { type: string }) => { for (const [t, f] of ls) if (t === e.type) f(e); return true; };
  g.CustomEvent ??= class { detail: unknown; constructor(public type: string, o: { detail: unknown }) { this.detail = o.detail; } };
});
let root: MNode;
beforeEach(() => { resetDom(); root = el('app'); });
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
const mod = { C: () => h('p', { class: 'real' }, 'hello') };

describe('lazyC', () => {
  it('loading -> loaded', async () => {
    let ok!: (m: typeof mod) => void;
    const L = lazyC(() => new Promise<typeof mod>(r => { ok = r; }), m => m.C as never, 'Settings');
    await act(() => { render(h(L as never, {}), root as never); });
    expect(root.querySelector('.gbwait')?.getAttribute('role')).toBe('status');
    expect(root.querySelector('.gbwait')?.getAttribute('aria-busy')).toBe('true');
    expect(root.textContent).toContain('Loading Settings');
    ok(mod);
    await flush();
    expect(root.querySelector('.real')).toBeTruthy();
    expect(root.querySelector('.gbwait')).toBeNull();
  });
  it('failure -> error + Retry -> loaded (the rejected load is not cached)', async () => {
    let calls = 0;
    const L = lazyC(() => { calls++; return calls === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(mod); }, m => m.C as never, 'Print');
    await act(() => { render(h(L as never, {}), root as never); });
    await flush();
    expect(root.querySelector('.gbwaitfail')?.getAttribute('role')).toBe('alert');
    expect(root.textContent).toContain('Could not load Print');
    const retry = root.querySelectorAll('.btn').find(b => b.textContent === 'Retry')!;
    expect(retry).toBeTruthy();
    await act(() => { retry.click(); });
    await flush();
    expect(calls).toBe(2);
    expect(root.querySelector('.real')).toBeTruthy();
  });
  it('a second failed Retry offers a page reload', async () => {
    const L = lazyC(() => Promise.reject(new Error('offline')), (m: typeof mod) => m.C as never, 'Maker');
    await act(() => { render(h(L as never, {}), root as never); });
    await flush();
    await act(() => { root.querySelectorAll('.btn').find(b => b.textContent === 'Retry')!.click(); });
    await flush();
    expect(root.querySelectorAll('.btn').some(b => /Reload/.test(b.textContent))).toBe(true);
  });
});

describe('delay thresholds and runBusy', () => {
  it('thresholds: nothing flashes for about 300 ms, a still-working line after 3 s', () => {
    expect(BUSY_DELAY_MS).toBeGreaterThanOrEqual(250); expect(BUSY_DELAY_MS).toBeLessThanOrEqual(400);
    expect(LONG_WAIT_MS).toBeGreaterThanOrEqual(3000);
  });
  it('Busy shows the long-wait line only after LONG_WAIT_MS', async () => {
    vi.useFakeTimers();
    try {
      await act(() => { render(h(Busy as never, { label: 'Working' }), root as never); });
      expect(root.textContent).not.toContain(LONG_LINE);
      await act(() => { vi.advanceTimersByTime(LONG_WAIT_MS + 10); });
      expect(root.textContent).toContain(LONG_LINE);
    } finally { vi.useRealTimers(); }
  });
  it('runBusy announces, runs the work after the yield, and clears (once)', async () => {
    const seen: string[] = [];
    g.addEventListener('app:busy', (e: { detail: { on: boolean; label: string } }) => seen.push(`${e.detail.on ? 'on' : 'off'}:${e.detail.label}`));
    const r = await runBusy('Opening', () => { seen.push('work'); return 7; });
    expect(r).toBe(7);
    expect(seen).toEqual(['on:Opening', 'work', 'off:Opening']);
    const end = busyBegin('X'); end(); end();
    expect(seen.filter(s => s === 'off:X').length).toBe(1);
  });
});
