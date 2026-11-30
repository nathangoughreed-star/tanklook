// Lane EV2 (R223): the shopping list never implies a tank can keep its animals alive when it cannot: missing basics are named ("incomplete"), not silently absent.
import { describe, expect, it } from 'vitest';
import { emptyScene } from '../src/scene/defaults';
import { IN } from '../src/scene/physics';
import { commitTech } from '../src/scene/techEdit';
import { withChoice } from '../src/scene/tech';
import { basicsOf } from '../src/scene/basics';
import { paperOf, paperText, shoppingTotal } from '../src/shell/logic/print';
import { costView } from '../src/shell/logic/checks';
import { demandOf } from '../src/demand/engine';
import { defaultProfile } from '../src/demand/types';
import type { Scene } from '../src/scene/types';

const NOW = Date.parse('2026-11-30'), P = defaultProfile();
const mk = (salt: boolean, fish: [string, number][]): Scene => {
  const sc = emptyScene(), S = sc.tanks[0]; S.tank = { L: 30 * IN, H: 12 * IN, D: 12 * IN }; delete S.customTank;
  if (salt) S.water.salt = true;
  let id = 1; for (const [sp, n] of fish) for (let i = 0; i < n; i++) S.fish.push({ id: id++, species: sp, x: 100, y: 100, depth: 0.5, yaw: 0, pitch: 0, roll: 0, bend: 0 });
  commitTech(S, s => withChoice(s, 'filter', 'hob'));
  return sc;
};
const TICKS = new Set(['tank', 'equipment', 'substrate', 'plants', 'animals', 'prices']);
const paper = (sc: Scene) => paperOf('shopping', TICKS, { scene: sc, active: 0, profile: P, now: NOW });
const names = (sc: Scene) => paper(sc).groups.flatMap(g => g.lines.filter(l => !l.sub).map(l => l.name));

describe('EV2 honest shopping list', () => {
  it('freshwater beginner 20 gal (8 neon, 6 panda cory, HOB): labelled incomplete, light and substrate named, total unchanged by the guesses', () => {
    const sc = mk(false, [['neon', 8], ['pandacory', 6]]), p = paper(sc);
    const b = basicsOf(sc.tanks[0], P, NOW).map(x => x.id);
    expect(b).toEqual(expect.arrayContaining(['light', 'substrate'])); expect(b).not.toContain('heater'); // neon and cory live at a 70 F room
    expect(p.incomplete).toMatch(/^Incomplete: \d basics? not chosen/); expect(p.basics.every(x => x.usd > 0)).toBe(true);
    expect(shoppingTotal(p)).toBe(p.groups.reduce((t, g) => t + (g.total ?? 0), 0)); // the not-chosen lines are not in the total
    expect(paperText(p)).toMatch(/INCOMPLETE/); expect(paperText(p)).toMatch(/NOT CHOSEN YET/);
  });
  it('a freshwater tank with a light, substrate and every needed basic is complete', () => {
    const sc = mk(false, [['neon', 8]]), S = sc.tanks[0];
    S.substrate.show = true; S.light = { ...S.light, type: 'tube', watts: 12 };
    expect(basicsOf(S, P, NOW).map(x => x.id)).not.toContain('substrate');
  });
  it('a lid is named only when an animal needs one', () => {
    expect(basicsOf(mk(false, [['neon', 8]]).tanks[0], P, NOW).map(x => x.id)).not.toContain('lid');
  });
  it('marine 2-clownfish nano: incomplete, names salt-side basics, and the refractometer is counted once with a marine test kit', () => {
    const sc = mk(true, [['ocellaris', 2]]), p = paper(sc), n = names(sc);
    expect(p.incomplete).toBeTruthy();
    const b = basicsOf(sc.tanks[0], P, NOW).map(x => x.id); expect(b).toEqual(expect.arrayContaining(['light', 'rock', 'rodi', 'flow']));
    expect(n.filter(x => /refractometer/i.test(x)).length).toBe(1);
    expect(n.some(x => /^Marine test kit/.test(x))).toBe(true); expect(n.some(x => /^Water test kit/.test(x))).toBe(false);
  });
  it('the cost drawer and the print list read the same basics', () => {
    const sc = mk(true, [['ocellaris', 2]]), S = sc.tanks[0], v = costView(demandOf(S, P, { now: NOW }), 8, { S, P });
    expect(v.basics).toEqual(paper(sc).basics); expect(v.incomplete).toBe(paper(sc).incomplete);
  });
});
