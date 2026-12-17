// R406 harness (perf-campaign). Declared in PROTOCOL-R406.md. Harness-only: no app edit.
//   node research/programs/perf-campaign/scripts/r406-run.mjs <job> --dist <dir> --scene <json> --outdir <dir> [--tag x] [--reps N] [--fish N] [--require-gpu Arc]
// jobs: cold (load to usable + 5 s), hover (cold + settle + direct and CDP-driven hover), edit (cold + settle + edit sequence), pix (pixel/hit-test identity capture)
// Run through scripts/lowprio.ps1. One browser at a time.
import { tempProfile } from '../../../../scripts/lib/temp-profile.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { cpus } from 'node:os';
import { join, extname, basename } from 'node:path';
import { reapOnExit } from '../../../../scripts/edge-reap.mjs';
import { startAmbient, summarize } from './ambient.mjs';

const argv = process.argv.slice(2), JOB = argv[0], opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist'), SCENE = opt('scene'), OUT = opt('outdir', 'research/programs/perf-campaign/data/r406'), TAG = opt('tag', 'x'), REQ = new RegExp(opt('require-gpu', 'Arc'));
const FISH = opt('fish') == null ? null : +opt('fish'), W = 1050, H = 850;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ps = script => { try { return execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const servers = new Map();
const serve = dist => { if (servers.has(dist)) return servers.get(dist); const s = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(dist, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0); const b = `http://127.0.0.1:${s.address().port}/`; servers.set(dist, b); return b; };
const exe = process.env.BROWSER_EXE ?? ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 20261217 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const q = (a, f) => { const x = a.filter(Number.isFinite).sort((p, r) => p - r); return x.length ? +x[Math.min(x.length - 1, Math.floor(f * x.length))].toFixed(3) : null; };

// ---- page-side probes (installed before any app script) ----
const PROBE = `(() => {
  const P = window.__p = { phase: 'load', marks: [], lt: [], loaf: [], raf: [], gl: {}, glSlow: [], tdu: [], calls: {}, tRender: null, tUsable: null };
  P.mark = n => { P.marks.push([n, performance.now()]); P.phase = n; };
  const bn = s => { const m = /([^\\/\\\\?]+\\.(?:js|ts|mjs))/.exec(s || ''); return m ? m[1].replace(/-[A-Za-z0-9_]{6,}\\./, '.') : '?'; };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) P.lt.push({ s: e.startTime, d: e.duration, ph: P.phase }); }).observe({ type: 'longtask', buffered: true }); } catch {}
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) P.loaf.push({ s: e.startTime, d: e.duration, b: e.blockingDuration, ph: P.phase, sc: (e.scripts || []).slice(0, 3).map(x => ({ f: x.sourceFunctionName, u: bn(x.sourceURL), d: Math.round(x.duration) })) }); }).observe({ type: 'long-animation-frame', buffered: true }); } catch {}
  const tick = t => { P.raf.push(t); if (P.raf.length < 100000) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const wrapGL = () => { const pr = WebGL2RenderingContext.prototype;
    for (const n of ['linkProgram', 'compileShader', 'getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getShaderParameter', 'useProgram', 'getUniformLocation', 'getActiveUniform']) { const o = pr[n]; pr[n] = function (...a) { const t = performance.now(); const r = o.apply(this, a); const ms = performance.now() - t; const g = P.gl[n] || (P.gl[n] = { n: 0, sum: 0, max: 0 }); g.n++; g.sum += ms; if (ms > g.max) g.max = ms; if (ms > 5) P.glSlow.push({ t, name: n, ms, ph: P.phase }); return r; }; } };
  wrapGL();
  const od = HTMLCanvasElement.prototype.toDataURL; HTMLCanvasElement.prototype.toDataURL = function (...a) { const t = performance.now(); const r = od.apply(this, a); const st = (new Error().stack || '').split('\\n'); P.tdu.push({ t, ms: performance.now() - t, w: this.width, h: this.height, ph: P.phase, caller: st.slice(2, 5).map(bn).join('<') }); return r; };
  const ob = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (...a) { P.tdu.push({ t: performance.now(), ms: 0, w: this.width, h: this.height, ph: P.phase, caller: 'toBlob' }); return ob.apply(this, a); };
  const timed = (obj, name, key) => { const o = obj[name]; if (typeof o !== 'function') return; const arr = P.calls[key] = []; obj[name] = function (...a) { const t = performance.now(); const r = o.apply(this, a); arr.push([t, performance.now() - t, P.phase]); return r; }; };
  let gb; Object.defineProperty(window, '__gb', { configurable: true, get: () => gb, set: v => { gb = v; const V = v.viewer; P.mark('gb'); for (const [o, n, k] of [[V, 'buildAndLink', 'buildAndLink'], [V, 'hitTest0', 'hitTest0'], [V, 'handleAt', 'handleAt'], [V, 'standAt', 'standAt'], [V.roam, 'update', 'roam'], [V.cling, 'update', 'cling'], [V.crawl, 'update', 'crawl']]) timed(o, n, k);
    const poll = () => { const vv = V; if (P.tRender == null && vv.renderer.info.render.calls > 0) P.tRender = performance.now(); if (P.tRender != null && P.tUsable == null && !vv.reveal && !vv.needsBuild && vv.renderer.domElement.width > 0) { P.tUsable = performance.now(); P.mark('usable'); } if (P.tUsable == null) requestAnimationFrame(poll); }; requestAnimationFrame(poll); } });
})()`;

const cpuBusy = (ms = 1000) => { const snap = () => cpus().reduce((a, c) => { const t = c.times; a.idle += t.idle; a.all += t.user + t.nice + t.sys + t.idle + t.irq; return a; }, { idle: 0, all: 0 }); const a = snap(); return sleep(ms).then(() => { const b = snap(); return Math.round(100 * (1 - (b.idle - a.idle) / (b.all - a.all))); }); };
const sweep = profile => ps(`Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`);

function sceneText() {
  const s = JSON.parse(readFileSync(SCENE, 'utf8'));
  if (FISH != null) { const t = s.tanks[s.active || 0]; t.fish = t.fish.slice(0, FISH); }
  return JSON.stringify(s);
}

async function withPage(fn) {
  const profile = tempProfile('r406-'); reapOnExit(profile); let proc = null, ws = null;
  const csv = join(OUT, `amb-${TAG}.csv`); mkdirSync(OUT, { recursive: true }); const amb = startAmbient(csv); await sleep(10_000); const split = Date.now();
  try {
    const base = serve(DIST), t0 = Date.now();
    const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
    proc = spawn(exe, args, { stdio: 'ignore', windowsHide: true });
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
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 300_000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const ctx = { s, ev, send, base, W, H };
    // seed localStorage on a blank load (no probes needed), then the measured load with the probes in place
    await s('Page.navigate', { url: base });
    await sleep(1500);
    await ev(`localStorage.clear(); localStorage.setItem('tanklook.scene', ${JSON.stringify(sceneText())}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
    const before = await cpuBusy(1500);
    await s('Page.navigate', { url: base });
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__p && __p.tUsable != null').catch(() => false)) break; await sleep(200); }
    const hw = await ev('(() => { const g = __gb.viewer.renderer.getContext(), d = g.getExtension("WEBGL_debug_renderer_info"); return { renderer: d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?", ua: navigator.userAgent }; })()');
    if (!REQ.test(hw.renderer)) throw new Error('wrong renderer: ' + hw.renderer);
    const sc = await ev('(() => { const t = __gb.store.scene.tanks[__gb.store.scene.active || 0]; return { name: __gb.store.scene.name, fish: t.fish.length, items: t.items.length, stand: !!t.stand?.show, drifters: __gb.viewer.drifters.length }; })()');
    const resources = await ev(`performance.getEntriesByType('resource').filter(e => /\\.js/.test(e.name)).map(e => e.name.split('/').pop().split('?')[0]).slice(0, 40)`);
    const res = await fn(ctx);
    const after = await cpuBusy(500); await amb.stop();
    const p = await ev(`(() => { const P = __p; return { marks: P.marks, tRender: P.tRender, tUsable: P.tUsable, lt: P.lt, loaf: P.loaf, raf: P.raf, gl: P.gl, glSlow: P.glSlow, tdu: P.tdu, calls: P.calls, tank: performance.getEntriesByType('mark').filter(m => /^tank/.test(m.name)).map(m => [m.name, m.startTime]) }; })()`);
    return { job: JOB, tag: TAG, dist: DIST, scene: basename(SCENE), fishArg: FISH, sceneInfo: sc, at: new Date().toISOString(), seconds: +((Date.now() - t0) / 1000).toFixed(1), cpuBusyBeforePct: before, cpuBusyAfterPct: after, ambient: summarize(csv, split), hardware: hw, chunks: resources, p, res };
  } finally {
    try { ws?.send(JSON.stringify({ id: 999999, method: 'Browser.close' })); await sleep(500); ws?.close(); } catch {}
    try { await amb.stop(); } catch {}
    try { if (proc?.pid) execFileSync('taskkill', ['/F', '/T', '/PID', String(proc.pid)], { stdio: 'ignore' }); } catch {}
    sweep(profile); await sleep(800); try { rmSync(profile, { recursive: true, force: true }); } catch {}
  }
}

const clickDone = async ({ ev }) => { for (let i = 0; i < 20; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(400); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) return true; } return false; };
const settle = async ({ ev }, ms) => { await ev(`(async () => { for (let i = 0; i < 600 && (__gb.viewer.reveal || __gb.viewer.needsBuild); i++) await new Promise(r => requestAnimationFrame(r)); __p.mark('settled'); })()`); await sleep(ms); };

const JOBS = {
  async cold(ctx) { await sleep(5000); return { note: 'load to usable + 5 s' }; },

  async hover(ctx) {
    const { ev, s } = ctx;
    await clickDone(ctx); await settle(ctx, 3000);
    // (1) direct in-page calls: 200 points on a deterministic lattice; first 20 discarded in analysis
    const direct = await ev(`(() => { const v = __gb.viewer, r = v.canvas.getBoundingClientRect(), out = { hit: [], handle: [], stand: [] }; const pts = []; for (let i = 0; i < 200; i++) pts.push([r.left + r.width * (0.05 + 0.9 * ((i * 0.618034) % 1)), r.top + r.height * (0.05 + 0.9 * ((i * 0.381966 + 0.2) % 1))]);
      for (const [x, y] of pts) { let t = performance.now(); v.hitTest0(x, y); out.hit.push(performance.now() - t); t = performance.now(); v.handleAt(x, y); out.handle.push(performance.now() - t); t = performance.now(); v.standAt(x, y); out.stand.push(performance.now() - t); }
      const S = v.active ? 0 : 0; return out; })()`);
    const sizes = await ev(`(() => { const v = __gb.viewer; let tris = 0, meshes = 0; for (const vp of v.active) for (const m of [...(vp.fishMeshes ?? []), ...(vp.itemMeshes ?? [])]) { meshes++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } return { meshes, tris: Math.round(tris) }; })()`);
    // (2) real moves: 300 CDP mouseMoved events at 16 ms pitch across the canvas, no buttons
    await ev('__p.mark("hover")'); const t0 = await ev('performance.now()');
    const rect = await ev('(() => { const r = __gb.viewer.canvas.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; })()');
    for (let i = 0; i < 300; i++) { const x = rect.l + rect.w * (0.05 + 0.9 * ((i * 0.618034) % 1)), y = rect.t + rect.h * (0.05 + 0.9 * ((i * 0.381966 + 0.2) % 1)); await s('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 }); await sleep(16); }
    const t1 = await ev('performance.now()'); await ev('__p.mark("hover-end")'); await sleep(500);
    return { direct, sizes, hoverWindow: [t0, t1] };
  },

  async edit(ctx) {
    const { ev } = ctx;
    await clickDone(ctx); await settle(ctx, 4000);
    const steps = [
      ['substrate-type', `__gb.store.edit(t => { t.substrate.show = true; t.substrate.type = t.substrate.type === 'sand' ? 'gravel' : 'sand'; })`],
      ['substrate-off-on', `(() => { __gb.store.edit(t => { t.substrate.show = false; }); })()`],
      ['substrate-back-on', `(() => { __gb.store.edit(t => { t.substrate.show = true; }); })()`],
      ['move-item', `__gb.store.edit(t => { const it = t.items.find(i => i.kind === 'wood' || i.kind === 'stone'); if (it) it.x += 60; })`],
      ['add-fish', `__gb.store.edit(t => { const f = t.fish[0]; if (f) t.fish.push({ ...f, id: Math.max(...t.fish.map(x => x.id)) + 1, x: f.x + 80 }); })`],
      ['rebuild-full', `(() => { __gb.viewer.rebuild(); })()`],
    ];
    const per = [];
    for (const [name, code] of steps) {
      await ev(`__p.mark(${JSON.stringify('e:' + name)})`);
      const a = await ev(`(() => { const t = performance.now(); ${code}; return t; })()`);
      await sleep(3500);
      per.push({ name, at: a, lastBuild: await ev('__gb.viewer.lastBuild.slice()') });
      await ev('__p.mark("quiet")'); await sleep(1500);
    }
    const key = await ev(`(() => { const S = __gb.store.scene.tanks[__gb.store.scene.active || 0]; const k = () => JSON.stringify([S.tank, S.items, S.terrain, S.water.level, S.substrate, S.layout]); const t = performance.now(); let n = 0; for (let i = 0; i < 1000; i++) n += k().length; return { ms1000: performance.now() - t, chars: n / 1000 }; })()`);
    return { per, worldKey: key };
  },

  // pixel / pick identity: freeze fx time, swim and sway off, draw, read the canvas back as a hash; hitTest0 over a 40-point grid
  async pix(ctx) {
    const { ev } = ctx;
    await clickDone(ctx); await settle(ctx, 3000);
    return await ev(`(async () => { const v = __gb.viewer; v.swim = false; v.sway = false; __fx.time(1.0); for (let i = 0; i < 20; i++) await new Promise(r => requestAnimationFrame(r)); v.draw();
      const h = async u8 => { const b = await crypto.subtle.digest('SHA-256', u8); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
      const url = v.canvas.toDataURL('image/png'); const bin = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0)); const thumb = v.thumbnail(); const tb = new TextEncoder().encode(thumb);
      const r = v.canvas.getBoundingClientRect(), picks = []; for (let i = 0; i < 40; i++) { const x = r.left + r.width * (0.05 + 0.9 * ((i * 0.618034) % 1)), y = r.top + r.height * (0.05 + 0.9 * ((i * 0.381966 + 0.2) % 1)); const p = v.hitTest0(x, y); picks.push(p ? [p.fishId, p.itemId, v.handleAt(x, y), v.standAt(x, y)] : null); }
      return { png: await h(bin), thumb: await h(tb), thumbLen: thumb.length, picks: JSON.stringify(picks) }; })()`);
  },
};

if (!JOBS[JOB]) { console.error('job: ' + Object.keys(JOBS).join('|')); process.exit(2); }
if (!DIST || !SCENE) { console.error('--dist and --scene required'); process.exit(2); }
try {
  const r = await withPage(JOBS[JOB]);
  r.sha = opt('sha', null);
  mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, `${JOB}-${TAG}.json`), JSON.stringify(r));
  console.log(`${JOB} ${TAG} ok usable ${r.p.tUsable?.toFixed(0)} ms, long>50 ${r.p.lt.filter(x => x.d > 50).length}, tdu ${r.p.tdu.length}/${r.p.tdu.reduce((a, x) => a + x.ms, 0).toFixed(0)} ms, ${r.hardware.renderer.slice(0, 40)}, busy ${r.cpuBusyBeforePct}/${r.cpuBusyAfterPct}%`);
} catch (e) { console.error(`${JOB} ${TAG} FAILED: ${e.message.split('\n')[0]}`); process.exitCode = 1; }
finally { setTimeout(() => process.exit(process.exitCode ?? 0), 300); }
