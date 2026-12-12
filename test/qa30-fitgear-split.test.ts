// QA30: ?fitgear split into ?fitpick (A, picker) and ?fitstart (B, door starter gear, freshwater only); ?fitgear stays the alias for both. All default OFF.
import { afterEach, describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { getSpecies, SPECIES } from '../src/data/species';
import { OK_FIT } from '../src/scene/pickerKind';
import { strictReader } from '../src/ui/pickerStrict';
import { fitGearOn, fitPickOn, fitStartOn } from '../src/scene/fitgearFlag';
import { lifeSupportOf } from '../src/scene/lifeSupport';
import { animalScene } from '../src/shell/logic/discover';
import { addPick } from '../src/shell/logic/discoverLite';
import { tankFromModel, getTankModel } from '../src/data/tanks';
import { defaultProfile } from '../src/demand/types';
import { demandFor, costView } from '../src/shell/logic/checks';
import { readShare, shareHash } from '../src/scene/share';
import { parseScene } from '../src/scene/validate';
import { summaryOf } from '../src/ui/stockSummary';
import type { Scene, TankSetup } from '../src/scene/types';

type Win = { __fitGear?: boolean; __fitPick?: boolean; __fitStart?: boolean };
const g = globalThis as unknown as { window?: Win };
const set = (w?: Win) => { if (w) g.window = w; else delete g.window; };
afterEach(() => { delete g.window; });
const P = defaultProfile();
const FLAGS = { off: { __fitPick: false }, pick: { __fitPick: true }, start: { __fitStart: true }, gear: { __fitGear: true } } as const;
const door = (ids: string[], f: keyof typeof FLAGS, units: 'in' | 'cm' = 'in') => {
  set(FLAGS[f] as Win);
  let pk: ReturnType<typeof addPick> = []; for (const id of ids) pk = addPick(pk, id);
  const sc = animalScene(pk, units)!; return sc;
};
const gearOf = (T: TankSetup) => ({ lid: T.lid, missing: lifeSupportOf(T).map(m => m.kind) });
const price = (T: TankSetup) => { const D = demandFor(T, 0, P), v = costView(D, 20, { S: T, P }); return { total: D.totals.setupUsd, labels: v.prices.map(p => p.label.toLowerCase()), notChosen: v.notChosen }; };

describe('flags', () => {
  it('URL: fitpick / fitstart / fitgear alias, default off', () => {
    expect([fitPickOn(''), fitStartOn(true, ''), fitGearOn('')]).toEqual([true, false, false]);   // QA34 (R360): A is ON by default; B and the alias stay off
    expect([fitPickOn('?fitpick'), fitStartOn(true, '?fitpick'), fitGearOn('?fitpick')]).toEqual([true, false, false]);
    expect([fitPickOn('?fitstart'), fitStartOn(true, '?fitstart'), fitStartOn(false, '?fitstart')]).toEqual([true, true, false]);   // A is on by default whatever else is named
    expect([fitPickOn('?fitgear'), fitStartOn(true, '?fitgear'), fitStartOn(false, '?fitgear')]).toEqual([true, true, true]);
    expect([fitPickOn('?fitpick=off'), fitStartOn(true, '?fitstart=0'), fitPickOn('?fitpick=0'), fitPickOn('?fitgear=0'), fitPickOn('?fitgear=0&fitpick=1')]).toEqual([false, false, false, false, true]);
  });
});

describe('A (?fitpick) alone: the picker changes, no gear is added', () => {
  const tank = () => { const S = structuredClone(defaultSetup()); S.tank = tankFromModel(getTankModel('g20l')!); S.water.on = true; S.water.level = 0.9; S.water.salt = false; S.lid = 'glass'; S.fish = []; S.items = []; S.stockFirst = true; return S; };
  it('picker: held back with ?fitpick=0, fits by default and under fitpick, fitgear alias and not under fitstart', () => {
    const neon = getSpecies('neon')!, S = tank();
    const read = (f: keyof typeof FLAGS) => { set(FLAGS[f] as Win); return strictReader(S, 'in', () => OK_FIT)(neon); };
    expect(read('off').level).not.toBe('ok'); expect(read('start').level).toBe('ok');   // QA34: A is the default, so ?fitstart alone no longer changes the picker
    expect(read('pick').level).toBe('ok'); expect(read('gear').level).toBe('ok');
  });
  it('the door adds no gear under fitpick alone (identical scene to off)', () => {
    expect(JSON.stringify(door(['betta'], 'pick'))).toBe(JSON.stringify(door(['betta'], 'off')));
  });
  it('explicit no-filter keeps its warning: a filter-off tank still reads Problem/Caution in the summary', () => {
    const S = tank(); S.fish = [{ id: 1, species: 'neon', x: 0, y: 0, depth: 0, yaw: 0, pitch: 0, roll: 0, bend: 0 }] as never;
    for (const f of ['off', 'pick'] as const) { set(FLAGS[f] as Win);
      const sum = summaryOf(S, 'in'); expect(sum.cats.flatMap(c => c.items).some(i => /filter/i.test(i.text))).toBe(true); }
    expect(lifeSupportOf(S).some(m => m.kind === 'filter')).toBe(true);   // still reported as not chosen
  });
  it('an undersized filter is still a reason to hold back under fitpick (only the not-chosen lines are ignored)', () => {
    const S = tank(); S.tank = tankFromModel(getTankModel('g5')!); S.water.on = true;
    set(FLAGS.pick as Win); const r = strictReader(S, 'in', () => OK_FIT)(getSpecies('oscar')!);
    expect(r.level).not.toBe('ok'); expect(r.text).not.toMatch(/not chosen/i);
  });
});

describe('B (?fitstart) alone: gear on freshwater new tanks, picker unchanged', () => {
  it('betta (freshwater, needs lid + filter + heater): lid on, nothing missing, and the price carries the gear', () => {
    const off = door(['betta'], 'off').tanks[0], on = door(['betta'], 'start').tanks[0];
    expect(gearOf(off).lid).toBe('open'); expect(gearOf(on).lid).not.toBe('open'); expect(gearOf(on).missing).toEqual([]);
    const a = price(off), b = price(on);
    expect(b.notChosen).toBeUndefined(); expect(b.total).toBeGreaterThan(a.total);
    expect(b.labels.some(l => /filter/.test(l))).toBe(true); expect(b.labels.some(l => /heater/.test(l))).toBe(true);
  });
  it('a case that needs less gear gets less: a coldwater fish gets a filter but no heater, and no heater line in the price', () => {
    const on = door(['whitecloud'], 'start').tanks[0];
    expect(lifeSupportOf(on)).toEqual([]);
    expect(on.tech?.heaters?.length ?? 0).toBe(0);
    expect(price(on).labels.some(l => /heater/.test(l))).toBe(false);
    expect(price(on).labels.some(l => /filter/.test(l))).toBe(true);
  });
  it('the picker is unchanged under fitstart (see A test) and fitstart equals fitgear on a freshwater door', () => {
    expect(JSON.stringify(door(['betta'], 'start'))).toBe(JSON.stringify(door(['betta'], 'gear')));
  });
  it('marine under fitstart alone: no starter gear (identical to off); the fitgear alias still adds it (today)', () => {
    const ids = ['ocellaris', 'ocellaris'];
    expect(JSON.stringify(door(ids, 'start'))).toBe(JSON.stringify(door(ids, 'off')));
    expect(JSON.stringify(door(ids, 'gear'))).not.toBe(JSON.stringify(door(ids, 'off')));
  });
  it('land and mixed under fitstart alone: no starter gear', () => {
    for (const ids of [['crestedgecko'], ['crestedgecko', 'betta']]) {
      if (!ids.every(i => getSpecies(i))) continue;
      const a = door(ids, 'off', 'in'), b = door(ids, 'start', 'in');
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    }
  });
});

describe('persistence: a saved project is not modified, and the starter gear survives a share round trip', () => {
  const strip = (sc: Scene) => JSON.stringify(parseScene(JSON.parse(JSON.stringify(sc))).scene);
  it('an existing saved scene (made flags off) loads identically with the flags on', () => {
    const saved = JSON.parse(JSON.stringify(door(['betta'], 'off'))) as Scene;
    const before = strip(saved);
    for (const f of ['pick', 'start', 'gear'] as const) { set(FLAGS[f] as Win); expect(strip(saved)).toBe(before); }
  });
  it('the fitstart scene round-trips through the share link with its gear and the same price', async () => {
    const sc = door(['betta'], 'start');
    set(FLAGS.off as Win);   // the receiver has no flag
    const back = (await readShare(await shareHash(sc))).scene;
    expect(JSON.stringify(parseScene(JSON.parse(JSON.stringify(back))).scene)).toBe(strip(sc));
    expect(gearOf(back.tanks[0]).missing).toEqual([]); expect(gearOf(back.tanks[0]).lid).toBe(gearOf(sc.tanks[0]).lid);
    expect(price(back.tanks[0]).total).toBeCloseTo(price(sc.tanks[0]).total, 2);   // the share link rounds float fields (1e-9)
  });
});
void SPECIES;
