// BH5: continuous free-swimming capture (hand-stepped, app loop frozen, one frame per 1/FPS of sim time). node scripts/bh5-free.mjs <base> <bare|planted|school> <old|pulseD> <outDir> [seconds=20] [fps=25]
// bare = ?scene=loco1 (n=1), planted = ?scene=bh1&danio=1 (hardscape + plants, one danio), school = ?scene=bh1&danio=10. Same seed per scene, so old and D start identically. Writes NNNN.jpg + telemetry.json (per frame: id, x, y, z, yaw, pulse).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const [BASE, SC, LABEL, OUT, SEC = '20', FPS = '25'] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), sleep = ms => new Promise(r => setTimeout(r, ms));
const url = { bare: '?scene=loco1&bh&fish=danio&n=1', planted: '?scene=bh1&bh&danio=1', school: '?scene=bh1&bh&danio=10' }[SC] + (LABEL.startsWith('pulse') ? '&pulse=' + (LABEL.slice(5) || 'D') : '');
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1800,1000', '--user-data-dir=' + (tempProfile('bh5f-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1800, height: 1000, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + url });
for (let i = 0; i < 240; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]').catch(() => false)) break; await sleep(1000); }
await sleep(4000); mkdirSync(OUT, { recursive: true });
if (SC === 'bare') { await ev(`window.__loco.release(); window.__loco.view('free'); true`); }
await ev(`(() => { const cv = window.__gb.viewer.renderer.domElement, keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e); document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !cv.contains(e) && !e.contains(cv)) e.style.visibility = 'hidden'; }); window.__gb.store.cam(c => { c.el = ${process.env.EL ?? 10}; c.az = 0; if (${process.env.ZOOM ?? 0}) c.zoom = ${process.env.ZOOM ?? 0}; }); return JSON.stringify(cv.getBoundingClientRect()); })()`).then(r => console.log('canvas', r));
await sleep(1500);
await ev(`(() => { const S = window.__bhSim; window.__rawStep = S.step.bind(S); S.step = () => {}; if (S.reset) S.reset(); window.__ids = []; for (let i = 1; i < 60; i++) { try { const p = S.pose(i); if (p && ${SC === 'bare' ? 'true' : "(window.__gb.viewer.vps[0].meshById.get(i)?.userData?.roam?.spec?.kind === 'danio')"}) window.__ids.push(i); } catch {} } return window.__ids.length; })()`).then(n => console.log('danios', n));
const CL = await ev(`(() => { const b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; })()`);
const N = Math.round(Number(SEC) * Number(FPS)), SUB = Math.round(1 / Number(FPS) / 0.01), tel = [];
for (let f = 0; f < N; f++) {
  const t = await ev(`(async () => { const S = window.__bhSim; for (let k = 0; k < ${SUB}; k++) window.__rawStep(0.01); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return window.__ids.map(i => { const p = S.pose(i); return [i, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), +p.yaw.toFixed(1), +(p.pulse || 0).toFixed(2)]; }); })()`);
  tel.push(t); if (process.env.NOSHOT) continue; const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72, clip: { ...CL, scale: 1 } }); writeFileSync(`${OUT}/${String(f).padStart(4, '0')}.jpg`, Buffer.from(q.result.data, 'base64'));
}
writeFileSync(`${OUT}/telemetry.json`, JSON.stringify({ fps: Number(FPS), tel })); console.log(SC, LABEL, N, 'frames');
ch.kill(); ws.close(); process.exit(0);
