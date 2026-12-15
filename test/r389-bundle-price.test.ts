// R389 (Nathan 2026-12-15): a tank opened from a bundle card was priced as its separate parts ($360 for a $135 kit). Every bundle the deals screen offers must open at its advertised price.
import { describe, expect, it } from 'vitest';
import { DEALS, dealShip } from '../src/data/deals';
import { defaultProfile } from '../src/demand';
import { setupOf } from '../src/demand/engine';
import { sceneFromDeal } from '../src/demand/dealscene';
import { parseScene } from '../src/scene/validate';
import { Store } from '../src/scene/store';
import { bundleCostNote, bundleSplit, costView, demandFor } from '../src/shell/logic/checks';
import { holdDeal } from '../src/shell/logic/deals';

const P = defaultProfile(), offered = DEALS.flatMap(d => { const scene = sceneFromDeal(d); return scene ? [{ d, scene }] : []; });
const open = (x: typeof offered[number]) => { const s = new Store(parseScene(JSON.parse(JSON.stringify(x.scene))).scene); holdDeal(s, x.d); return s; };
const priced = (s: Store) => demandFor(s.tank, s.scene.active, P);

describe('a bundle opens at its advertised price (R389)', () => {
  it('every offered bundle: its own line is the card price plus shipping, and no part it includes is charged again', () => {
    expect(offered.length).toBeGreaterThan(20);
    for (const x of offered) {
      const D = priced(open(x)), kit = D.items.find(i => i.key === 'kit');
      expect(kit, x.d.id).toBeTruthy();
      expect(setupOf(kit!), x.d.id).toBeCloseTo(x.d.price.usd + dealShip(x.d).usd, 1);
      for (const part of x.d.includes) expect(setupOf(D.items.find(i => i.key === part) ?? { key: part } as never), `${x.d.id} ${part}`).toBe(0);
    }
  });
  it('the 40 gal Petco kit reads $135 in the header, with the supplies it does not include named apart', () => {
    const s = open(offered.find(x => x.d.id === 'petco-imagitarium-led-40')!), D = priced(s), v = costView(D, 8, { S: s.tank, P }), b = bundleSplit(D)!;
    expect(v.bundle!.price).toBe('$135'); expect(v.bundle!.more).toBeTruthy(); expect(b.what).toContain('Water test kit'); expect(b.what).not.toContain('Tank');
    expect(v.setup).toBe('$' + (135 + +b.more!.slice(1))); expect(bundleCostNote(D)).toMatch(/^The bundle is \$135; the total also counts \$\d+ for what it does not include: water test kit/);
  });
  it('the price survives a save and reload, and a resized tank is no longer priced as the bundle', () => {
    const s = open(offered[0]), before = priced(s).totals.setupUsd, t = parseScene(JSON.parse(JSON.stringify(s.scene))).scene.tanks[0];
    expect(demandFor(t, 0, P).totals.setupUsd).toBeCloseTo(before, 2);
    t.tank.L += 200; expect(bundleSplit(demandFor(t, 0, P))).toBeUndefined();
  });
  it('a tank not started from a bundle shows no bundle', () => { const s = new Store(parseScene(JSON.parse(JSON.stringify(offered[0].scene))).scene); expect(bundleSplit(priced(s))).toBeUndefined(); });
});
