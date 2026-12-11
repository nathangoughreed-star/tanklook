// R247: close-up frame strips of the kribensis (fish id 5 in ?scene=bh1&bh) while it pecks and while it turns, plus the pose track.
//   node scripts/g-krib-shots.mjs <baseUrl> <label>     e.g. http://localhost:5185/ after
// Headless Chrome over CDP (software WebGL), real time: the strip is a burst of side-on screenshots with the camera held on the fish.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const BASE = process.argv[2] ?? 'http://localhost:5185/', LABEL = process.argv[3] ?? 'after', PORT = 9400 + (process.pid % 500), OUT = 'research/behavior/s2', ID = Number(process.env.FISH ?? 5);
mkdirSync(OUT, { recursive: true });
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,800', '--user-data-dir=' + (tempProfile('gk-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 800, deviceScaleFactor: 2, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=bh1&bh' });
for (let i = 0; i < 120; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]?.meshById?.get(' + ID + ')').catch(() => false)) break; await sleep(1000); }
await sleep(6000);
// in-page: record the fish's pose every 100 ms; a helper puts the camera side-on at 2.6 body lengths
await ev(`(() => { const S = window.__bhSim; window.__rec = []; const t0 = performance.now(); setInterval(() => { const p = S.pose(${ID}); if (p) window.__rec.push([Math.round(performance.now() - t0), +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), +p.yaw.toFixed(1), +p.pitch.toFixed(1), +(p.dip || 0).toFixed(3), +(p.breath || 0).toFixed(2), S.act(${ID}), +(() => { const L = window.__len || 60, th = p.pitch * Math.PI / 180, y = p.yaw * Math.PI / 180; return S.map.hardDist(p.x + Math.cos(y) * 0.5 * L * Math.cos(th), p.y + 0.5 * L * Math.sin(th) - (p.dip || 0) * L, p.z - Math.sin(y) * 0.5 * L * Math.cos(th)).toFixed(1); })()]); }, 100); 
  const v0 = window.__gb.viewer, vp0 = v0.vps[0];
  // the viewer's own camera is kept (it re-places itself every draw); the shot is a high-resolution crop around the fish's projected position
  window.__cam = () => { const m = vp0.meshById.get(${ID}); m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements, P = [e[12], e[13], e[14]], q = m.getWorldPosition(vp0.cam.position.clone()).project(vp0.cam), b = v0.renderer.domElement.getBoundingClientRect();
    return { P, rect: [b.left + (q.x + 1) / 2 * b.width, b.top + (1 - q.y) / 2 * b.height], w: b.width }; }; return true; })()`);
const len = await ev(`(() => { const m = window.__gb.viewer.vps[0].meshById.get(${ID}); return m.userData.roam?.spec?.len ?? m.userData.swimmer?.len ?? 60; })()`); await ev(`window.__len = ${len}; true`);
const shotTo = async name => { const r = await ev('window.__cam()'); const W = 150, H = 96; await ev('true'); const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 84, clip: { x: Math.max(0, r.rect[0] - W / 2), y: Math.max(0, r.rect[1] - H / 2), width: W, height: H, scale: 1 } }); writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(q.result.data, 'base64')); };
const strip = async (name, n, gap) => { const cam = []; for (let i = 0; i < n; i++) { cam.push(1); await sleep(gap); await shotTo(`${name}-${i}`); } return cam; };
const force = k => ev(`(() => { const S = window.__bhSim, m = S.mind(${ID}); if (!m) return false; for (const d of Object.keys(m.d)) if (d !== 'security') m.d[d] = d === '${k}' ? 1 : 0; m.d.security = 1; m.choose = () => { if (m.cur !== '${k}') m.age = 0; m.cur = '${k}'; return '${k}'; }; const b = S.behavior(${ID}); if (!b.startsWith('${k}')) window.__bhTail?.wake(${ID}); return b + '|' + S.act(${ID}); })()`);
if (process.env.DBG === '2') { const o = []; await ev('window.__kick = true; true'); for (let i = 0; i < 40; i++) { o.push(await force('forage')); await sleep(700); } console.log(o.join(' ')); ch.kill(); process.exit(0); }
if (process.env.DBG) { console.log(JSON.stringify(await ev('window.__cam()'))); await shotTo('dbg'); ch.kill(); process.exit(0); }
// Deterministic: the sim is stepped by hand (headless software GL draws at well under 1 fps, so real time would skip the whole bite), a shot after each 0.1 s step.
await ev(`(() => { const S = window.__bhSim; window.__T = 0; window.__rec = []; window.__run = (n, dt) => { for (let i = 0; i < n; i++) { S.step(dt); window.__T += dt; const p = S.pose(${ID}); window.__rec.push([+window.__T.toFixed(3), +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), +p.yaw.toFixed(2), +p.pitch.toFixed(2), +(p.dip || 0).toFixed(3), +(p.und || 0).toFixed(3), S.act(${ID}), +(() => { const L = window.__len || 60, th = p.pitch * Math.PI / 180, y = p.yaw * Math.PI / 180; return S.map.hardDist(p.x + Math.cos(y) * 0.5 * L * Math.cos(th), p.y + 0.5 * L * Math.sin(th) - (p.dip || 0) * L, p.z - Math.sin(y) * 0.5 * L * Math.cos(th)).toFixed(1); })()]); } return window.__rec.at(-1); }; return true; })()`);
const MODE = process.env.MODE ?? 'peck';
if (MODE === 'dbg') { for (let i = 0; i < 40; i++) { await force('explore'); await ev('window.__run(25, 0.04)'); } console.log(JSON.stringify(await ev('(() => { const r = window.__rec; const p = window.__bhSim.pose(' + ID + '); return [r.slice(-3), Object.keys(p), p.und]; })()'))); process.exit(0); }
const frames = async (name, n, dt) => { for (let i = 0; i < n; i++) { await ev(`window.__run(${Math.round(dt / 0.05)}, 0.05)`); await sleep(350); await shotTo(`${name}-${i}`); } };
if (MODE === 'peck') {
  let run = 0, got = false;
  for (let i = 0; i < 600 && !got; i++) { const r = await force('forage'); await ev('window.__run(5, 0.05)'); run = String(r) === 'forage|8' ? run + 1 : 0; if (process.env.LOG && i % 20 === 0) console.log(i, r); if (run >= 6) got = true; }
  console.log('feeding bout found:', got);
  if (got) { await ev('window.__run(10, 0.05)'); await frames(`g-krib-${LABEL}-peck`, 12, 0.1); }
} else if (MODE === 'turn') {
  let found = false;
  for (let i = 0; i < 2500 && !found; i++) { await force('explore'); const r = await ev('window.__run(2, 0.05); window.__rec.slice(-8)'); const dy = ((r.at(-1)[4] - r[0][4] + 540) % 360) - 180; if (Math.abs(dy) > 25 && Math.hypot(r.at(-1)[1] - r[0][1], r.at(-1)[3] - r[0][3]) > 15) found = true; }
  console.log('turn found:', found);
  if (found) await frames(`g-krib-${LABEL}-turn`, 10, 0.12);
} else if (MODE === 'sway') {
  for (let i = 0; i < 90; i++) { await force('explore'); await ev('window.__run(25, 0.04)'); }
}
const rec = await ev('window.__rec'); writeFileSync(`${OUT}/g-krib-${LABEL}-${MODE}-track.json`, JSON.stringify(rec));
ch.kill(); ws.close(); process.exit(0);
