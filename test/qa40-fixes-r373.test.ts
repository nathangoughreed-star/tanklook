// QA40 (R373) follow-up, Nathan 12-16: "what happened to the fix this buttons? also why are we getting this stand warning on the blackwater example tank?"
// Substrate-depth yellows get the Deepen fix; a stand rated below the tank gets a stand that holds it; the house examples never carry a stand-rating yellow.
import { afterEach, describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { defaultProfile } from '../src/demand/types';
import { checksModel } from '../src/shell/logic/checks';
import { evaluateTank } from '../src/scene/issues/evaluate';
import { systemEvaluation } from '../src/scene/issues/merge';
import { systemView } from '../src/shell/logic/systemEval';
import { STAND_PRODUCTS, standCheck, standMatch, standProduct } from '../src/data/stands';
import { getTankModel, nominalGalOf, tankFromModel } from '../src/data/tanks';
import { volume } from '../src/scene/physics';
import type { Scene } from '../src/scene/types';

const P = defaultProfile();
const g = globalThis as unknown as { window?: { __needWarn?: boolean } };
afterEach(() => { delete g.window; });
const load = (k: string): Scene => parseScene(JSON.parse(SCENES[k])).scene;
function view(sc: Scene) {
  const m = checksModel(sc.tanks[sc.active], sc.active, 'in', P), ev = systemEvaluation(evaluateTank(sc, sc.active, { units: 'in', P, now: 0 }), sc, sc.active);
  return { m, v: systemView(ev, m) };
}
const issues = (sc: Scene) => view(sc).v.areas.flatMap(a => a.issues);

describe('R373 follow-up: fix buttons on substrate and stand yellows', () => {
  it('blackwater example: the three substrate yellows each carry the Deepen fix, and applying it clears them', () => {
    const sc = load('blackwater'), sub = issues(sc).filter(i => /substrate to root/.test(i.message));
    expect(sub.length).toBeGreaterThan(0);
    for (const i of sub) expect(i.fix?.kind).toBe('deepen');
    const copy = structuredClone(sc); sub[0].fix!.apply(copy.tanks[copy.active]);
    expect(issues(copy).filter(i => /substrate to root/.test(i.message))).toEqual([]);
  });
  it('blackwater example: no stand-rating yellow (the default stand is one rated for the tank)', () => {
    expect(issues(load('blackwater')).some(i => /stand is rated/.test(i.message))).toBe(false);
  });
  it('sold-as size decides: a 40 breeder (44.9 gal true) on a "40 gal" stand is fine; a 90 on a stand rated 75 with the same footprint is warned', () => {
    const sc = load('blackwater'), S = sc.tanks[sc.active];
    expect(nominalGalOf(S.tank)).toBe(40);
    S.stand.product = 'seapora-roman-36';
    expect(standCheck(standProduct('seapora-roman-36'), 0, 44.9, 40)).toBeUndefined();
    expect(issues(sc).some(i => /stand is rated/.test(i.message))).toBe(false);
    const t90 = tankFromModel(getTankModel('g90')!), t75 = tankFromModel(getTankModel('g75')!);
    expect(nominalGalOf(t90)).toBe(90); expect(nominalGalOf(t75)).toBe(75);
    const p75 = STAND_PRODUCTS.find(p => p.ratedGal === 75 && standMatch(p, t90) === 'made');
    expect(p75, 'a 75-rated stand with the 90 gal footprint').toBeTruthy();
    expect(standCheck(p75, 0, volume(t90).gallons, 90)?.text).toMatch(/90 gal tank.*rated for up to 75/);
    expect(standCheck(p75, 0, volume(t75).gallons, 75)).toBeUndefined();
  });
  it('a larger stand rated below the tank gets a one-click stand that holds it, and applying it clears the warning', () => {
    const sc = load('blackwater'), S = sc.tanks[sc.active], p = standProduct('seapora-roman-36')!;
    S.tank.L = (p.fits[0][0] - 4) * 25.4; S.tank.D = p.fits[0][1] * 25.4; S.tank.H = 22 * 25.4;   // 32 x 18 x 22 in: a stand that is not made for it, only covers it
    S.stand.product = p.id;
    expect(standMatch(p, S.tank)).toBe('fits');
    const hit = issues(sc).find(i => /stand is rated/.test(i.message));
    expect(hit, 'stand yellow').toBeTruthy(); expect(hit!.severity).toBe('yellow');
    expect(hit!.fix?.kind, 'a stand fix is offered').toBe('stand');
    if (hit!.fix) { expect(hit!.fix.kind).toBe('stand'); const copy = structuredClone(sc); hit!.fix.apply(copy.tanks[copy.active]); expect(issues(copy).some(i => /stand is rated/.test(i.message))).toBe(false); }
    else expect(hit!.noFix).toMatch(/No listed stand/);
  });
  it('no house example shows a stand-rating yellow, and every yellow has a fix or says why not (R367)', () => {
    for (const nw of [false, true]) {
      g.window = { __needWarn: nw };
      for (const k of Object.keys(SCENES)) for (const i of issues(load(k))) {
        expect(/stand is rated/.test(i.message), `${k}: stand`).toBe(false);
        if (i.severity === 'yellow') expect(!!i.fix || !!i.noFix, `${k}: ${i.message}`).toBe(true);
      }
    }
  });
});
