// P4 (perf-campaign; adapted from scripts/px2-gpu-split.mjs, protocol PROTOCOL-P4.md): subsystem hide/toggle attribution on the four principal scenes. Original header follows.
// PX2 objective 4b: split the "other" GPU bucket (everything that is not fish or plants: glass, substrate, rocks, water, room, post meshes) and measure the live fx passes, one at a time.
//   node scripts/px2-gpu-split.mjs --dist dist-px1 [--reps 3] [--scenes planted,bw,stress] [--samples 60] [--expand solid,post] [--out dir]
// One fresh pinned headless Edge per run on a VITE_GB_HANDLE=1 production build, adaptive resolution off, seeded Math.random, viewport 1050 x 850 DPR 1 (drawing buffer 986 x 802).
// In ONE page the conditions alternate in shuffled blocks (every condition sees the same frames' load; no sim rebuild, no program change):
//   all     everything shown (baseline)
//   hide:<class>  the meshes of ONE class hidden, for every class of the non-fish non-plant bucket (class = the material's userData flags, e.g. solid / frost / sub / room / card / post / plain / glow, or "unflagged:<mesh type>:<material type>")
//   hide:fish, hide:plants (reference, the earlier limiter table), hide:other (all non-fish non-plant classes at once)
//   fx:<name>  one of the live fx switches turned off through __fx.set (caustics, shadows, mirror, absorb, depth, relief, sheen, roomlight, contact, ground, waterline, embed)
// Per frame: CPU ms (viewer.draw), GPU ms by timer query (diagnostic, polled three frames late). Saving of a condition = median(all) - median(condition) inside the run. Hiding things overlaps (a hidden pane also removes what is
// seen through it): the per-class savings are NOT additive and are compared to the hide:other total. Also records the class inventory (meshes, triangles, draw calls per class).
// Output: <out>/run-<scene>-r<rep>.json.gz, analysis scripts/px2-gpu-split-analyze.py.
import { tempProfile } from '../../../../scripts/lib/temp-profile.mjs';
import { spawn, execSync } from 'node:child_process';
import { startAmbient, summarize } from './ambient.mjs';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from '../../../../scripts/edge-reap.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-perf2'), REPS = +opt('reps', 1), REP0 = +opt('rep0', 1), SAMPLES = +opt('samples', 60), EXPAND = opt('expand', '').split(',').filter(Boolean), OUT = opt('out', 'research/programs/perf-campaign/data/p4/split');
const SC = { fig1: 'research/visual/er1/scenes/fig1.json', 'betta-bowl': 'src/examples/betta-bowl.json', 'photo-60t': 'research/visual/vf0/scenes/photo-60t.json', 'bench-stress': 'src/examples/bench-stress.json' };
const SCENES = opt('scenes', 'fig1,betta-bowl,photo-60t,bench-stress').split(',');
const W = 1187, H = 870; // as P1 (vf-shots default size)
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;

const PAGE = (samples, expand) => `(async () => {
  const v = __gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), raf = () => new Promise(r => requestAnimationFrame(() => r())), now = () => performance.now();
  v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers?.();
  const FL = ['plantClip', 'fish', 'fishCard', 'solid', 'frost', 'sub', 'room', 'card', 'post', 'plain', 'glow'], ms = [];
  for (const vp of v.active) vp.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && o.material && o.visible) ms.push(o); });
  const cls = new Map(), inv = {};
  for (const o of ms) { const m = [].concat(o.material)[0], u = m.userData ?? {}, k = FL.filter(x => u[x]).join('+'); let c;
    if (/fish/.test(k) || u.perFish) c = 'fish'; else if (/plantClip/.test(k) || o.geometry?.attributes?.aGrow) c = 'plants'; else c = k || ('unflagged:' + o.type + ':' + m.type);
    const g = o.geometry, tri = g ? (g.index ? g.index.count : g.attributes?.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1) : 0;
    (cls.get(c) ?? cls.set(c, []).get(c)).push(o); const e = inv[c] ??= { meshes: 0, tris: 0, names: [] }; e.meshes++; e.tris += tri; if (e.names.length < 4 && o.name) e.names.push(o.name); }
  const classes = [...cls.keys()], other = classes.filter(c => c !== 'fish' && c !== 'plants');
  const FXN = ['caustics', 'shadows', 'mirror', 'depth', 'relief', 'roomlight']; // live uniform switches only: sheen / contact / ground / waterline / embed recompile programs (about 1.3 s CPU per toggle in the smoke run) and are excluded
  const fxOn = {}; for (const n of FXN) fxOn[n] = true;
  const EXP = ${JSON.stringify(expand)}; // classes to also split PER MESH (one mesh hidden at a time), with each mesh's name, parent names, triangles and world size
  const meshConds = [], meshInfo = {};
  for (const k of EXP) (cls.get(k) ?? []).forEach((o, i) => { const id = 'mesh:' + k + '#' + i, g = o.geometry, bb = g?.boundingBox ?? (g?.computeBoundingBox(), g?.boundingBox), sz = bb ? [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map(x => +x.toFixed(1)) : null, ps = []; for (let p = o.parent; p && ps.length < 4; p = p.parent) ps.push(p.name || p.type);
    meshInfo[id] = { name: o.name || null, parents: ps, type: o.type, mat: [].concat(o.material)[0].type, tris: g ? (g.index ? g.index.count : g.attributes?.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1) : 0, localSize: sz, scale: o.scale.toArray().map(x => +x.toFixed(2)), userKeys: Object.keys(o.userData ?? {}).slice(0, 8), matKeys: Object.keys([].concat(o.material)[0].userData ?? {}).slice(0, 8) }; meshConds.push({ id, hideObj: o }); });
  const conds = [{ id: 'all' }, { id: 'AA' }, ...other.map(c => ({ id: 'hide:' + c, hide: [c] })), { id: 'hide:fish', hide: ['fish'] }, { id: 'hide:plants', hide: ['plants'] }, { id: 'hide:other', hide: other }, { id: 'hide:fish+plants', hide: ['fish', 'plants'] }, { id: 'hide:everything', hide: classes }, ...FXN.map(n => ({ id: 'fx:' + n, fx: n })), ...meshConds];
  const apply = c => { for (const o of ms) o.visible = true; if (window.__fx) __fx.set(fxOn); if (c.hide) for (const k of c.hide) for (const o of (cls.get(k) ?? [])) o.visible = false; if (c.hideObj) c.hideObj.visible = false; if (c.fx) __fx.set({ [c.fx]: false }); };
  const info = v.renderer.info; info.autoReset = false;
  for (let i = 0; i < 80; i++) { v.swayT += 33; v.draw(); await raf(); }
  const order = []; for (let b = 0; b < ${samples}; b++) { const a = conds.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } order.push(...a); }
  const L = { cond: [], cpu: [], gpu: [], calls: [], tris: [] }, qs = [];
  for (let f = 0; f < order.length; f++) {
    const ci = order[f]; apply(conds[ci]); v.swayT += 33; info.reset();
    const q = ext ? gl.createQuery() : null; if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    const t = now(); v.draw(); const cpu = now() - t; if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
    L.cond.push(ci); L.cpu.push(+cpu.toFixed(3)); L.calls.push(info.render.calls); L.tris.push(info.render.triangles); qs.push(q);
    await raf();
    if (f >= 3) { const k = f - 3, q0 = qs[k]; if (q0) { L.gpu[k] = gl.getQueryParameter(q0, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(ext.GPU_DISJOINT_EXT) ? +(gl.getQueryParameter(q0, gl.QUERY_RESULT) / 1e6).toFixed(3) : null; gl.deleteQuery(q0); } }
  }
  for (let k = Math.max(0, qs.length - 3); k < qs.length; k++) { const q0 = qs[k]; if (q0) { for (let j = 0; j < 100 && !gl.getQueryParameter(q0, gl.QUERY_RESULT_AVAILABLE); j++) await raf(); L.gpu[k] = gl.getParameter(ext.GPU_DISJOINT_EXT) ? null : +(gl.getQueryParameter(q0, gl.QUERY_RESULT) / 1e6).toFixed(3); } }
  for (const o of ms) o.visible = true; if (window.__fx) __fx.set(fxOn);
  return { conds: conds.map(c => c.id), inv, meshInfo, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], L };
})()`;

async function run(sceneKey) {
  const profile = tempProfile('pxg-');
  const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  const qq = s => (/[ ()]/.test(s) ? `"${s}"` : s);
  reapOnExit(profile);
  spawn(exe, args, { stdio: 'ignore', windowsHide: true });
  let ws = null;
  try {
    const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
    const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
    ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
    let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 1800000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SC[sceneKey], 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Page.navigate', { url: base + '?x=1' });
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(4000);
    const hw = await ev(`(() => { const g = __gb.viewer.renderer.getContext(), d = g.getExtension("WEBGL_debug_renderer_info"); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?"; })()`);
    if (!/Arc/i.test(hw)) throw new Error('gpu is not Intel Arc: ' + hw); // harness check: no silent fallback
    const res = await ev(PAGE(SAMPLES, EXPAND)); res.gpu = hw; return res;
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}
const sh = c => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const dirty = sh('git status --porcelain').split('\n').filter(l => l && !/research\/programs\/perf-campaign\//.test(l) && !/node_modules/.test(l));
if (dirty.length) { console.error('DIRTY TREE', dirty); process.exit(2); }
const SHA = sh('git rev-parse HEAD'), POWER = sh('powercfg /getactivescheme');
for (let rep = REP0; rep < REP0 + REPS; rep++) for (const sk of SCENES.map((_, i, a) => a[(i + rep) % a.length])) { // scene order rotated per rep
  if (existsSync(join(OUT, `run-${sk}-r${rep}.json.gz`))) { console.log('skip', sk, rep); continue; }
  const csv = join(OUT, `ambient-${sk}-r${rep}.csv`), amb = startAmbient(csv); await sleep(10_000); const split = Date.now();
  let r; try { r = await run(sk); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 160)}); one retry`); r = await run(sk); }
  await amb.stop(); r.ambient = summarize(csv, split); r.sha = SHA; r.power = POWER; r.dist = DIST; r.samples = SAMPLES; r.window = [W, H];
  r.scene = sk; r.rep = rep; writeFileSync(join(OUT, `run-${sk}-r${rep}.json.gz`), gzipSync(JSON.stringify(r)));
  console.log(new Date().toISOString(), `${sk} r${rep}: ${r.conds.length} conditions, ambient before cpu ${r.ambient.before?.cpuMean} during ${r.ambient.during?.cpuMean}`);
}
srv.close(); process.exit(0);
