// R318 correction: what a person reads for anacharis, sword and buce in one ~40 gal planted tank at a set water temperature (production build with VITE_GB_HANDLE=1 so the store is reachable).
//   URL=http://localhost:4731/ TAG=after-80 TEMPF=80 [TRAITS0=1] [STEP=explore] node scripts/r318-temp-shots.mjs      (browser slot through scripts/lib/browser-lock.mjs)
import { tempProfile } from './lib/temp-profile.mjs';
import { browserSlot } from './lib/browser-lock.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', BASE = process.env.URL ?? 'http://localhost:4731/', TAG = process.env.TAG ?? 'after-80', TEMPF = +(process.env.TEMPF ?? 80), T0 = !!process.env.TRAITS0;
const PORT = 9500 + Math.floor(Math.random() * 300), DIR = process.env.OUT ?? 'research/screens/R318'; mkdirSync(DIR, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const release = await browserSlot('R318');
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,1000', '--user-data-dir=' + tempProfile('r318-chrome-' + Date.now()), '--no-first-run', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'], { stdio: 'ignore' });
let ws, id = 0; const pend = new Map();
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 100) + ' => ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const clickText = (re, sel = 'button,[role=button],a,summary,label') => ev(`(() => { const r = new RegExp(${JSON.stringify(re)}); const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => r.test((x.textContent || '').trim().replace(/\\s+/g, ' ')) && x.getBoundingClientRect().width > 0); if (!e) return false; e.click(); return (e.textContent || '').trim().slice(0, 60); })()`);
const clickWithin = (nameRe, btnRe) => ev(`(() => { const n = new RegExp(${JSON.stringify(nameRe)}); const b = new RegExp(${JSON.stringify(btnRe)}); for (const e of document.querySelectorAll('button')) { if (!b.test(e.textContent.trim()) || !e.getBoundingClientRect().width) continue; let c = e.parentElement; for (let i = 0; i < 5 && c; i++, c = c.parentElement) { if (n.test((c.innerText || '').trim().slice(0, 80)) && c.querySelectorAll('button').length <= 4) { e.click(); return c.innerText.slice(0, 40); } } } return false; })()`);
const clickDeep = re => ev(`(() => { const r = new RegExp(${JSON.stringify(re)}); const m = [...document.querySelectorAll('body *')].filter(x => x.getBoundingClientRect().width > 0 && r.test((x.innerText || '').trim().replace(/\\s+/g, ' ')) && ![...x.children].some(c => r.test((c.innerText || '').trim().replace(/\\s+/g, ' ')))); if (!m.length) return false; m[0].click(); return (m[0].tagName + ' ' + m[0].className + ' ' + m[0].innerText).slice(0, 80); })()`);
const text = () => ev(`document.body.innerText`);
const shot = async (name, clip) => { const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) }); writeFileSync(`${DIR}/${TAG}-${name}.png`, Buffer.from(r.result.data, 'base64')); };
const rectOf = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })()`);
try {
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
  ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  await send('Emulation.setDeviceMetricsOverride', { width: +(process.env.W ?? 1400), height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + (T0 ? '?traits=0' : '') });
  for (let i = 0; i < 120; i++) { if (await ev(`!!window.__gb`).catch(() => false)) break; await sleep(1000); }
  await sleep(3000);
  console.log('start sheet', await clickText('Blank tank'), await sleep(800), await clickText('^Freshwater'));
  await sleep(1500);
  // ~40 gal (880 x 440 x 391 mm), freshwater, water at TEMPF through the Tech target
  await ev(`(() => { const { store } = window.__gb; store.edit(t => { t.water.on = true; delete t.water.salt; t.tank.L = 880; t.tank.D = 440; t.tank.H = 391; t.tech = { ...(t.tech ?? {}), targetC: ${((TEMPF - 32) * 5 / 9).toFixed(3)} }; }); return true; })()`);
  await sleep(1500);
  console.log('plants tab', await clickText('^Plants$')); await sleep(1500);
  for (const [nm, n] of [['^\\s*i?\\s*Anacharis', 2], ['^\\s*i?\\s*Amazon sword', 2], ['^\\s*i?\\s*Bucephalandra', 2]].filter(x => !(process.env.PICKER && /Buceph/.test(x[0])))) for (let k = 0; k < n; k++) { console.log('add', nm, await clickWithin(nm, '^Add$')); await sleep(900); }
  console.log('done', await clickText('^Done$')); await sleep(800);
  console.log('equip', await clickText('^Equipment$')); await sleep(1500);
  console.log('lighting grp', await ev(`(() => { const b = [...document.querySelectorAll('button.gh')].find(x => /^Lighting/.test(x.textContent.trim())); if (!b) return false; if (!document.querySelector('.group[data-group=lighting].open')) b.click(); return true; })()`)); await sleep(800);
  console.log('light kind', await ev(`(() => { const b = document.querySelector('[data-kind=light] button.kh'); if (!b) return false; if (b.getAttribute('aria-expanded') !== 'true') b.click(); return true; })()`)); await sleep(1200);
  const names = await ev(`[...document.querySelectorAll('[data-kind=light] button')].map(e => e.getAttribute('aria-label') || '').filter(x => x.startsWith('Use ') && x.endsWith(' for sure')).map(x => x.slice(4, -9))`);
  console.log(names.slice(14));
  const nm = process.env.LIGHT ? names.find(n => new RegExp(process.env.LIGHT, 'i').test(n)) : names.find(n => !/reef|kessil|illumination|hyperreef/i.test(n)) ?? names[0];
  console.log('use light', nm, await clickWithin(nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), '^Use$')); await sleep(1200);
  console.log('done', await clickText('^Done$')); await sleep(800);
  console.log('plants', await clickText('^Plants$')); await sleep(1500);
  const smallest = (re, up = 0) => ev(`(() => { const r = new RegExp(${JSON.stringify(re)}); const m = [...document.querySelectorAll('body *')].filter(x => x.getBoundingClientRect().width > 0 && r.test((x.innerText || '').replace(/\\s+/g, ' '))).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0]; if (!m) return null; let e = m; for (let i = 0; i < ${up}; i++) e = e.parentElement; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { x: q.left + scrollX, y: q.top + scrollY, width: q.width, height: q.height, text: e.innerText.slice(0, 300) }; })()`);
  if (process.env.PICKER) {
    const card = async nm => smallestCard(nm);
    var smallestCard = nm => ev(`(() => { const r = new RegExp(${JSON.stringify(nm)}); const add = [...document.querySelectorAll('button')].filter(b => /^Add$/.test(b.textContent.trim())); for (const b of add) { let c = b.parentElement; for (let i = 0; i < 4 && c; i++, c = c.parentElement) if (r.test((c.innerText || '').trim().slice(0, 60)) && c.querySelectorAll('button').length <= 3) { c.scrollIntoView({ block: 'center', inline: 'center' }); return true; } } return null; })()`).then(async ok => { if (!ok) return null; await sleep(600); return ev(`(() => { const r = new RegExp(${JSON.stringify(nm)}); for (const b of [...document.querySelectorAll('button')].filter(b => /^Add|^Add anyway$/.test(b.textContent.trim()))) { let c = b.parentElement; for (let i = 0; i < 4 && c; i++, c = c.parentElement) if (r.test((c.innerText || '').trim().slice(0, 60)) && c.querySelectorAll('button').length <= 3) { const q = c.getBoundingClientRect(); return { x: q.left + scrollX, y: q.top + scrollY, width: q.width, height: q.height, text: c.innerText, cls: c.className }; } } return null; })()`); });
    const out = {};
    for (const [label, re] of [['default', null], ['suit', 'Show only plants that suit the tank'], ['fit', 'Show plants that fit']]) {
      if (re) { console.log('toggle', re, await ev(`(() => { const r = new RegExp(${JSON.stringify(re)}); const l = [...document.querySelectorAll('label,button,input')].find(x => r.test((x.innerText || x.textContent || '').trim()) || r.test(x.getAttribute('aria-label') || '')); if (!l) return false; (l.querySelector?.('input') ?? l).click(); return true; })()`)); await sleep(1500); }
      for (const [k, nm] of [['buce', '^\\s*i?\\s*Bucephalandra'], ['fern', '^\\s*i?\\s*Java fern'], ['sagittaria', '^\\s*i?\\s*Dwarf sagittaria']]) { const c = await smallestCard(nm); out[`${label}-${k}`] = c ? { text: c.text.replace(/\n/g, ' | '), cls: c.cls } : null; if (c && k === 'buce') await shot(`picker-${label}-buce`); }
    }
    { const bt = await text(); const i = bt.indexOf('Bucephalandra'); out['fit-body-around-buce'] = i < 0 ? 'not in page text' : bt.slice(Math.max(0, i - 200), i + 400); out['fit-hint'] = (bt.match(/Grayed[^\n]*/) ?? [''])[0]; out['fit-greyed-list'] = (bt.match(/(DOES NOT SUIT|GREYED|Does not suit)[\s\S]{0,600}/i) ?? [''])[0]; const r = await smallest('Bucephalandra', 1); if (r) { await sleep(600); await shot('picker-fit-buce-area'); } }
    writeFileSync(`${DIR}/${TAG}-picker.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); throw new Error('picker only');
  }
  // the plant's own inspector line, one crop per plant
  const texts = {};
  // crop only the text: from the first matching element's top to the last matching element's bottom, as wide as the panel (up to 620 px)
  const span = (reA, reB, w = 780) => ev(`(() => { const find = re => { const r = new RegExp(re); return [...document.querySelectorAll('body *')].filter(x => x.getBoundingClientRect().width > 0 && r.test((x.innerText || '').replace(/\\s+/g, ' '))).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0]; }; const A = find(${JSON.stringify(reA)}), B = find(${JSON.stringify(reB)}); if (!A || !B) return null; A.scrollIntoView({ block: 'center' }); const a = A.getBoundingClientRect(), b = B.getBoundingClientRect(); const pw = (A.parentElement ?? A).getBoundingClientRect(); return { x: Math.min(a.left, b.left) + scrollX - 8, y: a.top + scrollY - 8, width: ${w}, height: b.bottom - a.top + 16, text: A.innerText + ' / ' + B.innerText }; })()`);
  for (const [key, row, head] of [['anacharis', 'Anacharis cluster 1', '^Anacharis [0-9.]+″ × [0-9.]+″ high'], ['sword', 'Amazon sword 1', '^Amazon sword [0-9.]+″ × [0-9.]+″ high'], ['buce', 'Bucephalandra 1', '^Bucephalandra [0-9.]+″ × [0-9.]+″ high']]) {
    await clickDeep(row); await sleep(1200);
    let r = await span(head, '^Light here');
    if (!r) { await clickDeep(row); await sleep(1200); r = await span(head, '^Light here'); }
    if (r) { texts[key] = r.text; await sleep(300); await shot(`inspector-${key}`, r); } else console.log('no inspector for', key);
  }
  console.log('notes', await clickText('^Notes')); await sleep(1500);
  const n = await span('^(ADVICE|No notes)', 'These notes have no exact', 380);
  if (n) { texts.notes = n.text; await shot('notes', n); }
  writeFileSync(`${DIR}/${TAG}-texts.json`, JSON.stringify(texts, null, 1)); console.log(JSON.stringify(texts, null, 1));
} catch (e) { console.log('ERROR', e.message); } finally { try { ch.kill(); } catch {} release(); process.exit(0); }
