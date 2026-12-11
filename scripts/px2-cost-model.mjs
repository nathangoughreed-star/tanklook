// PX2 R332 cost model: what each fish-detail axis costs per fish, against the fish's projected size, and what the `?detail=1` allocation changes. Changes no app code.
//   node scripts/px2-cost-model.mjs --dist dist-px1 [--reps 3] [--scenes planted,bw,stress] [--variants base,lips] [--frames 600] [--dpr 1] [--out dir]
// Needs a production build with the debug handle (VITE_GB_HANDLE=1 npx vite build --outDir dist-px1) loaded with ?breathe=1&finart=1&strike=1&detail=1 so every flag's program text is the on one;
// the flags are then toggled per frame (JS-only: no sim rebuild, no program change) in seeded shuffled blocks, so the conditions share the same frames' load:
//   c0 all axes off | cB breathe | cF finart | cS strike | cA all three | cAD all three + detail allocation (`__detailSet`).
// `lips` is read at page load and changes the geometry, so it is a separate fresh-page variant (`--variants base,lips`, same flags plus &lips=1), compared run against run.
// Per frame, per condition, the page records: draw CPU ms (viewer.draw), roam.update ms, sim.step ms (so update - step = the pose-to-userData copy and per-fish feeds, the animation-sampling target),
// the summed ms inside every fish mesh's onBeforeRender hook (hookCalm: uniform push, detailPrep), GPU ms by timer query (diagnostic, never added to CPU), and PER FISH the hook ms and the projected body length
// in pixels (same formula as detailAlloc.projPx). The static server sends COOP/COEP so performance.now() has 5 us resolution (the hook is a few us per mesh; the 100 us default would not resolve it).
// Output: <out>/run-<scene>-<variant>-r<rep>.json.gz (raw), analysis by scripts/px2-cost-analyze.py.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-px1'), REPS = +opt('reps', 3), FR = +opt('frames', 600), OUT = opt('out', 'research/chatgpt/data/PX2-cost-model');
const SC = { planted: 'src/examples/planted.json', bw: 'src/examples/ss2-blackwater.json', stress: 'research/perf/stress-scene.json' };
const SCENES = opt('scenes', 'planted,bw,stress').split(','), VARIANTS = opt('variants', 'base,lips').split(',');
const DPR = +opt('dpr', 1), W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cross-origin-resource-policy': 'same-origin' }); r.end(readFileSync(f)); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;

const PAGE = frames => `(async () => {
  const v = __gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), raf = () => new Promise(r => requestAnimationFrame(() => r()));
  const now = () => performance.now();
  v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers?.();
  const fish = v.drifters.slice(), n = fish.length, acc = new Float64Array(n);
  const meta = fish.map((r, i) => { const sp = r.userData.roam?.spec; return { i, name: r.name || null, species: sp?.species ?? sp?.key ?? sp?.sp ?? null, len: sp?.len ?? null, tl: r.userData.moTl ?? null, specKeys: i === 0 ? Object.keys(sp ?? {}) : undefined }; });
  let wrapped = 0; fish.forEach((r, i) => r.traverse(o => { if (Object.prototype.hasOwnProperty.call(o, 'onBeforeRender')) { const ob = o.onBeforeRender; o.onBeforeRender = function (...a) { const t = now(); ob.apply(this, a); acc[i] += now() - t; }; wrapped++; } }));
  let upd = 0, simMs = 0, wsim = null; const ou = v.roam.update.bind(v.roam); v.roam.update = (...a) => { const t = now(); const r = ou(...a); upd += now() - t; return r; };
  const wrapSim = () => { const S = v.roam.sim; if (S && S !== wsim && typeof S.step === 'function') { const o = S.step.bind(S); S.step = (...a) => { const t = now(); const r = o(...a); simMs += now() - t; return r; }; wsim = S; } };
  const cam = () => { const vp = (v.active && v.active[0]) || (v.vps && v.vps[0]); return vp && (vp.camera || vp.cam); };
  const pxOf = (r, c, H) => { if (!c) return null; const e = r.matrixWorld.elements, p = c.position, d = Math.hypot(e[12] - p.x, e[13] - p.y, e[14] - p.z), len = r.userData.roam?.spec?.len; if (!len) return null; if (c.isPerspectiveCamera) return len * H / (2 * Math.max(1e-6, d) * Math.tan(c.fov * Math.PI / 360)); const h = (c.top - c.bottom) / (c.zoom || 1); return len * H / h; };
  const CONDS = [['c0', 0, 0, 0, 0], ['cB', 1, 0, 0, 0], ['cF', 0, 1, 0, 0], ['cS', 0, 0, 1, 0], ['cA', 1, 1, 1, 0], ['cAD', 1, 1, 1, 1]];
  const setC = c => { __breatheSet(!!c[1]); __finSet(!!c[2]); __strikeSet(!!c[3]); __detailSet(!!c[4]); };
  const info = v.renderer.info; info.autoReset = false;
  const L = { cond: [], cpu: [], upd: [], sim: [], hook: [], gpu: [], hookFish: [], px: [] }, qs = [];
  const order = []; while (order.length < ${frames}) { const b = [0, 1, 2, 3, 4, 5]; for (let i = 5; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } order.push(...b); }
  for (let i = 0; i < 80; i++) { v.swayT += 33; wrapSim(); v.draw(); await raf(); }
  const H = v.renderer.domElement.height; // detailAlloc reads the viewport height x pixel ratio = the drawing buffer height
  for (let f = 0; f < ${frames}; f++) {
    const ci = order[f], C = CONDS[ci]; setC(C); v.swayT += 33; wrapSim(); acc.fill(0); upd = 0; simMs = 0; info.reset();
    const q = ext ? gl.createQuery() : null; if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    const t = now(); v.draw(); const cpu = now() - t; if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
    L.cond.push(ci); L.cpu.push(cpu); L.upd.push(upd); L.sim.push(simMs); let hs = 0; for (let i = 0; i < n; i++) hs += acc[i]; L.hook.push(hs);
    L.hookFish.push(Array.from(acc, x => +x.toFixed(4))); const c = cam(); L.px.push(fish.map(r => { const p = pxOf(r, c, H); return p == null ? null : +p.toFixed(1); }));
    if (q) qs.push(q); else qs.push(null);
    await raf();
    if (qs.length > 3) { const q0 = qs[qs.length - 4]; if (q0) { L.gpu[qs.length - 4] = gl.getQueryParameter(q0, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(ext.GPU_DISJOINT_EXT) ? gl.getQueryParameter(q0, gl.QUERY_RESULT) / 1e6 : null; gl.deleteQuery(q0); } }
  }
  for (let k = Math.max(0, qs.length - 3); k < qs.length; k++) { const q0 = qs[k]; if (q0) { for (let j = 0; j < 100 && !gl.getQueryParameter(q0, gl.QUERY_RESULT_AVAILABLE); j++) await raf(); L.gpu[k] = gl.getParameter(ext.GPU_DISJOINT_EXT) ? null : gl.getQueryParameter(q0, gl.QUERY_RESULT) / 1e6; } }
  return { fish: n, wrapped, meta, conds: CONDS.map(c => c[0]), H, iso: self.crossOriginIsolated, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], L };
})()`;

async function run(sceneKey, variant) {
  const profile = tempProfile('pxc-');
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
    const ev = async (expression, timeout = 900000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SC[sceneKey], 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Page.navigate', { url: base + '?breathe=1&finart=1&strike=1&detail=1' + (variant === 'lips' ? '&lips=1' : '') });
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * DPR * 0.85)}`)) break; } await sleep(4000);
    return await ev(PAGE(FR));
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}
for (let rep = 1; rep <= REPS; rep++) for (const sk of SCENES) for (const vr of VARIANTS) {
  let r; try { r = await run(sk, vr); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 160)}); one retry`); r = await run(sk, vr); }
  r.scene = sk; r.variant = vr; r.rep = rep; r.dpr = DPR; writeFileSync(join(OUT, `run-${sk}-${vr}-d${DPR}-r${rep}.json.gz`), gzipSync(JSON.stringify(r)));
  const m = (k, c) => { const a = r.L.cond.map((x, i) => x === c ? r.L[k][i] : null).filter(x => x != null).sort((p, q) => p - q); return a[Math.floor(a.length / 2)]?.toFixed(3); };
  console.log(`${sk} ${vr} r${rep}: fish ${r.fish} wrapped ${r.wrapped} iso ${r.iso}; c0 cpu ${m('cpu', 0)} upd ${m('upd', 0)} sim ${m('sim', 0)} hook ${m('hook', 0)}; cAD hook ${m('hook', 5)} cpu ${m('cpu', 5)}`);
}
srv.close(); process.exit(0);
