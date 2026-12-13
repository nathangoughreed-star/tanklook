// QA38 (R367): scarlet badis + croaking + sparkling gourami in a new empty tank: Habitat check Environment before and after the plant fix; the Notes drawer with the row fixes (betta: heater, filter). Desktop and 412 px.
// Holds %TEMP%/gb-browser-c38.lock. Usage: URL=http://localhost:4438/ node scripts/qa38-shots.mjs   (ONLY=412 or CASE=badis|betta)
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4438/', OUT = 'research/screens/QA38'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
const nl = String.fromCharCode(10), flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA38');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 1200)); };
const CASES = { badis: [['scarlet badis', 'Scarlet badis'], ['croaking gourami', 'Croaking'], ['sparkling gourami', 'Sparkling']], betta: [['betta', 'Betta']] };
async function run(c, view) {
  const tag = `${c}-${view.name}`, b = await F.newBrowser('qa38-' + tag, OUT);
  try {
    const t = await b.tab('about:blank', { w: view.w, h: view.h, mobile: view.mobile, label: tag, inject: [] });
    await t.goto(base); await sleep(7000);
    await t.clickText('Blank tank'); await sleep(800); await t.clickText('^Freshwater'); await sleep(1500); await t.clickText('^Dismiss$', { optional: true }).catch(() => {}); await sleep(500);
    await t.clickText('^Animals$'); await sleep(2500);
    for (const [q, nm] of CASES[c]) { await t.type('input', q, 'Search (species|animals)'); await sleep(2500); await t.clickWithin(nm, '^Add'); await sleep(1200); }
    await t.clickText('^Done$'); await sleep(800);
    const shut = async () => { await t.clickText('^Done$').catch(() => t.clickText('^Close$').catch(() => {})); await sleep(900); };
    if (c === 'badis') {
      await t.clickText('^Habitat'); await sleep(1500);
      await t.clickText('^Scarlet badis: plant densely'); await sleep(800);
      await t.shot(join(OUT, `${tag}-1-habitat-before.jpg`));
      rec(`${tag} before`, flat(await t.text()).slice(0, 900));
      await t.click('button[data-lifefix^="cover:plants"]'); await sleep(2000);
      rec(`${tag} after`, flat(await t.text()).slice(0, 900));
      await t.shot(join(OUT, `${tag}-2-habitat-after.jpg`));
      await shut(); await t.clickText('^Notes'); await sleep(1500); await t.shot(join(OUT, `${tag}-3-notes-after.jpg`)); rec(`${tag} notes`, flat(await t.text()).slice(0, 900));
    } else {
      await t.clickText('^Notes'); await sleep(1500); await t.shot(join(OUT, `${tag}-1-notes.jpg`)); rec(`${tag} notes`, flat(await t.text()).slice(0, 1400));
      const n = await t.page?.evaluate?.(() => [...document.querySelectorAll('[data-rowfix]')].map(x => x.dataset.rowfix + ':' + x.textContent).join(' | ')).catch?.(() => ''); rec(`${tag} rowfix buttons`, n ?? '');
      await t.click('button[data-rowfix="filter"]'); await sleep(1500); await t.shot(join(OUT, `${tag}-2-notes-filter-added.jpg`)); rec(`${tag} notes after filter`, flat(await t.text()).slice(0, 1400));
    }
  } catch (e) { rec(`${tag} ERROR`, e.message); } finally { b.close(); }
}
try {
  for (const c of Object.keys(CASES).filter(x => !process.env.CASE || x === process.env.CASE)) for (const view of [{ name: 'desktop', w: 1400, h: 1000, mobile: false }, { name: '412', w: 412, h: 900, mobile: true }].filter(v => !process.env.ONLY || v.name === process.env.ONLY)) await run(c, view);
} catch (e) { rec('ERROR', e.message); } finally {
  writeFileSync(join(OUT, 'log.json'), JSON.stringify(log, null, 1));
  try { unlinkSync(LOCK); } catch { /* gone */ }
  process.exit(0);
}
