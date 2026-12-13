// QA35: ?needwarn is the default now (no URL flag). Betta in an empty fresh tank (add, Notes, add heater, Notes), a clownfish in an empty marine tank, (a land tank is not offered by the Blank tank door, so none); desktop and 412 px.
// Holds %TEMP%/gb-browser-c38.lock. Usage: URL=http://localhost:4435/ node scripts/qa35-shots.mjs   (ONLY=412 or CASE=betta|clown|land)
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4435/', OUT = 'research/screens/QA35'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
const nl = String.fromCharCode(10), flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA35');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 900)); };
const CASES = {
  betta: { water: '^Freshwater', q: 'betta', nm: 'Betta', heater: true },
  clown: { water: '^Saltwater', q: 'clownfish', nm: 'clown', heater: false },
};
async function run(c, view) {
  const k = CASES[c], tag = `${c}-${view.name}`, b = await F.newBrowser('qa35-' + tag, OUT);
  try {
    const t = await b.tab('about:blank', { w: view.w, h: view.h, mobile: view.mobile, label: tag, inject: [] });
    await t.goto(base); await sleep(7000);
    await t.clickText('Blank tank'); await sleep(800);
    rec(`${tag} start buttons`, (await t.buttons()).slice(0, 30).join(' | '));
    if (k.water) await t.clickText(k.water); else await t.clickText('Land|Terrarium|Reptile', { optional: true }).catch(() => {});
    await sleep(1500); await t.clickText('^Dismiss$', { optional: true }).catch(() => {}); await sleep(500);
    await t.clickText('^Animals$'); await sleep(2500); await t.type('input', k.q, 'Search (species|animals)'); await sleep(1500); await t.clickWithin(k.nm, '^Add'); await sleep(900);
    const msg = flat(await t.text()); rec(`${tag} after add (heads up?)`, (/Heads up.*?removed\./.exec(msg) ?? ['none'])[0]);
    await t.shot(join(OUT, `${tag}-0-headsup.jpg`)); await t.clickText('^Done$'); await sleep(800);
    rec(`${tag} buttons after add`, (await t.buttons()).filter(x => /^Habitat|^Notes|^\$\d/.test(x)).join(' | '));
    const shut = async () => { await t.clickText('^Done$').catch(() => t.clickText('^Close$').catch(() => {})); await sleep(900); };
    const notes = async n => { await t.clickText('^Notes'); await sleep(1500); rec(`${tag} notes ${n}`, flat(await t.text()).slice(0, 1600)); await t.shot(join(OUT, `${tag}-${n === 'before' ? '1-added-notes' : '2-heater-added-notes'}.jpg`)); await shut(); };
    await notes('before');
    if (k.heater) {
      await t.clickText('^Habitat'); await sleep(1500);
      await t.clickText('^Heater not chosen'); await sleep(800);
      await t.click('button[data-lifefix="life:heater"]'); await sleep(1500);
      await shut(); await notes('after');
    }
    await t.clickText('^Habitat'); await sleep(1500); await t.shot(join(OUT, `${tag}-3-habitat.jpg`));
    rec(`${tag} habitat`, flat(await t.text()).slice(0, 1100));
  } catch (e) { rec(`${tag} ERROR`, e.message); } finally { b.close(); }
}
try {
  for (const c of Object.keys(CASES).filter(x => !process.env.CASE || x === process.env.CASE)) for (const view of [{ name: 'desktop', w: 1400, h: 1000, mobile: false }, { name: '412', w: 412, h: 900, mobile: true }].filter(v => !process.env.ONLY || v.name === process.env.ONLY)) await run(c, view);
} catch (e) { rec('ERROR', e.message); } finally {
  writeFileSync(join(OUT, 'log.json'), JSON.stringify(log, null, 1));
  try { unlinkSync(LOCK); } catch { /* gone */ }
  process.exit(0);
}
