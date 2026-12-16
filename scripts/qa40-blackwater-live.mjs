// QA40: house example "blackwater" with System Evaluation open (fix buttons, no stand warning). Holds the browser lock.
// Usage: URL=https://tanklook.com/ node scripts/qa40-blackwater-live.mjs
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4440/', OUT = 'research/screens/QA40'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA40bw');
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const b = await F.newBrowser('qa40-bw', OUT);
try {
  const t = await b.tab('about:blank', { w: 1400, h: 1000, mobile: false, label: 'bw', inject: [] });
  await t.goto(base + '?checkmgr=1'); await sleep(7000);
  await t.clickText('Example tanks'); await sleep(2000); console.log('ex', flat(await t.text()).slice(0, 900)); await t.clickText('lackwater'); await sleep(6000);
  console.log('home', flat(await t.text()).slice(0, 600));
  await t.clickText('^System Evaluation|System Evaluation').catch(e => console.log('no pill', e.message)); await sleep(2000);
  await t.shot(join(OUT, 'blackwater-live-1-system.jpg'));
  console.log('system', flat(await t.text()).slice(0, 2500));
} catch (e) { console.log('ERROR', e.message); } finally { b.close(); try { unlinkSync(LOCK); } catch {} process.exit(0); }
