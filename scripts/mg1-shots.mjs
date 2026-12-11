// MG1 spike (2026-12-01): stills of the breathing prototype and its cost.
// `node scripts/mg1-shots.mjs [--out research/screens/MG1] [--pairs 60] [--no-perf] [--gain 2]`
// Stills: kribensis, oscar, neon centred and held (roam stopped), breathing off / mouth open / gills flared / mouth shut, at 2x, from ?scene=gills1.
// Perf: a 60-fish tank, GPU ms (EXT_disjoint_timer_query_webgl2) of one draw with breathing off vs on, ALTERNATING per frame (sequential timings lie on a shared machine).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const OUT = opt('out', 'research/screens/MG1'), PAIRS = +opt('pairs', 60), NOPERF = argv.includes('--no-perf'); mkdirSync(OUT, { recursive: true });
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dev = await createServer({ server: { port: 5431, strictPort: false }, logLevel: 'warn' }); await dev.listen();
const URL_ = dev.resolvedUrls.local[0];
const profile = tempProfile('mg1-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable'); await s('Runtime.enable'); await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
const ev = async (expression, timeout = 300000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
const ready = async () => { for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.active.length > 0').catch(() => false)) break; await sleep(200); } await sleep(4000); };
const RAF = 'new Promise(r => requestAnimationFrame(() => r()))';

// ---- stills
await s('Page.navigate', { url: URL_ + '?scene=gills1' }); await ready();
await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); __gb.viewer.roam.update = () => {}; 1`);
const AZ = +opt('az', 35), SP = [['kribensis', 0, 6, 70], ['oscar', 1, 5, 70], ['neon', 2, 22, 40]];
const PH = [['off', null], ['mouth-open', 1.57], ['gills-flared', 3.17], ['mouth-shut', 4.71]];
for (const [name, idx, zoom, offx] of SP) {
  await ev(`(() => { __gb.store.update(s => { const t = s.tanks[0]; t.fish.forEach((f, i) => { f.x = i === ${idx} ? 457 : 4000 + i * 400; f.y = 200; f.depth = 300; f.yaw = 0; }); t.camera = { dist: 700, az: ${AZ}, el: 2, zoom: ${zoom} }; }, { kind: 'scene' }); return 1; })()`);
  await sleep(2500);
  for (const [ph, val] of PH) {
    await ev(val === null ? `__breathSet(false)` : `__breathSet(true, ${opt('gain', 2)}, ${val})`); await sleep(500);
    const at = await ev(`(() => { const vp = __gb.viewer.active[0]; let o; vp.scene.traverse(x => { if (x.userData.roam && !o && x.userData.roam.spec.id === ${idx + 1}) o = x; }); const p = o.getWorldPosition(new o.position.constructor()).project(vp.cam), r = __gb.viewer.renderer.domElement.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height, r.width]; })()`);
    const w = 360, h = 270, png = await s('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, at[0] + offx - w / 2), y: Math.max(0, at[1] - h / 2), width: w, height: h, scale: 2 } });
    writeFileSync(join(OUT, `${name}-az${AZ}-${ph}.png`), Buffer.from(png.data, 'base64'));
  }
  console.log('stills', name);
}
await ev(`__breathSet(true)`);

if (!NOPERF) {
  const SPECIES = ['neon', 'guppy', 'cherrybarb', 'danio', 'oscar', 'cardinal', 'harlequin', 'kribensis', 'chili', 'betta', 'ember', 'rummynose', 'glowlight', 'platy'];
  await s('Page.navigate', { url: URL_ + '?scene=gills1&breathing=on' }); await ready();
  await ev(`(() => { __gb.store.update(s => { const t = s.tanks[0]; t.fish = []; for (let i = 0; i < 60; i++) t.fish.push({ id: i + 1, species: ${JSON.stringify(SPECIES)}[i % ${SPECIES.length}], x: 100 + (i * 97) % 700, y: 60 + (i * 53) % 300, depth: 80 + (i * 61) % 300, yaw: (i * 47) % 360 - 180, pitch: 0, roll: 0, bend: 0 }); t.camera = { dist: 1700, az: 0, el: 4, zoom: 1 }; }, { kind: 'scene' }); return 1; })()`);
  await sleep(6000);
  await ev(`window.__pb = (() => {
    const v = () => __gb.viewer, gl = () => v().renderer.getContext(), ext = gl().getExtension('EXT_disjoint_timer_query_webgl2'), raf = () => ${RAF};
    const med = a => { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(3); };
    const timed = fn => { const g = gl(), q = g.createQuery(); g.beginQuery(ext.TIME_ELAPSED_EXT, q); const t = performance.now(); fn(); const cpu = performance.now() - t; g.endQuery(ext.TIME_ELAPSED_EXT); return { cpu, q }; };
    const resolve = async q => { const g = gl(); for (let i = 0; i < 300; i++) { if (g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) { const bad = g.getParameter(ext.GPU_DISJOINT_EXT), ns = g.getQueryParameter(q, g.QUERY_RESULT); g.deleteQuery(q); return bad ? null : ns / 1e6; } await raf(); } return null; };
    return { async ab(pairs) { const A = [], B = [], d = [], cA = [], cB = [];
      for (let i = 0; i < 6; i++) { __breathSet(i % 2 === 0); v().draw(); await raf(); }
      for (let i = 0; i < pairs; i++) { __breathSet(false); const a = timed(() => v().draw()); await raf(); const ga = await resolve(a.q); __breathSet(true); const b = timed(() => v().draw()); await raf(); const gb = await resolve(b.q);
        A.push(ga); B.push(gb); cA.push(a.cpu); cB.push(b.cpu); if (ga != null && gb != null) d.push(gb - ga); }
      __breathSet(true); return { gpuOff: med(A), gpuOn: med(B), gpuDelta: med(d), cpuOff: med(cA), cpuOn: med(cB), cpuDelta: +(med(cB) - med(cA)).toFixed(3), timer: !!ext }; } }; })(); 1`);
  const run = [];
  for (let k = 0; k < 3; k++) { const r = await ev(`__pb.ab(${PAIRS})`); run.push(r); console.log('perf', JSON.stringify(r)); }
  const png = await s('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, 'fulltank.png'), Buffer.from(png.data, 'base64'));
  writeFileSync(join(OUT, 'perf.json'), JSON.stringify(run, null, 1));
}
try { await send('Browser.close'); } catch { /* gone */ } proc.kill(); await dev.close(); await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
process.exit(0);
