// QA40: green spotted puffer on screen: the picker card and System Evaluation, freshwater and saltwater blank tanks. Holds the browser lock.
// Usage: URL=https://tanklook.com/ node scripts/qa40-puffer.mjs
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4440/', OUT = 'research/screens/QA40'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
const nl = String.fromCharCode(10), flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA40p');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 1500)); };
async function run(water) {
  const tag = `puffer-${water}${process.env.TANK ? '-big' : ''}`, b = await F.newBrowser('qa40-' + tag, OUT);
  try {
    const t = await b.tab('about:blank', { w: 1400, h: 1000, mobile: false, label: tag, inject: [] });
    await t.goto(base + '?checkmgr=1'); await sleep(7000);
    await t.clickText('Blank tank'); await sleep(800); await t.clickText(water === 'fresh' ? '^Freshwater' : '^(Saltwater|Marine|Salt)'); await sleep(1500); await t.clickText('^Dismiss$', { optional: true }).catch(() => {}); await sleep(500);
    if (water === 'fresh' && process.env.TANK) { await F.pickTank(t, process.env.TANK, process.env.TANK); }
    await t.clickText('^Animals$'); await sleep(2500);
    await t.type('input', 'green spotted puffer', 'Search (species|animals)'); await sleep(2500);
    await t.shot(join(OUT, `${tag}-1-picker.jpg`)); rec(`${tag} picker`, flat(await t.text()).slice(0, 1500));
    await t.clickWithin('Green spotted', '^Add').catch(e => rec(`${tag} add failed`, e.message)); await sleep(1500);
    await t.clickText('^Done$'); await sleep(800);
    await t.shot(join(OUT, `${tag}-2-tank.jpg`));
    await t.clickText('^System Evaluation').catch(e => rec(`${tag} no pill`, e.message)); await sleep(1800);
    await t.shot(join(OUT, `${tag}-3-system.jpg`)); rec(`${tag} system`, flat(await t.text()).slice(0, 1500));
  } catch (e) { rec(`${tag} ERROR`, e.message); } finally { b.close(); }
}
try { for (const w of (process.env.WATERS ?? 'fresh,salt').split(',')) await run(w); } catch (e) { rec('ERROR', e.message); } finally {
  writeFileSync(join(OUT, 'log-puffer.json'), JSON.stringify(log, null, 1));
  try { unlinkSync(LOCK); } catch { /* gone */ }
  process.exit(0);
}
