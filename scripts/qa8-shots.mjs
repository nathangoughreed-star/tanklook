// QA8 (R343): Habitat "Fix it" for the filter on a betta door tank (stock-first), before the click and after. Run low priority:
//   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa8-shots.mjs      (serves dist/ on 5732)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './dqa-lib.mjs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const OUT = 'research/screens/QA8', URL_ = 'http://127.0.0.1:5732/'; mkdirSync(OUT, { recursive: true });
const srv = await serve('dist', 5732); const log = {};
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const panels = t => t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`);
const b = await F.newBrowser('qa8-door', OUT);
try {
  const t = await F.openApp(b, URL_, 'door'); await sleep(1500); await t.click('button.door', 'animal'); await sleep(1500);
  await t.type('input[aria-label="Search animals"]', 'betta'); await sleep(1500);
  await t.clickWithin('Betta', '^Add', { optional: true }); await sleep(1000);
  await t.click('button', '^Plan a tank for these'); await sleep(3500);
  await t.click('button', '^Habitat'); await sleep(1500);
  await t.click('summary', 'ilter'); await sleep(800);
  await t.shot(join(OUT, 'betta-habitat-1-before.jpg'));
  log.before = flat(await panels(t)).slice(0, 1200);
  await t.click('button[data-lifefix="life:filter"]'); await sleep(1500);
  await t.shot(join(OUT, 'betta-habitat-2-after.jpg'));
  log.after = flat(await panels(t)).slice(0, 1200);
} catch (e) { log.ERROR = String(e.message).slice(0, 400); } finally {
  b.close(); writeFileSync(join(OUT, 'evidence.json'), JSON.stringify(log, null, 1)); console.log(JSON.stringify(log, null, 1)); srv.close(); process.exit(0);
}
