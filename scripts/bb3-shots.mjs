// Lane BB3 (R361): pictures of the static CO2 mist. OLD static (pre-BB3 build), NEW static, dynamic ?co2mist, same planted tank and camera as BB1.
// Usage: OLD=<dist of the pre-BB3 build> NEW=<dist of the BB3 build> node scripts/bb3-shots.mjs     (builds made with VITE_GB_HANDLE=1)
// Writes raw crops to $OUT (default research/screens/BB3/raw); scripts/bb3-compose.py makes compare.jpg and wide.jpg.
// Waits for %TEMP%/gb-browser-c38.lock, takes it as "BB3", removes it in finally. Serves each dist with a tiny node static server.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';

const OLD = process.env.OLD, NEW = process.env.NEW, OUT = process.env.OUT ?? 'research/screens/BB3/raw'; mkdirSync(OUT, { recursive: true });
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const LOCK = join(process.env.TEMP ?? tmpdir(), 'gb-browser-c38.lock'), PLANTED = readFileSync('src/examples/planted.json', 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const serve = (dir, port) => new Promise(r => { const s = createServer((q, a) => { let p = join(dir, decodeURIComponent(q.url.split('?')[0])); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html'); if (!existsSync(p)) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' }); a.end(readFileSync(p)); }).listen(port, () => r(s)); });
for (let i = 0; existsSync(LOCK); i++) { if (i > 40) throw new Error('browser lock still held after 20 min'); await sleep(30000); }
writeFileSync(LOCK, 'BB3');
let proc, profile, servers = [];
try {
  servers.push(await serve(OLD, 5481), await serve(NEW, 5482));
  profile = tempProfile('bb3-');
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
  const load = async (base, q) => {
    await send('Page.navigate', { url: base + q }); await sleep(2500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(PLANTED)}); 1`);
    await send('Page.navigate', { url: base + q });
    for (let i = 0; i < 150; i++) { if (await ev('!!(window.__gb && __gb.viewer && __gb.viewer.active.length)').catch(() => false)) break; await sleep(500); }
    await sleep(3000);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button, a, div')].find(e => e.textContent.trim() === 'Just look around')?.click(); 1`);
    await ev(`__gb.store.edit(t => { t.tech = { ...(t.tech ?? {}), filters: undefined, rows: { ...(t.tech?.rows ?? {}), co2: 'pressurized', air: 'none' } }; t.camera = { ...t.camera, az: 12, el: 6, zoom: 1 }; }); 1`);
    await sleep(4000);
    for (let i = 0; i < 120 && (await ev(`document.body.innerText.includes('Building the tank')`)); i++) await sleep(500);
    await sleep(3000);
  };
  const where = () => ev(`(() => { const vp = __gb.viewer.active[0]; let m; vp.scene.traverse(o => { if (o.userData.bubbles && !m) m = o; }); if (!m) return null; const b = m.geometry.boundingBox; const p = new (b.min.constructor)((b.min.x + b.max.x) / 2, b.min.y + 60, (b.min.z + b.max.z) / 2); m.localToWorld(p); vp.cam.updateMatrixWorld(true); p.project(vp.cam); const r = __gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; })()`);
  const clip = async (name, x, y, w, h) => { await ev('__gb.viewer.draw(); 1'); const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, x), y: Math.max(0, y), width: w, height: h, scale: 1 } }); writeFileSync(join(OUT, name), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
  // the dynamic page first: it has the mist mesh, so it tells where the diffuser is on screen; the static pages use the same point
  await load(`http://localhost:5482/`, '?co2mist');
  const pt = await where(); console.log('diffuser at', pt); if (!pt) throw new Error('no mist mesh');
  writeFileSync(join(OUT, 'pt.json'), JSON.stringify(pt));
  const shoot = async tag => { await clip(`${tag}-close.png`, pt.x - 150, pt.y - 195, 300, 300); await clip(`${tag}-wide.png`, pt.x - 450, pt.y - 330, 900, 560); };
  await shoot('dynamic');
  await load(`http://localhost:5482/`, ''); await shoot('new');
  await load(`http://localhost:5481/`, ''); await shoot('old');
  ws.close();
} finally {
  try { proc?.kill(); } catch {}
  for (const s of servers) try { s.close(); } catch {}
  try { rmSync(LOCK, { force: true }); } catch {}
}
