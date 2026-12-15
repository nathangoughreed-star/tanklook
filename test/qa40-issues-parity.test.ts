// QA40 (R373) step 1: evaluateTank normalises today's warnings into one issue list; the projections rebuild every old surface from it and must equal today's
// output exactly (needwarn on and off, the example scenes, and the two tanks from the proposal). Also: determinism, and the contradictions C1-C14 pinned as known.
import { afterEach, describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { defaultProfile } from '../src/demand/types';
import { inferTech } from '../src/scene/tech';
import { checksModel } from '../src/shell/logic/checks';
import { reportOf } from '../src/ui/report';
import { lifeSupportOf } from '../src/scene/lifeSupport';
import { missingNeedsOf } from '../src/scene/needwarn';
import { evaluateTank, projectHabitatCats, projectHabitatWarnings, projectNotes, projectReport, projectSupport, projectNeeds } from '../src/scene/issues/evaluate';
import { checkMgrOn } from '../src/scene/issues/checkmgr';
import type { Scene } from '../src/scene/types';

const NOW = Date.parse('2026-12-15'), P = defaultProfile();
const g = globalThis as unknown as { window?: { __needWarn?: boolean; __checkMgr?: boolean } };
afterEach(() => { delete g.window; });

const load = (k: string): Scene => parseScene(JSON.parse(SCENES[k])).scene;
const fresh = (): Scene => { const k = Object.keys(SCENES).find(k => { const t = load(k).tanks[load(k).active]; return t.water.on && !t.water.salt && t.fish.length; })!; return load(k); };
/** a freshwater tank with these animals, no gear chosen but a filter, open top, no plants */
function mix(m: [string, number][]): Scene {
  const sc = fresh(), S = sc.tanks[sc.active], f0 = S.fish[0];
  S.tech = { rows: { ...inferTech(S).rows, heater: 'none', filter: 'hob' } } as typeof S.tech; S.items = []; S.lid = 'open';
  S.fish = m.flatMap(([id, n], j) => Array.from({ length: n }, (_, i) => ({ ...f0, id: 100 + i + j * 20, species: id })));
  return sc;
}
const corpus: [string, () => Scene][] = [
  ...Object.keys(SCENES).map(k => [k, () => load(k)] as [string, () => Scene]),
  ['betta-new', () => mix([['betta', 1]])],
  ['trio-badis', () => mix([['scarletbadis', 2], ['croakinggourami', 2], ['sparklinggourami', 2]])],
];
const brief = (s: Scene) => s;

for (const nw of [true, false]) for (const [name, build] of corpus) {
  describe(`parity: ${name}, needwarn ${nw ? 'on' : 'off'}`, () => {
    it('every old surface is rebuilt exactly from the issue list', () => {
      g.window = { __needWarn: nw };
      const sc = brief(build()), S = sc.tanks[sc.active], units = 'in' as const;
      const ev = evaluateTank(sc, sc.active, { units, P, now: NOW });
      const m = checksModel(S, 0, units, P), rep = reportOf(sc, sc.active, P, NOW);
      expect(projectHabitatCats(ev)).toEqual(m.habitat.cats.map(c => ({ label: c.label, items: c.items.map(i => ({ text: i.text, tone: c.tone })) })));
      expect(projectHabitatWarnings(ev)).toEqual(m.habitat.warnings.map(w => ({ tone: w.tone, text: w.text })));
      expect(projectNotes(ev)).toEqual(m.notes.groups.map(gr => ({ title: gr.title, items: gr.items.map(i => ({ id: i.id, text: i.text })) })));
      expect(projectReport(ev)).toEqual(rep.warnings.map(w => ({ level: w.level, text: w.text })));
      expect(projectSupport(ev)).toEqual(lifeSupportOf(S, true));
      expect(projectNeeds(ev)).toEqual(missingNeedsOf(S, true));
      expect(ev.meta.habitatPill).toEqual(m.habitat.pill);
      expect(ev.meta.notes.count).toBe(m.notes.count);
    });
    it('is deterministic: the same tank gives the same list in the same order', () => {
      g.window = { __needWarn: nw };
      const sc = build(), a = evaluateTank(sc, sc.active, { units: 'in', P, now: NOW }), b = evaluateTank(sc, sc.active, { units: 'in', P, now: NOW });
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      const ids = a.issues.map(i => i.id); expect(new Set(ids).size).toBe(ids.length);
      expect(a.counts.red + a.counts.yellow + a.counts.grey).toBe(a.issues.length);
    });
  });
}

describe('known divergences (pinned so a later step fixes them on purpose)', () => {
  it('C1: the cover need is still said once per species on the badis tank (7 lines across drawers today)', () => {
    g.window = { __needWarn: true };
    const sc = corpus.find(c => c[0] === 'trio-badis')![1](), ev = evaluateTank(sc, sc.active, { units: 'in', P, now: NOW });
    const cover = ev.issues.filter(i => /cover|plant densely|densely/i.test(i.message));
    expect(cover.length).toBeGreaterThan(1);
  });
  it('C11: the doubled species name wording bug is still visible', () => {
    g.window = { __needWarn: true };
    const sc = corpus.find(c => c[0] === 'betta-new')![1](), ev = evaluateTank(sc, sc.active, { units: 'in', P, now: NOW });
    expect(ev.issues.some(i => /Betta bettas/.test(i.message))).toBe(true);
  });
  it('the flag defaults off and can be set', () => {
    expect(checkMgrOn('')).toBe(false); expect(checkMgrOn('?checkmgr=1')).toBe(true); expect(checkMgrOn('?checkmgr=0')).toBe(false);
    g.window = { __checkMgr: true }; expect(checkMgrOn('')).toBe(true);
  });
});
