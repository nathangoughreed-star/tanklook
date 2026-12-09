// QA14: deployed retest of R346 (owned filter/heater cost) and R348 (a: Discover preview vs accepted header, b: $41 override header vs line).
// node scripts/qa14-retest.mjs <url> <outDir>   (run at low priority via scripts/lowprio.ps1; one fresh disposable profile; real clicks)
import { join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const [url, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const NL = String.fromCharCode(10);
const flat = s => String(s ?? '').split(NL).join(' / ').replace(/\s+/g, ' ');
const top = t => t.ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^\\$\\d/.test((x.innerText || '').trim())); return b ? b.innerText.split(String.fromCharCode(10)).join(' ').replace(/[^\\x20-\\x7e]+/g, ' | ') : ''; })()`);
const PANEL = `(() => { const d = [...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0); const root = d[d.length - 1] || document.body; return { text: root.innerText, lines: [...root.querySelectorAll('[data-price-input]')].map(i => ({ key: i.getAttribute('data-price-input'), value: i.value })) }; })()`;
const panel = async (t, tag) => {
  await F.costOpen(t); await sleep(600);
  const o = await t.ev(PANEL);
  writeFileSync(join(out, `cost-${tag}.json`), JSON.stringify(o, null, 1)); await t.shot(join(out, `cost-${tag}.jpg`)); await F.costClose(t); return o;
};
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', typeof v === 'string' ? v : JSON.stringify(v)); };
const filtLine = txt => (txt.split(NL).map((l, i, a) => /Filtration|Filter/.test(l) ? l + ' ' + (a[i + 1] ?? '') : null).filter(Boolean)).join(' || ') || '(no filter line)';
const purchases = txt => flat(txt.split('COSTS MOST TO SET UP')[1] ?? '').slice(0, 500);
const b = await F.newBrowser('qa14', out);
try {
  const t = await F.openApp(b, url, 'Q'); rec('build', await t.build());
  await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
  const h0 = await top(t); const p0 = await panel(t, '0-blank'); rec('S0 blank 20 long header', h0); rec('S0 filter lines', filtLine(p0.text));
  await t.clickText('^Equipment$'); await sleep(2500);
  await t.clickWithin('Tetra Whisper IQ 20', '^Use$'); await sleep(2500);
  const h1 = await top(t); const p1 = await panel(t, '1-filter-use'); rec('S1 Use filter (not owned) header', h1); rec('S1 filter lines', filtLine(p1.text)); rec('S1 purchases', purchases(p1.text));
  await t.clickWithin('Tetra Whisper IQ 20', '^I own it$'); await sleep(2500);
  const h2 = await top(t); await t.shot(join(out, 'equipment-filter-owned.jpg')); const p2 = await panel(t, '2-filter-owned');
  rec('S2 filter owned header', h2); rec('S2 filter lines', filtLine(p2.text)); rec('S2 purchases', purchases(p2.text)); rec('S2 row owned pill', await t.ev(`/Owned . .0/.test(document.body.innerText)`));
  rec('S2 panel head', flat(p2.text).slice(0, 300));
  await t.clickWithin('Tetra Whisper IQ 20', '^Not mine$'); await sleep(2500); rec('S3 Not mine header (expect filter priced again)', await top(t));
  await t.clickWithin('Tetra Whisper IQ 20', '^I own it$'); await sleep(2500); rec('S3b owned again header', await top(t));
  // heater
  await t.clickLabel('^Temperature Control'); await sleep(700); await t.clickLabel('^Heater$'); await sleep(900);
  await t.clickWithin('AQUANEAT Adjustable Heater', '^Use$'); await sleep(2500); const h4 = await top(t); const p4 = await panel(t, '4-heater-use'); rec('H1 Use heater header', h4); rec('H1 heating lines', flat(p4.text).match(/Heat[^$]*\$\d+/g) ?? []);
  await t.clickWithin('AQUANEAT Adjustable Heater', '^I own it$'); await sleep(2500); const h5 = await top(t); const p5 = await panel(t, '5-heater-owned'); rec('H2 heater owned header', h5); rec('H2 heating lines', flat(p5.text).match(/Heat[^$]*\$\d+/g) ?? []); await t.shot(join(out, 'equipment-heater-owned.jpg'));
  await t.clickWithin('AQUANEAT Adjustable Heater', '^Not mine$'); await sleep(2500); rec('H3 heater Not mine header', await top(t));
  await t.clickWithin('AQUANEAT Adjustable Heater', '^I own it$'); await sleep(2500); rec('H3b heater owned again header', await top(t));
  await t.clickText('^Done$'); await sleep(800);
  await G.openLightKind(t); const L = await G.lightNames(t); const ln = L.find(n => !/reef|marine/i.test(n)) ?? L[0];
  await t.clickWithin(ln.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), '^Use$'); await sleep(1500); await t.clickText('^Done$'); await sleep(800); rec('light used', ln);
  await F.addSchool(t, 'neon tetra', 'Neon tetra', '^Add 8'); await sleep(1500);
  const dl = b.downloadDir;
  const stored = async tag => { const p = await F.downloadScene(t, dl, join(out, `design-${tag}.json`)); const T = G.T0(F.sceneJson(p)); return { filters: T.tech?.filters, heaters: T.tech?.heaters, gear: T.brief?.project?.gear }; };
  const hA = await top(t); const pA = await panel(t, '6-before-accept'); rec('A0 before-accept header', hA); rec('A0 filter lines', filtLine(pA.text)); rec('A0 purchases', purchases(pA.text)); rec('A0 stored', await stored('0-before'));
  // R348a: Discover whole tank preview vs Accept
  await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500); await t.clickText('^Show me three setups'); await G.waitIdle(t); await sleep(800);
  await t.click('.discover .gallery .card.gal:nth-child(1)'); await sleep(2500);
  const hPrev = await top(t); rec('R348a preview rows', await G.previewRows(t)); rec('R348a preview header', hPrev); rec('R348a discover text', flat(await G.discoverText(t)).slice(0, 900)); await t.shot(join(out, 'preview.jpg'));
  await sleep(3000); rec('R348a preview header +3s', await top(t));
  await t.click('.discover .dacts button', '^Apply$'); await sleep(2500);
  const hAcc = await top(t); await t.shot(join(out, 'accepted.jpg')); const pAcc = await panel(t, '7-accepted'); rec('R348a accepted header', hAcc); rec('A1 filter lines', filtLine(pAcc.text)); rec('A1 purchases', purchases(pAcc.text)); rec('A1 stored', await stored('1-accepted'));
  rec('R348a summary', `before ${hA} | preview ${hPrev} | accepted ${hAcc}`);
  await t.click('button', '^Undo$'); await sleep(2000); rec('U undo header', await top(t)); await t.click('button', '^Redo$', { optional: true }); await sleep(2000); rec('U redo header', await top(t));
  // R348b: override
  const cur = await panel(t, '8-pre-override'); const lightKey = cur.lines.map(k => k.key).find(k => /light|lamp/i.test(k)); rec('R348b override key', lightKey);
  const lineOf = txt => flat(txt.split('COSTS MOST TO SET UP')[1] ?? '').match(/Light[^$]*\$\d+/)?.[0];
  const hB = await top(t); rec('R348b before: header / light line', `${hB} / ${lineOf(cur.text)}`);
  await F.costOpen(t); await F.setPrice(t, lightKey, '41'); await sleep(1200); const mid = await t.ev(PANEL); await t.shot(join(out, 'cost-9-override-open.jpg')); await F.costClose(t); await sleep(1500);
  const hO = await top(t); const pO = await panel(t, '9-after-override');
  rec('R348b after: header / light line', `${hO} / ${lineOf(pO.text)}`); rec('R348b open-panel head', flat(mid.text).slice(0, 700)); rec('R348b input rows', pO.lines.filter(l => l.key === lightKey));
  const pre = await stored('2-pre-reload'); await t.goto(url); await sleep(2000); const hL = await top(t); const post = await stored('3-post-reload'); const pL = await panel(t, '10-reload');
  rec('RL reload header (pre-reload was ' + hO + ')', hL); rec('RL stored equal', JSON.stringify(pre) === JSON.stringify(post)); rec('RL filter lines', filtLine(pL.text)); rec('console', F.quietConsole(t).slice(0, 5));
} catch (e) { rec('ERROR', String(e.stack ?? e).slice(0, 600)); } finally { writeFileSync(join(out, 'log.json'), JSON.stringify(log, null, 1)); b.close(); }
process.exit(0);
