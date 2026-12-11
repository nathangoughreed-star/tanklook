// transmission-guard: re-run on every three upgrade (and after touching src/render/transmissionRT.ts, build.ts disposeScene or the frosted film).
// Drives the REAL viewer in a REAL headless Edge (production build with VITE_GB_HANDLE=1) and checks that replacing a frosted tank scene no longer leaks three's transmission render target:
//   1 frosted route:   iwagumi (render.bg = frosted) draws through the transmission path (a transmissive film mesh is in the scene and a transmission target was bound: renderer.__tx.tracked >= 1);
//   2 replacements:    iwagumi <-> planted, 5 cycles through store.replace (the app's own rebuild path): renderer.info.memory.textures after cycle 1 equals after cycle 5, and tracked - released <= the frosted scenes now shown;
//   3 non-frost control: planted <-> betta-bowl, 5 cycles: no transmission target is ever bound (tracked 0) and textures are flat;
//   4 two cameras:     the viewer's pair mode (viewer.showPair([S, S]): two viewports, two scenes, two cameras, both frosted): >= 2 targets bound, then 5 replacements: textures flat, live targets <= 2.
// The unfixed build (no renderer.__tx) must FAIL check 2 and 4 on the texture counts: that is the guard's own sensitivity test.
//   node scripts/transmission-guard.mjs --dist dist-handle [--out file.json] [--cycles 5]   (exit code 0 = pass, 1 = fail)
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-handle'), OUT = opt('out', 'transmission-guard.json');
const names = opt('scenes', 'planted,iwagumi,betta-bowl').split(',');
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(dirname(OUT), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const raw = names.map(n => readFileSync(n.endsWith('.json') ? n : `src/examples/${n}.json`, 'utf8'));
const profile = tempProfile('pxr-');
reapOnExit(profile);
const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
const qq = s => (/[ ()]/.test(s) ? `"${s}"` : s);
spawn('cmd.exe', ['/d', '/s', '/c', `"start "" /affinity ${MASK} /HIGH /B ${qq(exe)} ${args.map(qq).join(' ')}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
let ws = null; const report = { tool: 'transmission-guard', dist: DIST, when: new Date().toISOString(), checks: [] };
const CYCLES = +opt('cycles', 5);
const check = (name, ok, detail) => { report.checks.push({ name, ok: !!ok, ...detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail)); if (!ok) process.exitCode = 1; };
try {
  const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const ev = async (expression, timeout = 240000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const wait = async (label, expr, ms = 240000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(expr)) return; } catch (e) { if (!/context|Cannot find|navigation/i.test(String(e))) throw e; } await sleep(250); } throw new Error('timeout waiting for ' + label); };
  const APP = '!!window.__gb && !!__gb.viewer && !!__gb.store.scene && __gb.store.scene.tanks.length > 0 && __gb.viewer.renderer.info.render.calls > 0';
  const quiet = `(() => { const v = __gb.viewer, c = v.renderer.info.render.calls, ok = !v.needsBuild && !v.reveal && !v.buildHold && c > 0 && window.__lastCalls === c; window.__lastCalls = c; return ok; })()`;
  const settle = async () => { await wait('quiet', quiet); await sleep(1000); await wait('quiet2', quiet); await sleep(2500); };
  const SNAP = '(() => { const s = __gb.store.snapshotAll().scene; return typeof s === "string" ? s : JSON.stringify(s); })()';
  const calm = `(() => { __gb.viewer.setSwim(false); __gb.viewer.setSway(false); __gb.viewer.adaptive = false; if (window.__fx) __fx.time(1); })()`;
  const parsed = [];
  for (let i = 0; i < raw.length; i++) { // each scene through the app's own load path once, then replayed with store.replace
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(raw[i])}); localStorage.setItem('tanklook.swim','0'); localStorage.setItem('tanklook.sway','0'); 1`);
    await s('Page.navigate', { url: base + '?x=1' }); await sleep(1500);
    await wait('app ' + names[i], APP); await ev(calm); await sleep(3000); parsed.push(await ev(SNAP));
  }
  const [IW, PL, BB] = [names.indexOf('iwagumi'), names.indexOf('planted'), names.indexOf('betta-bowl')];
  const load = async i => { await ev(`(() => { const st = __gb.store; st.replace(JSON.parse(${JSON.stringify(parsed[i])})); st.undoStack.length = 0; st.redoStack.length = 0; })()`); await settle(); };
  const probe = () => ev(`(() => { const v = __gb.viewer, r = v.renderer, tx = r.__tx ?? null, films = []; for (const vp of v.active) vp.scene?.traverse(o => { const m = o.material; if (m && !Array.isArray(m) && m.userData?.frost) films.push({ transmission: m.transmission, transparent: m.transparent }); }); return { textures: r.info.memory.textures, geometries: r.info.memory.geometries, tracked: tx ? tx.tracked : null, released: tx ? tx.released : null, hasTracker: !!tx, films, viewports: v.active.length }; })()`);
  const flat = rows => rows.slice(1).every(r => r.textures === rows[0].textures); // rows[0] = after the first cycle
  // 1 + 2: frosted route and replacements
  await load(IW); const p1 = await probe();
  check('1 frosted route draws through transmission', p1.films.length >= 1 && p1.films.some(f => f.transmission > 0) && (!p1.hasTracker || p1.tracked >= 1), { films: p1.films, tracked: p1.tracked, hasTracker: p1.hasTracker });
  const rows2 = []; for (let c = 0; c < CYCLES; c++) { await load(PL); await load(IW); rows2.push(await probe()); }
  const last2 = rows2.at(-1);
  check('2 frosted replacements: renderer texture count flat', flat(rows2), { textures: rows2.map(r => r.textures), geometries: last2.geometries });
  check('2 frosted replacements: targets released with their scene', !last2.hasTracker ? false : last2.tracked - last2.released <= last2.films.length, { tracked: last2.tracked, released: last2.released, framesShown: last2.films.length, hasTracker: last2.hasTracker });
  // 3: non-frost control
  await load(PL); const before3 = await probe(); const rows3 = []; for (let c = 0; c < CYCLES; c++) { await load(BB); await load(PL); rows3.push(await probe()); }
  const last3 = rows3.at(-1);
  check('3 non-frost control: textures flat', flat(rows3), { textures: rows3.map(r => r.textures) });
  check('3 non-frost control: no transmission target ever bound by it', !last3.hasTracker || last3.tracked === before3.tracked, { trackedBefore: before3.tracked, trackedAfter: last3.tracked });
  // 4: two cameras (pair mode: two viewports, two scenes, two cameras). Pair mode shows the setups it is given, so the replacements alternate showPair([planted x2]) and showPair([iwagumi x2]) (each a full rebuild of both viewports).
  await load(PL); await ev(`window.__SPL = __gb.viewer.setupOf(0); 1`); await load(IW); await ev(`window.__SIW = __gb.viewer.setupOf(0); 1`);
  const pair = async k => { await ev(`(() => { const v = __gb.viewer, S = window.${k}; v.showPair([S, S]); v.draw(); })()`); await settle(); };
  const base4 = await probe(); await pair('__SIW'); const t4 = await probe();
  check('4 two cameras: both frosted viewports drew through transmission', t4.viewports === 2 && t4.films.length >= 2 && (!t4.hasTracker || t4.tracked - base4.tracked >= 2), { viewports: t4.viewports, films: t4.films.length, trackedDelta: t4.tracked == null ? null : t4.tracked - base4.tracked });
  const rows4 = []; for (let c = 0; c < CYCLES; c++) { await pair('__SPL'); await pair('__SIW'); rows4.push(await probe()); }
  const last4 = rows4.at(-1);
  check('4 two cameras: renderer texture count flat over replacements', flat(rows4), { textures: rows4.map(r => r.textures) });
  check('4 two cameras: live targets <= viewports shown (+ the single-camera scene replaced before pair mode)', !last4.hasTracker ? false : last4.tracked - last4.released <= 2 + 1, { tracked: last4.tracked, released: last4.released });
  await ev(`__gb.viewer.showPair(null)`);
  report.complete = true;
} catch (e) { report.error = String(e?.stack ?? e); process.exitCode = 1; console.error(report.error); }
finally { writeFileSync(OUT, JSON.stringify(report, null, 1)); try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} srv.close(); }
console.log(process.exitCode ? 'GUARD FAIL' : 'GUARD PASS');
process.exit(process.exitCode ?? 0);
