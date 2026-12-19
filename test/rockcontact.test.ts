// R273 (VH): a raised rock that lands on others settles until the points touching it surround its middle (render/items.ts
// nestForContact, inside seatHardscape), nesting at most 1 in; a bridge that would need more stays on its ends.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { itemMesh, nestForContact, seatHardscape } from '../src/render/items';
import { defaultScene } from '../src/scene/defaults';
import { itemDims, makeItem } from '../src/scene/items';
import type { Item, TankSetup } from '../src/scene/types';

function tank(items: (S: TankSetup) => Item[]): TankSetup {
  const s = defaultScene(), S = s.tanks[0];
  S.items = items(S);
  return S;
}
/** Extra nest the rule still wants for `it` where it is now (0 = held, or not reachable within the cap). */
function wants(S: TankSetup, it: Item): number {
  const ms = new Map(S.items.map(q => [q.id, itemMesh(S, S.tank, q)!]));
  for (const m of ms.values()) m.updateMatrixWorld(true);
  const both = (o: THREE.Mesh) => { const m = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.matrixWorld.copy(o.matrixWorld); return m; };
  const self = both(ms.get(it.id)!), others = [...ms].filter(([id]) => id !== it.id).map(([, m]) => both(m));
  return nestForContact(S, new THREE.Box3().setFromObject(ms.get(it.id)!), self, others, 0);
}
/** A river stone with a smaller one dropped on it, `off` of the lower stone's size off centre. */
const stack = (off: number, seed: number) => tank(S => {
  const low = makeItem(S.tank, 'river', 1, seed, 400, 200, { size: 220 }, S);
  return [low, makeItem(S.tank, 'river', 2, seed + 1, 400 + off * 220, 200, { size: 130, lift: Math.round(itemDims(low)[1] * 2) }, S)];
});
const CASES = [[0.3, 3], [0.35, 5], [0.4, 7], [0.3, 11], [0.25, 13], [0.45, 17], [0.2, 19], [0.4, 23]] as const;

describe('R273: a rock resting on rocks is held under its middle', () => {
  it('a stacked rock nests at most 1 in below plain HS-DROP, stays on the rock, and the seat is stable', () => {
    let nested = 0;
    for (const [off, seed] of CASES) {
      const A = stack(off, seed), B = stack(off, seed);
      seatHardscape(A, undefined, false); seatHardscape(B);
      const plain = A.items[1].lift, rule = B.items[1].lift;
      expect(rule).toBeGreaterThan(20);                   // still up on the lower stone
      expect(plain - rule).toBeGreaterThanOrEqual(0);
      expect(plain - rule).toBeLessThanOrEqual(26);        // MAX_NEST: 1 in (+ rounding)
      if (plain - rule > 0) nested++;
      const again = B.items.map(i => i.lift); seatHardscape(B); expect(B.items.map(i => i.lift)).toEqual(again); // idempotent
      expect(wants(B, B.items[1])).toBe(0);
    }
    console.log('R273 nested', nested, 'of', CASES.length);
    expect(nested).toBeGreaterThan(0);                     // the rule does something on off-centre stacks
  });

  it('a slab bridging two stones with a gap under its middle stays on its ends', () => {
    const mk = () => tank(S => [
      makeItem(S.tank, 'river', 1, 3, 250, 200, { size: 140 }, S),
      makeItem(S.tank, 'river', 2, 4, 550, 200, { size: 140 }, S),
      makeItem(S.tank, 'slate', 3, 5, 400, 200, { size: 420, lift: 300 }, S),
    ]);
    const A = mk(), B = mk(); seatHardscape(A, undefined, false); seatHardscape(B);
    expect(A.items[2].lift).toBeGreaterThan(20);
    expect(A.items[2].lift - B.items[2].lift).toBeLessThanOrEqual(26);
  });
});
