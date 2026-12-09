// QA7 (R343): before / after screenshots of the two DQA-02 flows, with and without ?fitgear. One headless browser at a time. Run low priority:
//   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa7-shots.mjs      (serves dist/ on 5731)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './dqa-lib.mjs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const OUT = 'research/screens/QA7', URL_ = 'http://127.0.0.1:5731/'; mkdirSync(OUT, { recursive: true });
const srv = await serve('dist', 5731); const log = {};
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const header = t => t.ev(`document.querySelector('header')?.innerText ?? document.body.innerText.slice(0, 300)`);
const panels = t => t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`);
async function door(tag, q) {   // O4: Start sheet > From an animal I want > Betta > Plan a tank
  const b = await F.newBrowser('qa7-door-' + tag, OUT);
  try {
    const t = await F.openApp(b, URL_ + q, 'door'); await sleep(1500); await t.click('button.door', 'animal'); await sleep(1500);
    await t.type('input[aria-label="Search animals"]', 'betta'); await sleep(1500);
    await t.clickWithin('Betta', '^Add', { optional: true }); await sleep(1000);
    await t.click('button', '^Plan a tank for these'); await sleep(3500);
    await t.shot(join(OUT, `O4-door-betta-${tag}-1-planned.jpg`));
    log[`O4 ${tag} header`] = flat(await header(t));
    await t.click('button', '^Habitat'); await sleep(1500); await t.shot(join(OUT, `O4-door-betta-${tag}-2-habitat.jpg`));
    log[`O4 ${tag} habitat`] = flat(await panels(t)).slice(0, 900);
  } catch (e) { log[`O4 ${tag} ERROR`] = String(e.message).slice(0, 300); } finally { b.close(); }
}
async function fits(tag, q) {   // O5: blank freshwater tank > Animals > search neon, "Fits this tank" on
  const b = await F.newBrowser('qa7-fits-' + tag, OUT);
  try {
    const t = await F.openApp(b, URL_ + q, 'fits'); await sleep(1500); await F.blankFresh(t);
    await t.clickText('^Animals$'); await sleep(2500); await t.type('input[aria-label="Search animals"]', 'neon'); await sleep(2500);
    await t.shot(join(OUT, `O5-fits-neon-${tag}.jpg`));
    log[`O5 ${tag} animals panel`] = flat(await panels(t)).slice(0, 1100);
  } catch (e) { log[`O5 ${tag} ERROR`] = String(e.message).slice(0, 300); } finally { b.close(); }
}
try { if (!process.argv.includes("--fits-only")) { await door("off", ""); await door("on", "?fitgear"); } await fits('off', ''); await fits('on', '?fitgear'); }
finally { writeFileSync(join(OUT, process.argv.includes('--fits-only') ? 'evidence-fits.json' : 'evidence.json'), JSON.stringify(log, null, 1)); console.log(JSON.stringify(log, null, 1)); srv.close(); process.exit(0); }
