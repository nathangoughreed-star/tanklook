// R239 (FN1): fin stills on the review fish. `node scripts/fn1-shots.mjs --port 5391 --out DIR --tag after [--species kribensis,oscar] [--times 3.1,3.7] [--calm 1]`
// Headless Edge over CDP against a running vite dev server (window.__gb). One fish in a 72 in tank, side-on close-up, swim shader at fixed times (the fish is held: a fish is "selected").
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const PORT = opt('port', '5391'), OUT = opt('out', '.'), TAG = opt('tag', 'x'), SP = opt('species', 'kribensis,oscar,neon,betta').split(','), TIMES = opt('times', '3.1,3.9').split(',').map(Number), CALM = +opt('calm', 1), YAW = +opt('yaw', 0), ZOOM = +opt('zoom', 1), EL = +opt('el', 0), AZ = +opt('az', 0), DX = +opt('dx', -0.5);
const TL = { kribensis: 110, oscar: 300, angel: 150, neon: 38, betta: 65 };
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const profile = tempProfile('fn1-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.consoleAPICalled' && opt('logs','')) console.log('console:', m.params.args.map(a => a.value ?? a.description).join(' ')); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const logs=[]; const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
await s('Emulation.setDeviceMetricsOverride', { width: 1100, height: 760, deviceScaleFactor: 1, mobile: false });
const ev = async (expression) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout: 120000 }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
try {
  await s('Page.navigate', { url: `http://localhost:${PORT}/${opt('q', '?photoart')}` });
  for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(300); }
  await sleep(2000);
  for (let i = 0; i < 6; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(400); }
  if (opt('q', '')) { await sleep(6000); const url = await ev(`(async () => { const v = __gb.viewer, c = v.renderer.domElement; for (let i = 0; i < 4; i++) { v.dirty = true; v.draw(); await new Promise(r => setTimeout(r, 200)); } v.dirty = true; v.draw(); return c.toDataURL('image/png'); })()`); writeFileSync(join(OUT, TAG + '.png'), Buffer.from(url.split(',')[1], 'base64')); console.log('scene shot'); throw new Error('done'); }
  for (const sp of SP) {
    const tl = TL[sp] ?? 100;
    await ev(`(() => { const gb = __gb, v = gb.viewer; v.swim = true; v.sway = false; if (v.__scan) v.scanMovers = v.__scan; 
      gb.store.update(s => { const t = s.tanks[s.active]; t.tank = { L: 72 * 25.4, H: 24 * 25.4, D: 24 * 25.4 }; t.fish = [{ id: 901, species: '${sp}', x: 0.5 * t.tank.L + ${DX} * ${tl}, y: 0.5 * t.tank.H, depth: 0.5 * t.tank.D, yaw: ${YAW}, pitch: 0, roll: 0, bend: 0 }]; t.camera = { ...t.camera, az: ${AZ}, el: ${EL}, zoom: ${28 * 50 / tl} * ${ZOOM} }; }); return 1; })()`);
    await sleep(4500);
    await ev(`(() => { const v = __gb.viewer; v.__scan = v.scanMovers; v.drifters.length = 0; v.crawlers.length = 0; v.clingers.length = 0; v.scanMovers = () => {}; return 1; })()`);
    for (const T of TIMES) {
      const url = await ev(`(async () => { const v = __gb.viewer, c = v.renderer.domElement; v.swim = true; v.lastInput = performance.now();
        
        const roots = []; v.vps.forEach(vp => vp.scene && vp.scene.traverse(o => { if (o.userData && ("calm" in o.userData || o.userData.roam)) roots.push(o); })); roots.forEach(o => { o.userData.calm = ${CALM}; Object.assign(o.userData, ${opt('ud', '{}')}); });
        for (let i = 0; i < 3; i++) { v.swayAt = 0; v.swayT = ${T} * 1000; v.roamT = v.swayT; v.dirty = true; v.draw(); await new Promise(r => setTimeout(r, 120)); }
        v.swayAt = 0; v.swayT = ${T} * 1000; v.roamT = v.swayT; v.dirty = true; v.draw(); return c.toDataURL('image/png'); })()`);
      writeFileSync(join(OUT, `${sp}-${TAG}-t${T}.png`), Buffer.from(url.split(',')[1], 'base64'));
    }
    if (opt('probe', '')) console.log(await ev(`(() => { let n = 0, mx = 0, tri = 0, fh = 0, ft = 0; window.__d = []; __gb.viewer.vps.forEach(vp => vp.scene && vp.scene.traverse(o => { if (o.geometry && o.geometry.attributes.aFinH) { fh++; let hm = 0; const q = o.geometry.attributes.aFinH; for (let i = 0; i < q.count; i++) hm = Math.max(hm, q.getX(i)); window.__d.push([q.count, hm, !!o.geometry.index]); } if (o.geometry && o.geometry.attributes.aFinZ) { n++; const a = o.geometry.attributes.aFinZ; for (let i = 0; i < a.count; i++) mx = Math.max(mx, a.getX(i)); tri += o.geometry.index.count / 3; } })); return JSON.stringify({ fh, d: window.__d, layers: n, maxZ: mx, tri }); })()`));
    console.log('shot', sp);
  }
} catch (e) { console.log("ERR", e.message); } finally { proc.kill(); process.exit(0); }
