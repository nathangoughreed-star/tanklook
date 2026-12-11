// AX1 (R328) run 4: flags-off parity still of a real tank. node scripts/ax1-parity-still.mjs --root <tree dir> --scene <scene.json> --out <png> [--port 5300]
// Serves <tree> with vite (dev), seeds Math.random (mulberry32 12345, same as PO1), loads the scene, freezes swim / sway / fx clock, draws once, writes the canvas PNG.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const ROOT = resolve(opt('root', '.')), SCENE = opt('scene'), OUT = opt('out'), PORT = +opt('port', 5300), Q = opt('q', '?x=1');
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const vitePath = pathToFileURL(join(ROOT, 'node_modules/vite/dist/node/index.js')).href;
let viteMod; try { viteMod = await import(vitePath); } catch { viteMod = await import('vite'); }
const dev = await viteMod.createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), server: { port: PORT, strictPort: true }, logLevel: 'warn' }); await dev.listen();
const base = dev.resolvedUrls.local[0];
const profile = tempProfile('ax1p-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable'); await s('Runtime.enable');
await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
await s('Emulation.setDeviceMetricsOverride', { width: 1050, height: 850, deviceScaleFactor: 1, mobile: false });
const ev = async (expression, timeout = 300000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
try {
  await s('Page.navigate', { url: base });
  await ev(`localStorage.clear(); localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
  for (let attempt = 0; attempt < 5; attempt++) {
    await s('Page.navigate', { url: base + Q });
    for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(200); }
    for (let i = 0; i < 300; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild').catch(() => false)) break; await sleep(200); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev('__gb.viewer.renderer.domElement.width > 850')) break; }
    await sleep(2000);
    if (await ev('(__gb.viewer.draw(), __gb.viewer.renderer.info.render.calls > 100)')) break;
  }
  // freeze: no swim, no sway, fixed fx clock, fixed sway time, governor off, then draw once
  const info = await ev(`(async () => { const v = __gb.viewer; v.adaptive = false; v.swim = false; v.sway = false; if (window.__fx) __fx.time(1); v.swayT = 1000; for (let i = 0; i < 5; i++) { v.draw(); await new Promise(r => requestAnimationFrame(r)); } v.swayT = 1000; v.draw(); const c = v.renderer.domElement, o = { calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles, w: c.width, h: c.height, fish: v.drifters.length, png: c.toDataURL('image/png') }; return o; })()`);
  writeFileSync(OUT, Buffer.from(info.png.split(',')[1], 'base64'));
  console.log(JSON.stringify({ out: OUT, calls: info.calls, tris: info.tris, w: info.w, h: info.h, fish: info.fish }));
} finally {
  try { await send('Browser.close'); } catch { /* gone */ }
  proc.kill(); await dev.close(); await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
  process.exit(0);
}
