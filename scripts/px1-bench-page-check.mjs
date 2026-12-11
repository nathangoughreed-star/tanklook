// PX1: drives the on-device bench page (src/render/benchPage.ts) in headless Edge against the vite dev server (or --url) and prints/saves its JSON.
// node scripts/px1-bench-page-check.mjs --tank stress [--secs 6] [--warm 2] [--mode both] [--extra '&edit=1'] [--url http://host/] [--viewport 390x844x3] [--shot out.png] [--out out.json]
// --tank none: opens the app WITHOUT ?bench and verifies nothing from the bench page is present (flag-off parity check).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const TANK = opt('tank', 'clownnano'), SECS = opt('secs', '6'), WARM = opt('warm', '2'), MODE = opt('mode', 'both'), EXTRA = opt('extra', ''), URL0 = opt('url', ''), VP = opt('viewport', '1050x850x1').split('x').map(Number), SHOT = opt('shot', ''), OUT = opt('out', '');
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let dev, base = URL0;
if (!base) { const { createServer } = await import('vite'); dev = await createServer({ server: { port: 5201, strictPort: false }, logLevel: 'error' }); await dev.listen(); base = dev.resolvedUrls.local[0]; }
const profile = tempProfile('pxbp-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
let code = 1;
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: VP[0], height: VP[1], deviceScaleFactor: VP[2] ?? 1, mobile: VP[0] < 500 });
  const ev = async x => { const r = await s('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await s('Page.navigate', { url: base });
  await ev("localStorage.clear(); 1");
  await s('Page.navigate', { url: base + (TANK === 'none' ? '' : `?bench=${TANK}&secs=${SECS}&warm=${WARM}&mode=${MODE}${EXTRA}`) });
  if (TANK === 'none') { await sleep(8000); const r = await ev("({ overlay: [...document.querySelectorAll('div')].some(d => /Benchmark|Loading the/.test(d.textContent) && d.style.zIndex === '99999'), result: typeof window.__benchResult })"); console.log(JSON.stringify(r)); code = r.overlay || r.result !== 'undefined' ? 2 : 0; }
  else {
    let res = null; const t0 = Date.now();
    for (let i = 0; i < 1500 && !res; i++) { await sleep(1000); res = await ev('window.__benchResult ?? null').catch(() => null); if (Date.now() - t0 > 900000) break; }
    if (!res) throw new Error('no result');
    if (SHOT) { const png = await s('Page.captureScreenshot', { format: 'png' }); writeFileSync(SHOT, Buffer.from(png.data, 'base64')); }
    const text = JSON.stringify(res, null, 1); if (OUT) writeFileSync(OUT, text);
    for (const m of res.modes) console.log(m.mode, 'fps', m.deliveredFps, 'drawGap', JSON.stringify(m.drawGapMs), 'poses/s', m.posesPerSecond, 'rafLong33', m.rafLong33, 'ratio', JSON.stringify(m.pixelRatio), 'goal', JSON.stringify(m.goal));
    console.log('fish', res.fish, 'lost', res.contextLost, 'heap', JSON.stringify(res.heapMB), 'canvas', JSON.stringify(res.device.canvas), 'gpu', res.device.gpu);
    code = 0;
  }
} catch (e) { console.error('ERR', e.message); } finally { try { proc.kill(); } catch {} if (dev) await dev.close(); }
process.exit(code);
