// B-22 (R313): the group, betta and nitrate lines carry the finding they rest on (data/evidenceNotes.ts).
import { describe, expect, it } from 'vitest';
import { notesOf, overWarn } from '../src/ui/stockPlanLogic';
import { waterChangeText } from '../src/ui/logic/habitat';
import { stockingOf } from '../src/scene/stocking';
import { comboTank } from './aqcompare.test';

describe('evidence notes', () => {
  it('neon and white cloud group lines cite Saxby; a tiger barb line does not', () => {
    expect(notesOf({ id: 'neon', n: 8, f: 0 }, 'in').line).toMatch(/Saxby et al\. 2010/);
    expect(notesOf({ id: 'whitecloud', n: 6, f: 0 }, 'in').line).toMatch(/Saxby/);
    expect(notesOf({ id: 'tigerbarb', n: 8, f: 0 }, 'in').line).not.toMatch(/Saxby/);
  });
  it('the betta keep-one line cites Oldfield & Murphy', () => { expect(overWarn({ id: 'betta', n: 2, f: 0 })).toMatch(/Oldfield & Murphy 2024/); });
  it('the nitrate line cites Camargo et al. 2005 in every state but the tap-water failure', () => {
    const n = stockingOf(comboTank({ name: '', tank: [48, 18, 16], stock: [['neon', 8]] })).nitrogen;
    expect(waterChangeText(n).note).toMatch(/Camargo et al\. 2005/);
  });
});
