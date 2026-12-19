// QA34 (Nathan 2026-12-12, R360): a missing filter / heater / plants / lid is never a reason to hold an animal back and never a red Problem; adding an animal that needs
// something the tank lacks gives a warning that stays (the Notes drawer) until the need is met or the animal is removed.
//  Part 2 (picker, LIVE by default; ?fitpick=0 turns it off): tested here and in qa30.   Part 3 (?needwarn, default OFF): tested here, with a flag-off parity check.
import { afterEach, describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { inferTech } from '../src/scene/tech';
import { getSpecies } from '../src/data/species';
import { OK_FIT } from '../src/scene/pickerKind';
import { strictReader } from '../src/ui/pickerStrict';
import { fitPickOn } from '../src/scene/fitgearFlag';
import { missingNeedsOf, needWarnOn } from '../src/scene/needwarn';
import { lifeSupportOf } from '../src/scene/lifeSupport';
import { summaryOf } from '../src/ui/stockSummary';
import { verdictOf } from '../src/scene/verdict';
import { emptyBrief } from '../src/scene/brief';
import { habitatView, notesView } from '../src/shell/logic/checks';
import { lifeFixPlans } from '../src/shell/logic/lifeFix';
import { addLid } from '../src/shell/logic/lidTemp';
import { addSpecies } from '../src/shell/logic/animals';
import { tankFromModel, getTankModel } from '../src/data/tanks';
import { defaultSetup } from '../src/scene/defaults';
import type { TankSetup } from '../src/scene/types';

type Win = { __fitPick?: boolean; __needWarn?: boolean };
const g = globalThis as unknown as { window?: Win };
const flags = (w?: Win) => { if (w) g.window = w; else delete g.window; };
afterEach(() => { delete g.window; });

const base = (): TankSetup => { const sc = parseScene(JSON.parse(SCENES[Object.keys(SCENES).find(k => { const t = parseScene(JSON.parse(SCENES[k])).scene; return t.tanks[t.active].water.on && !t.tanks[t.active].water.salt; })!])).scene; return sc.tanks[sc.active]; };
/** a freshwater tank with these animals and NO gear: lid open, heater and filter explicitly none (the "unset" tank is the picker's, below) */
const mk = (mix: [string, number][], extra: Partial<TankSetup> = {}): TankSetup => {
  const S = base(), f0 = S.fish[0];
  return { ...S, tech: { rows: { ...inferTech(S).rows, heater: 'none', filter: 'hob' } }, items: [], lid: 'open', ...extra, fish: mix.flatMap(([id, n]) => Array.from({ length: n }, (_, i) => ({ ...f0, id: i + 1, species: id }))) } as TankSetup;
};
const empty20 = (lid: 'open' | 'glass' = 'glass'): TankSetup => { const S = structuredClone(defaultSetup()); S.tank = tankFromModel(getTankModel('g20l')!); S.water.on = true; S.water.level = 0.9; S.water.salt = false; S.lid = lid; S.fish = []; S.items = []; S.stockFirst = true; return S; };
const read = (S: TankSetup, id: string) => strictReader(S, 'in', () => OK_FIT)(getSpecies(id)!);
const notes = (S: TankSetup) => { const b = S.brief ?? emptyBrief(); return notesView(verdictOf(S, b, { units: 'in' }), b, S, { units: 'in' }); };
const titles = (S: TankSetup) => notes(S).groups.map(x => x.title);

describe('part 2: the picker ignores what is only missing (live by default)', () => {
  it('flag default: on; ?fitpick=0 and window.__fitPick=false turn it off', () => {
    expect(fitPickOn('')).toBe(true); expect(fitPickOn('?fitpick=0')).toBe(false);
    flags({ __fitPick: false }); expect(fitPickOn('')).toBe(false);
  });
  it('a neon tetra in an empty 20 gal tank (no filter, no heater chosen) shows Add; with ?fitpick=0 it is held back as before', () => {
    const S = empty20(); expect(lifeSupportOf(S).length).toBe(0);   // empty tank: nothing stocked, nothing missing yet
    expect(read(S, 'neon').level).toBe('ok');
    flags({ __fitPick: false }); const off = read(S, 'neon'); expect(off.level).not.toBe('ok'); expect(off.text).toMatch(/not chosen/i);
  });
  it('a betta in an empty tank with an OPEN top shows Add (the lid is a missing thing); ?fitpick=0 holds it back for the lid', () => {
    const S = empty20('open'); expect(read(S, 'betta').level).toBe('ok');
    flags({ __fitPick: false }); expect(read(S, 'betta').text).toMatch(/needs a lid/);
  });
  it('cover (plants / a cave) is a missing thing too: scarlet badis in a bare tank shows Add', () => {
    const S = empty20(); expect(read(S, 'scarletbadis').level).toBe('ok');
    flags({ __fitPick: false }); expect(read(S, 'scarletbadis').text).toMatch(/plant densely/);
  });
  it('a too-small tank still holds back (genuine incompatibility): an oscar in a 5 gal', () => {
    const S = empty20(); S.tank = tankFromModel(getTankModel('g5')!);
    const r = read(S, 'oscar'); expect(r.level).not.toBe('ok'); expect(r.text).not.toMatch(/not chosen|needs a lid|plant densely/i);
  });
  it('a real conflict between animals still holds back: an oscar in the stock holds back neon tetras', () => {
    const S = mk([['oscar', 1]], { lid: 'glass' }); expect(read(S, 'neon').level).not.toBe('ok');
  });
  it('an explicit "no filter" keeps its reading text: the summary and the life-support list are the same whatever the picker does', () => {
    const S = mk([['neon', 6]], { lid: 'glass', tech: { rows: { ...inferTech(base()).rows, heater: 'none', filter: 'none' } } } as Partial<TankSetup>);
    const a = JSON.stringify(summaryOf(S, 'in')), l = JSON.stringify(lifeSupportOf(S));
    flags({ __fitPick: false }); expect(JSON.stringify(summaryOf(S, 'in'))).toBe(a); expect(JSON.stringify(lifeSupportOf(S))).toBe(l);
    expect(summaryOf(S, 'in').cats.flatMap(c => c.items).some(i => /filter/i.test(i.text))).toBe(true);
  });
});

describe('part 3: ?needwarn flag', () => {
  it('default ON (QA35); ?needwarn=0 and window override turn it off', () => {
    expect(needWarnOn('')).toBe(true); expect(needWarnOn('?needwarn')).toBe(true); expect(needWarnOn('?needwarn=0')).toBe(false); expect(needWarnOn('?needwarn=off')).toBe(false);
    flags({ __needWarn: false }); expect(needWarnOn('')).toBe(false);
    flags({ __needWarn: true }); expect(needWarnOn('?needwarn=0')).toBe(true);
  });
  const betta = () => mk([['betta', 1]]);
  it('?needwarn=0 equals the old reading: a betta in an open, unheated tank is still the red Problem, the lid line is a Problem gate, no need group, no marker anywhere', () => {
    const S = betta(); flags({ __needWarn: false });
    const sm = summaryOf(S, 'in'); expect(sm.worst).toBe('problem');
    expect(JSON.stringify(sm)).not.toContain('"need"');
    expect(habitatView(S, 'in').pill.word).toMatch(/^Problem( · \d+ not checked)?$/);   // R142: the betta now has NEEDS lines, so the pill may count the unchecked ones
    expect(verdictOf(S, emptyBrief(), { units: 'in' }).gates.some(i => /needs a lid/.test(i.text))).toBe(true);
    expect(titles(S)).not.toContain('Needs not met yet'); expect(titles(S)).toContain('Welfare and physical limits');
    delete g.window; expect(JSON.stringify(summaryOf(S, 'in'))).not.toBe(JSON.stringify(sm));   // no override at all = ON now (QA35)
  });
  it('FLAG ON: the same tank is a Caution (never Problem), the lid is a warning in Notes, the pill is amber, nothing is a gate', () => {
    const S = betta(); flags({ __needWarn: true });
    const sm = summaryOf(S, 'in'); expect(sm.worst).toBe('caution');
    const hv = habitatView(S, 'in'); expect(hv.pill.word).toMatch(/^Caution/); expect(hv.pill.tone).toBe('warn');
    const v = verdictOf(S, emptyBrief(), { units: 'in' }); expect(v.gates.length).toBe(0); expect(v.feasible).toBe(true);
    const n = notes(S); expect(n.groups[0].title).toBe('Needs not met yet'); expect(n.tone).toBe('warn');
    expect(n.groups[0].items.some(i => i.id === 'lid:open')).toBe(true);
    expect(n.groups[0].items.filter(i => /lid/i.test(i.text)).length).toBe(1);   // said once, with its Fix button
    expect(n.groups.map(x => x.title)).not.toContain('Welfare and physical limits');
  });
  it('FLAG ON: a heater need is in the same group and the warning clears when the heater is added; the lid clears when the lid is added', () => {
    let S = mk([['betta', 1]]); flags({ __needWarn: true });
    expect(missingNeedsOf(S).map(m => m.kind).sort()).toEqual(['heater', 'lid']);
    expect(notes(S).groups[0].items.some(i => /heater/i.test(i.text))).toBe(true);
    const fix = lifeFixPlans(S, 'in').heater!; const T = structuredClone(S); fix.apply(T); S = T;
    expect(missingNeedsOf(S).map(m => m.kind)).toEqual(['lid']); expect(notes(S).groups.flatMap(x => x.items).some(i => /heater/i.test(i.text))).toBe(false);
    const U = structuredClone(S); expect(addLid(U)).toBe(true);
    expect(missingNeedsOf(U)).toEqual([]); expect(titles(U)).not.toContain('Needs not met yet'); expect(summaryOf(U, 'in').worst).toBe('ok');
  });
  it('FLAG ON: the warning goes away when the animal is removed', () => {
    const S = mk([['betta', 1]]); flags({ __needWarn: true });
    expect(titles(S)[0]).toBe('Needs not met yet'); expect(titles({ ...S, fish: [] })).not.toContain('Needs not met yet');
  });
  it('FLAG ON: genuine incompatibility is untouched (too many male bettas stays a Problem, in Welfare)', () => {
    const S = mk([['betta', 2]]); flags({ __needWarn: true });
    expect(summaryOf(S, 'in').worst).toBe('problem'); expect(titles(S)).toContain('Welfare and physical limits');
  });
  it('FLAG ON: generators still avoid it (avoid mode gates the lid exactly as today)', () => {
    const S = mk([['betta', 1]]); flags({ __needWarn: true });
    expect(verdictOf(S, emptyBrief(), { units: 'in', avoid: true }).gates.some(i => /needs a lid/.test(i.text))).toBe(true);
  });
  it('FLAG ON: adding an animal that needs something says so; off says nothing extra', () => {
    const add = (on: boolean) => { flags({ __needWarn: on }); let T = structuredClone(mk([])); const store = { get tank() { return T; }, edit: (fn: (s: TankSetup) => void) => { fn(T); }, nextId: () => T.fish.reduce((m, f) => Math.max(m, f.id), 0) + 1, select: () => {} } as never;
      const r = addSpecies(store, getSpecies('betta')!); return r.ok ? r.note ?? '' : r.why; };
    expect(add(true)).toMatch(/Heads up: it needs a heater and a lid.*stays in Notes/); expect(add(false)).not.toMatch(/Heads up/);
  });
  it('QA35: drop-and-drop adds say the same Heads up; the heater need is said once (Notes needs group), with its Fix', async () => {
    flags({ __needWarn: true });
    const { dropSpecies } = await import('../src/shell/logic/animals');
    let T = structuredClone(mk([])); const store = { get tank() { return T; }, edit: (fn: (s: TankSetup) => void) => { fn(T); }, nextId: () => T.fish.reduce((m, f) => Math.max(m, f.id), 0) + 1, select: () => {}, seal: () => {} } as never;
    const r = dropSpecies(store, getSpecies('betta')!, undefined, undefined); expect(r.ok && r.note).toMatch(/Heads up: it needs a heater and a lid/);
    const S = mk([['betta', 1]]); const items = notes(S).groups.flatMap(x => x.items);
    expect(items.filter(i => /heater/i.test(i.text)).length).toBeLessThanOrEqual(1);
  });
});
