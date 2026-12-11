// MG2 gate 1 (2026-12-01): stills, clip frames and the frame-cost A/B of the articulated mouth, from ?scene=mouth1 in headless Edge (GPU, d3d11).
// `node scripts/mg3-shots.mjs [--url http://localhost:5173/] [--out research/screens/MG2] [--stills] [--clip] [--perf] [--pairs 60]` (no flag = stills + clip frames)
// Stills: oscar head, mouth closed / breathing / strike / threat, from side, 3/4, front and below. Clip: frames of the `mix` script (breathe, strike, breathe, threat) stepped by __mouthPhase, 3/4 view.
// Perf: a 16-oscar tank drawn with the mouth layer off and on ALTERNATING per frame (sequential timings lie on this machine), channels animated in the 'on' draw.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; }, has = k => argv.includes('--' + k);
const OUT = opt('out', 'research/screens/MG3'), PAIRS = +opt('pairs', 60); mkdirSync(OUT, { recursive: true });
const DO_ST = has('stills') || !(has('clip') || has('perf')), DO_CL = has('clip') || !(has('stills') || has('perf')), DO_PF = has('perf');
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let dev, URL_ = opt('url', '');
if (!URL_) { const { createServer } = await import('vite'); dev = await createServer({ server: { port: 5432, strictPort: false }, logLevel: 'warn' }); await dev.listen(); URL_ = dev.resolvedUrls.local[0]; }
const profile = tempProfile('mg3-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (process.env.MG2_LOG && (m.method === 'Runtime.consoleAPICalled' || m.method === 'Runtime.exceptionThrown')) console.log('PAGE', m.method, JSON.stringify(m.params).slice(0, 300)); const p = m.id && pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable'); await s('Runtime.enable'); await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false });
const ev = async (expression, timeout = 300000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
const ready = async () => { for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.active.length > 0 && !!window.__mouthPhase').catch(() => false)) break; await sleep(200); } await sleep(3500); };
const RAF = 'new Promise(r => requestAnimationFrame(() => r()))';
const shot = async (name, clip, scale = 2) => { const png = await s('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale } }); writeFileSync(join(OUT, name), Buffer.from(png.data, 'base64')); };
// head position on screen: the unit body frame's (0.43, -0.035) point of the first fish
const headAt = () => ev(`(() => { const vp = __gb.viewer.active[0]; let o; vp.scene.traverse(x => { if (x.userData.roam && !o) o = x; }); const g = o.children.find(c => c.type === "Group"); g.updateMatrixWorld(true); const V = o.position.constructor; const p = g.localToWorld(new V(0.43, -0.035, 0)).project(vp.cam), r = __gb.viewer.renderer.domElement.getBoundingClientRect(); return [(p.x + 1) / 2 * r.width, (1 - p.y) / 2 * r.height]; })()`);
// canvas grab (the UI panels float over the page, so crop the WebGL canvas itself, redrawn in the same task so the buffer is valid)
const grab = async (name, cx, cy, w, h) => { const d = await ev(`(() => { const v = __gb.viewer; v.draw(); const c = v.renderer.domElement, k = c.width / c.getBoundingClientRect().width, o = document.createElement('canvas'); o.width = ${w} * k; o.height = ${h} * k; o.getContext('2d').drawImage(c, (${cx} - ${w} / 2) * k, (${cy} - ${h} / 2) * k, ${w} * k, ${h} * k, 0, 0, o.width, o.height); return o.toDataURL('image/png').split(',')[1]; })()`); writeFileSync(join(OUT, name), Buffer.from(d, 'base64')); };
const setup = async (az, el, zoom) => { await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); __gb.viewer.roam.update = () => {}; __gb.store.update(sc => { const t = sc.tanks[0]; t.fish.forEach(f => { f.x = ${process.env.MG5_X ?? 332}; f.y = 200; f.depth = 300; f.yaw = 0; f.pitch = 0; f.roll = 0; }); t.camera = { dist: 700, az: ${az}, el: ${el}, zoom: ${zoom} }; }, { kind: 'scene' }); 1`); await sleep(3000); };

if (opt('eval', '')) { await s('Page.navigate', { url: URL_ + (process.env.MG2_SCENE ?? '?scene=mouth1&mouthmode=hold') + (process.env.MG2_Q ?? '') }); await ready(); await setup(0, 3, 7); console.log(JSON.stringify(await ev(opt('eval', '')))); if (process.env.MG2_SHOT) { const png = await s('Page.captureScreenshot', { format: 'png' }); writeFileSync(process.env.MG2_SHOT, Buffer.from(png.data, 'base64')); } try { await send('Browser.close'); } catch { /* gone */ } proc.kill(); process.exit(0); }
if (DO_ST) {
  await s('Page.navigate', { url: URL_ + (process.env.MG2_SCENE ?? '?scene=mouth1&mouthmode=hold') + (process.env.MG2_Q ?? '') }); await ready();
  const VIEWS = (process.env.MG2_VIEWS ? JSON.parse(process.env.MG2_VIEWS) : [['side', 0, 3, 7], ['three-quarter', 38, 3, 7], ['front', 80, 3, 7], ['below', 25, -12, 6]]);
  const STATES = process.env.MG3_STATES ? JSON.parse(process.env.MG3_STATES) : process.env.MG2_Q ? [['closed', 0.001, 0, 0, 0]] : [['closed', 0.001, 0, 0, 0], ['breathing', 0.14, 0.3, 0, 0.25], ['strike', 0.9, 0.35, 0.8, 0.9], ['threat', 0.45, 0.95, 0.1, 0.4]];
  await setup(38, 3, 7); await sleep(2500); // MG5: a throwaway warm-up view; the first view drawn after a load came out empty (side blank, 3/4 fine) before the fish was drawn at its new pose
  for (const [vn, az, el, zoom] of VIEWS) {
    await setup(az, el, zoom); await sleep(1500);
    for (const [sn, g, o, p, t] of STATES) {
      await ev(`__mouthSet(${g >= 0}); __mouthHold(${Math.max(g, 0)}, ${o}, ${p}, ${t}); 1`); await sleep(sn === 'closed' ? 4000 : 600);
      let [x, y] = await headAt(), w = +(process.env.MG3_W ?? 420), h = +(process.env.MG3_H ?? 320); if (process.env.MG3_FULL) { x = 0; y = 0; w = 1280; h = 800; } // MG3_FULL=1: the whole view (normal viewing distance)
      await grab(`oscar-${vn}-${sn}.png`, x, y, w, h);
    }
    console.log('stills', vn);
  }
}
if (DO_CL) {
  await s('Page.navigate', { url: URL_ + '?scene=mouth1&mouthmode=mix' }); await ready(); await setup(38, 3, 7);
  const [x, y] = await headAt(), w = 420, h = 320, FPS = 12, DUR = 12; mkdirSync(join(OUT, 'clip'), { recursive: true });
  for (let f = 0; f < FPS * DUR; f++) { await ev(`__mouthPhase(${(f / FPS).toFixed(3)}); 1`); await ev(RAF); await sleep(60); await grab(`clip/f${String(f).padStart(3, '0')}.png`, x, y, w, h); }
  console.log('clip frames', FPS * DUR);
}
if (DO_PF) {
  await s('Page.navigate', { url: URL_ + '?scene=mouth1&mouthmode=mix' }); await ready();
  await ev(`(() => { __gb.store.update(sc => { const t = sc.tanks[0]; t.fish = []; for (let i = 0; i < 16; i++) t.fish.push({ id: i + 1, species: 'oscar', x: 100 + (i * 197) % 800, y: 60 + (i * 53) % 300, depth: 80 + (i * 61) % 300, yaw: 0, pitch: 0, roll: 0, bend: 0 }); t.camera = { dist: 1100, az: 20, el: 4, zoom: 1 }; }, { kind: 'scene' }); return 1; })()`);
  await sleep(6000);
  await ev(`window.__pb = (() => {
    const v = () => __gb.viewer, gl = () => v().renderer.getContext(), ext = gl().getExtension('EXT_disjoint_timer_query_webgl2'), raf = () => ${RAF};
    const med = a => { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(3); };
    const timed = fn => { const g = gl(), q = g.createQuery(); g.beginQuery(ext.TIME_ELAPSED_EXT, q); const t = performance.now(); fn(); const cpu = performance.now() - t; g.endQuery(ext.TIME_ELAPSED_EXT); return { cpu, q }; };
    const resolve = async q => { const g = gl(); for (let i = 0; i < 300; i++) { if (g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) { const bad = g.getParameter(ext.GPU_DISJOINT_EXT), ns = g.getQueryParameter(q, g.QUERY_RESULT); return bad ? null : ns / 1e6; } await raf(); } return null; };
    return { async ab(pairs) { const A = [], B = [], d = [], cA = [], cB = [];
      for (let i = 0; i < 6; i++) { __mouthSet(i % 2 === 0); v().draw(); await raf(); }
      for (let i = 0; i < pairs; i++) { __mouthSet(false); const a = timed(() => v().draw()); await raf(); const ga = await resolve(a.q); __mouthSet(true); const b = timed(() => v().draw()); await raf(); const gb = await resolve(b.q);
        A.push(ga); B.push(gb); cA.push(a.cpu); cB.push(b.cpu); if (ga != null && gb != null) d.push(gb - ga); }
      __mouthSet(true); return { gpuOff: med(A), gpuOn: med(B), gpuDelta: med(d), cpuOff: med(cA), cpuOn: med(cB), cpuDelta: +(med(cB) - med(cA)).toFixed(3), timer: !!ext }; } }; })(); 1`);
  const run = [];
  for (let k = 0; k < 3; k++) { const r = await ev(`__pb.ab(${PAIRS})`); run.push(r); console.log('perf', JSON.stringify(r)); }
  await shot('fulltank.png', { x: 0, y: 0, width: 1280, height: 800 }, 1);
  writeFileSync(join(OUT, 'perf.json'), JSON.stringify(run, null, 1));
}
try { await send('Browser.close'); } catch { /* gone */ } proc.kill(); if (dev) await dev.close(); await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
process.exit(0);
