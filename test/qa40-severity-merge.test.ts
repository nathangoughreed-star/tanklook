// QA40 (R373) step 2: the one severity table (R371) and the same-need merge. The step-1 list is untouched (parity test); this is the new System Evaluation list.
import { afterEach, describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { defaultProfile } from '../src/demand/types';
import { inferTech } from '../src/scene/tech';
import { evaluateTank } from '../src/scene/issues/evaluate';
import { systemEvaluation, cleanMessage, needKeyOf } from '../src/scene/issues/merge';
import { severityOf } from '../src/scene/issues/severity';
import type { Issue } from '../src/scene/issues/model';
import type { Scene } from '../src/scene/types';

const P = defaultProfile(), NOW = Date.parse('2026-12-15');
const g = globalThis as unknown as { window?: { __needWarn?: boolean } };
afterEach(() => { delete g.window; });
const fresh = (): Scene => { const k = Object.keys(SCENES).find(k => { const s = parseScene(JSON.parse(SCENES[k])).scene, t = s.tanks[s.active]; return t.water.on && !t.water.salt && t.fish.length; })!; return parseScene(JSON.parse(SCENES[k])).scene; };
function mix(m: [string, number][]): Scene {
  const sc = fresh(), S = sc.tanks[sc.active], f0 = S.fish[0];
  S.tech = { rows: { ...inferTech(S).rows, heater: 'none', filter: 'hob' } } as typeof S.tech; S.items = []; S.lid = 'open';
  S.fish = m.flatMap(([id, n], j) => Array.from({ length: n }, (_, i) => ({ ...f0, id: 100 + i + j * 20, species: id })));
  return sc;
}
const sys = (sc: Scene) => { const ev = evaluateTank(sc, sc.active, { units: 'in', P, now: NOW }); return { ev, sv: systemEvaluation(ev, sc, sc.active) }; };
const mk = (message: string, legacy: Issue['legacy'], id = 'x'): Issue => ({ id, area: 'animals', topic: 't', severity: 'yellow', provisional: true, message, legacy });

describe('severityOf: the R371 table', () => {
  it('a missing thing is yellow; an incompatible choice is red; unchecked is grey', () => {
    expect(severityOf(mk('Filter not chosen', [{ surface: 'support', pos: 0, raw: {} }]))).toBe('yellow');
    expect(severityOf(mk('A eats B', [{ surface: 'habitat', cat: 'Social needs', pos: 0, tone: 'bad', text: '' }]))).toBe('red');
    expect(severityOf(mk('Feeding: needs live food. Not checked: the tool cannot see the feeding', [{ surface: 'report', pos: 0, level: 'caution', text: '' }]))).toBe('grey');
  });
  it('C6: Habitat caution beats a Notes gate for the same issue', () => {
    expect(severityOf(mk('Too many animals for the room (110% of it).', [{ surface: 'notes', group: 'Welfare and physical limits', pos: 0, id: 'stock:room', text: '' }, { surface: 'habitat', cat: 'Spatial fullness', pos: 0, tone: 'warn', text: '' }]))).toBe('yellow');
  });
  it('your own limits and welfare gates with no Habitat placement stay red', () => {
    expect(severityOf(mk('Over budget', [{ surface: 'notes', group: 'Your limits', pos: 0, id: 'hard:budget', text: '' }]))).toBe('red');
  });
});

describe('cleanMessage and needKeyOf', () => {
  it('C11: a species name pasted twice is fixed and a trailing period dropped (C15)', () => {
    expect(cleanMessage('Betta needs a lid: Betta bettas jump.')).toBe('Betta needs a lid: Bettas jump');
    expect(cleanMessage('Croaking gourami croaking gouramis jump')).toBe('Croaking gouramis jump');
  });
  it('needKeyOf finds the four shared needs', () => {
    expect(needKeyOf(mk('Betta needs a lid and the top is open: x', [], 'notes.lid:open'))).toBe('lid');
    expect(needKeyOf(mk('Heater not chosen: x', [], 'equipment.heater.missing'))).toBe('heater');
    expect(needKeyOf(mk('Plant densely, about 9', [], 'notes.need:cover'))).toBe('cover');
  });
});

describe('the merged list on the two proposal tanks', () => {
  it('betta: each need appears once, nothing red, and the wording bug is gone', () => {
    g.window = { __needWarn: true };
    const { ev, sv } = sys(mix([['betta', 1]]));
    expect(sv.issues.length).toBeLessThan(ev.issues.length);
    for (const k of ['lid', 'heater', 'filter']) expect(sv.issues.filter(i => needKeyOf(i) === k).length).toBeLessThanOrEqual(1);
    expect(sv.counts.red).toBe(0);
    expect(sv.issues.some(i => /Betta bettas/.test(i.message))).toBe(false);
    expect(sv.issues.every(i => !i.provisional)).toBe(true);
  });
  it('badis trio: the cover need is ONE issue naming the species, no red, ids unique', () => {
    g.window = { __needWarn: true };
    const { ev, sv } = sys(mix([['scarletbadis', 2], ['croakinggourami', 2], ['sparklinggourami', 2]]));
    const cover = sv.issues.filter(i => needKeyOf(i) === 'cover');
    expect(cover.length).toBe(1);
    expect((cover[0].who ?? []).length).toBeGreaterThanOrEqual(2);
    expect(ev.issues.filter(i => needKeyOf(i) === 'cover').length).toBeGreaterThan(1);
    expect(sv.counts.red).toBe(0);
    const ids = sv.issues.map(i => i.id); expect(new Set(ids).size).toBe(ids.length);
    expect(sv.counts.red + sv.counts.yellow + sv.counts.grey).toBe(sv.issues.length);
  });
  it('deterministic, and grey tips are never red or yellow', () => {
    g.window = { __needWarn: true };
    const sc = mix([['scarletbadis', 2]]), a = sys(sc).sv, b = sys(sc).sv;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    for (const i of a.issues.filter(i => /cannot (check|see)/.test(i.message))) expect(i.severity).toBe('grey');
  });
});

describe('unchecked care lines say once', () => {
  it('badis tank: no two grey issues have the same message', () => {
    g.window = { __needWarn: true };
    const { sv } = sys(mix([['scarletbadis', 2], ['croakinggourami', 2], ['sparklinggourami', 2]]));
    const grey = sv.issues.filter(i => i.severity === 'grey').map(i => i.message.slice(0, 70));
    expect(new Set(grey).size).toBe(grey.length);
  });
});

describe('other enclosures and repeated lines (example scenes)', () => {
  const sv = (k: string) => { const sc = parseScene(JSON.parse(SCENES[k])).scene; return systemEvaluation(evaluateTank(sc, sc.active, { units: 'in', P, now: NOW }), sc, sc.active); };
  it('planted: "predation not researched" is ONE grey issue naming the animals, not one per species', () => {
    const e = sv('planted'), pred = e.issues.filter(i => /^Predation not researched/.test(i.message));
    expect(pred.length).toBe(1); expect(pred[0].severity).toBe('grey'); expect((pred[0].who ?? []).length).toBeGreaterThan(2);
  });
  it('terrarium: dim light is in Climate and said once; no duplicate with an "Environment:" prefix', () => {
    const e = sv('terrarium'), dim = e.issues.filter(i => /too dim/.test(i.message));
    expect(dim.length).toBe(1); expect(dim[0].area).toBe('climate');
  });
  it('paludarium: the group line is an Animals / group issue, not Tank', () => {
    const e = sv('paludarium'); expect(e.issues.find(i => /animals together/.test(i.message))?.topic).toBe('group');
  });
  it('every example scene evaluates without error and ids are unique', () => {
    for (const k of Object.keys(SCENES)) { const e = sv(k), ids = e.issues.map(i => i.id); expect(new Set(ids).size).toBe(ids.length); }
  });
});
