import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { killProfile, reapOnExit } from './edge-reap.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const ITEMS = opt('items', 'liverock,acropora,montipora,mushroom,leather').split(',').filter(Boolean);
const TANKS = opt('tanks', 'reef,planted').split(',').filter(t => t && t !== 'none');
const OUT = opt('dir', 'research/screens/R416/before'), Q = opt('q', ''), GROWTH = opt('growth', ''), SEED = +opt('seed', 7);
const [W, H] = opt('size', '1280x800').split('x').map(Number), AZ = +opt('az', 12), EL = +opt('el', 9), FILL = +opt('fill', 0.7);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const exe = process.env.BROWSER_EXE ?? BROWSERS.find(existsSync);

async function launch() {
  const profile = tempProfile('r416-');
  reapOnExit(profile);
  const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable');
  const ev = async (expression, timeout = 300_000) => {
    const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout });
    if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  return { s, ev, close: async () => { try { await send('Browser.close'); } catch { /* gone */ } proc.kill(); killProfile(profile); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ } } };
}


// R416 (saltwater realism, 2026-12-19): the reef example tank whole, the planted example for comparison, and one picture per
// reef piece (live rock, each coral) on the reef tank's sand under its light, framed like pl1-shots. Prints renderer.info
// (triangles, draw calls) per shot and the reef pieces' vertex count, so the flag's cost is measured in the real tank.
//   node scripts/reef-shots.mjs --dir research/screens/R416/before
//   node scripts/reef-shots.mjs --dir research/screens/R416/after --q reef1=1
const dev = await createServer({ root: process.cwd(), server: { port: 6043, strictPort: false }, logLevel: 'error' });
await dev.listen();
const BASE = dev.resolvedUrls.local[0];
const br = await launch();
await br.s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
const url = BASE + '?ui=1' + (Q ? '&' + Q : '');
const info = `(() => { const { viewer } = window.__gb, r = viewer.renderer.info.render; let verts = 0, n = 0; viewer.active[0].scene.traverse(o => { if (o.userData.item != null && !o.userData.plant && o.geometry) { verts += o.geometry.attributes.position?.count ?? 0; n++; } }); return { tris: r.triangles, calls: r.calls, itemVerts: verts, itemMeshes: n }; })()`;
const settle = `(async () => { const { viewer } = window.__gb, raf = () => new Promise(r => requestAnimationFrame(() => r())); for (let i = 0; i < 100 && viewer.renderer.domElement.width < ${Math.round(W * 0.8)}; i++) { window.dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 100)); } /* the canvas sometimes still had its 512 px start size */ for (let i = 0; i < 600 && (viewer.reveal || viewer.needsBuild); i++) await raf(); await new Promise(r => setTimeout(r, 1500)); for (let i = 0; i < 4; i++) { viewer.draw(); await raf(); } return 1; })()`;
const grab = `(async () => { const { viewer } = window.__gb, raf = () => new Promise(r => requestAnimationFrame(() => r())); for (let i = 0; i < 3; i++) { viewer.draw(); await raf(); } viewer.draw(); return viewer.renderer.domElement.toDataURL('image/png'); })()`;
const load = async (scene) => {
  await br.s('Page.navigate', { url });
  for (let i = 0; i < 300 && !(await br.ev('document.readyState === "complete"').catch(() => false)); i++) await sleep(100);
  await br.ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(scene)}); localStorage.setItem('tanklook.perf', '{"level":0,"auto":false}'); 1`);
  await br.s('Page.navigate', { url });
  for (let i = 0; i < 1200 && !(await br.ev('!!(window.__gb && window.__fx && __gb.viewer)').catch(() => false)); i++) await sleep(100);
  await sleep(1500);
  await br.ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); __fx.time?.(7.3); [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1`);
  await sleep(1500);
};
const save = (name, data) => { writeFileSync(join(OUT, name), Buffer.from(data.split(',')[1], 'base64')); };
const cost = {};
try {
  for (const t of TANKS) {
    await load(readFileSync(`src/examples/${t}.json`, 'utf8'));
    await br.ev(`(() => { const { store } = window.__gb; store.edit(t => { t.fish = []; }); return 1; })()`); // fish move: stills without them compare exactly
    await br.ev(settle); await sleep(600);
    save(`tank-${t}.png`, await br.ev(grab));
    cost['tank-' + t] = await br.ev(info); console.log('saved tank', t, JSON.stringify(cost['tank-' + t]));
    // a closer crop of the reef's centre
    if (t === 'reef') {
      for (let k = 0; k < 2; k++) { await br.ev(`(() => { const { store, viewer } = window.__gb; store.cam(c => { c.dist = 3000; c.az = -12; c.el = 8; c.zoom = 1.9; }, 0); viewer.setPan?.(0, 0, 0); return 1; })()`); await br.ev(settle); await sleep(800); } // the camera pinned (a run once caught the intro move mid-way)
      save(`tank-${t}-close.png`, await br.ev(grab)); console.log('saved close');
    }
  }
  if (ITEMS.length) await load(readFileSync('src/examples/reef.json', 'utf8'));
  for (const v of ITEMS) {
    const res = await br.ev(`(async () => {
      const I = await import('/src/scene/items.ts'), { store, viewer } = window.__gb, raf = () => new Promise(r => requestAnimationFrame(() => r()));
      if (!I.LIBRARY[${JSON.stringify(v)}]) return 'no such item';
      store.edit(t => {
        t.fish = []; t.items = []; // the reef tank as it is (48 in bowfront, its own light): a smaller tank under the same spots blows the colours out
        const T = t.tank; t.items.push(I.makeItem(T, ${JSON.stringify(v)}, 1, ${SEED}, T.L / 2, T.D * 0.5, {}, t));
        t.camera = { dist: 3000, az: ${AZ}, el: ${EL}, zoom: 1 };
      });
      for (let i = 0; i < 600 && (viewer.reveal || viewer.needsBuild); i++) await raf();
      await new Promise(r => setTimeout(r, 1200)); for (let i = 0; i < 4; i++) { viewer.draw(); await raf(); }
      const box = () => { const vp = viewer.active[0]; let b = null; vp.scene.traverse(o => { if (o.userData.item != null && o.geometry) { o.geometry.computeBoundingBox?.(); o.updateWorldMatrix(true, false); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); b = b ? b.union(bb) : bb; } }); return { vp, b }; };
      const frame = () => { const { vp, b } = box(); if (!b) return null; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const p = new b.min.constructor(x, y, z).project(vp.cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return { w: (x1 - x0) / 2, h: (y1 - y0) / 2, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, vp }; };
      let f = null;
      for (let k = 0; k < 4; k++) {
        viewer.draw(); await raf(); f = frame(); if (!f) return 'no mesh';
        const z = store.scene.tanks[0].camera.zoom, aspect = f.vp.w / f.vp.h, want = ${FILL}, k2 = Math.min(want / f.h, want * aspect / f.w, 12 / z);
        store.cam(c => { c.zoom = Math.max(0.6, Math.min(14, z * k2)); }, 0);
        viewer.draw(); await raf(); f = frame();
        const pan = viewer.pans[0]; viewer.setPan(0, pan.x - f.cx * f.vp.w / 2, pan.y + f.cy * f.vp.h / 2);
      }
      for (let i = 0; i < 4; i++) { viewer.draw(); await raf(); }
      return 1;
    })()`);
    if (typeof res === 'string') { console.log(v, res); continue; }
    await br.ev(settle); await sleep(600);
    save(`${v}.png`, await br.ev(grab));
    cost[v] = await br.ev(info); console.log('saved', v, JSON.stringify(cost[v]));
  }
  writeFileSync(join(OUT, 'cost.json'), JSON.stringify({ q: Q, size: [W, H], seed: SEED, cost }, null, 1));
} finally { await br.close(); await dev.close(); }
