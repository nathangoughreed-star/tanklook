// QA9 (R343): stock-first betta tank, filter "not chosen"; then the Tech menu's filter row picked to the inferred default. Run low priority:
//   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa9-keepset-shot.mjs      (serves dist/ on 5734)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './dqa-lib.mjs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const OUT = 'research/screens/QA9', URL_ = 'http://127.0.0.1:5734/'; mkdirSync(OUT, { recursive: true });
const srv = await serve('dist', 5734); const log = {};
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const lines = t => t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside,#techMenu')].map(e => e.innerText).join(' ## ')`);
const b = await F.newBrowser('qa9-keep', OUT);
try {
  const t = await F.openApp(b, URL_, 'door'); await sleep(1500); await t.click('button.door', 'animal'); await sleep(1500);
  await t.type('input[aria-label="Search animals"]', 'betta'); await sleep(1500);
  await t.clickWithin('Betta', '^Add', { optional: true }); await sleep(1000);
  await t.click('button', '^Plan a tank for these'); await sleep(3500);
  await t.click('button', '^Habitat'); await sleep(1500);
  const txt0 = flat(await t.ev(`document.body.innerText`)); log.beforeFilterNotChosen = /Filter not chosen/.test(txt0);
  await t.shot(join(OUT, 'keepset-1-before.jpg'));
  // The old Tech menu (#techMenu) is not mounted in the shell (old UI deleted 2026-11-26); the shell's Equipment > Filter "Use" is the live way to pick a filter.
  log.techMenuMounted = await t.ev(`!!document.querySelector('#techMenu .trow')`);
  await t.clickText('^Equipment$'); await sleep(7000);
  const used = await t.clickWithin('Whisper', '^Use$', { optional: true }); log.usedProduct = used; await sleep(1500);
  await t.shot(join(OUT, 'keepset-2-equipment-use.jpg'));
  await t.clickText('^Habitat', { optional: true }); await sleep(2500);
  const txt1 = flat(await t.ev(`document.body.innerText`)); log.afterFilterNotChosen = /Filter not chosen/.test(txt1);
  await t.shot(join(OUT, 'keepset-3-after.jpg'));
} catch (e) { log.ERROR = String(e.message).slice(0, 400); } finally {
  b.close(); writeFileSync(join(OUT, 'keepset-evidence.json'), JSON.stringify(log, null, 1)); console.log(JSON.stringify(log, null, 1)); srv.close(); process.exit(0);
}
