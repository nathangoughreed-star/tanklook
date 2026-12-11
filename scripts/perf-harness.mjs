// `node scripts/perf-harness.mjs [--dist dist-perf] [--view planted] [--suite|--cond idle] [--rounds 5] [--pairs 100]`
// Repeatable perf benchmark harness (lane PH1, 2026-12-03). Changes no app code. Builds on scripts/perf-fish.mjs: the
// production build with the debug handle (`VITE_GB_HANDLE=1 npx vite build --outDir dist-perf`), headless Edge on the
// hardware GPU over the DevTools protocol, viewer.draw() timed per frame (CPU ms, GPU ms by timer query), conditions
// ALTERNATING frame by frame (memory perf-ab-alternate-frames).
// What it adds over perf-fish.mjs:
//   isolation: the browser (and every child it spawns: GPU, renderers) starts through `cmd start /affinity MASK /HIGH`, so it
//     is pinned to --cores (default 4,6,8,10 = one thread of four P cores, none of them core 0) at High priority; every
//     process of that browser is then re-read and the real mask / priority recorded. --reserve additionally moves every OTHER
//     node / msedge / chrome / claude process onto the complement of those cores for the run and restores them afterwards.
//   fixed everything: seeded Math.random, frozen fx clock, fixed canvas (--w 1050 --h 850 --dpr 1), fixed scene file, fixed
//     swim / sway state, the same warm-up. The page's own wall-clock fish roaming is NOT frozen (recorded as a limitation).
//   A/A: --a "<expr>" --b "<expr>" (default: both the same, which is the environment test). Each run = fresh browser.
//   suite: --suite runs the conditions idle, idle-pinned, busy, busy-pinned, busy-pinned-reserved ROUND-ROBIN for --rounds
//     rounds (so drift in time hits every condition equally). busy = --load N (default 22) spinning node processes, normal priority.
// Output (--out dir): one JSON per run (raw per-frame arrays) + summary.json (median / p95 per run and the spread across runs).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir, cpus } from 'node:os';
import { join, extname } from 'node:path';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; }, flag = k => argv.includes('--' + k);
const DIST = opt('dist', 'dist-perf'), VIEW = opt('view', 'planted'), PAIRS = +opt('pairs', 100), ROUNDS = +opt('rounds', 5), OUT = opt('out', 'research/perf/harness');
const W = +opt('w', 1050), H = +opt('h', 850), DPR = +opt('dpr', 1), LOAD = +opt('load', cpus().length);
const CORES = opt('cores', '4,6,8,10').split(',').map(Number), NCPU = cpus().length;
const SEED = +opt('seed', 12345), WARM = +opt('warm', 40), WARM_S = +opt('warm-s', 0), DISCARD = +opt('discard', 0); // WARM_S: seconds of back-to-back drawing before measuring (power-state ramp-up); DISCARD: first pairs dropped from every statistic
const QUERY = opt('query', ''), THROTTLE = +opt('throttle', 1); // PX1: --throttle N = CDP CPU throttling rate for the page (lower-end CPU proxy; 1 = off) // PX1: page-address query for the app under test, e.g. '?po1=unicache'
const EXPR_A = opt('a', 'v.swim=true; v.swimAuto=false; v.sway=true'), EXPR_B = opt('b', EXPR_A);
const SUITE = ['idle', 'idle-pinned', 'busy', 'busy-pinned', 'busy-pinned-reserved'];
const CONDS = opt('conds', '') ? opt('conds').split(',') : flag('suite') ? SUITE : [opt('cond', 'idle-pinned')];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const maskOf = cs => cs.reduce((m, c) => m | (1n << BigInt(c)), 0n);
const ALL = (1n << BigInt(NCPU)) - 1n, PIN = maskOf(CORES), REST = ALL & ~PIN;

// ---------- process helpers (PowerShell: affinity / priority of live processes) ----------
const ps = script => { try { return execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const hex = m => m.toString(16);
/** Every process (id, affinity, priority) whose command line contains `needle`. */
const procsOf = (needle, name = 'msedge.exe') => JSON.parse(ps(`$p = Get-CimInstance Win32_Process -Filter "Name='${name}'" | Where-Object { $_.CommandLine -like '*${needle}*' } | ForEach-Object { $q = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue; if ($q) { [pscustomobject]@{ id = $_.ProcessId; affinity = [string]$q.ProcessorAffinity.ToInt64(); priority = [string]$q.PriorityClass } } }; ConvertTo-Json -InputObject @($p) -Compress`) || '[]');
/** Start a command through `cmd start /affinity /priority`, so the process and everything it spawns inherit the mask. */
function startPinned(exe, args, { mask = null, priority = '' } = {}) {
  const q = s => (/[ ()]/.test(s) ? `"${s}"` : s);
  const line = `start "" ${mask != null ? `/affinity ${hex(mask)}` : ''} ${priority} /B ${q(exe)} ${args.map(q).join(' ')}`;
  return spawn('cmd.exe', ['/d', '/s', '/c', `"${line}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
}
/** Busy load: N processes that spin forever (stand-ins for other chats' dev servers and renders). */
const startLoad = n => Array.from({ length: n }, () => spawn(process.execPath, ['-e', 'for(;;){}'], { stdio: 'ignore', windowsHide: true }));
const stopLoad = ls => { for (const l of ls) try { l.kill(); } catch { /* gone */ } };
/** --reserve: move every other node / msedge / chrome / claude process off the reserved cores; returns the restore function. */
function evict(exceptNeedles) {
  const names = ['node', 'msedge', 'chrome', 'claude'];
  const out = ps(`$keep = @(${exceptNeedles.map(n => `'${n}'`).join(',')}); $r = @(); foreach ($n in '${names.join("','")}') { foreach ($p in Get-Process -Name $n -ErrorAction SilentlyContinue) { if ($p.Id -eq ${process.pid}) { continue }; $cl = (Get-CimInstance Win32_Process -Filter "ProcessId=$($p.Id)" -ErrorAction SilentlyContinue).CommandLine; $skip = $false; foreach ($k in $keep) { if ($cl -and $cl -like "*$k*") { $skip = $true } }; if ($skip) { continue }; try { $old = $p.ProcessorAffinity.ToInt64(); $p.ProcessorAffinity = [IntPtr]($old -band ${REST}); $r += "$($p.Id):$old" } catch {} } }; $r -join ','`).trim();
  const saved = out ? out.split(',').map(s => s.split(':')) : [];
  return { moved: saved.length, restore: () => { if (saved.length) ps(saved.map(([id, a]) => `try { (Get-Process -Id ${id}).ProcessorAffinity = [IntPtr]${a} } catch {}`).join('; ')); } };
}
const cpuBusy = (ms = 1000) => { const snap = () => cpus().reduce((a, c) => { const t = c.times; a.idle += t.idle; a.all += t.user + t.nice + t.sys + t.idle + t.irq; return a; }, { idle: 0, all: 0 }); const a = snap(); return sleep(ms).then(() => { const b = snap(); return Math.round(100 * (1 - (b.idle - a.idle) / (b.all - a.all))); }); };

// ---------- static server for the build ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f));
}).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = process.env.BROWSER_EXE ?? ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const sceneText = readFileSync(VIEW.endsWith('.json') ? VIEW : `src/examples/${VIEW}.json`, 'utf8');
const SEEDER = `(() => { let s = ${SEED} >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;

const stats = a => { const x = a.filter(v => v != null && isFinite(v)).sort((p, q) => p - q), at = f => x[Math.min(x.length - 1, Math.floor(f * x.length))]; return x.length ? { n: x.length, median: +at(0.5).toFixed(3), p95: +at(0.95).toFixed(3), min: +x[0].toFixed(3), max: +x[x.length - 1].toFixed(3) } : null; };

/** One run: fresh browser, `cond` isolation, PAIRS alternating A/B frames. */
async function run(cond, round) {
  const pinned = cond.includes('pinned'), busy = cond.startsWith('busy'), reserved = cond.includes('reserved');
  const profile = tempProfile('ph-'), load = busy ? startLoad(LOAD) : [];
  let evicted = null, proc = null, ws = null;
  try {
    if (busy) await sleep(2500); // let the spinners reach every core
    const before = await cpuBusy(800);
    const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
    proc = startPinned(exe, args, pinned ? { mask: PIN, priority: '/HIGH' } : {});
    const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
    const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
    if (reserved) evicted = evict([profile]);
    ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
    let id = 0; const pend = new Map();
    ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
    if (THROTTLE > 1) await s('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    const ev = async (expression, timeout = 600_000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base });
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(sceneText)}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    for (let attempt = 0; attempt < 5; attempt++) {
      await s('Page.navigate', { url: base + QUERY });
      for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0')) break; await sleep(200); }
      for (let i = 0; i < 300; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild')) break; await sleep(200); }
      for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(2500);
      if (await ev('(__gb.viewer.draw(), __gb.viewer.renderer.info.render.calls > 100)')) break;
    }
    if (pinned) ps(`Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { try { (Get-Process -Id $_.ProcessId).PriorityClass = 'High' } catch {} }`); // children inherit the mask, not the priority
    const procs = procsOf(profile), hardware = await ev('(() => { const g = __gb.viewer.renderer.getContext(), d = g.getExtension("WEBGL_debug_renderer_info"); return { renderer: d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?", timerQuery: !!g.getExtension("EXT_disjoint_timer_query_webgl2"), canvas: [__gb.viewer.renderer.domElement.width, __gb.viewer.renderer.domElement.height] }; })()');
    const t0 = Date.now();
    const res = await ev(`(async () => {
      const v = __gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), raf = () => new Promise(r => requestAnimationFrame(() => r()));
      if (window.__fx) __fx.time(1); // frozen fx clock
      v.scanMovers();
      const ex = { A: ${JSON.stringify(EXPR_A)}, B: ${JSON.stringify(EXPR_B)} }, R = { A: { cpu: [], gpu: [], calls: [] }, B: { cpu: [], gpu: [], calls: [] } };
      const info = v.renderer.info; info.autoReset = false;
      for (let i = 0; i < ${WARM}; i++) { v.swayT += 33; v.draw(); await raf(); }
      for (const t1 = performance.now() + ${WARM_S} * 1000; performance.now() < t1;) { v.swayT += 33; v.draw(); await raf(); }
      for (let k = 0; k < ${PAIRS}; k++) for (const n of ['A', 'B']) {
        new Function('v', ex[n])(v); info.reset(); v.swayT += 33;
        const q = ext ? gl.createQuery() : null; if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        const t = performance.now(); v.draw(); const cpu = performance.now() - t; if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
        R[n].cpu.push(cpu); R[n].calls.push(info.render.calls);
        await raf();
        if (q) { for (let j = 0; j < 100 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); j++) await raf(); const bad = gl.getParameter(ext.GPU_DISJOINT_EXT); R[n].gpu.push(bad ? null : gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); }
      }
      // diagnostic: GPU ms per draw when 10 draws run back to back inside ONE query (GPU kept busy) vs one draw per rAF above
      const burst = []; for (let k = 0; k < 8 && ext; k++) { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); for (let i = 0; i < 10; i++) { v.swayT += 33; v.draw(); } gl.endQuery(ext.TIME_ELAPSED_EXT); await raf(); for (let j = 0; j < 100 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); j++) await raf(); burst.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e7); gl.deleteQuery(q); }
      return { fish: v.drifters.length, R, burst, raf: await (async () => { const a = []; let p = performance.now(); for (let i = 0; i < 60; i++) { await raf(); const n = performance.now(); a.push(n - p); p = n; } return a; })() };
    })()`);
    const procsAfter = procsOf(profile), after = await cpuBusy(500);
    const r = { cond, round, at: new Date().toISOString(), cpuBusyBeforePct: before, cpuBusyAfterPct: after, seconds: +((Date.now() - t0) / 1000).toFixed(1), browserProcs: procs, browserProcsAfter: procsAfter, evictedOthers: evicted?.moved ?? 0, hardware, fish: res.fish, burstGpuPerDrawMs: stats(res.burst), rafIntervalMs: stats(res.raf), raw: res.R };
    for (const n of ['A', 'B']) for (const k in res.R[n]) res.R[n][k] = res.R[n][k].slice(DISCARD);
    const frame = n => res.R[n].cpu.map((c, i) => c + (res.R[n].gpu[i] ?? NaN)); // CPU submit + GPU time, ms (upper bound of frame cost)
    r.summary = { cpuA: stats(res.R.A.cpu), cpuB: stats(res.R.B.cpu), gpuA: stats(res.R.A.gpu), gpuB: stats(res.R.B.gpu), sumA: stats(frame('A')), sumB: stats(frame('B')),
      pairedCpuRatio: stats(res.R.A.cpu.map((a, i) => a / res.R.B.cpu[i]))?.median, pairedGpuRatio: stats(res.R.A.gpu.map((a, i) => a / res.R.B.gpu[i]))?.median };
    return r;
  } finally {
    try { ws?.close(); } catch { /* gone */ }
    evicted?.restore(); stopLoad(load);
    ps(`Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`);
    await sleep(800); try { rmSync(profile, { recursive: true, force: true }); } catch { /* busy */ }
  }
}

// ---------- main ----------
mkdirSync(OUT, { recursive: true });
const runs = [];
process.on('SIGINT', () => process.exit(130));
try {
  for (let round = 1; round <= ROUNDS; round++) for (const cond of CONDS) {
    process.stdout.write(`round ${round}/${ROUNDS}  ${cond} ... `);
    try {
      const r = await run(cond, round); runs.push(r);
      writeFileSync(join(OUT, `run-${cond}-r${round}.json`), JSON.stringify(r));
      console.log(`cpu med ${r.summary.cpuA.median} / ${r.summary.cpuB.median}  gpu med ${r.summary.gpuA?.median} / ${r.summary.gpuB?.median}  ratio cpu ${r.summary.pairedCpuRatio} gpu ${r.summary.pairedGpuRatio}  busy ${r.cpuBusyBeforePct}%  ${r.seconds}s`);
    } catch (e) { console.log('FAILED: ' + e.message.split('\n')[0]); }
  }
} finally { srv.close(); }

// Across-run spread per condition: for each metric, the median of every run's median (A and B pooled, since A/A), and (max - min) / 2 / median as +- %.
const spread = xs => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b), m = s[s.length >> 1]; return s.length ? { runs: s.length, values: s.map(v => +v.toFixed(3)), median: +m.toFixed(3), plusMinusPct: +(100 * (s[s.length - 1] - s[0]) / 2 / m).toFixed(1) } : null; };
const summary = { when: new Date().toISOString(), view: VIEW, pairs: PAIRS, rounds: ROUNDS, size: [W, H, DPR], cores: CORES, load: LOAD, seed: SEED, exprA: EXPR_A, exprB: EXPR_B, conditions: {} };
for (const cond of CONDS) {
  const rs = runs.filter(r => r.cond === cond), pool = k => rs.flatMap(r => [r.summary[k + 'A']?.median, r.summary[k + 'B']?.median]);
  const p95 = k => rs.flatMap(r => [r.summary[k + 'A']?.p95, r.summary[k + 'B']?.p95]);
  summary.conditions[cond] = { runs: rs.length, cpuMedian: spread(pool('cpu')), cpuP95: spread(p95('cpu')), gpuMedian: spread(pool('gpu')), gpuP95: spread(p95('gpu')),
    pairedCpuRatioPerRun: rs.map(r => r.summary.pairedCpuRatio), pairedGpuRatioPerRun: rs.map(r => r.summary.pairedGpuRatio), busyBeforePct: rs.map(r => r.cpuBusyBeforePct) };
}
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
console.log('\ncondition              runs  cpu med (+-%)   cpu p95 (+-%)   gpu med (+-%)   gpu p95 (+-%)');
for (const [c, v] of Object.entries(summary.conditions)) { const f = x => x ? `${x.median} (${x.plusMinusPct})`.padEnd(15) : '-'.padEnd(15); console.log(`${c.padEnd(22)} ${String(v.runs).padEnd(5)} ${f(v.cpuMedian)} ${f(v.cpuP95)} ${f(v.gpuMedian)} ${f(v.gpuP95)}`); }
