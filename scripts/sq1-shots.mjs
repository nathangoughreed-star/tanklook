// SQ1 (R268): gear inside product stands, one shot per stand. Run: TAG=before|after URL=http://localhost:5184/ node scripts/sq1-shots.mjs   Shots: research/visual/sq1/<tag>-<stand>.png
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', URL = process.env.URL ?? 'http://localhost:5184/', PORT = 9397, TAG = process.env.TAG ?? 'before';
mkdirSync('research/visual/sq1', { recursive: true });
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,900', '--user-data-dir=' + (process.env.TEMP + '/sq1-chrome-' + Date.now()), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 100) + ' => ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false }); await send('Page.navigate', { url: URL });
for (let i = 0; i < 120; i++) { if (await ev(`!!window.__gb`).catch(() => false)) break; await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await ev(`document.querySelector('[aria-label="Close"], .close, button.x')?.click()`); await sleep(1000); }
await sleep(3000); await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button')].find(e => e.tagName === 'BUTTON' && e.textContent.trim() === 'Just look around')?.click()`); await sleep(1000);
// the 40 gal breeder: 35.5 x 17.5 x 15.8 in; rows = what the stand must house
const STANDS = [['seapora-roman-36', 'cabinet', 'half-open'], ['likeem-40', 'frame', 'open-frame'], ['af-40b-cabinet', 'cabinet', 'doors']];
const rowsSets = { air: { filter: 'none', air: 'airstone', uv: 'none', co2: 'none' }, full: { filter: 'canister', air: 'airstone', uv: 'uv', co2: 'pressurized' } };
for (const [sid, style, label] of STANDS) for (const [rn, rows] of Object.entries(rowsSets)) {
  await ev(`(async () => { const { store } = window.__gb; store.edit(t => { t.tank.L = 35.5 * 25.4; t.tank.D = 17.5 * 25.4; t.tank.H = 15.8 * 25.4; t.stand.show = true; t.stand.style = ${JSON.stringify(style)}; t.stand.product = ${JSON.stringify(sid)}; t.water.on = true; t.tech = { ...(t.tech || {}), rows: { ...(t.tech?.rows || {}), ...${JSON.stringify(rows)}, heater: 'one' } }; }); store.cam(c => { c.zoom = 0.7; c.yaw = 0; c.pitch = 0.12 }, 0); })()`);
  await ev(`(async () => { const m = await import('/src/render/tankView.ts'); m.tankView.standOpen = ${label === 'doors'}; window.__gb.viewer.rebuild(); })()`);
  await sleep(2500);
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1100, height: 800, scale: 1 } });
  writeFileSync(`research/visual/sq1/${TAG}-${label}-${rn}.png`, Buffer.from(r.result.data, 'base64')); console.log('shot', label, rn);
}
ch.kill(); process.exit(0);
