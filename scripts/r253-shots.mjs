// R253: close-ups of a fish at hardscape, before / after the shape-aware collision (src/behavior/collide.ts). Needs a vite dev server (BASE) on the tree.
//   BASE=http://localhost:5196/ TAG=after GUARD=1 KIND=angel node scripts/r253-shots.mjs     (GUARD=0 = the old behavior; KIND=angel | gudgeon)
// Waits until the fish is close to wood or rock (silhouette clearance under 25 mm; with GUARD=0 until a real overlap shows), then takes N frames GAP ms apart, 3x scale, cropped about the fish.
// -> research/behavior/s2/r253-<TAG>-<KIND>-<k>-<n>.jpg
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', BASE = process.env.BASE ?? 'http://localhost:5196/', TAG = process.env.TAG ?? 'after', KIND = process.env.KIND ?? 'angel', GUARD = process.env.GUARD !== '0';
const N = +(process.env.N ?? 4), GAP = +(process.env.GAP ?? 500), WANT = +(process.env.WANT ?? 2), PORT = 9300 + Math.floor(Math.random() * 400), OUT = 'research/behavior/s2';
const IDS = KIND === 'angel' ? [15, 16] : [10, 11, 12], LEN = KIND === 'angel' ? 150 : 90, SPEC = KIND === 'angel' ? 'angel' : 'peacockgudgeon';
mkdirSync(OUT, { recursive: true });
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1280,720', '--user-data-dir=' + (process.env.TEMP + '/r253-chrome-' + TAG + Date.now()), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=bh1&places' }); await sleep(5000);
for (let i = 0; i < 180; i++) { if (await ev(`!!document.querySelector('canvas') && !!window.__bhSim && !!window.__bh`)) break; await sleep(1000); }
await sleep(3000);
await ev(`(async () => { const vp = window.__bh.vp; const g = vp.scene.getObjectByName('bh-places'); if (g) g.visible = false; const l = document.getElementById('bh-legend'); if (l) l.style.display = 'none';
  const C = await import('/src/behavior/collide.ts'); window.__C = C; C.GUARD.on = ${GUARD};
  const map = window.__bh.map, gd = C.makeGuard(map), out = [0, 0, 0];
  window.__shot = { clr(p) { const was = C.GUARD.on; C.GUARD.on = true; const w = gd.probe('${SPEC}', ${LEN}, p.x, p.y, p.z, p.yaw, p.pitch, p.roll, p.bend ?? 0, ${KIND === 'angel'}, out); C.GUARD.on = was; return w; },
  proj(x, y, z) { const c = vp.cam; c.updateMatrixWorld(true); const v = c.matrixWorldInverse.elements, P = c.projectionMatrix.elements;
    const vx = v[0] * x + v[4] * y + v[8] * z + v[12], vy = v[1] * x + v[5] * y + v[9] * z + v[13], vz = v[2] * x + v[6] * y + v[10] * z + v[14], vw = v[3] * x + v[7] * y + v[11] * z + v[15];
    const cx = P[0] * vx + P[4] * vy + P[8] * vz + P[12] * vw, cy = P[1] * vx + P[5] * vy + P[9] * vz + P[13] * vw, cw = P[3] * vx + P[7] * vy + P[11] * vz + P[15] * vw;
    return [vp.x + (cx / cw * 0.5 + 0.5) * vp.w, vp.y + (1 - (cy / cw * 0.5 + 0.5)) * vp.h]; },
  look() { const out = []; for (const k of ${JSON.stringify(IDS)}) { const p = window.__bhSim.pose(k); if (!p) continue; out.push({ id: k, w: this.clr(p) }); } return out; } }; return 1; })()`);
const deadline = Date.now() + 30 * 60 * 1000; let got = 0;
while (got < WANT && Date.now() < deadline) {
  await sleep(120);
  const found = JSON.parse(await ev(`JSON.stringify(window.__shot.look())`) || '[]').filter(f => (GUARD ? f.w < 25 && f.w > -3 : f.w < -4));
  if (!found.length) continue;
  const f = found[0], meta = [];
  for (let n = 0; n < N; n++) {
    const pose = JSON.parse(await ev(`(() => { const p = window.__bhSim.pose(${f.id}); const S = window.__shot, a = S.proj(p.x, p.y, p.z), b = S.proj(p.x + 100, p.y, p.z); return JSON.stringify({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, w: S.clr(p), sc: a, px100: Math.hypot(b[0] - a[0], b[1] - a[1]) }); })()`));
    const half = Math.max(90, pose.px100 * LEN / 100 * 0.9);
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 3, mobile: false });
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x: Math.max(0, pose.sc[0] - half), y: Math.max(0, pose.sc[1] - half * 0.8), width: half * 2, height: half * 1.6, scale: 1 } });
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    writeFileSync(`${OUT}/r253-${TAG}-${KIND}-${got}-${n}.jpg`, Buffer.from(r.result.data, 'base64'));
    meta.push([+pose.w.toFixed(1), Math.round(pose.x), Math.round(pose.y), Math.round(pose.z)]); await sleep(GAP);
  }
  writeFileSync(`${OUT}/r253-${TAG}-${KIND}-${got}.json`, JSON.stringify({ fish: f.id, frames: meta }));
  console.log('captured', got, 'fish', f.id, JSON.stringify(meta));
  got++; await sleep(3000);
}
ch.kill(); process.exit(0);
