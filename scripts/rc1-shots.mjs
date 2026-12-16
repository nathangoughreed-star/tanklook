// RC1: before/after pictures for the recovered R268 (gear in the stand bay) and R369 (round stalks).
//   node scripts/rc1-shots.mjs stands <tag> <url>     tag = main|rc1; one 40 gal breeder shot per stand x gear set     -> research/screens/RC1/r268-<tag>-<stand>-<rows>.png
//   node scripts/rc1-shots.mjs stalks <tag> <url> [?query]                                                            -> research/screens/RC1/r369-<tag>-<view>.png
// Dev server only (local). Takes a browser slot through scripts/lib/browser-lock.mjs. The headless Chrome is the one this script started and kills.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { browserSlot } from './lib/browser-lock.mjs';
const [mode, TAG, URL, QUERY = ''] = process.argv.slice(2);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9400 + Math.floor(Math.random() * 400), OUT = 'research/screens/RC1';
mkdirSync(OUT, { recursive: true });
const release = await browserSlot('RC1');
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,900', '--user-data-dir=' + (process.env.TEMP + '/rc1-chrome-' + Date.now()), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 100) + ' => ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false }); if (mode === 'stalks' || mode === 'side') await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('tanklook.swim','0')` });
  await send('Page.navigate', { url: URL + QUERY });
  for (let i = 0; i < 120; i++) { if (await ev(`!!window.__gb`).catch(() => false)) break; await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(1000); }
  await sleep(3000); await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Just look around')?.click()`); await sleep(1000);
  if (mode === 'stalks' || mode === 'side') { await ev(`(() => { localStorage.setItem('tanklook.scene', ${JSON.stringify(JSON.stringify((() => { const sc = JSON.parse(readFileSync('research/chatgpt/data/PL4-stalks/pl4-rosette-scene.json', 'utf8')); if (mode === 'side') { const t = sc.tanks[0]; t.fish = []; t.items = [{ id: 1, kind: 'plant', variant: 'sword', seed: 4242, x: 451, depth: 230, lift: 0, yaw: 0, pitch: 0, tilt: 0, size: 260 }, { id: 2, kind: 'plant', variant: 'crypt', seed: 99, x: 330, depth: 250, lift: 0, yaw: 0, pitch: 0, tilt: 0, size: 170 }]; } return sc; })())) }); })()`); await send('Page.navigate', { url: URL + QUERY }); await sleep(4000); for (let i = 0; i < 60; i++) { if (await ev(`!!window.__gb`).catch(() => false)) break; await sleep(1000); } await sleep(3000); await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Just look around')?.click()`); await sleep(1000); for (let i = 0; i < 8; i++) { await ev(`[...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Done')?.click(); [...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Got it')?.click()`); await sleep(1500); } }
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1100, height: 800, scale: 1 } }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64')); console.log('shot', name); };
  if (mode === 'bubbler') {
    // R392: the Bubbler end card in Equipment, and the bubbles of the end picked (a disc of streams)
    await ev(`(async () => { const { store } = window.__gb; store.edit(t => { t.water.on = true; t.tech = { ...(t.tech || {}), rows: { ...(t.tech?.rows || {}), air: 'airstone' } }; t.tech.pumps = { ...(t.tech.pumps || {}), bubbler: 'bub-disc' }; }); })()`).catch(e => console.log(String(e).slice(0, 200)));
    const ids = await ev(`(async () => { const m = await import('/src/data/gearCatalog.ts'); return m.BUBBLER_PRODUCTS.map(b => b.id).join(',') })()`); console.log('ends', ids);
    await ev(`[...document.querySelectorAll('button')].find(e => /^Equipment/.test(e.textContent.trim()))?.click()`); await sleep(3000);
    await ev(`[...document.querySelectorAll('.group.open *')].filter(e => e.children.length < 3 && /^Air(none|\\b)/.test(e.textContent.trim()) && e.textContent.length < 20).slice(0, 2).forEach(e => e.click())`); await sleep(1500); await ev(`[...document.querySelectorAll('.group')].find(g => /^Aeration/.test(g.querySelector('.gh')?.textContent ?? ''))?.querySelector('.gh')?.click()`); await sleep(800); await ev(`document.querySelector('.kind[data-kind=air] .kh')?.click()`); await sleep(1200); console.log('dbg', await ev(`[...document.querySelectorAll('.group')].find(g => /^Aeration/.test(g.querySelector('.gh')?.textContent ?? ''))?.outerHTML.replace(/<svg.*?<\\/svg>/g, '').slice(0, 1800)`)); console.log('card', await ev(`!!document.querySelector('[data-bubbler]')`)); await ev(`document.querySelector('[data-bubbler]')?.scrollIntoView({ block: 'center' })`); if (await ev(`!!document.querySelector('[data-bubbler]')`)) { await ev(`const sel = document.querySelector('[data-bubbler]'); sel.size = 7; sel.style.height = 'auto'; sel.scrollIntoView({ block: 'center' })`); await sleep(800); await shot(`r392-${TAG}-card-choices`); await ev(`document.querySelector('[data-bubbler]').size = 1`); } await sleep(1500); await shot(`r392-${TAG}-card`);
    for (const [id, label] of [['bub-disc', 'disc'], ['bub-wand', 'wand'], ['bub-curtain', 'curtain'], ['bub-ceramic', 'ceramic']]) {
      await ev(`(async () => { window.__gb.store.edit(t => { t.tech.pumps = { ...(t.tech.pumps || {}), bubbler: '${id}' }; }); })()`); await ev(`[...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Done')?.click()`); await sleep(800);
      await ev(`window.__gb.store.cam(c => { c.zoom = 1.3; c.az = 12; c.el = 6 }, 0)`); await sleep(2500); await shot(`r392-${TAG}-end-${label}`);
      await ev(`[...document.querySelectorAll('button')].find(e => /^Equipment/.test(e.textContent.trim()))?.click()`); await sleep(1200);
    }
  } else if (mode === 'stands') {
    // the 40 gal breeder: 35.5 x 17.5 x 15.8 in; rows = what the stand must house
    const STANDS = [['seapora-roman-36', 'cabinet', 'half-open'], ['likeem-40', 'frame', 'open-frame'], ['af-40b-cabinet', 'cabinet', 'doors']];
    const rowsSets = { air: { filter: 'none', air: 'airstone', uv: 'none', co2: 'none' }, full: { filter: 'canister', air: 'airstone', uv: 'uv', co2: 'pressurized' } };
    for (const [sid, style, label] of STANDS) for (const [rn, rows] of Object.entries(rowsSets)) {
      await ev(`(async () => { const { store } = window.__gb; store.edit(t => { t.tank.L = 35.5 * 25.4; t.tank.D = 17.5 * 25.4; t.tank.H = 15.8 * 25.4; t.stand.show = true; t.stand.style = ${JSON.stringify(style)}; t.stand.product = ${JSON.stringify(sid)}; t.water.on = true; t.tech = { ...(t.tech || {}), rows: { ...(t.tech?.rows || {}), ...${JSON.stringify(rows)}, heater: 'one' } }; }); store.cam(c => { c.zoom = 0.45; c.yaw = 0; c.pitch = 0.05 }, 0); })()`);
      await ev(`(async () => { const m = await import('/src/render/tankView.ts'); m.tankView.standOpen = ${label === 'doors'}; window.__gb.viewer.rebuild(); })()`);
      await sleep(3000); await shot(`r268-${TAG}-${label}-${rn}`);
    }
  } else if (mode === 'side') {
    await ev(`(async()=>{const {prebuildState}=await import('/src/render/items.ts');window.__p=prebuildState;})()`); for (let i = 0; i < 120; i++) { const idle = await ev(`(()=>{const v=__gb.viewer,p=__p();return !v.needsBuild&&!v.reveal&&!v.buildHold&&!p.busy&&!p.queued&&!p.uploads&&p.inFlight.length===0;})()`).catch(() => false); if (idle) break; await sleep(1000); }
    await ev(`window.__gb.store.cam(c => { c.zoom = 2.2; c.az = 0; c.el = 3 }, 0)`); await sleep(3000); await ev(`[...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Got it')?.click()`); await sleep(500); await shot(`r369-${TAG}-side`);
  } else {
    // one planted tank, close enough to see leaf stalks
    await ev(`(async () => { const { store } = window.__gb; store.cam(c => { c.zoom = 1.9; c.az = 20; c.el = 8 }, 0); window.__gb.viewer.setSwim?.(false); window.__gb.viewer.setSway?.(false); })()`);
    await ev(`(async()=>{const {prebuildState}=await import('/src/render/items.ts');window.__p=prebuildState;})()`); for (let i = 0; i < 120; i++) { const idle = await ev(`(()=>{const v=__gb.viewer,p=__p();return !v.needsBuild&&!v.reveal&&!v.buildHold&&!p.busy&&!p.queued&&!p.uploads&&p.inFlight.length===0;})()`).catch(() => false); if (idle) break; await sleep(1000); } await sleep(2000); await ev(`[...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Got it')?.click()`); await sleep(500); await shot(`r369-${TAG}-close`);
    await ev(`(async () => { window.__gb.store.cam(c => { c.zoom = 1; c.az = 8; c.el = 6 }, 0); })()`); await sleep(2500); await shot(`r369-${TAG}-wide`);
  }
  ws.close();
} finally { ch.kill(); release(); }
process.exit(0);
