// QA39: pictures of the Plan sheet and the report (before / after the colour rule), from the html test/qa39-shots-gen.test.ts writes (QA39_OUT=research/screens/QA39/<before|after>).
// Holds %TEMP%/gb-browser-c38.lock. Usage: node scripts/qa39-shots.mjs
import { join, resolve } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const OUT = 'research/screens/QA39'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA39');
try {
  for (const view of [{ name: 'desktop', w: 1100, h: 2600, mobile: false }, { name: '412', w: 412, h: 4200, mobile: true }]) {
    const b = await F.newBrowser('qa39-' + view.name, OUT);
    try {
      for (const when of ['before', 'after']) for (const c of ['heater-missing', 'predator-prey']) for (const what of ['plan', 'report']) {
        const t = await b.tab('about:blank', { w: view.w, h: view.h, mobile: view.mobile, label: `${when}-${c}-${what}`, inject: [] });
        await t.goto('file:///' + resolve(OUT, when, `${c}-${what}.html`).split('\\').join('/')); await sleep(1500);
        await t.shot(join(OUT, `${c}-${what}-${view.name}-${when}.jpg`));
      }
    } finally { b.close(); }
  }
} catch (e) { console.log('ERROR', e.message); } finally { try { unlinkSync(LOCK); } catch { /* gone */ } process.exit(0); }
