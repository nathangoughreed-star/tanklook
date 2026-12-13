// @ts-nocheck
// QA39: writes the Plan sheet and report HTML for the picture script (scripts/qa39-shots.mjs). Skipped unless QA39_OUT is set; never runs in a normal pass.
import { describe, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { inferTech } from '../src/scene/tech';
import { defaultProfile } from '../src/demand/types';
import { planOf } from '../src/scene/plan';
import { planHtml, planNeeds } from '../src/ui/planSheet';
import { summaryOf } from '../src/ui/stockSummary';
import { reportHtml, reportOf } from '../src/ui/report';
import type { Scene } from '../src/scene/types';

const env = (globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const OUT = env.QA39_OUT, CSS = env.QA39_CSS ?? '';
const NOW = Date.parse('2026-12-13');
function mk(mix: [string, number][]): Scene {
  const sc = parseScene(JSON.parse(SCENES[Object.keys(SCENES).find(k => { const t = parseScene(JSON.parse(SCENES[k])).scene; return t.tanks[t.active].water.on && !t.tanks[t.active].water.salt; })!])).scene;
  const S = sc.tanks[sc.active], f0 = S.fish[0];
  S.tech = { rows: { ...inferTech(S).rows, heater: 'none', filter: 'hob' }, roomC: 16 } as never; S.items = []; S.lid = 'glass';
  S.fish = mix.flatMap(([id, n], k) => Array.from({ length: n }, (_, i) => ({ ...f0, id: 100 + k * 20 + i, species: id })));
  return sc;
}
const page = (cls: string, body: string) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="${CSS}"><body style="background:#e8eaee;margin:0"><div id="sheetView" style="display:block;position:static"><div class="${cls}" role="document">${body}</div></div>`;
describe.skipIf(!OUT)('qa39 shots', () => {
  it('writes the html', async () => {
    const { mkdirSync, writeFileSync } = await import('node:fs'), { join } = await import('node:path');
    mkdirSync(OUT!, { recursive: true });
    for (const [name, mix] of [['heater-missing', [['neon', 6]]], ['predator-prey', [['oscar', 1], ['neon', 6]]]] as [string, [string, number][]][]) {
      const sc = mk(mix), S = sc.tanks[sc.active];
      writeFileSync(join(OUT!, `${name}-plan.html`), page('sheetPage', planHtml(planOf(S, undefined, NOW, 'in'), planNeeds(S), summaryOf(S, 'in'))));
      writeFileSync(join(OUT!, `${name}-report.html`), page('sheetPage rp-page', reportHtml(reportOf(sc, sc.active, defaultProfile(), NOW))));
    }
  });
});
