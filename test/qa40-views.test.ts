// QA40 (R373) step 6: under ?checkmgr the report's warnings and the add-time heads-up read the System Evaluation list; flag off they are today's.
import { afterEach, describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { defaultProfile } from '../src/demand/types';
import { inferTech } from '../src/scene/tech';
import { reportOf } from '../src/ui/report';
import { evaluateTank } from '../src/scene/issues/evaluate';
import { systemEvaluation } from '../src/scene/issues/merge';
import type { Scene } from '../src/scene/types';

const P = defaultProfile(), NOW = Date.parse('2026-12-15');
const g = globalThis as unknown as { window?: { __needWarn?: boolean; __checkMgr?: boolean } };
afterEach(() => { delete g.window; });
function mix(m: [string, number][]): Scene {
  const k = Object.keys(SCENES).find(k => { const s = parseScene(JSON.parse(SCENES[k])).scene, t = s.tanks[s.active]; return t.water.on && !t.water.salt && t.fish.length; })!;
  const sc = parseScene(JSON.parse(SCENES[k])).scene, S = sc.tanks[sc.active], f0 = S.fish[0];
  S.tech = { rows: { ...inferTech(S).rows, heater: 'none', filter: 'hob' } } as typeof S.tech; S.items = []; S.lid = 'open';
  S.fish = m.flatMap(([id, n], j) => Array.from({ length: n }, (_, i) => ({ ...f0, id: 100 + i + j * 20, species: id })));
  return sc;
}
describe('report warnings from the list', () => {
  const trio = () => mix([['scarletbadis', 2], ['croakinggourami', 2], ['sparklinggourami', 2]]);
  it('flag off: unchanged (the parity test covers it); flag on: exactly the list, in list order, no Problem for missing or unchecked things', () => {
    g.window = { __needWarn: true };
    const off = reportOf(trio(), 0, P, NOW).warnings;
    g.window = { __needWarn: true, __checkMgr: true };
    const sc = trio(), on = reportOf(sc, sc.active, P, NOW).warnings;
    const list = systemEvaluation(evaluateTank(sc, sc.active, { units: 'in', P, now: NOW, skipReport: true }), sc, sc.active).issues;
    expect(on.map(w => w.text)).toEqual(list.map(i => i.message));
    expect(on.some(w => w.level === 'problem')).toBe(false);
    expect(on.length).toBeLessThan(off.length);
    expect(new Set(on.map(w => w.text)).size).toBe(on.length);
  });
});
