// R230 price history: the builder merges saved sweeps (plain fetch + browser + gear) into one lazily loaded file; the chart's numbers come from it.
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs script, no types
import { buildFrom } from '../scripts/price-history.mjs';
import { summarize } from '../src/shell/priceChart';
import real from '../src/data/price-history.json';

describe('price history builder', () => {
  const week = (date: string, results: unknown[], browser: unknown[] = [], gear: unknown[] = []) => ({ date, results, browser, gear });
  const weeks = [
    week('2026-11-02', [{ key: 'a|0', url: 'https://x.com/a', status: 'ok', price: 100 }, { key: 'a|1', url: 'https://x.com/b', status: 'browser' }, { key: 'a|2', url: 'https://x.com/c', status: 'dead' }]),
    week('2026-11-09', [{ key: 'a|0', url: 'https://x.com/a', status: 'ok', price: 90, regular: 100 }, { key: 'a|1', url: 'https://x.com/b', status: 'browser' }, { key: 'a|3', url: 'https://x.com/d', status: 'ok', price: 10 }],
      [{ key: 'a|1', url: 'https://x.com/b', status: 'ok', price: 50 }], [{ url: 'https://g.com/p?variant=1', usd: 20, regularUsd: 25 }]),
    week('2026-11-16', [{ key: 'a|3', url: 'https://x.com/d', status: 'ok', price: 900 }, { key: 'a|3b', url: 'https://x.com/d', status: 'ok', price: 11 }]),
    week('2026-11-23', [{ key: 'a|3', url: 'https://x.com/d', status: 'ok', price: 11 }]),
  ];
  const h = buildFrom(weeks as never);
  it('one series per page, dead and unreadable readings add nothing, browser readings fill placeholders', () => {
    expect(h.dates).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23']);
    expect(h.s['x.com/a']).toEqual([[0, 100], [1, 90, 100]]);
    expect(h.s['x.com/b']).toEqual([[1, 50]]);
    expect(h.s['x.com/c']).toBeUndefined();
    expect(h.s['g.com/p?variant=1']).toEqual([[1, 20, 25]]);
  });
  it('a reading far from the rest (another size) is dropped', () => { expect((h.s['x.com/d'] as number[][]).map(p => p[1])).toEqual([10, 11]); });
  it('summarize gives the chart its low / high / latest', () => {
    const m = summarize(h as never, 'https://x.com/a') as { low: { usd: number }; high: { usd: number }; last: { date: string } };
    expect(m.low.usd).toBe(90); expect(m.high.usd).toBe(100); expect(m.last.date).toBe('2026-11-09');
    expect(summarize(h as never, 'https://nope.com/')).toBeUndefined();
    const now = new Date('2026-11-12T12:00:00').getTime();
    expect((summarize(h as never, 'https://x.com/a', 7, now) as { rows: unknown[] }).rows).toHaveLength(1);
    expect(summarize(h as never, 'https://x.com/a', 7, new Date('2027-06-01').getTime())).toMatchObject({ empty: true });
  });
});

describe('shipped price-history.json', () => {
  it('has the saved weekly sweeps and many tracked pages', () => {
    const r = real as unknown as { dates: string[]; s: Record<string, number[][]> };
    expect(r.dates.length).toBeGreaterThanOrEqual(5);
    expect(Object.keys(r.s).length).toBeGreaterThan(300);
    for (const pts of Object.values(r.s)) for (const p of pts as number[][]) { expect(p[0]).toBeLessThan(r.dates.length); expect(p[1]).toBeGreaterThan(0); }
  });
});
