// B-22 (R313): the pH-aware ammonia / blackwater notes and the nitrate evidence reach the Habitat drawer's view (the live shell),
// not only the older fullness tile. HN1 live check 2026-12-06 found them missing from the drawer.
import { describe, expect, it } from 'vitest';
import { emptyScene } from '../src/scene/defaults';
import { tankFromModel } from '../src/data/tanks';
import { tankFromDims } from '../src/demand/suggest';
import { habitatView } from '../src/shell/logic/checks';

const view = (fish: [string, number][], dims = { L: 48, D: 18, H: 20 }) => {
  const S = emptyScene().tanks[0]; S.tank = tankFromModel(tankFromDims(dims)); S.fish = [];
  let id = 1; for (const [species, n] of fish) for (let i = 0; i < n; i++) S.fish.push({ id: ++id, species, x: 300, y: 300, depth: 200, yaw: 0, pitch: 0, roll: 0, bend: 0 } as never);
  return habitatView(S, 'in');
};
describe('Habitat drawer water notes', () => {
  it('an all-mbuna tank shows the high-pH ammonia note', () => {
    expect(view([['yellowlab', 3], ['demasoni', 3]]).waterNotes.join(' ')).toMatch(/10 times/);
  });
  it('neon + cory shows none, and an empty tank shows none', () => {
    expect(view([['neon', 8], ['bronzecory', 4]], { L: 36, D: 12, H: 16 }).waterNotes).toEqual([]);
    expect(view([]).waterNotes).toEqual([]);
  });
});
