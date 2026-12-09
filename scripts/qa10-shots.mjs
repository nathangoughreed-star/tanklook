// QA10 (R344): shots of the Discover preview's per-component equipment lines, desktop and 390 px. Usage: node scripts/qa10-shots.mjs (serves dist/ on 5733)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './dqa-lib.mjs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F; const OUT = 'research/screens/QA10'; mkdirSync(OUT, { recursive: true });
const srv = await serve('dist', 5733), log = [];
const b = await F.newBrowser('qa10', OUT);
try {
  const t = await F.openApp(b, 'http://127.0.0.1:5733/', 'q');
  await G.fixture20(t);
  await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500);
  await t.clickText('^Show me three setups'); await G.waitIdle(t);
  log.push({ mode: 'whole', rows: await G.previewRows(t) });
  await t.ev(`(document.querySelector('.discover .card.preview')||document.body).scrollIntoView({block:'center'})`); await sleep(400);
  await t.shot(join(OUT, 'desktop-whole-tank.jpg'));
  await t.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await sleep(1200);
  await t.ev(`(document.querySelector('.discover .card.preview')||document.body).scrollIntoView({block:'center'})`); await sleep(400);
  await t.shot(join(OUT, '390-whole-tank.jpg'));
  log.push({ overflow390: await t.ev(`document.documentElement.scrollWidth > 390 ? 'horizontal overflow ' + document.documentElement.scrollWidth : 'fits 390'`) });
} catch (e) { log.push({ error: String(e.message).slice(0, 300) }); } finally { b.close(); }
writeFileSync(join(OUT, 'rows.json'), JSON.stringify(log, null, 1)); srv.close(); process.exit(0);
