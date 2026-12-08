// PX2: cost of the PL2 plant fixes (?pl1=all) on a planted scene with hornwort, anacharis, stem, ludwigia, lotus and lettuce present.
//   node scripts/px2-pl1.mjs --dist dist-px2 [--reps 3] [--order off,on,on,off | off,def,full,full,def,off] [--frames 600] [--scene research/perf/px2/planted-pl1-scene.json] [--out dir]
// ?pl1 is read at plant-geometry build time, so the flag cannot be flipped inside one page: each condition is a FRESH pinned headless Edge, run in ABBA order (off,on,on,off) per rep,
// so slow machine drift cancels between the two off runs and the two on runs. Inside each page (adaptive resolution off, seeded Math.random, swim and sway on, viewport 1050 x 850 DPR 1)
// two conditions alternate in shuffled blocks per frame: `all` (everything drawn) and `noplants` (plant meshes hidden), so the plant share of CPU and GPU is measured in the same frames in
// both flag states and the page-to-page offset cancels in (all - noplants). Per frame: CPU ms (viewer.draw), GPU ms (EXT_disjoint_timer_query_webgl2, diagnostic, read three frames late),
// draw calls and triangles; plus the plant mesh inventory (meshes, triangles, vertices by mesh). Analysis: python scripts/px2-pl1-analyze.py <out>
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir, cpus } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
import { distId } from './px2-dist-id.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-px2'), REPS = +opt('reps', 3), FR = +opt('frames', 600), ORDER = opt('order', 'off,on,on,off').split(','), OUT = opt('out', 'research/chatgpt/data/PX2-pl1'), SCENE = opt('scene', 'research/perf/px2/planted-pl1-scene.json');
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
await new Promise(r => srv.once('listening', r));
const ID = distId(DIST, opt('src-sha', ''));
console.log('dist id: ' + JSON.stringify(ID));
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;

const PAGE = frames => `(async () => {
  const v = __gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), raf = () => new Promise(r => requestAnimationFrame(() => r())), now = () => performance.now();
  v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers?.();
  const ms = [], plants = [];
  for (const vp of v.active) vp.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && o.material && o.visible) { ms.push(o); const m = [].concat(o.material)[0], u = m.userData ?? {}; if (u.plantClip || o.geometry?.attributes?.aGrow) plants.push(o); } });
  const geo = o => { const g = o.geometry; return { v: g?.attributes?.position?.count ?? 0, t: g ? (g.index ? g.index.count : g.attributes?.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1) : 0 }; };
  const inv = { meshes: plants.length, verts: 0, tris: 0, perMesh: [] };
  for (const o of plants) { const g = geo(o); inv.verts += g.v; inv.tris += g.t; if (inv.perMesh.length < 400) inv.perMesh.push([o.name || null, g.v, Math.round(g.t)]); }
  const conds = ['all', 'noplants'], apply = c => { for (const o of plants) o.visible = c === 'all'; };
  const info = v.renderer.info; info.autoReset = false;
  for (let i = 0; i < 80; i++) { v.swayT += 33; v.draw(); await raf(); }
  const order = []; for (let b = 0; b < ${frames} / 2; b++) { const a = [0, 1]; if (Math.random() < 0.5) a.reverse(); order.push(...a); }
  // GPU timer queries: every query goes into a bounded pending queue (max 16) and is drained in order as soon as it is available (they complete in order), plus a bounded wait after the last frame, so a
  // slow-to-resolve query is waited for instead of dropped (the earlier harness read frame f-3 and dropped whatever was not ready: 125 to 176 of 300 survived, biased by load). Coverage is reported per page.
  const L = { cond: [], cpu: [], gpu: [], calls: [], tris: [] }, pend = [], cov = { total: 0, valid: 0, disjoint: 0, lost: 0 };
  const drain = () => { while (pend.length) { const e = pend[0]; if (!gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) break; const dis = ext && gl.getParameter(ext.GPU_DISJOINT_EXT); if (dis) { L.gpu[e.k] = null; cov.disjoint++; } else { L.gpu[e.k] = +(gl.getQueryParameter(e.q, gl.QUERY_RESULT) / 1e6).toFixed(3); cov.valid++; } gl.deleteQuery(e.q); pend.shift(); } };
  for (let f = 0; f < order.length; f++) {
    const ci = order[f]; apply(conds[ci]); v.swayT += 33; info.reset();
    const q = ext ? gl.createQuery() : null; if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    const t = now(); v.draw(); const cpu = now() - t; if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
    L.cond.push(ci); L.cpu.push(+cpu.toFixed(3)); L.calls.push(info.render.calls); L.tris.push(info.render.triangles); L.gpu.push(null);
    if (q) { cov.total++; pend.push({ q, k: f }); if (pend.length > 16) { const e = pend.shift(); gl.deleteQuery(e.q); cov.lost++; } }
    await raf(); drain();
  }
  for (let j = 0; j < 240 && pend.length; j++) { await raf(); drain(); } // bounded final drain (240 frames)
  cov.lost += pend.length; for (const e of pend) gl.deleteQuery(e.q);
  for (const o of plants) o.visible = true;
  return { conds, inv, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], L, gpuCoverage: cov };
})()`;

// machine load during a run (other lanes' browser jobs, QA headless Chrome): CPU time of all cores and of the pinned cores 4,6,8,10 between the start and the end of the measured page, plus the chrome / msedge / node process counts at the start and end
const loadSnap = () => { const procs = {}; try { for (const l of execFileSync('tasklist', ['/FO', 'CSV', '/NH'], { encoding: 'utf8' }).split('\n')) { const m = l.match(/^"([^"]+)"/); if (m && /^(chrome|msedge|node)\.exe$/i.test(m[1])) procs[m[1].toLowerCase()] = (procs[m[1].toLowerCase()] ?? 0) + 1; } } catch {} return { cpus: cpus().map(c => ({ ...c.times })), procs, t: Date.now() }; };
const loadDiff = (a, b) => { const u = (x, y) => { const tot = ['user', 'nice', 'sys', 'idle', 'irq'].reduce((s, k) => s + (y[k] - x[k]), 0), idle = y.idle - x.idle; return tot > 0 ? 100 * (1 - idle / tot) : 0; }; const per = a.cpus.map((c, i) => u(c, b.cpus[i])); const pin = [4, 6, 8, 10].filter(i => i < per.length).map(i => per[i]); const oth = per.filter((_, i) => ![4, 6, 8, 10].includes(i)); return { machinePct: +(per.reduce((s, x) => s + x, 0) / per.length).toFixed(1), pinnedPct: +(pin.reduce((s, x) => s + x, 0) / pin.length).toFixed(1), nonPinnedPct: +(oth.reduce((s, x) => s + x, 0) / oth.length).toFixed(1), procsStart: a.procs, procsEnd: b.procs, seconds: +((b.t - a.t) / 1000).toFixed(1) }; };
async function run(flag) {
  const profile = mkdtempSync(join(tmpdir(), 'pxl-'));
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
    ws.onclose = () => { for (const p of pend.values()) p.rej(new Error('browser connection closed (profile reaped or browser died)')); pend.clear(); }; // a killed browser must fail the page (retry), not hang it
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 1800000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Page.navigate', { url: base + ({ on: '?pl1=all', def: '?pl1=all', full: '?pl1=all&pl1d=1', gate: '?pl1=all', nogate: '?pl1=all&pl1g=0' }[flag] ?? '?x=1') }); // def = PL2's trimmed default (pl1d 0.4), full = pl1d=1 (the first-look detail)
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(4000);
    const pl1 = await ev('document.location.search');
    const L0 = loadSnap(); const r = await ev(PAGE(FR)); r.search = pl1; r.load = loadDiff(L0, loadSnap()); return r;
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}
for (let rep = 1; rep <= REPS; rep++) for (let pos = 0; pos < ORDER.length; pos++) {
  const flag = ORDER[pos]; let r; try { r = await run(flag); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 160)}); one retry`); r = await run(flag); }
  r.flag = flag; r.rep = rep; r.pos = pos; r.distId = ID; writeFileSync(join(OUT, `run-r${rep}-p${pos}-${flag}.json.gz`), gzipSync(JSON.stringify(r)));
  console.log(`r${rep} p${pos} ${flag}: load ${r.load.pinnedPct}% pinned / ${r.load.nonPinnedPct}% other cores; GPU coverage ${r.gpuCoverage.valid}/${r.gpuCoverage.total} (disjoint ${r.gpuCoverage.disjoint}, lost ${r.gpuCoverage.lost}); ${r.search} plant meshes ${r.inv.meshes}, ${r.inv.verts} verts, ${Math.round(r.inv.tris)} tris`);
}
srv.close(); process.exit(0);
