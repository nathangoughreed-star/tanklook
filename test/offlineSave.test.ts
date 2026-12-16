// @ts-nocheck
// R393 (offline): the first-visit question is asked once, only when saving can work, and never again after any answer (src/shell/offlineSave.ts).
import { describe, expect, it } from 'vitest';
import { choice, shouldAsk } from '../src/shell/offlineSave';

const mem = (init: Record<string, string> = {}) => { const m = { ...init }; return { getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v; } }; };

describe('first-visit offline question', () => {
  it('is asked on a first visit when the browser can save and storage works', () => {
    expect(shouldAsk(choice(mem()), true, true)).toBe(true);
  });
  it('is not asked again after "Not now" or "Save"', () => {
    expect(shouldAsk(choice(mem({ 'tanklook.offline': 'no' })), true, true)).toBe(false);
    expect(shouldAsk(choice(mem({ 'tanklook.offline': 'yes' })), true, true)).toBe(false);
  });
  it('is not asked where saving cannot work or the answer could not be remembered', () => {
    expect(shouldAsk(null, false, true)).toBe(false);
    expect(shouldAsk(null, true, false)).toBe(false);
  });
});
