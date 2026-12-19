// PO1 delivered-frame benchmark (lane PO1, R300, 2026-12-04). Changes no app code.
//   node scripts/po1-bench.mjs --plan <plan.json> --dir <dir> [--reps 3] [--order ABBA|AB|BA|round] [--dur 10] [--warm 6] [--busy N]
// One RUN = one fresh headless Edge (hardware GPU, vsync and frame-rate cap OFF so a light scene is not clamped to 60 Hz),
// one CONFIG, the app's OWN loop (renderer.setAnimationLoop -> drawGoverned / caustic step / sway step), real frame intervals:
//   draw gaps (start of one viewer.draw to the start of the next = what the person sees), rAF intervals, delivered fps = draws / s,
//   p50 / p95 / p99 / max, long-frame counts (> 33.3 and > 50 ms), the pixel ratio actually used, calls / triangles per draw,
//   CPU submit ms per draw, and (--gpu) GPU ms per draw by timer query (diagnostic only, never summed with CPU).
// Plan = JSON array of configs: { id, dist, q (query string, e.g. "?fx=-caustics"), scene (path), mode, w, h, dpr, pre (JS run
//   before warm-up), adaptive (false = governor off: the FIXED-quality comparison) }.
//   Optional init (JS run once in the seeding step, after localStorage is cleared and before the measured navigation; e.g. the
//   saved quality level `localStorage.setItem('tanklook.perf', ...)`, read by src/render/perf.ts at load; R407 S2). Absent = unchanged.
// modes: orbit  camera az moves every rAF (real camera motion through the store, as perf-baseline --orbit)
//        swim   no camera input: fish swim + plants sway + caustic steps, the loop's own throttled redraws (settled-but-alive)
//        still  nothing moves, draws are counted for a window (what the loop does when idle)
// Order: ABBA = for rep r, configs in plan order then reversed alternately (counterbalanced); `round` = round-robin.
// Each run records the other CPU load before / after (cpuBusyBeforePct, afterPct) so an overlapped run can be marked.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir, cpus } from 'node:os';
import { join, extname } from 'node:path';
import { reapOnExit } from './edge-reap.mjs';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; }, flag = k => argv.includes('--' + k);
const PLAN = JSON.parse(readFileSync(opt('plan'), 'utf8')), OUT = opt('dir', 'research/perf/po1-runs'), REPS = +opt('reps', 3), ORDER = opt('order', 'ABBA');
const DUR = +opt('dur', 10), WARM = +opt('warm', 6), BUSY = +opt('busy', 0), GPU = flag('gpu'), SEED = +opt('seed', 12345), CORES = opt('cores', '4,6,8,10').split(',').map(Number), PIN = flag('pin'), BUSYLOAD = +opt('busy', 0);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ps = script => { try { return execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const servers = new Map(); // dist -> base url
const serve = dist => { if (servers.has(dist)) return servers.get(dist); const s = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(dist, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0); const b = `http://127.0.0.1:${s.address().port}/`; servers.set(dist, b); return b; };
const exe = process.env.BROWSER_EXE ?? ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const SEEDER = `(() => { let s = ${SEED} >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const cpuBusy = (ms = 1000) => { const snap = () => cpus().reduce((a, c) => { const t = c.times; a.idle += t.idle; a.all += t.user + t.nice + t.sys + t.idle + t.irq; return a; }, { idle: 0, all: 0 }); const a = snap(); return sleep(ms).then(() => { const b = snap(); return Math.round(100 * (1 - (b.idle - a.idle) / (b.all - a.all))); }); };
const pct = (a, f) => { const x = a.filter(Number.isFinite).sort((p, q) => p - q); return x.length ? +x[Math.min(x.length - 1, Math.floor(f * x.length))].toFixed(3) : null; };

/** Page side. Returns raw arrays; all statistics are computed here in node from the raw data. */
const PAGE = (mode, dur, warm, gpu, adaptive) => `(async () => {
  const v = __gb.viewer, st = __gb.store, raf = () => new Promise(r => requestAnimationFrame(r));
  const gl = v.renderer.getContext(), ext = ${gpu} ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null, info = v.renderer.info; info.autoReset = false;
  const log = { t: [], cpu: [], calls: [], tris: [], ratio: [], q: [], sw: [] }; let rec = false;
  const od = v.draw.bind(v);
  v.draw = function () {
    if (!rec) return od();
    info.reset(); const q = ext ? gl.createQuery() : null; if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    const t = performance.now(); od(); const c = performance.now() - t; if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
    log.t.push(t); log.sw.push(v.swayT); log.cpu.push(c); log.calls.push(info.render.calls); log.tris.push(info.render.triangles); log.ratio.push(v.renderer.getPixelRatio()); if (q) log.q.push(q);
  };
  ${adaptive ? '' : 'v.adaptive = false;'}
  v.swim = true; v.swimAuto = false; v.sway = true;
  const rafs = []; let az = 0, k = 0, last = performance.now(), dirn = 1;
  const poke = () => window.dispatchEvent(new Event('pointermove'));
  const step = async () => { // one rAF of the mode's activity
    if ('${mode}' === 'orbit') { st.cam(c => { c.az += 1.5 * dirn; if (Math.abs(c.az - 12) > 25) dirn = -dirn; }); }
    else if (k % 60 === 0) poke();
    await raf(); const n = performance.now(); if (rec) rafs.push(n - last); last = n; k++;
  };
  const t0w = performance.now(); while (performance.now() - t0w < ${warm} * 1000) await step();
  rec = true; const t0 = performance.now(); while (performance.now() - t0 < ${dur} * 1000) await step(); rec = false; const span = performance.now() - t0;
  const gpuMs = []; if (ext) { for (const q of log.q) { for (let j = 0; j < 200 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); j++) await raf(); gpuMs.push(gl.getParameter(ext.GPU_DISJOINT_EXT) ? null : gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); } }
  delete log.q;
  return { span, log, rafs, gpuMs, govScale: v.govScale, adaptive: v.adaptive, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], dpr: v.renderer.getPixelRatio(), fish: v.drifters.length };
})()`;

/** B-33: a POSE UPDATE is a draw at which the animation clock (viewer.swayT: fish, plants, bubbles) advanced; caustic-only draws repeat the pose. */
function cadence(r) {
  const L = r.log, pt = [], dt = []; for (let i = 1; i < L.t.length; i++) if (L.sw[i] !== L.sw[i - 1]) { pt.push(L.t[i]); dt.push(L.sw[i] - L.sw[i - 1]); }
  const g = pt.slice(1).map((t, i) => t - pt[i]), mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), cv = a => { const m = mean(a); return a.length > 1 && m ? +(Math.sqrt(mean(a.map(x => (x - m) ** 2))) / m).toFixed(3) : null; };
  const dg = L.t.slice(1).map((t, i) => t - L.t[i]), s = r.span / 1000, longs = (a, ms) => a.filter(x => x > ms).length;
  return { poseUpdates: pt.length, poseRate: +(pt.length / s).toFixed(2), poseGapP50: pct(g, 0.5), poseGapP95: pct(g, 0.95), poseGapP99: pct(g, 0.99), poseGapMax: pct(g, 1), poseGapCV: cv(g), poseLong50: longs(g, 50), poseLong66: longs(g, 66.7), poseLongPerS: +(longs(g, 50) / s).toFixed(2),
    animStepP50: pct(dt, 0.5), animStepP95: pct(dt, 0.95), animStepCV: cv(dt), drawGapCV: cv(dg), drawGapShort12: dg.filter(x => x < 12).length, drawGapShortFrac: +(dg.filter(x => x < 12).length / (dg.length || 1)).toFixed(3), drawsPerPose: pt.length ? +(L.t.length / pt.length).toFixed(2) : null };
}
function stats(r, mode) {
  const L = r.log, gaps = L.t.slice(1).map((t, i) => t - L.t[i]), n = L.t.length;
  const longs = (a, ms) => a.filter(g => g > ms).length;
  return { cad: cadence(r), draws: n, deliveredFps: +(n / (r.span / 1000)).toFixed(2), gapP50: pct(gaps, 0.5), gapP95: pct(gaps, 0.95), gapP99: pct(gaps, 0.99), gapMax: pct(gaps, 1), long33: longs(gaps, 33.4), long50: longs(gaps, 50),
    rafP50: pct(r.rafs, 0.5), rafP95: pct(r.rafs, 0.95), rafP99: pct(r.rafs, 0.99), rafLong33: longs(r.rafs, 33.4), rafN: r.rafs.length,
    cpuP50: pct(L.cpu, 0.5), cpuP95: pct(L.cpu, 0.95), gpuP50: r.gpuMs.length ? pct(r.gpuMs, 0.5) : null, gpuP95: r.gpuMs.length ? pct(r.gpuMs, 0.95) : null,
    callsP50: pct(L.calls, 0.5), trisP50: pct(L.tris, 0.5), ratioMean: n ? +(L.ratio.reduce((a, b) => a + b, 0) / n).toFixed(3) : null, ratioMin: n ? Math.min(...L.ratio) : null };
}

/** Kill every msedge whose command line names this profile (one browser at a time; nothing may outlive its run). */
const sweep = profile => ps(`Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`);
async function run(cfg, runIdx, tag) {
  const profile = tempProfile('po1-'); reapOnExit(profile); /* PX2: ends this browser when the script is killed or throws */ let proc = null, ws = null, loads = [];
  try {
    if (BUSY) loads = Array.from({ length: BUSY }, () => spawn(process.execPath, ['-e', 'for(;;){}'], { stdio: 'ignore', windowsHide: true }));
    if (BUSY) await sleep(2000);
    const before = await cpuBusy(800), W = cfg.w ?? 1050, H = cfg.h ?? 850, DPR = cfg.dpr ?? 1, base = serve(cfg.dist), t0 = Date.now();
    const args = ['--headless=new', '--use-angle=d3d11', ...(flag('force-nvidia') ? ['--force_high_performance_gpu'] : []), '--ignore-gpu-blocklist', '--enable-gpu-rasterization', ...(flag('vsync') ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit']), '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
    if (PIN) { // same method as perf-harness.mjs: cmd start /affinity MASK /HIGH, so the browser and all its children inherit the mask
      const mask = CORES.reduce((m, c) => m | (1n << BigInt(c)), 0n).toString(16), q = x => (/[ ()]/.test(x) ? `"${x}"` : x);
      proc = spawn('cmd.exe', ['/d', '/s', '/c', `"start "" /affinity ${mask} /HIGH /B ${q(exe)} ${args.map(q).join(' ')}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
    } else proc = spawn(exe, args, { stdio: 'ignore', windowsHide: true });
    const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
    const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
    ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
    let id = 0; const pend = new Map();
    ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
    const ev = async (expression, timeout = 600_000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const sceneText = readFileSync(cfg.scene, 'utf8');
    await s('Page.navigate', { url: base });
    await ev(`localStorage.clear(); localStorage.setItem('tanklook.scene', ${JSON.stringify(sceneText)}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); ${cfg.init ? `(${cfg.init});` : ''} 1`);
    for (let attempt = 0; attempt < 5; attempt++) {
      await s('Page.navigate', { url: base + (cfg.q ?? '') });
      for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0')) break; await sleep(200); }
      for (let i = 0; i < 300; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild')) break; await sleep(200); }
      for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * DPR * 0.85)}`)) break; }
      await sleep(2000);
      if (await ev('(__gb.viewer.draw(), __gb.viewer.renderer.info.render.calls > 100)')) break;
    }
    if (PIN) ps(`Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { try { (Get-Process -Id $_.ProcessId).PriorityClass = 'High' } catch {} }`);
    const pinInfo = PIN ? JSON.parse(ps(`$p = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { $q = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue; if ($q) { [pscustomobject]@{ id = $_.ProcessId; affinity = [string]$q.ProcessorAffinity.ToInt64(); priority = [string]$q.PriorityClass } } }; ConvertTo-Json -InputObject @($p) -Compress`) || '[]') : null;
    const preResult = cfg.pre ? await ev(cfg.pre) : null;
    const hw = await ev('(() => { const g = __gb.viewer.renderer.getContext(), d = g.getExtension("WEBGL_debug_renderer_info"); return { renderer: d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?", timerQuery: !!g.getExtension("EXT_disjoint_timer_query_webgl2") }; })()');
    const r = await ev(PAGE(cfg.mode ?? 'orbit', DUR, WARM, GPU, cfg.adaptive !== false));
    const after = await cpuBusy(500);
    return { preResult, tag, runIdx, cfg, at: new Date().toISOString(), seconds: +((Date.now() - t0) / 1000).toFixed(1), cpuBusyBeforePct: before, cpuBusyAfterPct: after, hardware: hw, pinned: PIN ? { cores: CORES, procs: pinInfo } : null, canvas: r.canvas, fish: r.fish, govScale: r.govScale, adaptive: r.adaptive, stats: stats(r, cfg.mode), raw: r };
  } finally {
    try { ws?.send(JSON.stringify({ id: 999999, method: 'Browser.close' })); await sleep(500); ws?.close(); } catch { /* gone */ }
    for (const l of loads) try { l.kill(); } catch { /* gone */ }
    try { if (proc?.pid && !PIN) execFileSync('taskkill', ['/F', '/T', '/PID', String(proc.pid)], { stdio: 'ignore' }); } catch { /* gone */ }
    sweep(profile); await sleep(800); try { rmSync(profile, { recursive: true, force: true }); } catch { /* busy */ }
  }
}

mkdirSync(OUT, { recursive: true });
const seq = [];
for (let r = 1; r <= REPS; r++) { const o = PLAN.map(c => c.id); const flip = ORDER === 'ABBA' ? r % 2 === 0 : ORDER === 'BA'; seq.push(...(flip ? [...o].reverse() : o).map(id => ({ id, rep: r }))); }
process.on('SIGINT', () => process.exit(130));
process.on('exit', () => ps("Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | Where-Object { $_.CommandLine -like '*user-data-dir=*po1-*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"));
if (ps("(Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | Where-Object { $_.CommandLine -like '*user-data-dir=*po1-*' }).Count").trim() !== '0') { console.error('stale po1 browsers exist; aborting'); process.exit(2); }
let i = 0;
try {
  for (const { id, rep } of seq) {
    const cfg = PLAN.find(c => c.id === id), tag = `${id}-r${rep}`; i++;
    process.stdout.write(`[${i}/${seq.length}] ${tag} ... `);
    try { const r = await run(cfg, i, tag); writeFileSync(join(OUT, `run-${tag}.json`), JSON.stringify(r)); const s = r.stats; console.log(`fps ${s.deliveredFps} gap p50 ${s.gapP50} p95 ${s.gapP95} p99 ${s.gapP99} long33 ${s.long33} ratio ${s.ratioMean} cpu ${s.cpuP50} gpu ${s.gpuP50 ?? '-'} busy ${r.cpuBusyBeforePct}/${r.cpuBusyAfterPct}% ${r.seconds}s`); }
    catch (e) { console.log('FAILED: ' + e.message.split('\n')[0]); }
  }
} finally { for (const s of servers.values()) { /* servers die with the process */ } process.exit(0); }
