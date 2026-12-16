// R392 (BU1, recovered): the end of the airline is a catalogue bubbler (data/gear/bubblers.json) with its own look, bubble pattern, a sourced price guess and the owner's price override.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { BUBBLER_PRODUCTS, bubblerProduct } from '../src/data/gearCatalog';
import { techOf, optionCost } from '../src/scene/tech';
import { setBubbler } from '../src/scene/techEdit';
import { bubbleMesh } from '../src/render/gear/bubbles';
import { bubblerView } from '../src/shell/logic/equipment';
import type { TankSetup } from '../src/scene/types';

const airTank = (): TankSetup => {
  const sc = parseScene(JSON.parse(SCENES['planted'])).scene, S = sc.tanks[sc.active];
  S.water.on = true; S.tech = { ...(S.tech ?? {}), rows: { ...(S.tech?.rows ?? {}), air: 'airstone' } } as TankSetup['tech'];
  return S;
};

describe('bubbler ends (R392)', () => {
  it('six catalogue ends, each a guess price flagged as an estimate and a pattern', () => {
    expect(BUBBLER_PRODUCTS.map(b => b.kind).sort()).toEqual(['ball', 'ceramic', 'curtain', 'cylinder', 'disc', 'wand']);
    for (const b of BUBBLER_PRODUCTS) { expect(b.est).toBe(true); expect(b.priceUsd).toBeGreaterThan(0); expect(b.pattern.per100).toBeGreaterThan(0); expect(bubblerProduct(b.id)).toBe(b); }
  });
  it('the Equipment card exists only with an airstone; picking an end and typing a price are kept on the tank', () => {
    const S = airTank(); expect(bubblerView(S)!.id).toBe('');
    const noAir = airTank(); noAir.tech = { ...noAir.tech!, rows: { ...noAir.tech!.rows, air: 'none' } } as TankSetup['tech']; expect(bubblerView(noAir)).toBeNull();
    const id = BUBBLER_PRODUCTS[2].id;
    S.tech = setBubbler(S, id); expect(techOf(S).pumps?.bubbler).toBe(id); expect(techOf(S).bubblerUsd).toBeUndefined();
    S.tech = setBubbler(S, id, 12.5); expect(techOf(S).bubblerUsd).toBe(12.5); expect(bubblerView(S)!.usd).toBe(12.5);
    S.tech = setBubbler(S, ''); expect(techOf(S).bubblerUsd).toBeUndefined();
  });
  it('the end and the owner\'s price survive save and load; a made-up end or a bad price is dropped', () => {
    const load = (S: TankSetup, edit: (t: any) => void = () => {}) => { const sc = parseScene(JSON.parse(SCENES['planted'])).scene, j = JSON.parse(JSON.stringify({ ...sc, tanks: sc.tanks.map((x, i) => i === sc.active ? S : x) })); edit(j.tanks[sc.active].tech); const b = parseScene(j).scene; return techOf(b.tanks[b.active]); };
    for (const g of BUBBLER_PRODUCTS) { const S = airTank(); S.tech = setBubbler(S, g.id, 12.5); const t = load(S); expect(t.pumps?.bubbler).toBe(g.id); expect(t.bubblerUsd).toBe(12.5); }
    const S = airTank(); S.tech = setBubbler(S, BUBBLER_PRODUCTS[0].id); expect(load(S).bubblerUsd).toBeUndefined();
    expect(load(S, t => { t.pumps.bubbler = 'nope'; t.bubblerUsd = 3; }).pumps?.bubbler).toBeUndefined();
    expect(load(S, t => { t.bubblerUsd = -4; }).bubblerUsd).toBeUndefined();
    expect(load(S, t => { t.rows = {}; }).pumps?.bubbler).toBe(BUBBLER_PRODUCTS[0].id);
  });
  it('a picked end adds its price on top of the pump (guess, then the owner\'s own price)', () => {
    const base = optionCost(airTank(), 'air', 'airstone', {}), S = airTank(), g = BUBBLER_PRODUCTS[0];
    S.tech = setBubbler(S, g.id); const guess = optionCost(S, 'air', 'airstone', {});
    expect(guess.setup!.mode).toBeGreaterThan(base.setup!.mode);
    S.tech = setBubbler(S, g.id, 40); expect(optionCost(S, 'air', 'airstone', {}).setup!.mode).toBeGreaterThan(guess.setup!.mode);
  });
  it('plain columns keep the original buffers (no extra attribute); a fine end gets its own rise and no pop rings', () => {
    const p = new THREE.Vector3(0, 0, 0), col = { p, top: 300, rate: 20, rmax: 3, spread: 20, k: 1 };
    const plain = bubbleMesh([col], 0.5)!, fine = bubbleMesh([{ ...col, riseK: 0.45, rings: false }], 0.5)!;
    expect(plain.geometry.getAttribute('aC')).toBeUndefined();
    expect(fine.geometry.getAttribute('aC')).toBeDefined();
    expect(fine.geometry.getAttribute('position').count).toBeLessThan(plain.geometry.getAttribute('position').count * 2);
  });
});
