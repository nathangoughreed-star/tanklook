// QA16: deployed retest of QA15 (R349 gear follows Apply / Undo / Redo, R348b line vs header on a price override, R344 "no light (room light only)").
// node scripts/qa16-retest.mjs <url> <outDir>   (one fresh disposable profile per run; real clicks; run via scripts/lowprio.ps1)
import { join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const [url, out, variant] = process.argv.slice(2); const OWN = variant !== 'notowned';   // notowned: filter and heater in use but not owned, so a proposal may replace them (R349 replaced-gear path) mkdirSync(out, { recursive: true });
const NL = String.fromCharCode(10);
const flat = s => String(s ?? '').split(NL).join(' / ').replace(/\s+/g, ' ');
const top = t => t.ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^\\$\\d/.test((x.innerText || '').trim())); return b ? b.innerText.split(String.fromCharCode(10)).join(' ').replace(/[^\\x20-\\x7e]+/g, ' | ') : ''; })()`);
const usd = s => { const m = String(s ?? '').replace(/,/g, '').match(/\$(\d+)/); return m ? +m[1] : NaN; };
const PANEL = `(() => { const d = [...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0); const root = d[d.length - 1] || document.body; return { text: root.innerText, lines: [...root.querySelectorAll('[data-price-input]')].map(i => ({ key: i.getAttribute('data-price-input'), value: i.value })) }; })()`;
const panel = async (t, tag) => { await F.costOpen(t); await sleep(600); const o = await t.ev(PANEL); writeFileSync(join(out, `cost-${tag}.json`), JSON.stringify(o, null, 1)); await t.shot(join(out, `cost-${tag}.png`)); await F.costClose(t); return o; };
const lineOf = txt => flat((txt.split('COSTS MOST TO SET UP')[1] ?? '').split('SWAPS THAT LOWER IT')[0]).match(/Light[^$]*\$[\d,]+/)?.[0];
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', typeof v === 'string' ? v : JSON.stringify(v)); };
const res = {}; const check = (k, ok, note = '') => { res[k] = ok === null ? 'BLOCKED' : ok ? 'PASS' : 'FAIL'; rec('CHECK ' + k, `${res[k]} ${note}`); };
const b = await F.newBrowser('qa16', out); const dl = b.downloadDir;
const facts = s => {
  const T = G.T0(s); const g = T.brief?.project?.gear ?? {}; const u = k => (T.tech?.[k === 'filter' ? 'filters' : 'heaters'] ?? [])[0];
  const o = {}; for (const p of ['filter', 'heater']) { const un = u(p); o[p] = { use: g[p]?.use, ownedList: g[p]?.owned, product: un?.product, unitOwned: !!un?.owned }; }
  o.light = { use: g.light?.use, product: T.light?.product, ownedList: g.light?.owned, unitOwned: !!T.light?.owned }; return o;
};
const consistent = f => ['filter', 'heater', 'light'].every(p => f[p].use === undefined || ((f[p].use === f[p].product || String(f[p].use).startsWith('own:')) && f[p].unitOwned === !!(f[p].ownedList ?? []).includes(f[p].use)));
try {
  const t = await F.openApp(b, url, 'R'); rec('build', await t.build());
  await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
  await t.clickText('^Equipment$'); await sleep(2500);
  await t.clickWithin('Tetra Whisper IQ 20', '^Use$'); await sleep(2600); if (OWN) { await t.clickWithin('Tetra Whisper IQ 20', '^I own it$'); await sleep(2600); }
  await t.clickLabel('^Temperature Control'); await sleep(700); await t.clickLabel('^Heater$'); await sleep(900);
  await t.clickWithin('AQUANEAT Adjustable Heater', '^Use$'); await sleep(2600); if (OWN) { await t.clickWithin('AQUANEAT Adjustable Heater', '^I own it$'); await sleep(2600); }
  await t.clickText('^Done$'); await sleep(800);
  await F.addSchool(t, 'neon tetra', 'Neon tetra', '^Add 8'); await sleep(1500);
  const snap = async tag => { const p = await F.downloadScene(t, dl, join(out, `design-${tag}.json`)); return facts(F.sceneJson(p)); };
  const f0 = await snap('0-before'); rec('before', f0); rec('header before', await top(t));
  await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500); await t.clickText('^Show me three setups'); await G.waitIdle(t); await sleep(800);
  const n = await t.ev(`document.querySelectorAll('.discover .gallery .card.gal').length`); rec('gallery cards', n);
  const allRows = [];
  for (let i = 1; i <= Math.min(n, 3); i++) { await t.click(`.discover .gallery .card.gal:nth-child(${i})`); await sleep(2200); const r = await G.previewRows(t); allRows.push(...r); rec(`card ${i} rows`, r); await t.shot(join(out, `preview-card${i}.png`)); }
  const lightRows = allRows.filter(r => /^Light/i.test(r));
  // (d) R344
  check('d_no_light_label', lightRows.length === 0 ? null : lightRows.some(r => /no light \(room light only\)/.test(r)) && !allRows.some(r => /\b0 W\b/.test(r)), JSON.stringify(lightRows));
  await t.click('.discover .gallery .card.gal:nth-child(1)'); await sleep(1500);
  await t.click('.discover .dacts button', '^Apply$'); await sleep(2800);
  await t.shot(join(out, 'accepted.png'));
  const f1 = await snap('1-applied'); rec('applied', f1); rec('header applied', await top(t));
  const changed = ['filter', 'heater', 'light'].filter(p => f0[p].product !== f1[p].product);
  rec('parts changed by the proposal', changed);
  check('a_apply_gear_matches', consistent(f1) && changed.every(p => f1[p].use === f1[p].product), JSON.stringify({ changed, f1 }));
  await t.click('button', '^Undo$'); await sleep(2800); const fU = await snap('2-undo'); rec('undo', fU); rec('header undo', await top(t));
  await t.click('button', '^Redo$'); await sleep(2800); const fR = await snap('3-redo'); rec('redo', fR); rec('header redo', await top(t));
  check('b_undo_redo', JSON.stringify(fU) === JSON.stringify(f0) && consistent(fU) && JSON.stringify(fR) === JSON.stringify(f1) && consistent(fR), 'undo==before ' + (JSON.stringify(fU) === JSON.stringify(f0)) + '; redo==applied ' + (JSON.stringify(fR) === JSON.stringify(f1)));
  // (c) R348b
  const cur = await panel(t, '4-pre-override'); const key = cur.lines.map(k => k.key).find(k => /light|lamp/i.test(k)); rec('override key', key);
  const hB = usd(await top(t)); const lB = usd(lineOf(cur.text)); rec('before header / line', [hB, lB, lineOf(cur.text)]);
  if (!key || isNaN(lB)) check('c_line_header_delta', null, 'no light key or no Light line in costs-most list');
  else {
    await F.costOpen(t); await F.setPrice(t, key, '41'); await sleep(1200); await F.costClose(t); await sleep(2600);
    const hA = usd(await top(t)); const p2 = await panel(t, '5-after-override'); const lA = usd(lineOf(p2.text)); rec('after header / line', [hA, lA, lineOf(p2.text)]);
    const dH = hA - hB, dL = lA - lB; check('c_line_header_delta', Math.abs(dH - dL) <= 1 && dH !== 0, `header ${hB}->${hA} (${dH}); line ${lB}->${lA} (${dL})`);
  }
  rec('console', F.quietConsole(t).slice(0, 5));
} catch (e) { rec('ERROR', String(e.stack ?? e).slice(0, 600)); } finally { rec('RESULT', res); writeFileSync(join(out, 'log.json'), JSON.stringify(log, null, 1)); b.close(); }
process.exit(0);
