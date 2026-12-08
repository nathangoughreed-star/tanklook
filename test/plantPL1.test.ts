import { describe, expect, it } from 'vitest';
import { PLANT3D } from '../src/art/plants';
import { PL1_GATE_FULL, PL1_GATE_ZERO, pl1Gate, withPL1 } from '../src/art/plantPL1';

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
  it('the species rows carry no PL2 fields (disc, ridge) unless the switch is on', () => {
    expect(PLANT3D.lotus!.leaf.disc).toBeUndefined();
    expect(PLANT3D.lotus!.pads!.leaf.disc).toBeUndefined();
    expect(PLANT3D.lettuce!.leaf.ridge).toBeUndefined();
    const lo = withPL1('lotus', PLANT3D.lotus!, 'lotus');
    expect(lo.leaf.disc).toBeDefined();
    expect(lo.pads!.leaf.disc).toBeDefined();
    expect(lo.leaf.cols).toBe(PLANT3D.lotus!.leaf.cols); // colours untouched
    expect(lo.pads!.leaf.cols).toBe(PLANT3D.lotus!.pads!.leaf.cols);
    expect(withPL1('lettuce', PLANT3D.lettuce!, 'lettuce').leaf.ridge).toBeDefined();
  });
  it('detail 0 builds the species counts (stems, crowns, mesh) with the fix look; detail 1 the full fix', () => {
    const P = PLANT3D.hornwort!, d0 = withPL1('hornwort', P, 'all', 0), d1 = withPL1('hornwort', P, 'all', 1);
    expect(d0.n).toEqual(P.n);
    expect(d0.leaf.len).not.toEqual(P.leaf.len); // the look is in at every detail
    expect(d1.n[0]).toBeGreaterThan(P.n[0]);
    // a finer mesh scales with detail; a coarser one (hornwort needles) is a saving, applied in full
    const L = PLANT3D.lettuce!;
    expect(withPL1('lettuce', L, 'all', 0).leaf.seg).toEqual(L.leaf.seg);
    expect(withPL1('lettuce', L, 'all', 1).leaf.seg[0]).toBeGreaterThan(L.leaf.seg[0]);
    const mid = withPL1('lettuce', L, 'all', 0.5).leaf.seg;
    expect(mid[0]).toBeGreaterThan(L.leaf.seg[0]);
    expect(mid[0]).toBeLessThan(withPL1('lettuce', L, 'all', 1).leaf.seg[0]);
    expect(d0.leaf.seg[0] * d0.leaf.seg[1]).toBeLessThan(P.leaf.seg[0] * P.leaf.seg[1]);
    // the switch off ignores detail
    expect(withPL1('hornwort', P, '', 0.3)).toBe(P);
  });

  it('the plant-count gate: full up to a small scene, ramps to nothing, steps of 0.05, off = the knob', () => {
    expect(pl1Gate(1, 0.4)).toBe(0.4);
    expect(pl1Gate(PL1_GATE_FULL, 0.4)).toBe(0.4);
    expect(pl1Gate(PL1_GATE_ZERO, 0.4)).toBe(0);
    expect(pl1Gate(99, 1)).toBe(0);
    let last = 1;
    for (let n = 0; n <= 40; n++) { const d = pl1Gate(n, 1); expect(d).toBeLessThanOrEqual(last); expect(Math.abs(d * 20 - Math.round(d * 20))).toBeLessThan(1e-9); last = d; }
    expect(pl1Gate(20, 1)).toBeGreaterThan(0.3);
    expect(pl1Gate(20, 1)).toBeLessThan(0.7);
    expect(pl1Gate(25, 0.4, false)).toBe(0.4);
  });
});
