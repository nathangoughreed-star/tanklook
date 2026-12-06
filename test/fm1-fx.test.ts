// FM1 (R324) B-30: `?fx=none` and `?fx=all` cover every flag, so an A/B built on them means what it says.
import { describe, it, expect } from 'vitest';
import { FX_DEFAULT, parseFx } from '../src/render/fx';

const keys = Object.keys(FX_DEFAULT);
describe('B-30 parseFx none / all', () => {
  it('none turns every boolean off and the tone map to 0 (no flag left at its default)', () => {
    const fx = parseFx('none') as unknown as Record<string, boolean | number>;
    for (const k of keys) expect(fx[k], k).toBe(typeof FX_DEFAULT[k as keyof typeof FX_DEFAULT] === 'number' ? 0 : false);
  });
  it('all turns every boolean on (absorb, mix and sand included) and the tone map on', () => {
    const fx = parseFx('all') as unknown as Record<string, boolean | number>;
    for (const k of keys) expect(fx[k], k).toBeTruthy();
  });
  it('a flag listed after none / all still wins, and names it does not know are ignored', () => {
    expect(parseFx('none,caustics').caustics).toBe(true);
    expect(parseFx('none,caustics').depth).toBe(false);
    expect(parseFx('all,-absorb').absorb).toBe(false);
    expect(parseFx('all,-absorb').sheen).toBe(true);
    expect(parseFx('nonsense')).toEqual({ ...FX_DEFAULT });
  });
  it('the default list has every flag the type names (a new flag must be added to FX_DEFAULT, which none / all now follow)', () => {
    expect(keys).toEqual(expect.arrayContaining(['absorb', 'embed', 'mix', 'sand', 'roomcontact', 'sheen', 'tonemap']));
  });
});
