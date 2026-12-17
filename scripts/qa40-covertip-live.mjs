// QA40: scarlet badis Cover tip with "Why" opened in System Evaluation. Holds the browser lock. URL=https://tanklook.com/ node scripts/qa40-covertip-live.mjs
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const base = process.env.URL ?? 'http://localhost:4440/', OUT = 'research/screens/QA40'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA40ct');
const b = await F.newBrowser('qa40-ct', OUT);
try {
  const t = await b.tab('about:blank', { w: 1400, h: 1000, mobile: false, label: 'ct', inject: [] });
  await t.goto(base + '?checkmgr=1'); await sleep(7000);
  await t.clickText('Blank tank'); await sleep(800); await t.clickText('^Freshwater'); await sleep(1500); await t.clickText('^Dismiss$', { optional: true }).catch(() => {}); await sleep(500);
  await t.clickText('^Animals$'); await sleep(2500);
  await t.type('input', 'scarlet badis', 'Search (species|animals)'); await sleep(2500); await t.clickWithin('Scarlet badis', '^Add'); await sleep(1200);
  await t.clickText('^Done$'); await sleep(800);
  await t.clickText('^System Evaluation'); await sleep(1800);
  await t.ev(`document.querySelectorAll('[data-system-modal] summary').forEach(s => { if (!s.closest('details').open) s.click(); })`); await sleep(1000);
  await t.shot(join(OUT, 'covertip-live-1.jpg'));
  console.log((await t.text()).split(String.fromCharCode(10)).filter(x => /cover|moss|territor/i.test(x)).join(' | ').slice(0, 900));
} catch (e) { console.log('ERROR', e.message); } finally { b.close(); try { unlinkSync(LOCK); } catch {} process.exit(0); }
