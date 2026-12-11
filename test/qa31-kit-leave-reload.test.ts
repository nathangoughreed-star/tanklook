// QA31: leaving a kit for a filter / heater of a DIFFERENT kind than the kit's row must survive save + reload (design and gear model agree).
import { describe, expect, it } from 'vitest';
import { freshScene } from '../src/scene/freshScene';
import { Store } from '../src/scene/store';
import { applyProposal, deltaBetween } from '../src/scene/proposal';
import { chooseCommercial } from '../src/shell/logic/tank';
import { getTankModel } from '../src/data/tanks';
import { TABS } from '../src/scene/scope';
import { gearItemOf, gearOfTank } from '../src/scene/gearOwn';
import { pickItem, pickLock } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS, HEATER_PRODUCTS } from '../src/data/gearCatalog';
import { filterUnits, heaterUnits, techOf } from '../src/scene/tech';
import { parseScene } from '../src/scene/validate';
import { demandFor } from '../src/shell/logic/checks';
import { defaultProfile } from '../src/demand/types';
import type { TankSetup } from '../src/scene/types';

function kitTank() {
  const st = new Store(freshScene());
  const d = structuredClone(st.tank); chooseCommercial(d, { m: getTankModel('n_flex_9gal')! } as never);
  expect(applyProposal(st, { baseRev: st.rev, scope: [...TABS], delta: deltaBetween(st.tank, d), summary: 'kit' }).ok).toBe(true);
  expect(st.tank.integrated?.kit).toBeTruthy();
  return st;
}
const reload = (t: TankSetup): TankSetup => parseScene(JSON.stringify({ ...freshScene(), tanks: [JSON.parse(JSON.stringify(t))] })).scene.tanks[0];
const hob = FILTER_PRODUCTS.find(f => f.id === 'aquaclear-30')!;
const kinds = (t: TankSetup) => filterUnits(techOf(t)).map(u => u.kind);

describe('QA31: kit filter replaced by a different-kind product', () => {
  for (const path of ['pickItem', 'pickLock'] as const) it(`${path}: hang-on filter survives reload, model agrees, undo restores`, () => {
    const st = kitTank(), json = JSON.stringify(st.tank);
    expect(kinds(st.tank)).not.toContain(hob.kind);
    if (path === 'pickItem') expect(pickItem(st, 'filter', hob.id, () => true)).toBe(true); else expect(pickLock(st, 'filter', hob.id, true, () => true)).toBe(true);
    for (const t of [st.tank, reload(st.tank)]) {
      expect(gearItemOf(t, 'filter')).toBe(hob.id); expect(gearOfTank(t).filter?.use).toBe(hob.id);
      expect(kinds(t)).toEqual([hob.kind]); expect(t.integrated).toBeUndefined();
    }
    st.undo(); expect(JSON.stringify(st.tank)).toBe(json);
  });
  it('the set-up cost after reload equals the cost before (filter and heater, kit left)', () => {
    const P = defaultProfile();
    for (const [cat, id] of [['filter', hob.id], ['heater', HEATER_PRODUCTS[0].id]] as const) {
      const st = kitTank(); pickItem(st, cat, id, () => true);
      expect(demandFor(reload(st.tank), 0, P).totals.setupUsd).toBeCloseTo(demandFor(st.tank, 0, P).totals.setupUsd, 6);
    }
  });
  it('a heater leaving the kit survives reload', () => {
    for (const h of HEATER_PRODUCTS.slice(0, 6)) {
      const st = kitTank(); pickItem(st, 'heater', h.id, () => true);
      const r = reload(st.tank);
      expect(gearItemOf(r, 'heater'), h.id).toBe(gearItemOf(st.tank, 'heater')); expect(heaterUnits(techOf(r)).length).toBe(heaterUnits(techOf(st.tank)).length);
    }
  });
});
