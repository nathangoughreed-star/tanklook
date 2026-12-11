// BH4: WebM of OLD vs PULSE side by side from scripts/bh4-render.mjs frames (no ffmpeg: canvas + MediaRecorder in headless Chrome).
// node scripts/bh4-video.mjs <framesDir> <case d40-v2-h0> <outPrefix>   -> <outPrefix>-normal.webm (about real time: every 2nd 8 ms frame at 62.5 fps) and <outPrefix>-slow.webm (0.2x: every frame at 25 fps)
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const [D, CASE, PRE] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), sleep = ms => new Promise(r => setTimeout(r, ms));
const load = lab => { const d = `${D}/${lab}-${CASE}`, c = JSON.parse(readFileSync(d + '/centre.json', 'utf8')), fs = readdirSync(d).filter(f => f.endsWith('.jpg')).sort(); return { cen: c.cen, fm: c.frameMs, jpg: fs.map(f => 'data:image/jpeg;base64,' + readFileSync(`${d}/${f}`).toString('base64')) }; };
const data = { old: load(process.env.LA ?? 'old'), pulse: load(process.env.LB ?? 'pulse') };
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + (tempProfile('bh4vid-' + Date.now())), '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await ev(`window.D = ${JSON.stringify(data)}; true`);
for (const [name, step, fps] of [['normal', 2, 60], ['slow', 1, 25]]) {
  const b64 = await ev(`(async () => {
    const CW = 360, CH = 300, cv = document.createElement('canvas'); cv.width = CW * 2 + 6; cv.height = CH + 46; document.body.append(cv); const g = cv.getContext('2d');
    const imgs = {}; for (const k of ['old', 'pulse']) imgs[k] = await Promise.all(D[k].jpg.map(s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = s; })));
    const sc = imgs.old[0].width / D.old.cen[0].rect[2], N = Math.min(imgs.old.length, imgs.pulse.length);
    const mid = k => { let sx = 0, sy = 0; for (let i = 0; i < N; i++) { sx += D[k].cen[i].cx; sy += D[k].cen[i].cy; } return [sx / N * sc, sy / N * sc]; };
    const M = { old: mid('old'), pulse: mid('pulse') }, st = cv.captureStream(${fps}), rec = new MediaRecorder(st, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 4e6 }), parts = []; rec.ondataavailable = e => parts.push(e.data);
    const draw = i => { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); ['old', 'pulse'].forEach((k, j) => { const x = j * (CW + 6); g.drawImage(imgs[k][i], M[k][0] - CW / 2, M[k][1] - CH / 2, CW, CH, x, 26, CW, CH); g.fillStyle = '#000'; g.font = '15px sans-serif'; g.fillText(k === 'old' ? 'A: BH4 pilot (current flag)' : 'D: round-2 candidate', x + 6, 18); g.fillStyle = '#000'; g.fillText((i * D[k].fm).toFixed(0) + ' ms  ${name === 'slow' ? '0.2x slow motion' : 'real time'}', x + 6, CH + 18); }); };
    draw(0); rec.start(); await new Promise(r => setTimeout(r, 400));
    for (let rep = 0; rep < ${name === 'slow' ? 2 : 6}; rep++) { for (let i = 0; i < N; i += ${step}) { draw(i); await new Promise(r => setTimeout(r, 1000 / ${fps})); } draw(N - 1); await new Promise(r => setTimeout(r, 300)); }
    draw(N - 1); await new Promise(r => setTimeout(r, 600)); rec.stop(); await new Promise(r => rec.onstop = r);
    const blob = new Blob(parts, { type: 'video/webm' }), buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192)); return btoa(s); })()`);
  writeFileSync(`${PRE}-${name}.webm`, Buffer.from(b64, 'base64')); console.log(name, Buffer.from(b64, 'base64').length, 'bytes');
}
ch.kill(); ws.close(); process.exit(0);
