// Lane BB1 (R350): ?co2mist pictures and the per-frame A/B. System Edge over CDP, node built-ins only.
// Usage: URL=http://localhost:5431/ node scripts/bb1-shots.mjs     (a `vite preview` of dist must be running; URL has no query)
// Pictures: research/screens/BB1/{off,on,strip-N}.png   Perf: research/chatgpt/data/BB1/perf.json
// Waits for %TEMP%/gb-browser-c38.lock to clear (other lanes use Edge), takes it as "BB1", removes it in finally.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_ = process.env.URL ?? 'http://localhost:5431/', PAIRS = +(process.env.PAIRS ?? 300);
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SHOTS = 'research/screens/BB1', DATA = 'research/chatgpt/data/BB1'; mkdirSync(SHOTS, { recursive: true }); mkdirSync(DATA, { recursive: true });
const LOCK = join(process.env.TEMP ?? tmpdir(), 'gb-browser-c38.lock');
const PLANTED = readFileSync('src/examples/planted.json', 'utf8');
const sleep =ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; existsSync(LOCK); i++) { if (i > 40) throw new Error('browser lock still held after 20 min'); await sleep(30000); }
writeFileSync(LOCK, 'BB1');
let proc, profile;
try {
  profile = tempProfile('bb1-');
  proc = spawn(EXE, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  const [port] = readFileSync(portFile, 'utf8').trim().split('\n');
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch {} await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 500)); return r.result.result.value; };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 2, mobile: false });
  const load = async q => {
    await send('Page.navigate', { url: URL_ + q }); await sleep(2500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(PLANTED)}); 1`); // the planted example scene (a built page cannot import src/)
    await send('Page.navigate', { url: URL_ + q });
    for (let i = 0; i < 150; i++) { if (await ev('!!(window.__gb && __gb.viewer && __gb.viewer.active.length)').catch(() => false)) break; await sleep(500); }
    await sleep(3000);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button, a, div')].find(e => e.textContent.trim() === 'Just look around')?.click(); 1`);
    await ev(`__gb.store.edit(t => { t.tech = { ...(t.tech ?? {}), filters: undefined, rows: { ...(t.tech?.rows ?? {}), co2: 'pressurized', air: 'none' } }; t.camera = { ...t.camera, az: 12, el: 6, zoom: 1 }; }); 1`);
    await sleep(4000);
    for (let i = 0; i < 120 && (await ev(`document.body.innerText.includes('Building the tank')`)); i++) await sleep(500);
    await sleep(3000);
  };
  // where the diffuser is on screen (css px of the canvas): the mist stream's foot, found with the flag on; the same camera is used for OFF
  const where = () => ev(`(() => { const vp = __gb.viewer.active[0]; let m; vp.scene.traverse(o => { if (o.userData.bubbles && !m) m = o; }); if (!m) return null; m.geometry.boundingBox.getCenter; const b = m.geometry.boundingBox; const p = new (b.min.constructor)((b.min.x + b.max.x) / 2, b.min.y + 60, (b.min.z + b.max.z) / 2); m.localToWorld(p); vp.cam.updateMatrixWorld(true); p.project(vp.cam); const r = __gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; })()`);
  const crop = async (name, pt, w = 300, h = 300) => { const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, pt.x - w / 2), y: Math.max(0, pt.y - h * 0.65), width: w, height: h, scale: 1 } }); writeFileSync(join(SHOTS, name), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
  const grab = async () => { await ev('__gb.viewer.draw(); 1'); };

  await load('?co2mist');
  const pt = await where(); console.log('diffuser at', pt);
  if (!pt) throw new Error('no mist mesh (is the CO2 diffuser in the scene?)');
  await grab(); await crop('on.png', pt);
  for (let k = 0; k < 6; k++) { await sleep(400); await grab(); await crop(`strip-${k + 1}.png`, pt); }
  await grab(); await ev('window.__shotFull = 1'); { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(SHOTS, 'on-full.png'), Buffer.from(r.result.data, 'base64')); }

  // per-frame A/B on the flag-ON page: the mist stream mesh hidden (A) / shown (B) on alternating frames; frame = draw + gl.finish. A/A = both shown.
  const run = mode => ev(`(async () => { const v = __gb.viewer, gl = v.renderer.getContext(), vp = v.active[0], ms = []; vp.scene.traverse(o => { if (o.userData.bubbles) ms.push(o); });
    const A = [], B = []; const frame = on => { ms.forEach(m => m.visible = on); const t = performance.now(); v.draw(); gl.finish(); return performance.now() - t; };
    for (let i = 0; i < 20; i++) { frame(true); frame(false); }
    for (let i = 0; i < ${PAIRS}; i++) { A.push(frame(${mode === 'aa' ? 'true' : 'false'})); B.push(frame(true)); await new Promise(r => setTimeout(r, 0)); }
    ms.forEach(m => m.visible = true); return { A, B, meshes: ms.length }; })()`);
  const stat = a => { const s = [...a].sort((x, y) => x - y), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { median: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3), n: s.length }; };
  const ab = await run('ab'), aa = await run('aa');
  const out = { when: new Date().toISOString(), url: URL_, pairs: PAIRS, resolution: '1400x900 css @2x', meshes: ab.meshes,
    ab: { mistHidden: stat(ab.A), mistShown: stat(ab.B), raw: ab }, aa: { shownA: stat(aa.A), shownB: stat(aa.B), raw: aa } };
  writeFileSync(join(DATA, 'perf.json'), JSON.stringify(out));
  console.log('A/B hidden', out.ab.mistHidden, 'shown', out.ab.mistShown, '| A/A', out.aa.shownA, out.aa.shownB);

  await load(''); await crop('off.png', pt);
  ws.close();
} finally {
  try { proc?.kill(); } catch {}
  try { rmSync(LOCK, { force: true }); } catch {}
}
