// PX2 R332: STEADY comparison of ?detail=1 on versus off on FRESH pages (ChatGPT 7487313740), on AX2's state-fix build.
//   node scripts/px2-detail-steady.mjs --dist <dist> --src-sha <sha> [--scene planted|bw|stress] [--dpr 1] [--reps 3] [--order off,on,on,off] [--frames 600] [--out dir]
// ?detail=1 is read at page load, so each condition is a fresh pinned headless Edge. Order per rep is a palindrome (off,on,on,off): the two pages of one condition in a rep are the SAME-CONDITION A/A
// (page-to-page floor of every metric), the paired delta of a rep is on - mean(off pages of that rep). Both conditions load ?breathe=1&finart=1&strike=1 (the three AX articulation flags, whose hooks
// the allocation scales or skips); `on` adds &detail=1. Inside a page nothing is toggled: 600 consecutive steady frames (swim and sway on, adaptive resolution off, seeded Math.random, viewport 1050 x 850).
// Per frame: viewer.draw CPU ms, roam.update ms, GPU ms (EXT_disjoint_timer_query_webgl2 through a bounded pending queue drained in order, coverage reported per page), draw calls. Once: per-fish projected
// body length in pixels (same formula as detailAlloc.projPx) at the start and the end, so the share of fish below each threshold is known. Every run file records the dist id (sha256 over the dist + source SHA).
// Analysis: python scripts/px2-detail-steady-analyze.py <out>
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
const DIST = opt('dist', 'dist-ax2'), REPS = +opt('reps', 3), FR = +opt('frames', 600), ORDER = opt('order', 'off,on,on,off').split(','), SK = opt('scene', 'planted'), DPR = +opt('dpr', 1);
const OUT = opt('out', 'research/chatgpt/data/PX2-detail-steady');
const SC = { planted: 'src/examples/planted.json', bw: 'src/examples/ss2-blackwater.json', stress: 'research/perf/stress-scene.json' };
const SCENE = SC[SK] ?? SK;
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true });
const ID = distId(DIST, opt('src-sha', ''));
console.log('dist id: ' + JSON.stringify(ID));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
await new Promise(r => srv.once('listening', r));
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;

const PAGE = frames => `(async () => {
  const v = __gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), raf = () => new Promise(r => requestAnimationFrame(() => r())), now = () => performance.now();
  v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers?.();
  const fish = v.drifters.slice();
  const cam = () => { const vp = (v.active && v.active[0]) || (v.vps && v.vps[0]); return vp && (vp.camera || vp.cam); };
  const Hb = v.renderer.domElement.height;
  const pxOf = (r, c) => { if (!c) return null; const e = r.matrixWorld.elements, p = c.position, d = Math.hypot(e[12] - p.x, e[13] - p.y, e[14] - p.z), len = r.userData.roam?.spec?.len; if (!len) return null; if (c.isPerspectiveCamera) return len * Hb / (2 * Math.max(1e-6, d) * Math.tan(c.fov * Math.PI / 360)); const h = (c.top - c.bottom) / (c.zoom || 1); return len * Hb / h; };
  const pxAll = () => fish.map(r => { const p = pxOf(r, cam()); return p == null ? null : +p.toFixed(1); });
  let upd = 0; const ou = v.roam.update.bind(v.roam); v.roam.update = (...a) => { const t = now(); const r = ou(...a); upd += now() - t; return r; };
  const info = v.renderer.info; info.autoReset = false;
  for (let i = 0; i < 80; i++) { v.swayT += 33; v.draw(); await raf(); }
  const px0 = pxAll();
  const L = { cpu: [], upd: [], gpu: [], calls: [], tris: [] }, pend = [], cov = { total: 0, valid: 0, disjoint: 0, lost: 0 };
  const drain = () => { while (pend.length) { const e = pend[0]; if (!gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) break; const dis = ext && gl.getParameter(ext.GPU_DISJOINT_EXT); if (dis) { L.gpu[e.k] = null; cov.disjoint++; } else { L.gpu[e.k] = +(gl.getQueryParameter(e.q, gl.QUERY_RESULT) / 1e6).toFixed(3); cov.valid++; } gl.deleteQuery(e.q); pend.shift(); } };
  for (let f = 0; f < ${frames}; f++) {
    v.swayT += 33; upd = 0; info.reset();
    const q = ext ? gl.createQuery() : null; if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    const t = now(); v.draw(); const cpu = now() - t; if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
    L.cpu.push(+cpu.toFixed(3)); L.upd.push(+upd.toFixed(3)); L.calls.push(info.render.calls); L.tris.push(info.render.triangles);
    if (q) { cov.total++; pend.push({ q, k: f }); if (pend.length > 16) { const e = pend.shift(); gl.deleteQuery(e.q); cov.lost++; } }
    await raf(); drain();
  }
  for (let j = 0; j < 240 && pend.length; j++) { await raf(); drain(); }
  cov.lost += pend.length; for (const e of pend) gl.deleteQuery(e.q);
  const px1 = pxAll();
  return { fish: fish.length, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], px0, px1, L, gpuCoverage: cov, search: document.location.search };
})()`;

async function run(flag) {
  const profile = tempProfile('pxd-');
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
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
    const ev = async (expression, timeout = 1800000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Page.navigate', { url: base + '?breathe=1&finart=1&strike=1' + (flag === 'on' ? '&detail=1' : '') });
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * DPR * 0.85)}`)) break; } await sleep(4000);
    return await ev(PAGE(FR));
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}
for (let rep = 1; rep <= REPS; rep++) for (let pos = 0; pos < ORDER.length; pos++) {
  const flag = ORDER[pos]; let r; try { r = await run(flag); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 160)}); one retry`); r = await run(flag); }
  Object.assign(r, { flag, rep, pos, scene: SK, dpr: DPR, distId: ID });
  writeFileSync(join(OUT, `run-${SK}-d${DPR}-r${rep}-p${pos}-${flag}.json.gz`), gzipSync(JSON.stringify(r)));
  const md = a => { const b = a.filter(x => x != null).sort((p, q) => p - q); return b[Math.floor(b.length / 2)]?.toFixed(2); };
  console.log(`${SK} d${DPR} r${rep} p${pos} ${flag}: ${r.search} fish ${r.fish}, cpu p50 ${md(r.L.cpu)}, upd ${md(r.L.upd)}, gpu ${md(r.L.gpu)}, coverage ${r.gpuCoverage.valid}/${r.gpuCoverage.total}`);
}
srv.close(); process.exit(0);
