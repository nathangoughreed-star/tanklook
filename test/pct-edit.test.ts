// R365 / QA36: the typed-percent rules shared by every percent slider (shell/pctEdit.tsx).
import { describe, expect, it } from 'vitest';
import { parseNum, parsePct, pctOf } from '../src/shell/pctEdit';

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

describe('parseNum (R366: inches and other units)', () => {
  it('drops a typed unit and clamps to the range and step', () => {
    expect(parseNum('12.5″', 1.6, 16, 0.1)).toBe(12.5);
    expect(parseNum('12 in', 1.6, 16, 0.1)).toBe(12);
    expect(parseNum('99 inches high', 1.6, 16, 0.1)).toBe(16);
    expect(parseNum('0', 1.6, 16, 0.1)).toBe(1.6);
    expect(parseNum('abc', 1.6, 16, 0.1)).toBeNull();
  });
  it('percent stays as it was', () => { expect(parsePct('53', 0, 100, 5)).toBe(55); });
});

import { waterLevelEdit } from '../src/shell/logic/animals';
describe('waterLevelEdit (R366)', () => {
  const S = { tank: { L: 914.4, D: 304.8, H: 406.4 }, water: { level: 0.5 } } as never;
  it('shows inches to a tenth and maps back to the 0.1-1 level', () => {
    const e = waterLevelEdit(S, 'in');
    expect(e.max).toBeGreaterThan(10); expect(e.min).toBeCloseTo(e.max / 10, 0);
    expect(e.toLevel(e.max)).toBe(1); expect(e.toLevel(0)).toBe(0.1);
    expect(e.toLevel(e.value)).toBeCloseTo(0.5, 1);
  });
});
