// PX2 objective 4a (second half): the MATCHED EXTENDED ROTATION owed from performance.md section 4. The PF2 route is six scene loads per cycle (planted, iwagumi, ss2-blackwater, reef, ss2-clownnano, betta-bowl, ending
// on the reference scene planted); PX1's 2026-12-06 run used three scenes and 6 cycles on a dev server. This runs the SAME six scenes for N cycles (default 12) on a VITE_GB_HANDLE=1 PRODUCTION build:
//   node scripts/px2-rotate.mjs --dist dist-px1 [--cycles 12] [--scenes planted,iwagumi,ss2-blackwater,reef,ss2-clownnano,betta-bowl] [--out file.json]
// Each scene is first loaded once through the app's own load path (localStorage -> parseScene migration) and its parsed JSON captured; the rotation then calls store.replace(JSON) per load (no validator is available in a
// production bundle), clears undo / redo history (intentional retention, as the PX1 run did) and waits for a quiet viewer (no build / reveal / hold, stable draw calls) plus 4 s. A cycle ends on the reference scene and
// takes a checkpoint after a forced double GC: JS heap used, backing storage (ArrayBuffers), DOM counters, renderer geometries / textures / programs. Summary: least-squares slope over cycles 2..N and over the last half.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-px1'), CYC = +opt('cycles', 12), OUT = opt('out', 'research/chatgpt/data/PX2-rotate/rotate-pf2-6scenes.json');
const names = opt('scenes', 'planted,iwagumi,ss2-blackwater,reef,ss2-clownnano,betta-bowl').split(',');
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
const report = { tool: 'px2-rotate', when: new Date().toISOString(), dist: DIST, scenes: names, cycles: CYC, records: [], loads: 0 };
let ws = null;
const slope = pts => { const n = pts.length; if (n < 3) return null; const mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n; let sxx = 0, sxy = 0; for (const [x, y] of pts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); } return +(sxy / sxx).toFixed(3); };
try {
  const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable'); await s('HeapProfiler.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const ev = async (expression, timeout = 240000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const wait = async (label, expr, ms = 240000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(expr)) return; } catch (e) { if (!/context|Cannot find|navigation/i.test(String(e))) throw e; } await sleep(250); } throw new Error('timeout waiting for ' + label); };
  // pass 1: migrate each example through the app's own load path and capture the parsed scene
  const parsed = [];
  for (let i = 0; i < raw.length; i++) {
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(raw[i])}); localStorage.setItem('tanklook.swim','0'); localStorage.setItem('tanklook.sway','0'); 1`);
    await s('Page.navigate', { url: base + '?x=1' }); await sleep(1500);
    await wait('app ' + names[i], '!!window.__gb && !!__gb.viewer && !!__gb.store.scene && __gb.store.scene.tanks.length > 0 && __gb.viewer.renderer.info.render.calls > 0');
    await sleep(3000); parsed.push(await ev('(() => { const s = __gb.store.snapshotAll().scene; return typeof s === "string" ? s : JSON.stringify(s); })()'));
  }
  await s('Page.navigate', { url: base + '?x=1' }); await sleep(1500);
  await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(raw[0])}); 1`); await s('Page.navigate', { url: base + '?x=1' }); await sleep(1500);
  await wait('app', '!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0');
  await ev(`(() => { __gb.viewer.setSwim(false); __gb.viewer.setSway(false); })()`);
  const quiet = `(() => { const v = __gb.viewer, c = v.renderer.info.render.calls, ok = !v.needsBuild && !v.reveal && !v.buildHold && c > 0 && window.__lastCalls === c; window.__lastCalls = c; return ok; })()`;
  const settle = async () => { await wait('quiet', quiet); await sleep(1000); await wait('quiet2', quiet); await sleep(4000); };
  const load = async i => { await ev(`(() => { const st = __gb.store; st.replace(JSON.parse(${JSON.stringify(parsed[i])})); st.undoStack.length = 0; st.redoStack.length = 0; })()`); await settle(); report.loads++; };
  const checkpoint = async (cycle, scene) => {
    await s('HeapProfiler.collectGarbage'); await s('HeapProfiler.collectGarbage');
    const h = await s('Runtime.getHeapUsage'), dom = await s('Memory.getDOMCounters').catch(() => null);
    const g = await ev(`(() => { const v = __gb.viewer, i = v.renderer.info; return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? null, calls: i.render.calls, fish: v.drifters.length }; })()`);
    const row = { cycle, scene, loads: report.loads, heapMiB: +(h.usedSize / 1048576).toFixed(2), backingMiB: h.backingStorageSize != null ? +(h.backingStorageSize / 1048576).toFixed(2) : null, domNodes: dom?.nodes ?? null, listeners: dom?.jsEventListeners ?? null, ...g };
    report.records.push(row); console.log(JSON.stringify(row)); return row;
  };
  await load(0); await checkpoint(0, names[0]);
  for (let c = 1; c <= CYC; c++) { for (let i = 1; i < names.length; i++) await load(i); await load(0); await checkpoint(c, names[0]); }
  const pts = k => report.records.filter(r => r.cycle >= 2).map(r => [r.cycle, r[k]]), half = k => report.records.filter(r => r.cycle > CYC / 2).map(r => [r.cycle, r[k]]);
  report.summary = { heapSlopeMiBPerCycle_cycles2toN: slope(pts('heapMiB')), heapSlopeLastHalf: slope(half('heapMiB')), backingSlopeMiBPerCycle: slope(pts('backingMiB')), geometriesLast: report.records.at(-1).geometries, texturesLast: report.records.at(-1).textures, geometriesAtCycle2: report.records.find(r => r.cycle === 2)?.geometries, texturesAtCycle2: report.records.find(r => r.cycle === 2)?.textures };
  report.complete = true; console.log(JSON.stringify(report.summary));
} catch (e) { report.error = String(e?.stack ?? e); process.exitCode = 1; console.error(report.error); }
finally { writeFileSync(OUT, JSON.stringify(report, null, 1)); try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} srv.close(); }
process.exit(process.exitCode ?? 0);
