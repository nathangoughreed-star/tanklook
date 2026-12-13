// QA38 continuation (R372): the sex-ratio row ("Add N females") and a plant-gear row (CO2 / fertiliser / light) in the Habitat check, before and after the click; desktop and 412 px.
// Scenes: SCENES_JSON=<file> {sex, gear} scene file texts. Holds %TEMP%/gb-browser-c38.lock. Usage: URL=http://localhost:4438/ SCENES_JSON=... node scripts/qa38b-shots.mjs
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync, readFileSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4438/', OUT = 'research/screens/QA38'; mkdirSync(OUT, { recursive: true });
const SC = JSON.parse(readFileSync(process.env.SCENES_JSON, 'utf8'));
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA38b');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 900)); };
const open = `(() => { const d = document.querySelector('aside.drawer'); d?.querySelectorAll('details.concern').forEach(x => { x.open = /Your mix|:/.test(x.innerText) && x.querySelector('[data-lifefix]') ? true : x.open; }); const b = d?.querySelector('[data-lifefix]'); b?.scrollIntoView({ block: 'center' }); return b ? b.dataset.lifefix + ' :: ' + b.textContent : 'none'; })()`;
async function run(c, view) {
  const tag = `${c}-${view.name}`, b = await F.newBrowser('qa38b-' + tag, OUT);
  try {
    const t = await b.tab('about:blank', { w: view.w, h: view.h, mobile: view.mobile, label: tag, inject: [`try { localStorage.setItem('tanklook.scene', ${JSON.stringify(SC[c])}); localStorage.setItem('tanklook.seenStart','1'); } catch (e) {}`] });
    await t.goto(base); await sleep(7000);
    await t.clickText('^Habitat'); await sleep(1800);
    rec(`${tag} button before`, await t.ev(open)); await sleep(600);
    await t.shot(join(OUT, `${tag}-1-habitat-before.jpg`));
    await t.ev(`document.querySelector('aside.drawer [data-lifefix]')?.click()`); await sleep(2500);
    await sleep(2500); rec(`${tag} button after`, await t.ev(open)); await sleep(600);
    await t.shot(join(OUT, `${tag}-2-habitat-after.jpg`));
    rec(`${tag} text`, (await t.text()).split(String.fromCharCode(10)).filter(x => /Your mix|CO2|ferti|light/i.test(x)).slice(0, 6).join(' / '));
  } catch (e) { rec(`${tag} ERROR`, e.message); } finally { b.close(); }
}
try { for (const c of ['sex', 'gear_co2', 'gear_ferts'].filter(x => !process.env.CASE || process.env.CASE.split(',').includes(x))) for (const view of [{ name: 'desktop', w: 1400, h: 1000, mobile: false }, { name: '412', w: 412, h: 900, mobile: true }]) await run(c, view); }
catch (e) { rec('ERROR', e.message); } finally { writeFileSync(join(OUT, 'log-b.json'), JSON.stringify(log, null, 1)); try { unlinkSync(LOCK); } catch { /* gone */ } process.exit(0); }
