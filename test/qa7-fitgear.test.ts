// QA7 (R343, DQA-02 O4 / O5): ?fitgear (default OFF). Flag off = today's behaviour exactly; on = "Fits this tank" ignores gear that is not chosen yet, and the animal door starts with lid, filter and heater.
import { afterEach, describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { getSpecies } from '../src/data/species';
import { OK_FIT } from '../src/scene/pickerKind';
import { strictReader } from '../src/ui/pickerStrict';
import { fitGearOn } from '../src/scene/fitgearFlag';
import { lifeSupportOf } from '../src/scene/lifeSupport';
import { openTopProblem } from '../src/data/lidNeed';
import { animalScene } from '../src/shell/logic/discover';
import { summaryOf } from '../src/ui/stockSummary';
import { tankFromModel, getTankModel } from '../src/data/tanks';
import { addPick } from '../src/shell/logic/discoverLite';

const g = globalThis as unknown as { window?: { __fitGear?: boolean } };
afterEach(() => { delete g.window; });
const worst = (S: Parameters<typeof summaryOf>[0]) => summaryOf(S, 'in').cats.flatMap(c => c.items).filter(i => i.level === 'problem').length;

describe('the flag', () => {
  it('reads ?fitgear, default off, 0/off/false off', () => {
    expect(fitGearOn('')).toBe(false); expect(fitGearOn('?x=1')).toBe(false); expect(fitGearOn('?fitgear')).toBe(true); expect(fitGearOn('?fitgear=1')).toBe(true); expect(fitGearOn('?fitgear=off')).toBe(false); expect(fitGearOn('?fitgear=0')).toBe(false);
  });
});

describe('O5: "Fits this tank" and gear that is not chosen yet', () => {
  const tank = () => { const S = structuredClone(defaultSetup()); S.tank = tankFromModel(getTankModel('g20l')!); S.water.on = true; S.water.level = 0.9; S.water.salt = false; S.lid = 'glass'; S.fish = []; S.items = []; S.stockFirst = true; return S; };
  it('flag off: a neon tetra is held back until a filter is chosen (today); flag on: it fits and the Habitat card still says the filter is not chosen', () => {
    const S = tank(), neon = getSpecies('neon')!;
    const off = strictReader(S, 'in', () => OK_FIT, false)(neon), on = strictReader(S, 'in', () => OK_FIT, true)(neon);
    expect(off.level).not.toBe('ok'); expect(off.text).toMatch(/filter not chosen/i);
    expect(on.level).toBe('ok');
    const withNeon = { ...S, fish: [{ id: 1, species: 'neon', x: 0, y: 0, depth: 0, yaw: 0, pitch: 0, roll: 0, bend: 0 }] } as never;
    expect(lifeSupportOf(withNeon).some(m => m.kind === 'filter')).toBe(true);
  });
  it('flag on still holds back a species for a real reason (a tank far too small)', () => {
    const S = tank(); S.tank = tankFromModel(getTankModel('g5')!) ; S.water.on = true;
    const r = strictReader(S, 'in', () => OK_FIT, true)(getSpecies('oscar')!);
    expect(r.level).not.toBe('ok'); expect(r.text).not.toMatch(/not chosen/i);
  });
});

describe('O4: the animal door', () => {
  const betta = () => addPick([], 'betta');
  it('flag off (default): unchanged, lid open and no filter chosen (Problem)', () => {
    const sc = animalScene(betta(), 'in')!, T = sc.tanks[0]; (g as any).window = { __needWarn: false };   // QA35: ?needwarn is the default; this test pins the old red reading
    expect(T.lid).toBe('open'); expect(openTopProblem(T)).toBeTruthy(); expect(lifeSupportOf(T).some(m => m.kind === 'filter')).toBe(true); expect(worst(T)).toBeGreaterThan(0);
    g.window = { __fitGear: false }; expect(JSON.stringify(animalScene(betta(), 'in'))).toBe(JSON.stringify(sc));
  });
  it('flag on: the lid is on and the filter and heater are chosen, so the first reading has no Problem and nothing "not chosen"', () => {
    g.window = { __fitGear: true };
    const T = animalScene(betta(), 'in')!.tanks[0];
    expect(T.lid).not.toBe('open'); expect(openTopProblem(T)).toBeUndefined(); expect(lifeSupportOf(T)).toEqual([]); expect(worst(T)).toBe(0);
  });
});
