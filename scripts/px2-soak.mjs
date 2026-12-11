// PX2 objective 4a: the 20-minute soak. `?bench=<tank>&soak=1` (src/render/benchPage.ts: orbit camera, a small scene edit every 5 s, 1200 s measured after a 5 s warm-up) in a fresh pinned headless Edge on a
// VITE_GB_HANDLE=1 production build, with an outside sampler over the DevTools protocol so the HEAP TREND is recorded, which the bench page itself only reports as start / end:
//   node scripts/px2-soak.mjs --dist dist-px1 --tank planted [--gc-every 120] [--sample-every 30] [--out dir]
// Every --sample-every s: JS heap used WITHOUT a GC (Runtime.getHeapUsage), GPU geometry / texture / program counts, DOM counters. Every --gc-every s: a forced double GC first, then the same (post-GC heap, backing storage = ArrayBuffers).
// The forced GCs are a perturbation (tens of ms, 10 times in 20 minutes); the pacing record does not depend on them: an injected rAF logger keeps the rAF interval p50 / p95 / p99 and long-frame counts PER MINUTE for the
// whole run, so a slow degradation of pacing shows as a trend. Outputs <out>/soak-<tank>.json (samples, per-minute pacing, the bench page's own result) and prints the verdict figures.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-px1'), TANK = opt('tank', 'planted'), GCE = +opt('gc-every', 120), SME = +opt('sample-every', 30), SECS = +opt('secs', 1200), OUT = opt('out', 'research/chatgpt/data/PX2-soak');
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  window.__min = []; (function () { let last = performance.now(), start = last, cur = []; const pct = (a, f) => { const x = a.slice().sort((p, q) => p - q); return x.length ? +x[Math.min(x.length - 1, Math.floor(f * x.length))].toFixed(2) : null; };
    const tick = n => { cur.push(n - last); last = n; if (n - start >= 60000) { window.__min.push({ t: Math.round((n - performance.timeOrigin + performance.timeOrigin) / 1000), n: cur.length, p50: pct(cur, 0.5), p95: pct(cur, 0.95), p99: pct(cur, 0.99), max: +Math.max(...cur).toFixed(1), long33: cur.filter(x => x > 33.4).length, long50: cur.filter(x => x > 50).length }); cur = []; start = n; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); })();`;

const profile = tempProfile('pxs-');
reapOnExit(profile);
const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--enable-precise-memory-info', '--js-flags=--expose-gc', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
const qq = s => (/[ ()]/.test(s) ? `"${s}"` : s);
spawn('cmd.exe', ['/d', '/s', '/c', `"start "" /affinity ${MASK} /HIGH /B ${qq(exe)} ${args.map(qq).join(' ')}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
let ws = null; const report = { tool: 'px2-soak', when: new Date().toISOString(), dist: DIST, tank: TANK, secs: SECS, gcEvery: GCE, sampleEvery: SME, samples: [] };
try {
  const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable'); await s('HeapProfiler.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const ev = async (expression, timeout = 60000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
  await s('Page.navigate', { url: `${base}?bench=${TANK}&soak=1&secs=${SECS}` });
  for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
  report.start = Date.now(); let lastGc = 0, n = 0;
  const sample = async gc => {
    if (gc) { await s('HeapProfiler.collectGarbage', {}); await s('HeapProfiler.collectGarbage', {}); }
    const h = await s('Runtime.getHeapUsage'), dom = await s('Memory.getDOMCounters').catch(() => null);
    const g = await ev(`(() => { const v = __gb.viewer, i = v.renderer.info; return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? null, fish: v.drifters.length, edits: __gb.store.undoStack?.length ?? null, minutes: (window.__min || []).length }; })()`);
    report.samples.push({ tMin: +((Date.now() - report.start) / 60000).toFixed(2), gc, heapUsedMiB: +(h.usedSize / 1048576).toFixed(2), heapTotalMiB: +(h.totalSize / 1048576).toFixed(2), backingMiB: h.backingStorageSize != null ? +(h.backingStorageSize / 1048576).toFixed(2) : null, domNodes: dom?.nodes ?? null, listeners: dom?.jsEventListeners ?? null, ...g });
  };
  await sample(true); lastGc = Date.now();
  for (;;) {
    await sleep(SME * 1000);
    const gc = (Date.now() - lastGc) / 1000 >= GCE - 1; if (gc) lastGc = Date.now();
    await sample(gc); const x = report.samples.at(-1); console.log(`t ${x.tMin} min: heap ${x.heapUsedMiB} MiB${gc ? ' (post-GC)' : ''}, backing ${x.backingMiB}, geo ${x.geometries}, tex ${x.textures}, DOM ${x.domNodes}, undo ${x.edits}`);
    if (await ev('!!window.__benchResult')) break; if ((Date.now() - report.start) / 1000 > SECS + 600) throw new Error('soak did not finish in time');
  }
  await sample(true);
  report.bench = await ev('window.__benchResult'); report.perMinute = await ev('window.__min'); report.complete = true;
} catch (e) { report.error = String(e?.stack ?? e); process.exitCode = 1; console.error(report.error); }
finally { writeFileSync(join(OUT, `soak-${TANK}.json`), JSON.stringify(report, null, 1)); try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} srv.close(); }
process.exit(process.exitCode ?? 0);
