import { describe, expect, it } from 'vitest';
import { PLANT3D } from '../src/art/plants';
import { withPL1 } from '../src/art/plantPL1';

describe('PL1 plant fixes', () => {
  it('switch off returns the species row itself', () => {
    for (const t of ['lotus', 'lettuce', 'sword'] as const) expect(withPL1(t, PLANT3D[t]!, '')).toBe(PLANT3D[t]);
  });
  it('switch on changes only the named types', () => {
    expect(withPL1('lotus', PLANT3D.lotus!, 'lettuce')).toBe(PLANT3D.lotus);
    const a = withPL1('lettuce', PLANT3D.lettuce!, 'all');
    expect(a).not.toBe(PLANT3D.lettuce);
    expect(a.leaf.cols).toBe(PLANT3D.lettuce!.leaf.cols);
    expect(withPL1('sword', PLANT3D.sword!, 'all')).toBe(PLANT3D.sword);
  });
});
