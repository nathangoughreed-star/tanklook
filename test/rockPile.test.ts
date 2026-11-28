// R212: a rock pile's rocks rest on each other and its gaps become hiding places in the affordance map.
import { describe, expect, it } from 'vitest';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { buildAffordance } from '../src/behavior/affordance';
import { bareSetup } from '../src/scene/defaults';
import { nextItemId } from '../src/scene/items';
import { addPile, addRockToPile, pileRocks, reseatPile } from '../src/scene/rockPile';

const IN = 25.4;
const tank = () => { const S = bareSetup(); S.tank = { L: 36 * IN, H: 16 * IN, D: 18 * IN }; S.substrate = { ...S.substrate, show: true, type: 'aragonite', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN }; return S; };

describe('rock pile', () => {
  it('makes stacked stones that share a pile id, some resting on others', () => {
    const S = tank(), rocks = addPile(S, nextItemId(S), 5, { count: 7 });
    expect(rocks.length).toBe(7);
    expect(new Set(rocks.map(r => r.pile)).size).toBe(1);
    expect(rocks.filter(r => r.lift > 20).length).toBeGreaterThanOrEqual(1);
    expect(rocks.filter(r => r.lift <= 5).length).toBeGreaterThanOrEqual(3);
  });
  it('adding a rock keeps it in the pile; removing one and re-seating drops what was on it', () => {
    const S = tank(), rocks = addPile(S, nextItemId(S), 5, { count: 6 }), pile = rocks[0].pile!;
    const n = addRockToPile(S, pile, nextItemId(S), 9);
    expect(n?.pile).toBe(pile);
    expect(pileRocks(S, pile).length).toBe(7);
    const top = pileRocks(S, pile).sort((a, b) => b.lift - a.lift)[0], before = top.lift;
    S.items = S.items.filter(i => i.id !== rocks[0].id); reseatPile(S, pile);
    expect(pileRocks(S, pile).length).toBe(6);
    expect(S.items.find(i => i.id === top.id)!.lift).toBeLessThanOrEqual(before);
  });
  it('a pile gives hiding places: pockets and crevices tagged on its rocks', () => {
    const S = tank(), rocks = addPile(S, nextItemId(S), 5, { count: 8, size: 170 }), ids = new Set(rocks.map(r => r.id));
    const M = buildAffordance(S, S.tank);
    const mine = M.places.filter(p => p.item !== null && ids.has(p.item) && ['cave-in', 'cave-mouth', 'crevice', 'overhang'].includes(p.tag));
    expect(mine.length).toBeGreaterThanOrEqual(2);
    expect(M.places.some(p => p.pocket && p.tag === 'cave-in')).toBe(true);
  });
  it('removing every rock removes the places; the review tank still has its own', () => {
    const S = tank(); addPile(S, nextItemId(S), 5, { count: 8 }); S.items = [];
    expect(buildAffordance(S, S.tank).places.filter(p => p.pocket).length).toBe(0);
    expect(buildAffordance(bh1Scene().tanks[0], bh1Scene().tanks[0].tank).counts()['cave-in']).toBeGreaterThanOrEqual(1);
  });
});
