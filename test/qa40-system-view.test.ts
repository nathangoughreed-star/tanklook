// QA40 (R373) step 3: the System Evaluation view-model and the flag. Flag off: ChecksModel has no `system`, so every old drawer is unchanged.
import { afterEach, describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { defaultProfile } from '../src/demand/types';
import { inferTech } from '../src/scene/tech';
import { checksModel } from '../src/shell/logic/checks';
import { evaluateTank } from '../src/scene/issues/evaluate';
import { systemEvaluation } from '../src/scene/issues/merge';
import { systemView } from '../src/shell/logic/systemEval';
import type { Scene } from '../src/scene/types';

const P = defaultProfile();
const g = globalThis as unknown as { window?: { __needWarn?: boolean } };
afterEach(() => { delete g.window; });
function mix(m: [string, number][]): Scene {
  const k = Object.keys(SCENES).find(k => { const s = parseScene(JSON.parse(SCENES[k])).scene, t = s.tanks[s.active]; return t.water.on && !t.water.salt && t.fish.length; })!;
  const sc = parseScene(JSON.parse(SCENES[k])).scene, S = sc.tanks[sc.active], f0 = S.fish[0];
  S.tech = { rows: { ...inferTech(S).rows, heater: 'none', filter: 'hob' } } as typeof S.tech; S.items = []; S.lid = 'open';
  S.fish = m.flatMap(([id, n], j) => Array.from({ length: n }, (_, i) => ({ ...f0, id: 100 + i + j * 20, species: id })));
  return sc;
}
describe('System Evaluation view-model', () => {
  it('flag off: checksModel carries no system list', () => {
    const sc = mix([['betta', 1]]); expect(checksModel(sc.tanks[sc.active], sc.active, 'in', P).system).toBeUndefined();
  });
  it('areas are ordered worst first, tips are not counted, and the fix is the one the old drawers offer', () => {
    g.window = { __needWarn: true };
    const sc = mix([['scarletbadis', 2], ['croakinggourami', 2], ['sparklinggourami', 2]]);
    const m = checksModel(sc.tanks[sc.active], sc.active, 'in', P), ev = systemEvaluation(evaluateTank(sc, sc.active, { units: 'in', P, now: 0 }), sc, sc.active), v = systemView(ev, m);
    expect(v.red).toBe(0); expect(v.yellow).toBe(ev.counts.yellow); expect(v.tips).toBe(ev.counts.grey);
    const worst = v.areas.map(a => a.worst); expect(worst.indexOf('ok')).toBeGreaterThanOrEqual(worst.lastIndexOf('yellow'));
    const cover = v.areas.flatMap(a => a.issues).find(i => /plant densely/.test(i.message));
    expect(cover?.fix?.kind).toBe('plants');
    expect(v.verdict).toMatch(/No red/);
  });
  it('grey tips are never removable: no dismiss field on any issue', () => {
    const sc = mix([['scarletbadis', 2]]), ev = systemEvaluation(evaluateTank(sc, sc.active, { units: 'in', P, now: 0 }), sc, sc.active);
    for (const i of ev.issues) expect('dismissed' in i).toBe(false);
  });
});
