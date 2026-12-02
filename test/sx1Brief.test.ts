// R242: a concern is one short plain line; the full sentence stays available.
import { describe, it, expect } from 'vitest';
import { briefOf } from '../src/shell/logic/brief';
describe('briefOf', () => {
  it('chemistry', () => expect(briefOf('Compatibility concern: Chili rasbora with Nerite snail (zebra): water chemistry: pH 5.0-7.0 against its 7.0-8.5; the ranges only just meet').short).toBe('Chili rasbora and nerite snail want different pH'));
  it('floor', () => expect(briefOf('5 Panda corydoras: estimated from a gallon figure (Seriously Fish: 10.8 gal, the smallest such tank is a 15 gal): wants about 292 sq in of floor, this tank has 200 sq in of floor').short).toBe('Panda corydoras need more floor (292 sq in, you have 200 sq in)'));
  it('unknown sentence keeps a trimmed first clause', () => { const b = briefOf('Something new: ' + 'x'.repeat(200)); expect(b.short.length).toBeLessThanOrEqual(81); expect(b.how).toEqual([]); });
});
