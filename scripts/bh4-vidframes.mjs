// BH4: frames of a local mp4 via headless Chrome (no ffmpeg here). node scripts/bh4-vidframes.mjs <mp4> <outPrefix> <n>   (n frames evenly over the clip; prints duration and size)
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const SRC = resolve(process.argv[2]), PRE = process.argv[3], N = Number(process.argv[4] ?? 8), PORT = 9400 + (process.pid % 500);
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,900', '--user-data-dir=' + (tempProfile('bh4v-' + Date.now())), '--no-first-run', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Page.navigate', { url: 'file:///' + SRC.split(String.fromCharCode(92)).join('/') }); await sleep(2500);
const info = await ev(`(async () => { const v = document.querySelector('video'); v.pause(); await new Promise(r => v.readyState >= 2 ? r() : v.addEventListener('loadeddata', r, { once: true })); const b = v.getBoundingClientRect(); return { dur: v.duration, w: v.videoWidth, h: v.videoHeight, rect: [b.left, b.top, b.width, b.height] }; })()`);
console.log(JSON.stringify(info));
for (let i = 0; i < N; i++) {
  const t0 = Number(process.env.START ?? 0), t1 = Number(process.env.END ?? info.dur), t = t0 + (t1 - t0) * (i + 0.5) / N; await ev(`(async () => { const v = document.querySelector('video'); v.currentTime = ${t}; await new Promise(r => v.addEventListener('seeked', r, { once: true })); return true; })()`); await sleep(200);
  const q = await send('Page.captureScreenshot', { format: 'png', clip: { x: info.rect[0], y: info.rect[1], width: info.rect[2], height: info.rect[3], scale: 1 } }); writeFileSync(`${PRE}-${String(i).padStart(2, '0')}.png`, Buffer.from(q.result.data, 'base64'));
}
ch.kill(); ws.close(); process.exit(0);
