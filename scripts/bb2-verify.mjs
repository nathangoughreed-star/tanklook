// Lane BB2 (R350): flag-off parity pictures (before = main at 6a7c6aaa2, after = this branch) and the fresh-page ABBA perf for ?co2mist.
// System Edge over CDP, node built-ins only. Two `vite preview` servers are started and stopped here (only these two processes).
//   OLD=<dist dir of the baseline build> NEW=<dist dir of the branch build> node scripts/bb2-verify.mjs [images|perf|all]
// Pictures: research/screens/BB2/   Perf: research/chatgpt/data/BB2/perf.json
// Waits for %TEMP%/gb-browser-c38.lock to clear, takes it as "BB2", removes it in finally.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
const VITE = join(dirname(createRequire(import.meta.url).resolve('vite/package.json')), 'bin/vite.js');

const MODE = process.argv[2] ?? 'all', BLOCKS = +(process.env.BLOCKS ?? 4), FRAMES = +(process.env.FRAMES ?? 150);
const OLD = process.env.OLD, NEW = process.env.NEW, P_OLD = +(process.env.P_OLD ?? 5461), P_NEW = +(process.env.P_NEW ?? 5462);
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SHOTS = 'research/screens/BB2', DATA = 'research/chatgpt/data/BB2'; mkdirSync(SHOTS, { recursive: true }); mkdirSync(DATA, { recursive: true });
const LOCK = join(process.env.TEMP ?? tmpdir(), 'gb-browser-c38.lock');
const PLANTED = readFileSync('src/examples/planted.json', 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
for (let i = 0; existsSync(LOCK); i++) { if (i > 40) throw new Error('browser lock still held after 20 min'); await sleep(30000); }
writeFileSync(LOCK, 'BB2');
const servers = []; let proc, profile;
try {
  for (const [dir, port] of [[OLD, P_OLD], [NEW, P_NEW]]) servers.push(spawn(process.execPath, [VITE, 'preview', '--outDir', dir, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' }));
  await sleep(4000);
  profile = tempProfile('bb2-');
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
  const base = which => `http://127.0.0.1:${which === 'old' ? P_OLD : P_NEW}/`;
  const settled = async () => { await sleep(1500); for (let i = 0; i < 120 && (await ev(`document.body.innerText.includes('Building the tank')`)); i++) await sleep(300); await sleep(1500); };
  /** a fresh page load of `which` build with `q` ("?co2mist" or ""), the planted scene, the CO2 / air rows and the camera set. */
  const load = async (which, qs, rows, valve) => {
    await send('Page.navigate', { url: 'about:blank' });
    await send('Page.navigate', { url: base(which) + qs });
    for (let i = 0; i < 60 && !(await ev(`location.origin === ${JSON.stringify(base(which).slice(0, -1))} && document.readyState === 'complete'`).catch(() => false)); i++) await sleep(300);
    if (!(await ev(`localStorage.getItem('tanklook.scene') === ${JSON.stringify(PLANTED)}`).catch(() => false))) { await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(PLANTED)}); 1`); await send('Page.navigate', { url: base(which) + qs }); }
    for (let i = 0; i < 150; i++) { if (await ev('!!(window.__gb && __gb.viewer && __gb.viewer.active.length)').catch(() => false)) break; await sleep(400); }
    await sleep(1500);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button, a, div')].find(e => e.textContent.trim() === 'Just look around')?.click(); 1`);
    await ev(`__gb.store.edit(t => { t.tech = { ...(t.tech ?? {}), filters: undefined, rows: { ...(t.tech?.rows ?? {}), ...${JSON.stringify(rows)} }, airValve: ${valve} }; if (${valve} === undefined) delete t.tech.airValve; t.camera = { ...t.camera, az: 12, el: 6, zoom: 1 }; }); 1`);
    await settled();
  };
  /* everything but the bubble mesh is hidden: plants and fish move on wall-clock state, so whole pages are not repeatable (a new-vs-new control showed it); the bubbles are what this lane changed */
  const freeze = t => ev(`(() => { const v = __gb.viewer; Object.defineProperty(v, 'swayT', { get: () => ${t}, set() {}, configurable: true }); const vp = v.active[0]; vp.scene.traverse(o => { const m = o.material; if (o.isMesh && !o.userData.bubbles) o.visible = false; }); v.draw(); return 1; })()`);
  const bubbleBox = () => ev(`(() => { const vp = __gb.viewer.active[0]; const out = []; vp.scene.traverse(o => { if (o.userData.bubbles) out.push(o); }); if (!out.length) return null; vp.cam.updateMatrixWorld(true);
    const r = __gb.viewer.renderer.domElement.getBoundingClientRect(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const m of out) { const b = m.geometry.boundingBox; for (const X of [b.min.x, b.max.x]) for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) { const p = new (b.min.constructor)(X, Y, Z); m.localToWorld(p); p.project(vp.cam); const sx = r.left + (p.x + 1) / 2 * r.width, sy = r.top + (1 - p.y) / 2 * r.height; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, n: out.length }; })()`);
  const shot = async clip => (await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })).result.data;
  const dest = (name, b64) => writeFileSync(join(SHOTS, name), Buffer.from(b64, 'base64'));

  // ---------------- images: flag off parity (+ flag-on mixed as a bonus), frozen clock ----------------
  const CASES = [
    { id: 'air-valve0', qs: '', rows: { air: 'airstone', co2: 'none' }, valve: 0 },
    { id: 'air-valve50', qs: '', rows: { air: 'airstone', co2: 'none' }, valve: 0.5 },
    { id: 'air-valve100', qs: '', rows: { air: 'airstone', co2: 'none' }, valve: 1 },
    { id: 'mixed-off', qs: '', rows: { air: 'airstone', co2: 'pressurized' }, valve: 0.5 },
    { id: 'mixed-on', qs: '?co2mist', rows: { air: 'airstone', co2: 'pressurized' }, valve: 0.5 },
  ];
  const TIMES = [7300, 11900]; // ms on the bubble clock (swayT); two phases so the rising and the surface-pop parts both show
  if (MODE === 'images' || MODE === 'all') {
    const res = [];
    for (const c of CASES) {
      const grabs = {};
      for (const which of ['old', 'new', 'new2']) {
        await load(which === 'new2' ? 'new' : which, c.qs, c.rows, c.valve);
        for (const t of TIMES) {
          await freeze(t); await sleep(300); await ev('__gb.viewer.draw(); 1');
          const box = await bubbleBox();
          grabs[`${which}-${t}`] = { full: await shot(), crop: box ? await shot({ x: Math.max(0, box.x - 20), y: Math.max(0, box.y - 20), width: Math.min(700, box.w + 40), height: Math.min(700, box.h + 40) }) : null, box };
        }
      }
      const diff = (x, y, box) => ev(`(async () => { const L = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
        const [a, b] = await Promise.all([L(${JSON.stringify(x)}), L(${JSON.stringify(y)})]); const cv = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
        const A = cv(a), B = cv(b), W = a.width, bx = ${JSON.stringify(box)}; let n = 0, nb = 0, mx = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
        for (let i = 0; i < A.length; i += 4) { const m = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (m) { n++; if (m > mx) mx = m; const px = (i / 4) % W / 2, py = Math.floor(i / 4 / W) / 2; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); if (bx && px >= bx.x && px <= bx.x + bx.w && py >= bx.y && py <= bx.y + bx.h) nb++; } }
        return { diffPixels: n, diffPixelsInBubbleBox: nb, maxChannelDiff: mx, diffBoundsCss: n ? [x0, y0, x1, y1].map(Math.round) : null }; })()`);
      for (const t of TIMES) {
        const o = grabs[`old-${t}`], n = grabs[`new-${t}`], n2 = grabs[`new2-${t}`];
        const r = { case: c.id, qs: c.qs, valve: c.valve, rows: c.rows, clockMs: t, bubbleBoxCss: n.box, oldVsNew: await diff(o.full, n.full, n.box), newVsNewControl: await diff(n2.full, n.full, n.box) };
        res.push(r); console.log(c.id, t, JSON.stringify(r.oldVsNew), 'control', JSON.stringify(r.newVsNewControl));
        if (t === TIMES[0]) { if (o.crop) dest(`${c.id}-before.png`, o.crop); if (n.crop) dest(`${c.id}-after.png`, n.crop); }
      }
    }
    writeFileSync(join(SHOTS, 'diff.json'), JSON.stringify({ when: new Date().toISOString(), before: 'main 6a7c6aaa2 (BB1 shader for every airstone)', after: 'BB2 branch', resolution: '1400x900 css @2x', results: res }, null, 1));
  }

  // ---------------- perf: fresh-page ABBA ----------------
  const measure = () => ev(`(async () => { const v = __gb.viewer, gl = v.renderer.getContext(); const raf = () => new Promise(r => requestAnimationFrame(r));
    for (let i = 0; i < 60; i++) { v.dirty = true; v.draw(); await raf(); }
    // pacing: normal loop, no finish. cpu = draw() call time; dt = rAF to rAF interval
    const cpu = [], dt = []; let last = performance.now();
    for (let i = 0; i < ${FRAMES}; i++) { await raf(); const now = performance.now(); dt.push(now - last); last = now; const t = performance.now(); v.draw(); cpu.push(performance.now() - t); }
    // batched: 10 draws then one finish, per-draw average (GPU work included, no per-draw sync)
    const batch = []; for (let i = 0; i < ${Math.round(FRAMES / 10)}; i++) { const t = performance.now(); for (let k = 0; k < 10; k++) v.draw(); gl.finish(); batch.push((performance.now() - t) / 10); }
    // synchronized: finish after every draw (reported separately)
    const sync = []; for (let i = 0; i < ${FRAMES}; i++) { const t = performance.now(); v.draw(); gl.finish(); sync.push(performance.now() - t); }
    return { cpu, dt, batch, sync }; })()`);
  const summ = a => ({ p50: +med(a).toFixed(3), p95: +q(a, 0.95).toFixed(3), n: a.length });
  const page = async (which, qs, rows) => { await load(which, qs, rows, undefined); const m = await measure(); return { which, qs, raw: m, cpu: summ(m.cpu), dt: summ(m.dt), batch: summ(m.batch), sync: summ(m.sync) }; };
  const CONFIGS = [
    { id: 'mist-only', rows: { air: 'none', co2: 'pressurized' }, A: ['new', ''], B: ['new', '?co2mist'], aa: [['new', ''], ['new', '']] },
    { id: 'mist+airstone', rows: { air: 'airstone', co2: 'pressurized' }, A: ['new', ''], B: ['new', '?co2mist'], aa: [['new', ''], ['new', '']] },
    { id: 'air-only-oldbuild-vs-newbuild', rows: { air: 'airstone', co2: 'none' }, A: ['old', ''], B: ['new', ''], aa: [['new', ''], ['new', '']] },
  ];
  if (MODE === 'perf' || MODE === 'all') {
    const out = { when: new Date().toISOString(), resolution: '1400x900 css @2x', blocks: BLOCKS, frames: FRAMES, configs: [] };
    for (const c of CONFIGS) {
      const run = async (X, Y) => { // ABBA blocks of fresh pages; returns per-block {X:[..],Y:[..]} summaries
        const blocks = [];
        for (let b = 0; b < BLOCKS; b++) { const order = [X, Y, Y, X], pages = []; for (const [w, s] of order) pages.push(await page(w, s, c.rows)); blocks.push({ order: order.map(o => o.join('')), pages }); console.log(c.id, 'block', b + 1, pages.map(p => p.cpu.p50 + '/' + p.batch.p50).join(' ')); }
        return blocks;
      };
      const paired = (blocks, key, stat) => blocks.map(bl => { const x = [bl.pages[0], bl.pages[3]].map(p => p[key][stat]), y = [bl.pages[1], bl.pages[2]].map(p => p[key][stat]); return (y[0] + y[1]) / 2 - (x[0] + x[1]) / 2; });
      const sumPair = blocks => Object.fromEntries(['cpu', 'dt', 'batch', 'sync'].map(k => [k, { p50: { diffs: paired(blocks, k, 'p50').map(d => +d.toFixed(3)), median: +med(paired(blocks, k, 'p50')).toFixed(3) }, p95: { diffs: paired(blocks, k, 'p95').map(d => +d.toFixed(3)), median: +med(paired(blocks, k, 'p95')).toFixed(3) } }]));
      const ab = await run(c.A, c.B), aa = await run(c.aa[0], c.aa[1]);
      out.configs.push({ id: c.id, A: c.A.join(''), B: c.B.join(''), ab: { blocks: ab, paired: sumPair(ab) }, aa: { blocks: aa, paired: sumPair(aa) } });
      writeFileSync(join(DATA, 'perf.json'), JSON.stringify(out));
      console.log(c.id, 'AB', JSON.stringify(sumPair(ab)), '\n  AA', JSON.stringify(sumPair(aa)));
    }
  }
  ws.close();
} finally {
  try { proc?.kill(); } catch {}
  for (const s of servers) try { s.kill(); } catch {}
  try { rmSync(LOCK, { force: true }); } catch {}
}
