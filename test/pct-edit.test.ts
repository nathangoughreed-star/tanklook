// R365 / QA36: the typed-percent rules shared by every percent slider (shell/pctEdit.tsx).
import { describe, expect, it } from 'vitest';
import { parsePct, pctOf } from '../src/shell/pctEdit';

describe('parsePct', () => {
  it('reads a plain number, with or without a % sign and spaces', () => {
    expect(parsePct('70', 0, 100)).toBe(70);
    expect(parsePct(' 70 % ', 0, 100)).toBe(70);
    expect(parsePct('70%', 0, 100)).toBe(70);
    expect(parsePct('12,5', 0, 100, 0.5)).toBe(12.5);
  });
  it('clamps to the slider range', () => {
    expect(parsePct('250', 0, 100)).toBe(100);
    expect(parsePct('-5', 0, 100)).toBe(0);
    expect(parsePct('2', 15, 130)).toBe(15);
    expect(parsePct('99', 0, 95)).toBe(95);
  });
  it('snaps to the step from min', () => {
    expect(parsePct('53', 0, 100, 5)).toBe(55);
    expect(parsePct('52', 0, 100, 5)).toBe(50);
    expect(parsePct('27', 10, 200, 5)).toBe(25);
    expect(parsePct('99', 0, 95, 5)).toBe(95);
    expect(parsePct('49.6', 0, 100)).toBe(50);
  });
  it('rejects text that is not a number (the caller then cancels)', () => {
    for (const t of ['', ' ', 'abc', '5x', '--3', '1.2.3', '%']) expect(parsePct(t, 0, 100)).toBeNull();
  });
});
describe('pctOf', () => {
  it('takes only a pure N% readout', () => {
    expect(pctOf('50%')).toBe(50);
    expect(pctOf(' 12 % ')).toBe(12);
    for (const t of ['Clear', '12 in high', '50% of adult', '50', '']) expect(pctOf(t)).toBeNull();
  });
});
