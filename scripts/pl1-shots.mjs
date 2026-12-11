// Lane PL1 (R331): one picture per aquatic plant, from the real tank code, same seed and camera every run.
//   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/pl1-shots.mjs --dir research/screens/PL1/base [--plants sagittaria,hairgrass] [--q "pl1=hornwort"] [--growth 0.6]
// --q is added to the page URL (a flag, read by the app at load); --growth sets each plant's growth (0..1), default its catalogue size.
// Camera: front view, eye slightly above, each plant framed to fill ~70 % of the picture height (zoom found by projecting its bounding box).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { killProfile, reapOnExit } from './edge-reap.mjs';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const ALL = 'stem,stemred,grass,sword,fern,anubias,carpet,crypt,buce,rotala,ludwigia,balansae,sagittaria,ozelot,moss,marimo,redroot,salvinia,frogbit,lettuce,lotus,hairgrass,hornwort,anacharis';
const PLANTS = opt('plants', ALL).split(',');
const OUT = opt('dir', 'research/screens/PL1/base'), Q = opt('q', ''), GROWTH = opt('growth', ''), SEED = +opt('seed', 7);
const [W, H] = opt('size', '720x560').split('x').map(Number), AZ = +opt('az', 12), EL = +opt('el', 9), FILL = +opt('fill', 0.7);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const exe = process.env.BROWSER_EXE ?? BROWSERS.find(existsSync);

async function launch() {
  const profile = tempProfile('pl1-');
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

const dev = await createServer({ root: process.cwd(), server: { port: 6041, strictPort: false }, logLevel: 'error' });
await dev.listen();
const BASE = dev.resolvedUrls.local[0];
const br = await launch();
await br.s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
const scene = readFileSync('research/visual/vf0/scenes/planted4.json', 'utf8');
const url = BASE + '?ui=1' + (Q ? '&' + Q : '');
try {
  await br.s('Page.navigate', { url });
  for (let i = 0; i < 300 && !(await br.ev('document.readyState === "complete"').catch(() => false)); i++) await sleep(100);
  await br.ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(scene)}); localStorage.setItem('tanklook.perf', '{"level":0,"auto":false}'); 1`);
  await br.s('Page.navigate', { url });
  for (let i = 0; i < 1200 && !(await br.ev('!!(window.__gb && window.__fx && __gb.viewer)').catch(() => false)); i++) await sleep(100);
  await sleep(1500);
  await br.ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); __fx.time?.(7.3); [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1`);
  await sleep(1500);
  if (argv.includes('--still')) { // isolated stills (render/plantStill.ts: the real model, flat light, transparent), composited on grey by pl1sheet.py
    const FLO = /^(redroot|salvinia|frogbit|lettuce)$/, FIT = opt('fit', 'undefined');
    for (const v of PLANTS) {
      const pitch = FLO.test(v) ? 0.9 : +opt('pitch', 0.22), extra = FLO.test(v) ? '{ spread: 300 }' : '{}';
      const call = `(async () => { const m = await import('/src/render/plantStill.ts'); return m.plantStill(${JSON.stringify(v)}, ${W}, ${H}, ${GROWTH || 'undefined'}, { pitch: ${pitch}, yaw: ${+opt('yaw', 0.5)}, seed: ${SEED}, extra: ${extra}, fit: ${FIT} }); })()`;
      await br.ev(call); await sleep(1500); const data = await br.ev(call);
      if (!data) { console.log(v, 'no still'); continue; }
      writeFileSync(join(OUT, `${v}.png`), Buffer.from(data.split(',')[1], 'base64')); console.log('saved', v, 'FIT=' + JSON.stringify(await br.ev('(async () => (await import("/src/render/plantStill.ts")).plantStill.last)()')));
    }
    PLANTS.length = 0;
  }
  for (const v of PLANTS) {
    const info = await br.ev(`(async () => {
      const I = await import('/src/scene/items.ts'), { store, viewer } = window.__gb, raf = () => new Promise(r => requestAnimationFrame(() => r()));
      const L = I.LIBRARY[${JSON.stringify(v)}]; if (!L) return 'no such plant';
      store.edit(t => {
        t.fish = []; t.items = []; if (${!!opt('nolight', '1')}) { t.light = { ...t.light, count: 0 }; } t.substrate = { ...t.substrate, custom: { ...t.substrate.custom, share: 0, color: '#8a7556' } }; t.tank = { L: 609.6, H: 381, D: 304.8 }; t.water = { ...t.water, on: true, level: 1 };
        const T = t.tank, ex = ${GROWTH ? `{ growth: ${+GROWTH} }` : '{}'};
        if (/^(redroot|salvinia|frogbit|lettuce)$/.test(${JSON.stringify(v)})) ex.spread = 300;
        t.items.push(I.makeItem(T, ${JSON.stringify(v)}, 1, ${SEED}, T.L / 2, T.D * 0.5, ex, t));
        // --pad N: N more plants around it (cycling PAD types, same seeds every run) so a scene's plant count is what a real tank's is (PL2 gate)
        for (let i = 0; i < ${+opt('pad', 0)}; i++) { const pt = ${JSON.stringify(opt('padtypes', 'grass,stem,sword,fern,anubias,crypt,rotala,ludwigia').split(','))}[i % ${opt('padtypes', 'grass,stem,sword,fern,anubias,crypt,rotala,ludwigia').split(',').length}]; if (I.LIBRARY[pt]) t.items.push(I.makeItem(T, pt, 1, 100 + i, T.L * (0.1 + 0.8 * ((i * 0.381966) % 1)), T.D * (0.2 + 0.6 * ((i * 0.618034) % 1)), {}, t)); }
        t.camera = { dist: 3000, az: ${AZ}, el: ${/^(redroot|salvinia|frogbit|lettuce)$/.test(v) ? +opt('elfloat', 50) : EL}, zoom: ${+opt('zoom', 1)} };
      });
      for (let i = 0; i < 600 && (viewer.reveal || viewer.needsBuild); i++) await raf();
      await new Promise(r => setTimeout(r, 1200)); for (let i = 0; i < 4; i++) { viewer.draw(); await raf(); }
      const box = () => { const vp = viewer.active[0]; let b = null; vp.scene.traverse(o => { if (o.userData.plant && o.geometry) { o.geometry.computeBoundingBox?.(); o.updateWorldMatrix(true, false); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); b = b ? b.union(bb) : bb; } }); return { vp, b }; };
      const frame = () => { const { vp, b } = box(); if (!b) return null; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const p = new b.min.constructor(x, y, z).project(vp.cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return { w: (x1 - x0) / 2, h: (y1 - y0) / 2, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, vp }; };
      let f = null;
      for (let k = 0; k < ${opt('zoom','') ? 0 : 4}; k++) {
        viewer.draw(); await raf(); f = frame(); if (!f) return 'no mesh';
        const z = store.scene.tanks[0].camera.zoom, aspect = f.vp.w / f.vp.h, want = ${FILL}, k2 = Math.min(want / f.h, want * aspect / f.w, 12 / z * 1.0);
        store.cam(c => { c.zoom = Math.max(0.6, Math.min(14, z * k2)); }, 0);
        viewer.draw(); await raf(); f = frame();
        const pan = viewer.pans[0]; viewer.setPan(0, pan.x - f.cx * f.vp.w / 2, pan.y + f.cy * f.vp.h / 2);
      }
      for (let i = 0; i < 4; i++) { viewer.draw(); await raf(); }
      let verts = 0; viewer.active[0].scene.traverse(o => { if (o.userData.plant && o.geometry) verts += o.geometry.attributes.position?.count ?? 0; });
      return { verts, zoom: store.scene.tanks[0].camera.zoom, items: store.scene.tanks[0].items.map(i => [i.variant, i.size, i.spread, i.stems].join('/')).join(',') };
    })()`);
    if (typeof info === 'string') { console.log(v, info); continue; }
    await sleep(600);
    const data = await br.ev(`(async () => { const { viewer } = window.__gb, raf = () => new Promise(r => requestAnimationFrame(() => r())); for (let i = 0; i < 3; i++) { viewer.draw(); await raf(); } viewer.draw(); return viewer.renderer.domElement.toDataURL('image/png'); })()`);
    if (opt('page', '')) { const r = await br.s('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, `${v}-page.png`), Buffer.from(r.data, 'base64')); }
    writeFileSync(join(OUT, `${v}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log('saved', v, JSON.stringify(info));
  }
} finally { await br.close(); await dev.close(); }
