// R251: close-up strips of a fish meeting an obstacle (vibration check). Needs a vite dev server (BASE) on the tree to show.
//   BASE=http://localhost:5192/ TAG=after node scripts/i-jitter-shots.mjs      PROBE=1 prints what the page exposes
// Waits for a bottom fish or a kribensis to be moving within reach of rock / wood, then takes N frames (GAP ms apart) and crops each around the fish (camera projection of its pose).
// -> research/behavior/s2/raw-jitter-<TAG>-<k>-<n>.jpg full frames and crop boxes in raw-jitter-<TAG>-<k>.json; the strips are made from them (scripts/i-jitter-strip.py).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', BASE = process.env.BASE ?? 'http://localhost:5192/', TAG = process.env.TAG ?? 'after', N = +(process.env.N ?? 8), GAP = +(process.env.GAP ?? 120), WANT = +(process.env.WANT ?? 2), PORT = 9471 + (TAG === 'after' ? 1 : 0), OUT = 'research/behavior/s2';
mkdirSync(OUT, { recursive: true });
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1280,720', '--user-data-dir=' + (tempProfile('i-jitter-chrome-' + TAG + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=bh1&places' }); await sleep(4000);
for (let i = 0; i < 120; i++) { if (await ev(`!!document.querySelector('canvas') && !!window.__bhSim && !!window.__bh`)) break; await sleep(1000); }
await sleep(3000);
if (process.env.PROBE) { console.log(await ev(`(() => { const v = window.__bh.vp; return JSON.stringify({ keys: Object.keys(v), cam: v.camera ? v.camera.type : null, scene: !!v.scene, w: v.W, h: v.H }); })()`)); ch.kill(); process.exit(0); }
// page-side helpers: hide the places overlay, project a pose (mm) to the canvas, list fish that are moving within reach of rock / wood
await ev(`(() => { const vp = window.__bh.vp; const g = vp.scene.getObjectByName('bh-places'); if (g) g.visible = false; const l = document.getElementById('bh-legend'); if (l) l.style.display = 'none';
  window.__shot = { LEN: { 1: 45, 2: 45, 3: 45, 4: 45, 5: 80, 6: 80, 10: 35, 11: 35, 12: 35 }, run: {},
  look() { const sim = window.__bhSim, map = window.__bh.map, out = [];
    for (const [k, len] of Object.entries(this.LEN)) { const p = sim.pose(+k); if (!p) continue; const hd = map.hardDist(p.x, p.y, p.z); const near = hd < 0.5 * len && sim.act(+k) !== 1; this.run[k] = near ? (this.run[k] || 0) + 1 : 0; if (this.run[k] > 6) out.push({ id: +k, hd }); }
    return out; },
  proj(x, y, z) { const vp = window.__bh.vp, c = vp.cam; c.updateMatrixWorld(true); const v = c.matrixWorldInverse.elements, P = c.projectionMatrix.elements;
    const vx = v[0] * x + v[4] * y + v[8] * z + v[12], vy = v[1] * x + v[5] * y + v[9] * z + v[13], vz = v[2] * x + v[6] * y + v[10] * z + v[14], vw = v[3] * x + v[7] * y + v[11] * z + v[15];
    const cx = P[0] * vx + P[4] * vy + P[8] * vz + P[12] * vw, cy = P[1] * vx + P[5] * vy + P[9] * vz + P[13] * vw, cw = P[3] * vx + P[7] * vy + P[11] * vz + P[15] * vw;
    return [vp.x + (cx / cw * 0.5 + 0.5) * vp.w, vp.y + (1 - (cy / cw * 0.5 + 0.5)) * vp.h]; } }; return 1; })()`);
const deadline = Date.now() + 25 * 60 * 1000; let got = 0;
while (got < WANT && Date.now() < deadline) {
  await sleep(150);
  const found = JSON.parse(await ev(`JSON.stringify(window.__shot.look())`) || '[]');
  if (!found.length) continue;
  const f = found[0], frames = [];
  for (let n = 0; n < N; n++) {
    const pose = JSON.parse(await ev(`(() => { const p = window.__bhSim.pose(${f.id}); const m = window.__bh.map; return JSON.stringify({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, hd: m.hardDist(p.x, p.y, p.z), sc: window.__shot.proj(p.x, p.y, p.z) }); })()`));
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); writeFileSync(`${OUT}/raw-jitter-${TAG}-${got}-${n}.jpg`, Buffer.from(r.result.data, 'base64'));
    frames.push(pose); await sleep(GAP);
  }
  writeFileSync(`${OUT}/raw-jitter-${TAG}-${got}.json`, JSON.stringify({ fish: f.id, frames }));
  console.log('captured', got, 'fish', f.id, JSON.stringify(frames.map(q => [Math.round(q.sc[0]), Math.round(q.sc[1]), Math.round(q.hd)])));
  got++; await sleep(4000);
}
ch.kill(); process.exit(0);
