// QA34: betta in an empty tank, ?needwarn off vs on, desktop and 412 px. Add the betta, open Notes (the warning), add a heater, open Notes again (heater line gone).
// Holds %TEMP%/gb-browser-c38.lock. Usage: URL=http://localhost:4434/ node scripts/qa34-shots.mjs   (scripts/lowprio.ps1 on the shared machine)
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4434/', OUT = 'research/screens/QA34'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
const nl = String.fromCharCode(10), flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA34');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 700)); };
async function run(on, view) {
  const tag = `${on ? 'on' : 'off'}-${view.name}`, b = await F.newBrowser('qa34-' + tag, OUT);
  try {
    const t = await b.tab('about:blank', { w: view.w, h: view.h, mobile: view.mobile, label: tag, inject: [] });
    await t.goto(base + (on ? '?needwarn' : '')); await sleep(7000);
    await F.blankFresh(t); await t.clickText('^Dismiss$', { optional: true }).catch(() => {}); await sleep(500);
    await F.addSchool(t, 'betta', 'Betta', '^Add');
    rec(`${tag} buttons after add`, (await t.buttons()).filter(x => /^Habitat|^Notes|^\$\d/.test(x)).join(' | '));
    const shut = async () => { await t.clickText('^Done$').catch(() => t.clickText('^Close$').catch(() => {})); await sleep(900); };
    const notes = async n => { await t.clickText('^Notes'); await sleep(1500); rec(`${tag} notes ${n}`, flat(await t.text()).slice(0, 1500)); await t.shot(join(OUT, `${tag}-${n === 'before' ? '1-betta-notes' : '2-heater-added-notes'}.jpg`)); await shut(); };
    await notes('before');
    await t.clickText('^Habitat'); await sleep(1500);
    await t.clickText('^Heater not chosen'); await sleep(800);
    await t.click('button[data-lifefix="life:heater"]'); await sleep(1500);
    await shut();
    await notes('after');
    await t.clickText('^Habitat'); await sleep(1500); await t.shot(join(OUT, `${tag}-3-habitat.jpg`));
    rec(`${tag} habitat`, flat(await t.text()).slice(0, 1100));
  } catch (e) { rec(`${tag} ERROR`, e.message); } finally { b.close(); }
}
try {
  for (const on of [false, true]) for (const view of [{ name: 'desktop', w: 1400, h: 1000, mobile: false }, { name: '412', w: 412, h: 900, mobile: true }].filter(v => !process.env.ONLY || v.name === process.env.ONLY)) await run(on, view);
} catch (e) { rec('ERROR', e.message); } finally {
  writeFileSync(join(OUT, process.env.ONLY ? `log-${process.env.ONLY}.json` : 'log.json'), JSON.stringify(log, null, 1));
  try { unlinkSync(LOCK); } catch { /* gone */ }
  process.exit(0);
}
