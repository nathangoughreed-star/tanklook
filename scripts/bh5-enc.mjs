// BH5: side-by-side WebM (old | Variant D, or any two frame dirs) from bh5-free.mjs frames; no ffmpeg (canvas + MediaRecorder in headless Chrome).
// node scripts/bh5-enc.mjs <dirLeft> <dirRight> <out.webm> [fps=25] [speed=1] [from=0] [to=end] [titleL] [titleR]   (speed 0.2 = slow motion: frames are held 5x longer)
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const [L, R, OUT, FPS = '25', SPEED = '1', FROM = '0', TO = '1e9', TL = 'ORIGINAL (rigid turns)', TR = 'VARIANT D (pulse turns)'] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), sleep = ms => new Promise(r => setTimeout(r, ms));
const load = d => readdirSync(d).filter(f => f.endsWith('.jpg')).sort().slice(Number(FROM), Number(TO)).map(f => 'data:image/jpeg;base64,' + readFileSync(`${d}/${f}`).toString('base64'));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + (tempProfile('bh5e-' + Date.now())), '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const a = load(L), b = load(R); await ev(`window.A = ${JSON.stringify(a)}; window.B = ${JSON.stringify(b)}; true`);
const b64 = await ev(`(async () => { const im = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = s; }), A = await Promise.all(window.A.map(im)), B = await Promise.all(window.B.map(im)), N = Math.min(A.length, B.length), W = A[0].width, H = A[0].height;
  const cv = document.createElement('canvas'); cv.width = W * 2 + 6; cv.height = H + 24; document.body.append(cv); const g = cv.getContext('2d'), st = cv.captureStream(${FPS}), rec = new MediaRecorder(st, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 5e6 }), parts = []; rec.ondataavailable = e => parts.push(e.data);
  const draw = i => { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(A[i], 0, 24); g.drawImage(B[i], W + 6, 24); g.fillStyle = '#000'; g.font = '14px sans-serif'; g.fillText(${JSON.stringify(TL)}, 6, 16); g.fillText(${JSON.stringify(TR)}, W + 12, 16); g.fillText((i / ${FPS}).toFixed(2) + ' s  ${SPEED === '1' ? 'real time' : SPEED + 'x speed'}', cv.width - 150, 16); };
  draw(0); rec.start(); await new Promise(r => setTimeout(r, 300));
  for (let i = 0; i < N; i++) { draw(i); await new Promise(r => setTimeout(r, 1000 / ${FPS} / ${SPEED})); } draw(N - 1); await new Promise(r => setTimeout(r, 500)); rec.stop(); await new Promise(r => rec.onstop = r);
  const buf = new Uint8Array(await new Blob(parts, { type: 'video/webm' }).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192)); return btoa(s); })()`);
writeFileSync(OUT, Buffer.from(b64, 'base64')); console.log(OUT, Buffer.from(b64, 'base64').length, 'bytes'); ch.kill(); ws.close(); process.exit(0);
