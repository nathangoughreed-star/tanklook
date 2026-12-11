// PL3 R331: is the ?pl1 plant detail the same whatever order a tank was reached in? Plant vertex inventory of one scene in four orders, for each detail mode.
//   node scripts/pl3-orders.mjs --dist dist-pl3 --src-sha <sha> --scene research/perf/px2/gate-scenes/lotus-31.json --out research/chatgpt/data/PL3-pl1-deterministic/lotus-31 [--modes count,tier,full,off] [--orders fresh,incremental,compare,reload] [--base 8]
// Modes (one fresh headless Edge page each): count = ?pl1=all&pl1g=count (the PL2 gate), tier = ?pl1=all (the PL3 rule), full = ?pl1=all&pl1g=0 (base detail 0.4 for every plant), off = no flag.
// Orders: fresh = the whole scene loaded at once; incremental = the first --base plants loaded, the rest added one at a time through store.update (what the UI does);
// compare = incremental, then viewer.showPair([scene, a 5-plant variant of it]) and showPair(null) (Compare and back: every item re-planned); reload = incremental, scene saved as JSON, page reloaded.
// Per page: plant geometry inventory after the viewer is quiet (count, total vertices, sorted per-geometry vertex counts), and for compare / reload the same after the round trip.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
import { distId } from './px2-dist-id.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-pl3'), SCENE = opt('scene'), BASE = +opt('base', 8), MODES = opt('modes', 'count,tier,full,off').split(','), ORDERS = opt('orders', 'fresh,incremental,compare,reload').split(','), OUT = opt('out'), SHOTS = opt('shots', ''); // --shots dir: also save a JPEG still of the fresh-load frame per mode (same camera, seeded, frozen), for the matched strip
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true });
const ID = distId(DIST, opt('src-sha', ''));
const full = JSON.parse(readFileSync(SCENE, 'utf8'));
const plantsAll = full.tanks[0].items.filter(o => o.kind === 'plant');
const sceneWith = n => { const keep = new Set(plantsAll.slice(0, n).map(o => o.id)), s = JSON.parse(JSON.stringify(full)); s.tanks[0].items = s.tanks[0].items.filter(o => o.kind !== 'plant' || keep.has(o.id)); return s; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
await new Promise(r => srv.once('listening', r));
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const SETUP = `(() => { const v = __gb.viewer; v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = false; v.swimAuto = false; v.sway = false;
  window.__raf = () => new Promise(r => requestAnimationFrame(t => r(t)));
  window.__quiet = () => !v.needsBuild && !v.reveal && !v.buildHold;
  window.__settle = async () => { for (let i = 0; i < 400; i++) { v.draw(); await window.__raf(); if (window.__quiet()) { for (let k = 0; k < 20; k++) { v.draw(); await window.__raf(); } if (window.__quiet()) return true; } } return false; };
  window.__inv = () => { const m = new Map(); for (const vp of v.active) vp.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && o.geometry && o.material) { const mm = [].concat(o.material)[0], u = mm.userData ?? {}; if (u.plantClip || o.geometry.attributes?.aGrow) m.set(o.geometry.uuid, o.geometry.attributes?.position?.count ?? 0); } }); const a = [...m.values()].sort((x, y) => x - y); return { plants: __gb.store.scene.tanks[0].items.filter(o => o.kind === 'plant').length, geoms: a.length, verts: a.reduce((s, x) => s + x, 0), sorted: a }; };
  return true; })()`;

async function run(mode, order) {
  const profile = tempProfile('pl3-');
  const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  const qq = s => (/[ ()]/.test(s) ? `"${s}"` : s);
  reapOnExit(profile);
  spawn('cmd.exe', ['/d', '/s', '/c', `"start "" /affinity ${MASK} /HIGH /B ${qq(exe)} ${args.map(qq).join(' ')}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
  let ws = null;
  try {
    const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
    const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
    ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
    let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
    ws.onclose = () => { for (const p of pend.values()) p.rej(new Error('browser connection closed')); pend.clear(); };
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 600000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const q = { count: '?pl1=all&pl1g=count', tier: '?pl1=all', full: '?pl1=all&pl1g=0', off: '?x=1' }[mode];
    const start = order === 'fresh' ? sceneWith(plantsAll.length) : sceneWith(BASE);
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(JSON.stringify(start))}); localStorage.setItem('tanklook.swim','0'); localStorage.setItem('tanklook.sway','0'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    const open = async () => {
      await s('Page.navigate', { url: base + q });
      for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
      for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(3000);
      await ev(SETUP); if (!(await ev('window.__settle()'))) throw new Error('viewer never settled');
    };
    await open();
    const res = { mode, order, search: await ev('document.location.search'), distId: ID, scene: SCENE, base: BASE, inv: {} };
    res.inv.start = await ev('window.__inv()');
    if (SHOTS && order === 'fresh') { mkdirSync(SHOTS, { recursive: true }); const d = await ev(`(() => { const v = __gb.viewer; v.draw(); const c = v.renderer.domElement, k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); return k.toDataURL('image/jpeg', 0.88); })()`); writeFileSync(join(SHOTS, `${mode}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
    if (order !== 'fresh') {
      const t0 = Date.now();
      for (const it of plantsAll.slice(BASE)) { await ev(`__gb.store.update(s => { s.tanks[0].items.push(structuredClone(${JSON.stringify(it)})); }); 1`); await ev('window.__settle()'); }
      res.addMs = Date.now() - t0;
      res.inv.built = await ev('window.__inv()');
    }
    if (order === 'compare') {
      const keep5 = JSON.stringify(plantsAll.slice(0, 5).map(o => o.id));
      res.compareMs = await ev(`(async () => { const t0 = performance.now(), st = __gb.store, v = __gb.viewer, A = st.scene.tanks[0], B = JSON.parse(JSON.stringify(A)), keep = ${keep5}; B.items = B.items.filter(o => o.kind !== 'plant' || keep.includes(o.id)); v.showPair([A, B]); await window.__settle(); window.__mid = window.__inv(); v.showPair(null); await window.__settle(); return performance.now() - t0; })()`);
      res.inv.pair = await ev('window.__mid'); res.inv.afterCompare = await ev('window.__inv()');
    }
    if (order === 'reload') {
      const json = await ev('JSON.stringify(__gb.store.scene)');
      await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(json)}); 1`);
      await open(); res.inv.afterReload = await ev('window.__inv()');
    }
    res.inv.final = await ev('window.__inv()');
    return res;
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}
for (const mode of MODES) for (const order of (mode === 'off' ? ORDERS.filter(o => o === 'fresh' || o === 'incremental') : ORDERS)) {
  let r; try { r = await run(mode, order); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 200)}); one retry`); r = await run(mode, order); }
  writeFileSync(join(OUT, `${mode}-${order}.json.gz`), gzipSync(JSON.stringify(r)));
  console.log(`${mode} ${order}: plants ${r.inv.final.plants} geoms ${r.inv.final.geoms} verts ${r.inv.final.verts}` + (r.inv.afterCompare ? ` (pair ${r.inv.pair.verts})` : ''));
}
srv.close(); process.exit(0);
