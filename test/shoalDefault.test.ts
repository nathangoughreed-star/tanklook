// R322 B-35: the school patch is ON by default in the browser (Nathan 2026-12-06), with off-ramps `?shoal=0` and `window.__shoal = false`; off elsewhere (node).
import { afterEach, describe, expect, it } from 'vitest';
import { liveSimFlags, shoalOn } from '../src/behavior/params';

const g = globalThis as unknown as { window?: unknown; location?: unknown };
afterEach(() => { delete g.window; delete g.location; });
const browser = (search: string, w: Record<string, unknown> = {}) => { g.window = w; g.location = { search }; };
describe('shoal default (R322)', () => {
  it('node (no window): off, so the old sim and its tests are untouched', () => { expect(shoalOn()).toBe(false); expect(liveSimFlags()).toBeUndefined(); });
  it('browser: on by default', () => { browser(''); expect(shoalOn()).toBe(true); expect(liveSimFlags()).toEqual({ shoal: true }); });
  it('?shoal=0 / false / off and window.__shoal = false turn it off; __shoal = true forces on', () => {
    for (const q of ['?shoal=0', '?shoal=false', '?shoal=off']) { browser(q); expect(shoalOn()).toBe(false); }
    browser('', { __shoal: false }); expect(shoalOn()).toBe(false);
    browser('?shoal=0', { __shoal: true }); expect(shoalOn()).toBe(true);
  });
  it('B-34 stays off by default', () => { browser(''); expect(liveSimFlags()?.beatSpeed).toBeUndefined(); });
});
