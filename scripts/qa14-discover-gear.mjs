// QA14 / R344 retest: Discover whole-tank preview gear lines vs the accepted export. Scenario: 20 long, filter and heater in use (NOT owned, NOT locked), default light, one school.
// node scripts/qa14-discover-gear.mjs <url> <outDir>   (low priority via scripts/lowprio.ps1)
import { join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const [url, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const NL = String.fromCharCode(10);
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', typeof v === 'string' ? v : JSON.stringify(v)); };
const top = t => t.ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^\\$\\d/.test((x.innerText || '').trim())); return b ? b.innerText.split(String.fromCharCode(10)).join(' ').replace(/[^\\x20-\\x7e]+/g, ' | ') : ''; })()`);
const b = await F.newBrowser('qa14g', out); const dl = b.downloadDir;
const keep = s => { const T = G.T0(s); return { light: T.light, filters: T.tech?.filters, heaters: T.tech?.heaters, rows: T.tech?.rows, feed: T.grow?.feed, gear: T.brief?.project?.gear }; };
try {
  const t = await F.openApp(b, url, 'G'); rec('build', await t.build());
  await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
  await F.setFilterHeater(t);
  await F.addSchool(t, 'neon tetra', 'Neon tetra', '^Add 8'); await sleep(1000);
  const d0 = await F.downloadScene(t, dl, join(out, 'design-0-before.json')); rec('before', keep(F.sceneJson(d0))); rec('header before', await top(t));
  await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500); await t.clickText('^Show me three setups'); await G.waitIdle(t); await sleep(800);
  const n = await t.ev(`document.querySelectorAll('.discover .gallery .card.gal').length`); rec('gallery cards', n);
  const cards = await G.galleryCards(t); rec('gallery card text (with +N more)', cards);
  for (let i = 1; i <= Math.min(n, 3); i++) {
    await t.click(`.discover .gallery .card.gal:nth-child(${i})`); await sleep(2000);
    rec(`card ${i} preview rows`, await G.previewRows(t)); rec(`card ${i} header while previewed`, await top(t)); await t.shot(join(out, `preview-card${i}.jpg`));
  }
  await t.click('.discover .gallery .card.gal:nth-child(1)'); await sleep(1500);
  const rows = await G.previewRows(t); rec('apply card 1 rows', rows);
  await t.click('.discover .dacts button', '^Apply$'); await sleep(2500);
  const d1 = await F.downloadScene(t, dl, join(out, 'design-1-accepted.json')); rec('after', keep(F.sceneJson(d1))); rec('header after', await top(t));
  await t.click('button', '^Undo$'); await sleep(1500); rec('header after undo', await top(t));
  rec('console', F.quietConsole(t).slice(0, 5));
} catch (e) { rec('ERROR', String(e.stack ?? e).slice(0, 600)); } finally { writeFileSync(join(out, 'log.json'), JSON.stringify(log, null, 1)); b.close(); }
process.exit(0);
