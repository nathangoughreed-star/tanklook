// CH2 block 2 visual checks on a live (or served) build. One headless Edge at a time; hold %TEMP%\gb-browser-c38.lock while this runs.
//   node scripts/ch2b-visual.mjs <v1|v2|v3|all> [--url https://tanklook.com/]
// V1 ?propcost header + cost drawer during a Discover preview (desktop, 412 wide); V2 QA19 confirm on a kit tank; V3 Animals picker at 412x915 on Slow 4G.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const which = a[0] ?? 'all', URL_ = arg('url', 'https://tanklook.com/');
const OUT = 'research/screens/CH2'; mkdirSync(OUT, { recursive: true });
const log = {}; const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const clip = async (t, path, c, scale = 1) => { const r = await t.send('Page.captureScreenshot', { format: 'jpeg', quality: 55, clip: { ...c, scale } }); writeFileSync(path, Buffer.from(r.data, 'base64')); };
const topCost = t => t.ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^\\$\\d/.test((x.innerText || '').trim())); return b ? b.innerText.replace(/\\n/g, ' ') : ''; })()`);
const headerText = t => t.ev(`(document.querySelector('header') || document.body).innerText`);

async function v1(w, h, mobile, tag) {
  const b = await F.newBrowser('ch2-v1-' + tag, OUT);
  try {
    const t = await F.openApp(b, URL_ + '?propcost', 'v1' + tag, { viewport: { w, h, mobile } });
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
    try { await F.addSchool(t, 'neon tetra', 'Neon tetra', 'Add'); } catch (e) { log[`V1 ${tag} add-fish`] = String(e.message).slice(0, 200); await t.shot(join(OUT, `V1-${tag}-addfish-fail.jpg`)); await t.clickText('^Done$', { optional: true }); await sleep(800); }
    const before = await topCost(t); log[`V1 ${tag} header before`] = before;
    await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500);
    await t.clickText('^Show me three setups'); await G.waitIdle(t); await sleep(600);
    await t.click('.discover .gallery .card.gal:nth-child(1)'); await sleep(3000);
    log[`V1 ${tag} header during preview`] = flat(await headerText(t)).slice(0, 400);
    log[`V1 ${tag} preview text`] = flat(await G.discoverText(t)).slice(0, 500);
    await t.shot(join(OUT, `V1-${tag}-preview-full.jpg`));
    log[`V1 ${tag} check strip`] = flat(await t.ev(`(document.querySelector('.checkstrip') || {}).innerText || ''`)).slice(0, 300);
    await clip(t, join(OUT, `V1-${tag}-header.jpg`), mobile ? { x: 0, y: h - 150, width: w, height: 150 } : { x: 0, y: 0, width: w, height: 110 });
    await t.click('header button, .checkstrip button', '\\$\\d'); await sleep(1500);
    log[`V1 ${tag} drawer`] = flat(await t.ev(`(() => { const d = [...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0); return (d[d.length - 1] || document.body).innerText; })()`)).slice(0, 900);
    await t.shot(join(OUT, `V1-${tag}-drawer.jpg`));
    log[`V1 ${tag} console`] = G.quietConsole?.(t) ?? t.console.slice(0, 5);
  } catch (e) { log[`V1 ${tag} ERROR`] = String(e.message).slice(0, 300); } finally { b.close(); }
}

async function v2() {
  const b = await F.newBrowser('ch2-v2', OUT);
  try {
    const t = await F.openApp(b, URL_, 'v2', { inject: [`window.__confirms = []; window.__answer = false; window.confirm = m => { window.__confirms.push(String(m)); return window.__answer; };`], viewport: { w: 1400, h: 1000 } });
    await F.blankFresh(t);
    await t.clickText('^Tank$'); await sleep(800); await t.clickText('Change…'); await sleep(800);
    await t.type('input', 'flex', 'Search tanks'); await sleep(1800); await t.shot(join(OUT, 'V2-0-tank-search.jpg'));
    log['V2 tank search buttons'] = flat((await t.buttons()).slice(0, 40).join(' | ')).slice(0, 900);
    await t.clickLabel('^Fluval Flex 9 \\(curved front\\)$'); await sleep(1200); await t.shot(join(OUT, 'V2-0b-tank-picked.jpg'));
    log['V2 tank dialog after pick'] = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],aside,.panel')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`)).slice(0, 700);
    await t.clickText('^Done$'); await sleep(1500);
    log['V2 tank'] = flat(await headerText(t)).slice(0, 300);
    await t.clickText('^Equipment$'); await sleep(2500);
    const filterRows = async () => flat(await t.ev(`[...document.querySelectorAll('button')].filter(b => /^Use$/.test(b.innerText.trim())).length + ' Use buttons; in use: ' + [...document.querySelectorAll('body *')].filter(e => /In use/i.test(e.innerText || '') && (e.innerText || '').length < 120).map(e => e.innerText).slice(0, 4).join(' ## ')`));
    log['V2 equipment before'] = await filterRows(); await t.shot(join(OUT, 'V2-1-equipment-before.jpg'));
    // a filter that is not the kit's own: Tetra Whisper IQ 20
    await t.clickWithin('Tetra Whisper IQ 20', '^Use$'); await sleep(1500);
    log['V2 confirm text (answered Cancel)'] = flat((await t.ev(`window.__confirms`)).join(' || '));
    await t.shot(join(OUT, 'V2-2-after-cancel.jpg')); log['V2 after cancel'] = await filterRows();
    await t.ev(`window.__answer = true`); await t.clickWithin('Tetra Whisper IQ 20', '^Use$'); await sleep(2500);
    log['V2 confirms total'] = (await t.ev(`window.__confirms.length`));
    await t.shot(join(OUT, 'V2-3-after-yes.jpg')); log['V2 after yes'] = await filterRows();
    log['V2 header after yes'] = await topCost(t);
  } catch (e) { log['V2 ERROR'] = String(e.message).slice(0, 300); } finally { b.close(); }
}

const tmo = (p, ms, what) => Promise.race([p, new Promise(r => setTimeout(() => { console.log('TIMEOUT ' + what); r(undefined); }, ms))]);
async function v3() {
  const live = JSON.parse(readFileSync('src/data/fishLive.json', 'utf8')).live;
  const map = Object.fromEntries(Object.entries(live).filter(([id, e]) => e.look !== id).map(([id, e]) => [id, e.look]));
  const watch = `(() => { const LIVE = ${JSON.stringify(map)}; const t0 = performance.now(); window.__art = { events: [], bad: [], waitSeen: 0 };
    const note = (el, why) => { const src = el.getAttribute('src') || ''; const m = src.match(/gallery\\/([^/]+)\\.webp/); if (!m) return; const id = decodeURIComponent(m[1]);
      const kind = LIVE[id] ? 'OLD(' + id + ')' : Object.values(LIVE).includes(id) ? 'new(' + id + ')' : 'other(' + id + ')';
      window.__art.events.push([Math.round(performance.now() - t0), why, kind]); if (LIVE[id]) window.__art.bad.push([Math.round(performance.now() - t0), id]); };
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'attributes' && m.target.matches?.('img.fishart')) note(m.target, 'attr'); for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; if (n.matches?.('span.fishart.wait')) window.__art.waitSeen++; n.querySelectorAll?.('span.fishart.wait').forEach(() => window.__art.waitSeen++); if (n.matches?.('img.fishart')) note(n, 'add'); n.querySelectorAll?.('img.fishart').forEach(i => note(i, 'add')); } } })
      .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] }); })()`;
  const b = await F.newBrowser('ch2-v3', OUT);
  try {
    const t = await F.openApp(b, URL_, 'v3', { inject: [watch], viewport: { w: 412, h: 915, mobile: true } });
    log['V3 argv'] = a.join(' ');
    await t.send('Inspector.enable').catch(() => {}); const t00 = Date.now();
    b.listeners.push(m => { if (m.sessionId === t.sid && m.method === 'Inspector.targetCrashed') { log['V3 TARGET CRASHED at ms'] = Date.now() - t00; console.log('TARGET CRASHED'); } });
    await F.blankFresh(t);   // Start sheet dismissed (Blank tank > Freshwater)
    if (arg('equip', '0') === '1') { await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
      await G.nav(t, 'Equipment'); await sleep(1500); await t.clickWithin('Tetra Whisper IQ 20', '^Use$'); await sleep(800);
      await t.clickLabel('^Temperature Control'); await sleep(700); await t.clickLabel('^Heater$'); await sleep(900); await t.clickWithin('AQUANEAT Adjustable Heater', '^Use$'); await sleep(700); await t.clickText('^Done$'); await sleep(800);
      log['V3 equip'] = 'tank 20 long + filter + heater chosen, so "Fits this tank" lists species'; }
    await sleep(7000);   // let the "New project" toast clear off the bottom bar
    const THROTTLE = arg('throttle', '1') === '1', TOGGLE = arg('toggle', '0') === '1'; log['V3 config'] = `throttle=${THROTTLE} toggleFits=${TOGGLE}`;
    if (THROTTLE) await t.send('Network.enable'); if (THROTTLE) await t.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1.6 * 1024 * 1024 / 8 * 0.9, uploadThroughput: 750 * 1024 / 8 * 0.9 });   // Chrome DevTools "Slow 4G"
    if (arg('idle', '0') !== '1') await t.clickText('^Animals$'); const tOpen = Date.now();
    await sleep(600); if (TOGGLE) log['V3 fits toggle'] = String(await t.clickText('Fits this tank', { optional: true }));
    { const ping = []; for (let i = 0; i < (+arg('pings', '12')); i++) { const t0 = Date.now(), r = await tmo(t.ev(String.raw`(() => { const a = window.__art || {bad: [], waitSeen: 0}; const im = [...document.querySelectorAll('.ptile img.fishart')].map(i => (i.getAttribute('src') || '').replace(/.*gallery\//, '').replace(/\.webp.*/, '')); return 'old=' + a.bad.length + ' ph=' + document.querySelectorAll('.ptile span.fishart.wait').length + ' img=' + im.length + ' tiles=' + document.querySelectorAll('.ptile').length + ' [' + im.slice(0, 5).join(',') + ']'; })()`), 4000, 'ping'); ping.push(r === undefined ? 'X' : (Math.round((Date.now() - tOpen) / 1000) + 's ' + r)); console.log('PING', ping[ping.length - 1]); if ([1, 3, 6, 12].includes(i)) { await tmo(t.ev(`(() => { const p = document.querySelector('.pgroup'); if (p) p.scrollIntoView({ block: 'start' }); })()`).catch(() => {}), 4000, 'scroll'); await tmo(t.shot(join(OUT, `V3${arg('tag', '')}-early-${Math.round((Date.now() - tOpen) / 1000)}s.jpg`)), 8000, 'early shot'); } await sleep(+arg('pingms', '1500')); } log['V3 responsiveness pings (ms; X = no answer in 4 s)'] = ping.join(' ; '); }   // a blank tank holds back every species (no filter chosen), so the list is empty with this on
    // an in-page sampler (a frozen page leaves a gap in it), so the run does not depend on the debugger answering while the page is busy
    await tmo(t.ev(`(() => { window.__tl = []; const T0 = performance.now(); setInterval(() => { const im = [...document.querySelectorAll('.ptile img.fishart')].map(i => (i.getAttribute('src') || '').replace(/.*gallery\\//, '').replace(/\\.webp.*/, '')); window.__tl.push([Math.round(performance.now() - T0), document.querySelectorAll('.ptile').length, document.querySelectorAll('.ptile span.fishart.wait').length, im.length, im.slice(0, 6).join(',')]); }, 500); })()`), 8000, 'start sampler');
    for (const [ms, n] of [[2000, 1], [10000, 2], [30000, 3], [60000, 4]]) {
      await sleep(Math.max(0, ms - (Date.now() - tOpen)));
      const ok = await tmo(t.shot(join(OUT, `V3${arg("tag", "")}-${n}-t${ms}.jpg`)), 15000, `shot ${ms}`);
      log[`V3 shot t+${ms}ms`] = ok === undefined ? 'TIMED OUT (page unresponsive?)' : 'ok';
    }
    const fin = await tmo(t.ev(`({ art: window.__art, tl: window.__tl })`), 20000, 'final read');
    if (fin) { log['V3 old-model stills ever set'] = JSON.stringify(fin.art.bad.slice(0, 20)); log['V3 art events'] = JSON.stringify(fin.art.events.slice(0, 120)); log['V3 placeholders ever seen'] = fin.art.waitSeen;
      log['V3 timeline [ms, tiles, placeholders, imgs, first imgs]'] = JSON.stringify(fin.tl.filter((_, i) => i % 4 === 0).slice(0, 140));
      const gaps = fin.tl.map((r, i) => i ? r[0] - fin.tl[i - 1][0] : 0); log['V3 longest page stall (ms between 500 ms ticks)'] = Math.max(0, ...gaps); }
    else log['V3 final read'] = 'TIMED OUT';
  } catch (e) { log['V3 ERROR'] = String(e.message).slice(0, 300); } finally { b.close(); }
}

try {
  const has = k => which === 'all' || which.split('+').includes(k);
  if (has('v1')) { await v1(1400, 1000, false, 'desktop'); await v1(412, 915, true, 'm412'); }
  if (has('v2')) await v2();
  if (has('v3')) await v3();
} finally { writeFileSync(join(OUT, `ch2b-${which}${arg("tag", "")}-log.json`), JSON.stringify({ url: URL_, when: new Date().toISOString(), log }, null, 1)); console.log(JSON.stringify(log, null, 1)); process.exit(0); }
