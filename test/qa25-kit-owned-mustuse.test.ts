// QA25 (R351): "I have this" and "Must use" on a kit tank ask before leaving the kit, exactly like QA19's "Use" (pickItem).
import { describe, expect, it } from 'vitest';
import { freshScene } from '../src/scene/freshScene';
import { Store } from '../src/scene/store';
import { applyProposal, deltaBetween } from '../src/scene/proposal';
import { chooseCommercial } from '../src/shell/logic/tank';
import { getTankModel } from '../src/data/tanks';
import { TABS } from '../src/scene/scope';
import { gearItemOf, gearOfTank } from '../src/scene/gearOwn';
import { pickLock, pickOwned, setOwned, useItem } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { parseScene } from '../src/scene/validate';
import type { TankSetup } from '../src/scene/types';

const fI = FILTER_PRODUCTS.find(f => f.kind === 'internal')!.id;   // a filter of the kit's own row kind, so the design keeps it across a reload
const fA = FILTER_PRODUCTS[0].id, fB = FILTER_PRODUCTS[1].id, L2 = LIGHT_PRODUCTS[1].id;
function kitTank(withModel = true) {
  const st = new Store(freshScene());
  if (withModel) st.edit(s => { useItem(s, 'filter', fA); });
  const d = structuredClone(st.tank); chooseCommercial(d, { m: getTankModel('n_flex_9gal')! } as never);
  expect(applyProposal(st, { baseRev: st.rev, scope: [...TABS], delta: deltaBetween(st.tank, d), summary: 'kit' }).ok).toBe(true);
  expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearItemOf(st.tank, 'filter')).toBe('generic');
  return st;
}
const reload = (t: TankSetup): TankSetup => parseScene(JSON.stringify({ ...freshScene(), tanks: [JSON.parse(JSON.stringify(t))] })).scene.tanks[0];
const agrees = (t: TankSetup) => { const u = gearOfTank(t).filter?.use; if (u !== undefined) expect(u).toBe(gearItemOf(t, 'filter')); };
const never = () => { throw new Error('asked'); };

describe('QA25: owning / Must-use a non-kit item on a kit-supplied slot', () => {
  it('owned non-kit filter: never asks, never installs; kit and in-use item stay, ownership recorded; survives reload and undo', () => {
    const st = kitTank(), json = JSON.stringify(st.tank);
    expect(pickOwned(st, 'filter', fB, true, never)).toBe(true);
    expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearItemOf(st.tank, 'filter')).toBe('generic');
    expect(gearOfTank(st.tank).filter?.owned).toContain(fB); expect(gearOfTank(st.tank).filter?.use).toBe('generic');
    agrees(reload(st.tank)); expect(gearOfTank(reload(st.tank)).filter?.owned).toContain(fB);
    st.undo(); expect(JSON.stringify(st.tank)).toBe(json); agrees(reload(st.tank));
  });
  it('Must-use non-kit filter, Yes: kit released, filter in use and locked, one undo restores', () => {
    const st = kitTank(), json = JSON.stringify(st.tank);
    expect(pickLock(st, 'filter', fI, true, () => true)).toBe(true);
    expect(st.tank.integrated).toBeUndefined(); expect(gearItemOf(st.tank, 'filter')).toBe(fI);
    const g = gearOfTank(st.tank).filter; expect(g?.use).toBe(fI); expect(g?.locked).toContain(fI);
    agrees(reload(st.tank)); expect(gearOfTank(reload(st.tank)).filter?.locked).toContain(fI); expect(reload(st.tank).integrated).toBeUndefined();
    st.undo(); expect(JSON.stringify(st.tank)).toBe(json); expect(st.tank.integrated?.kit).toBeTruthy(); agrees(reload(st.tank));
  });
  it('Must-use non-kit filter, Cancel: nothing changes', () => {
    const st = kitTank(), json = JSON.stringify(st.tank);
    expect(pickLock(st, 'filter', fB, true, () => false)).toBe(false); expect(JSON.stringify(st.tank)).toBe(json);
  });
  it("owning / Must-use the kit's own filter is silent", () => {
    const st = kitTank();
    expect(pickOwned(st, 'filter', 'generic', true)).toBe(true); expect(pickLock(st, 'filter', 'generic', true, never)).toBe(true);
    expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearOfTank(st.tank).filter?.locked).toContain('generic');
  });
  it('a slot the kit does not supply is silent (a custom tank, and a part the kit leaves alone)', () => {
    const c = new Store(freshScene());
    expect(pickOwned(c, 'filter', fB, true)).toBe(true); expect(pickLock(c, 'filter', fB, true, never)).toBe(true); expect(gearOfTank(c.tank).filter?.owned).toContain(fB);
    const st = kitTank(); expect(pickOwned(st, 'air', 'generic', true)).toBe(true); expect(st.tank.integrated?.kit).toBeTruthy();
  });
  it('turning "I have this" or "Must use" off asks nothing', () => {
    const st = kitTank(); expect(pickOwned(st, 'filter', fB, false)).toBe(true); expect(pickLock(st, 'filter', fB, false, never)).toBe(true); expect(st.tank.integrated?.kit).toBeTruthy();
  });
  it('Must-use on a light the kit supplies asks too', () => {
    const st = kitTank(); let asked = 0;
    expect(pickLock(st, 'light', L2, true, m => { asked++; return /light/.test(m); })).toBe(true); expect(asked).toBe(1); expect(st.tank.integrated).toBeUndefined();
  });
  it('the plain setOwned floor: on a kit tank it never makes a non-kit item the one in use', () => {
    const st = kitTank(false); st.edit(s => setOwned(s, 'filter', fB, true));
    expect(gearOfTank(st.tank).filter?.use ?? 'generic').toBe(gearItemOf(st.tank, 'filter')); expect(st.tank.integrated?.kit).toBeTruthy();
  });
});
