// QA39 (Nathan 2026-12-13, R371): yellow = "you need something to complete this properly"; red = "you personally made decisions that are incompatible".
// A missing heater / filter / lid / care need is a Caution on the Plan sheet, in the report and in the picker; predation, a user-set target outside the range, and
// the other incompatible choices stay Problem. Generators stay strict (avoid:true) and are not touched here.
import { afterEach, describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { inferTech } from '../src/scene/tech';
import { defaultProfile } from '../src/demand/types';
import { planOf } from '../src/scene/plan';
import { planHtml } from '../src/ui/planSheet';
import { planNeeds } from '../src/ui/planSheet';
import { reportOf } from '../src/ui/report';
import { checkLevel, holdCheck, measuredCheck, operatingCheck, sharedRange, type TempEvidence } from '../src/scene/temprange';
import { whysAnimal } from '../src/scene/animalfit';
import { getSpecies } from '../src/data/species';
import type { TankSetup, Scene } from '../src/scene/types';

const NOW = Date.parse('2026-12-13');
const g = globalThis as unknown as { window?: { __needWarn?: boolean } };
afterEach(() => { delete g.window; });

const sceneOf = (): Scene => parseScene(JSON.parse(SCENES[Object.keys(SCENES).find(k => { const t = parseScene(JSON.parse(SCENES[k])).scene; return t.tanks[t.active].water.on && !t.tanks[t.active].water.salt; })!])).scene;
/** a freshwater scene with these animals, no heater, a filter, a glass lid, and a cold entered room (so the water follows the room) */
function cold(mix: [string, number][], tech: Partial<NonNullable<TankSetup['tech']>> = {}): Scene {
  const sc = sceneOf(), S = sc.tanks[sc.active], f0 = S.fish[0];
  S.tech = { rows: { ...inferTech(S).rows, heater: 'none', filter: 'hob' }, roomC: 16, ...tech } as TankSetup['tech'];
  S.items = []; S.lid = 'glass';
  S.fish = mix.flatMap(([id, n]) => Array.from({ length: n }, (_, i) => ({ ...f0, id: 100 + i + mix.findIndex(m => m[0] === id) * 20, species: id })));
  return sc;
}
const plan = (sc: Scene) => planOf(sc.tanks[sc.active], undefined, NOW, 'in');
const ev = (o: Partial<TempEvidence>): TempEvidence => ({ heater: false, chiller: false, room: 16, roomSet: true, ...o });

describe('a missing heater is a Caution (Plan sheet, report, picker)', () => {
  const r = sharedRange([getSpecies('neon')!, getSpecies('cardinal')!].filter(Boolean) as never[]);
  it('the modelled-from-the-room water outside the range with no heater is warn, tagged lack: heater', () => {
    const k = operatingCheck(r, ev({}));
    expect(k.state).toBe('outside'); expect(k.lack).toBe('heater'); expect(checkLevel(k)).toBe('warn');
  });
  it('holding a target above the room with no heater is warn; a measured cold reading with no heater is warn', () => {
    const h = holdCheck(ev({ target: 25 }))!; expect(h.state).toBe('outside'); expect(checkLevel(h)).toBe('warn');
    const m = measuredCheck(r, ev({ measured: 12 }))!; expect(m.state).toBe('outside'); expect(checkLevel(m)).toBe('warn');
  });
  it('the user own choices stay red: a target outside the range, a measured reading too warm, a heater that is present', () => {
    expect(checkLevel(operatingCheck(r, ev({ target: 10, heater: true })))).toBe('bad');
    expect(checkLevel(operatingCheck(r, ev({ target: 10 })))).toBe('bad');   // the user typed a target outside the range
    expect(checkLevel(measuredCheck(r, ev({ measured: 35 }))!)).toBe('bad');
    expect(checkLevel(measuredCheck(r, ev({ measured: 12, heater: true }))!)).toBe('bad');
  });
  it('neon tetras in a tank with no heater in a 61 F room: no red line on the Plan sheet, and it fits', () => {
    const p = plan(cold([['neon', 6]]));
    expect(p.verdict.filter(v => v.level === 'bad').map(v => v.text)).toEqual([]);
    expect(p.verdict.some(v => v.level === 'warn' && /water temperature/i.test(v.text) && /heater/i.test(v.text))).toBe(true);
    expect(p.fits).toBe(true);
    expect(planHtml(p)).not.toMatch(/class="bad"/);
  });
  it('the temperature level does not depend on ?needwarn: a missing heater is yellow either way', () => {
    g.window = { __needWarn: false };
    expect(plan(cold([['neon', 6]])).verdict.some(v => v.level === 'bad' && /water temperature/i.test(v.text))).toBe(false);
  });
  it('the picker: setupTemp for a heaterless cold room is a concern (not a block); a typed target outside still blocks', () => {
    const w = (t: Partial<TempEvidence>) => whysAnimal(getSpecies('neon')!, 80, 3, [], { water: ev(t) }).find(x => x.temp);
    expect(w({})?.concern).toBe(true);
    expect(w({ target: 10 })?.concern).toBeUndefined();
  });
});

describe('a care need the tool cannot check is a Caution in the report', () => {
  it('no care need is a Problem: S3 needs read Caution', () => {
    const sc = cold([['pleco', 1]]), needs = planNeeds(sc.tanks[sc.active]);
    expect(needs.some(n => n.severity === 'S3')).toBe(true);
    const rp = reportOf(sc, 0, defaultProfile(), NOW);
    for (const n of needs) expect(rp.warnings.find(w => w.text === n.text)?.level).toBe('caution');
  });
  it('the Plan sheet lists a missing item and an S3 need in yellow', () => {
    const sc = cold([['pleco', 1]]), S = sc.tanks[sc.active], p = plan(sc);
    const html = planHtml(p, planNeeds(S));
    expect(html).not.toMatch(/<li class="bad"><b>\?/);
  });
});

describe('the red class stays red', () => {
  it('a predator with its prey is a Problem on the Plan sheet and in the report, and the plan does not fit', () => {
    const sc = cold([['oscar', 1], ['neon', 6]]), p = plan(sc);
    expect(p.verdict.some(v => v.level === 'bad' && /eat/i.test(v.text + (v.more ?? []).join(' ')))).toBe(true);
    expect(p.fits).toBe(false);
    const rp = reportOf(sc, 0, defaultProfile(), NOW);
    expect(rp.warnings.some(w => w.level === 'problem' && /eat/i.test(w.text))).toBe(true);
  });
  it('no shared temperature range is red', () => {
    const sc = cold([['discus', 2], ['goldfish', 2]]), p = plan(sc);
    expect(p.verdict.some(v => v.level === 'bad' && /shared temperature/i.test(v.text))).toBe(true);
  });
});
