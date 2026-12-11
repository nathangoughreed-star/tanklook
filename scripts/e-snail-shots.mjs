// R245: snail speed frame strips. Needs a vite dev server (BASE) on the tree to show. Usage:
//   BASE=http://localhost:5182/ TAG=after node scripts/e-snail-shots.mjs   (old-sim case flips the behavior system off with __bhSet(false))
// -> research/behavior/s2/raw-<TAG>-<bh|old>-<n>.jpg (full frames; the strips are cropped from them)
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', BASE = process.env.BASE ?? 'http://localhost:5182/', TAG = process.env.TAG ?? 'after', N = +(process.env.N ?? 5), GAP = +(process.env.GAP ?? 20000), PORT = 9461 + (TAG === 'after' ? 0 : 1), OUT = 'research/behavior/s2';
mkdirSync(OUT, { recursive: true });
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1280,720', '--user-data-dir=' + (tempProfile('e-snail-chrome-' + TAG + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (const mode of ['bh', 'old']) {
  await send('Page.navigate', { url: BASE + '?scene=bh1' }); await sleep(4000);
  for (let i = 0; i < 90; i++) { if (await ev(`!!document.querySelector('canvas') && typeof window.__bhSet === 'function'`)) break; await sleep(1000); }
  await sleep(10000);
  if (mode === 'old') await ev('window.__bhSet(false)');
  await sleep(3000);
  for (let n = 0; n < N; n++) {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); writeFileSync(`${OUT}/raw-${TAG}-${mode}-${n}.jpg`, Buffer.from(r.result.data, 'base64'));
    await sleep(GAP);
  }
}
ch.kill(); process.exit(0);
