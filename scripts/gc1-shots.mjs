// GC1 (R376): the Plants card on a small planted tank (stem plants that like CO2) before and after the optional baking-soda CO2 kit, a red-stem nano tank (pressurized stays the answer),
// and the cost drawer rows (minutes, monthly). Desktop and 412 px. Holds %TEMP%/gb-browser-c38.lock. Usage: URL=http://localhost:4439/ node scripts/gc1-shots.mjs
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4439/', OUT = 'research/screens/GC1'; mkdirSync(OUT, { recursive: true });
import { browserSlot } from 'file:///C:/Users/nreed/Glass-Box-c41/scripts/lib/browser-lock.mjs';
const nl = String.fromCharCode(10), flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
const release = await browserSlot('GC1');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 1500)); };
const CASES = { stem: ['stem', '^\\s*i?\\s*Stem plant', '10 gallon', 'Optional: add a baking-soda'], big: ['stem', '^\\s*i?\\s*Stem plant', '40 gallon breeder', 'Optional: add 3 baking-soda'], red: ['red', '^\\s*i?\\s*Red stem plant', '10 gallon', 'Add CO2 system'] };
async function run(c, view) {
  const tag = `${c}-${view.name}`, b = await F.newBrowser('gc1-' + tag, OUT);
  try {
    const t = await b.tab('about:blank', { w: view.w, h: view.h, mobile: view.mobile, label: tag, inject: [] });
    await t.goto(base); await sleep(7000);
    await F.blankFresh(t); await t.clickText('^Dismiss$', { optional: true }).catch(() => {}); await sleep(500);
    const [q, nm, tankQ, btn] = CASES[c];
    await F.pickTank(t, tankQ, tankQ.split(' ').slice(0, 2).join('.*'));
    await t.clickText('^Plants$'); await sleep(1500);
    await t.type('input', q, 'Search'); await sleep(1500);
    await t.clickWithin(nm, '^Add$'); await sleep(1500);
    if (view.mobile) { await t.clickText('placed').catch(() => {}); await sleep(1200); await t.ev('document.querySelector(".pnacts,.pncard")?.scrollIntoView({block:"center"})').catch(() => {}); await sleep(500); }
    await t.shot(join(OUT, `${tag}-1-plants-before.jpg`)); rec(`${tag} before`, flat(await t.text()).slice(0, 1500));
    await t.clickText(btn); await sleep(2000);
    await t.shot(join(OUT, `${tag}-2-plants-after.jpg`)); rec(`${tag} after`, flat(await t.text()).slice(0, 1500));
    await t.clickText('^Equipment$').catch(() => {}); await sleep(1500); await t.shot(join(OUT, `${tag}-4-equipment.jpg`)); rec(`${tag} equipment`, flat(await t.text()).slice(0, 1800)); await t.clickText('^Done$').catch(() => {}); await sleep(600);
    await t.clickText('^\\$\\d'); await sleep(1800); await t.shot(join(OUT, `${tag}-3-cost.jpg`)); rec(`${tag} cost`, flat(await t.text()).slice(0, 2500));
  } catch (e) { rec(`${tag} ERROR`, e.message); } finally { b.close(); }
}
try {
  for (const c of Object.keys(CASES).filter(x => !process.env.CASE || x === process.env.CASE)) for (const view of [{ name: 'desktop', w: 1400, h: 1000, mobile: false }, { name: '412', w: 412, h: 900, mobile: true }].filter(v => !process.env.ONLY || v.name === process.env.ONLY)) await run(c, view);
} catch (e) { rec('ERROR', e.message); } finally {
  writeFileSync(join(OUT, 'log.json'), JSON.stringify(log, null, 1));
  try { release(); } catch { /* gone */ }
  process.exit(0);
}
