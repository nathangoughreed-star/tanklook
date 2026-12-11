// Lane SD2 (shadow stills of the ?scene=bh1&bh tank). URL=http://localhost:5391/ TAG=name FX=comma-list node scripts/sd2-shots.mjs
// Usage: URL=http://localhost:6171/ TAG=before node scripts/bd1-shots.mjs [kinds...]   Pictures: research/screens/SD2/<TAG>-<kind>-<view>.png
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', URL = process.env.URL ?? 'http://localhost:6171/', PORT = 9000 + Math.floor(Math.random() * 400), TAG = process.env.TAG ?? 'shot';
const KINDS = process.argv.slice(2).length ? process.argv.slice(2) : ['rock', 'cork', 'river', 'reef', 'moss', 'jungle'];
const OUT = process.env.OUT ?? 'research/screens/SD2'; mkdirSync(OUT, { recursive: true });
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1500,900', '--user-data-dir=' + (tempProfile('sd1-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-angle=d3d11', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result.result.value; };
const shot = async name => { const b = await ev(`(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0].getBoundingClientRect(); return { x: c.x, y: c.y, width: c.width, height: c.height, scale: 1 }; })()`); const r = await send('Page.captureScreenshot', { format: 'png', clip: b }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...extra });
const drag = async (x0, y0, x1, y1) => { await mouse('mousePressed', x0, y0); for (let i = 1; i <= 12; i++) { await mouse('mouseMoved', x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12); await sleep(20); } await mouse('mouseReleased', x1, y1); };
const wheel = (x, y, dy) => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy });
const FXQ = process.env.FX ? '&fx=' + process.env.FX : '';
try {
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url: URL + '?scene=bh1&bh' + FXQ });
  await sleep(15000);
  await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`);
  const c = await ev(`(() => { const r = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (process.env.CAM) await ev(`window.__gb.store.cam(c => Object.assign(c, ${process.env.CAM}), 0)`); await sleep(4000);
  const steps = JSON.parse(process.env.STEPS ?? '[]'); // [["drag",dx,dy] | ["wheel",dy]]
  for (const [k, a, b] of steps) { if (k === 'drag') await drag(c.x, c.y, c.x + a, c.y + b); else await wheel(c.x, c.y, a); await sleep(800); }
  if (process.env.PERF) { const ms = await ev(`new Promise(r => { let n = 0, t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 6000) r((performance.now() - t0) / n); else requestAnimationFrame(f); }; requestAnimationFrame(f); })`); console.log('PERF', process.env.TAG, 'ms/frame', ms.toFixed(2)); }
  const N = +(process.env.N ?? 4);
  for (let i = 0; i < N; i++) { await sleep(3000); await shot(`${TAG}-${i}`); }
} catch (e) { console.log('ERR', e.message); }
ws.close(); ch.kill();
