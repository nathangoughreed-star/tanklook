// QA40 (R367): scarlet badis + croaking + sparkling gourami in a new empty tank: Habitat check Environment before and after the plant fix; the Notes drawer with the row fixes (betta: heater, filter). Desktop and 412 px.
// Holds %TEMP%/gb-browser-c38.lock. Usage: URL=http://localhost:4440/ node scripts/qa40-shots.mjs   (ONLY=412 or CASE=badis|betta)
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4440/', OUT = 'research/screens/QA40'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
const nl = String.fromCharCode(10), flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA40');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 1200)); };
const CASES = { badis: [['scarlet badis', 'Scarlet badis'], ['croaking gourami', 'Croaking'], ['sparkling gourami', 'Sparkling']], betta: [['betta', 'Betta']] };
async function run(c, view) {
  const tag = `${c}-${view.name}`, b = await F.newBrowser('qa40-' + tag, OUT);
  try {
    const t = await b.tab('about:blank', { w: view.w, h: view.h, mobile: view.mobile, label: tag, inject: [] });
    await t.goto(base + '?checkmgr=1'); await sleep(7000);
    await t.clickText('Blank tank'); await sleep(800); await t.clickText('^Freshwater'); await sleep(1500); await t.clickText('^Dismiss$', { optional: true }).catch(() => {}); await sleep(500);
    await t.clickText('^Animals$'); await sleep(2500);
    for (const [q, nm] of CASES[c]) { await t.type('input', q, 'Search (species|animals)'); await sleep(2500); await t.clickWithin(nm, '^Add'); await sleep(1200); }
    await t.clickText('^Done$'); await sleep(800);
    const shut = async () => { await t.clickText('^Done$').catch(() => t.clickText('^Close$').catch(() => {})); await sleep(900); };
    await t.clickText('^System Evaluation'); await sleep(1800);
    await t.shot(join(OUT, `${tag}-1-system.jpg`)); rec(`${tag} system`, flat(await t.text()).slice(0, 1600));
    const btn = await t.ev(`(() => { const b = document.querySelector('aside.drawer [data-fix]'); return b ? b.dataset.fix + ':' + b.textContent : ''; })()`); rec(`${tag} first fix button`, btn);
    if (btn) { await t.ev(`document.querySelector('aside.drawer [data-fix]')?.click()`); await sleep(2500); await t.shot(join(OUT, `${tag}-2-after-fix.jpg`)); rec(`${tag} after fix`, flat(await t.text()).slice(0, 1600)); }
  } catch (e) { rec(`${tag} ERROR`, e.message); } finally { b.close(); }
}
try {
  for (const c of Object.keys(CASES).filter(x => !process.env.CASE || x === process.env.CASE)) for (const view of [{ name: 'desktop', w: 1400, h: 1000, mobile: false }, { name: '412', w: 412, h: 900, mobile: true }].filter(v => !process.env.ONLY || v.name === process.env.ONLY)) await run(c, view);
} catch (e) { rec('ERROR', e.message); } finally {
  writeFileSync(join(OUT, 'log.json'), JSON.stringify(log, null, 1));
  try { unlinkSync(LOCK); } catch { /* gone */ }
  process.exit(0);
}
