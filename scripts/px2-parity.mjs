// PX2: flag-off RESOURCE PARITY of one production build against a pinned older one (ChatGPT PR #3 comment 7462876880, item 3:
// "compare flag-off build/rebuild and heap against main"). Changes no app code.
//   node scripts/px2-parity.mjs --a dist-pre --b dist-px1 [--reps 4] [--scenes planted,bw,stress] [--rebuilds 5] [--frames 400] [--out dir]
// A = the pinned pre-fishu main build, B = current main with every flag at its default (off). Both are production builds with the debug handle
// (VITE_GB_HANDLE=1 npx vite build --outDir <dist>). One RUN = one fresh pinned headless Edge, one build, one scene, seeded Math.random. Run order is
// counterbalanced per (rep, scene) so drift hits both builds. Per run:
//   load:     ms from navigationStart to the first draw with calls > 0 (in-page rAF probe) and the main-thread task / script ms for the load (CDP Performance.getMetrics).
//   rebuild:  N x store.replace(scene) (the real scene-build + fish-hook path), ms until the viewer is quiet, plus task / script ms per rebuild and heap after GC.
//   steady:   heap used (after GC), GPU resource counts (geometries, textures, programs), scene material count, per-frame allocation by the V8 SAMPLING HEAP
//             PROFILER in allocation mode (bytes only, never time) over --frames swim frames, and per-frame draw CPU (informational; the pacing result is the loop run).
// Output: <out>/run-<scene>-<build>-r<rep>.json (raw), summary.json (per scene, per build, medians and paired B-A per rep).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
reapStale(2); // leftovers from earlier killed runs (temp-profile headless Edge older than 2 h)
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DA = opt('a', 'dist-pre'), DB = opt('b', 'dist-px1'), REPS = +opt('reps', 4), RB = +opt('rebuilds', 5), FR = +opt('frames', 400), OUT = opt('out', 'research/chatgpt/data/PX1-fishu/parity');
const ALT = 'src/examples/betta-bowl.json';
const SC = { planted: 'src/examples/planted.json', bw: 'src/examples/ss2-blackwater.json', stress: 'research/perf/stress-scene.json' };
const SCENES = opt('scenes', 'planted,bw,stress').split(',');
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const servers = {};
const serve = dist => servers[dist] ??= (() => { const s = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(dist, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0); return `http://127.0.0.1:${s.address().port}/`; })();
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  window.__t0 = 0; window.__first = null; (function probe() { if (window.__gb && __gb.viewer && __gb.viewer.renderer.info.render.calls > 0) { if (window.__first == null) window.__first = performance.now(); return; } requestAnimationFrame(probe); })();`;
const med = a => { const x = a.filter(v => v != null && isFinite(v)).sort((p, q) => p - q); return x.length ? +x[Math.floor(x.length / 2)].toFixed(3) : null; };
const metric = (m, k) => m.metrics.find(x => x.name === k)?.value;

async function run(dist, sceneKey) {
  const base = serve(dist), profile = tempProfile('pxp-');
  const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  const qq = s => (/[ ()]/.test(s) ? `"${s}"` : s);
  reapOnExit(profile); // ends this browser even if the script is killed or throws
  spawn('cmd.exe', ['/d', '/s', '/c', `"start "" /affinity ${MASK} /HIGH /B ${qq(exe)} ${args.map(qq).join(' ')}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
  let ws = null;
  try {
  const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable'); await s('Performance.enable'); await s('HeapProfiler.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 900000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const raw = readFileSync(SC[sceneKey], 'utf8');
    // pass 1 (no seeder, not measured): load the small ALTERNATE scene once so its parsed form can be captured; rebuilds then switch target -> alt -> target
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(ALT, 'utf8'))}); localStorage.setItem('tanklook.swim','0'); localStorage.setItem('tanklook.sway','0'); 1`);
    await s('Page.navigate', { url: base + '?x=1' });
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(200); }
    await sleep(3000);
    const altJson = await ev('__gb.store.snapshotAll().scene');
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(raw)}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    const m0 = await s('Performance.getMetrics');
    await s('Page.navigate', { url: base + '?x=1' });
    for (let i = 0; i < 600; i++) { if (await ev('window.__first != null').catch(() => false)) break; await sleep(200); }
    const loadMs = await ev('window.__first');
    const m1 = await s('Performance.getMetrics');
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(4000);
    const quiet = `(() => { const v = __gb.viewer; return !v.needsBuild && !v.reveal && !v.buildHold && v.renderer.info.render.calls > 0; })()`;
    const gc = async () => { await s('HeapProfiler.collectGarbage'); await s('HeapProfiler.collectGarbage'); return (await s('Runtime.getHeapUsage')).usedSize; };
    await ev('window.__sceneJson = __gb.store.snapshotAll().scene; window.__gb.store.undoStack.length = 0; 1');
    const heapLoad = await gc();
    // rebuilds: v.build is wrapped once so a rebuild only counts as done after a build call really ran, then the viewer is quiet
    await ev(`(() => { const v = __gb.viewer, ob = v.build.bind(v); window.__bc = 0; window.__bms = 0; v.build = (...a) => { window.__bc++; const t = performance.now(); try { return ob(...a); } finally { window.__bms += performance.now() - t; } }; return 1; })()`);
    const rebuilds = [];
    const sw = (json, measure) => ev(`(async () => { const st = __gb.store, v = __gb.viewer, raf = () => new Promise(r => requestAnimationFrame(() => r())); const sc = JSON.parse(${JSON.stringify(json)}); const c0 = window.__bc, m0 = window.__bms; const t = performance.now(); st.replace(sc); st.undoStack.length = 0; st.redoStack.length = 0; for (let i = 0; i < 3000 && !(window.__bc > c0 && ${quiet}); i++) await raf(); return { wall: performance.now() - t, builds: window.__bc - c0, buildSyncMs: window.__bms - m0 }; })()`);
    const targetJson = await ev('window.__sceneJson');
    for (let k = 0; k < RB; k++) {
      await sw(altJson); await sleep(2500);
      const a = await s('Performance.getMetrics');
      const r = await sw(targetJson); await sleep(2500);
      const b = await s('Performance.getMetrics');
      rebuilds.push({ wallMs: +r.wall.toFixed(1), builds: r.builds, buildSyncMs: +r.buildSyncMs.toFixed(1), taskMs: +((metric(b, 'TaskDuration') - metric(a, 'TaskDuration')) * 1000).toFixed(1), scriptMs: +((metric(b, 'ScriptDuration') - metric(a, 'ScriptDuration')) * 1000).toFixed(1), heapAfterGc: await gc() });
    }
    // steady frames with allocation sampling
    await ev(`(async () => { const v = __gb.viewer; if (window.__fx) __fx.time(1); v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers?.(); for (let i = 0; i < 60; i++) { v.swayT += 33; v.draw(); await new Promise(r => requestAnimationFrame(() => r())); } })()`);
    await s('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    const steady = await ev(`(async () => { const v = __gb.viewer, info = v.renderer.info; info.autoReset = false; const cpu = [], raf = () => new Promise(r => requestAnimationFrame(() => r())); for (let i = 0; i < ${FR}; i++) { v.swayT += 33; info.reset(); const t = performance.now(); v.draw(); cpu.push(performance.now() - t); await raf(); } return { cpu, calls: info.render.calls, tris: info.render.triangles }; })()`);
    const prof = (await s('HeapProfiler.stopSampling')).profile;
    let total = 0; const by = new Map(); (function walk(n) { const sz = n.selfSize; total += sz; if (sz) { const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`; by.set(k, (by.get(k) ?? 0) + sz); } for (const c of n.children ?? []) walk(c); })(prof.head);
    const top = [...by].sort((p, q) => q[1] - p[1]).slice(0, 8).map(([k, v]) => [k, Math.round(v / FR)]);
    const heapSteady = await gc();
    const res = await ev(`(() => { const v = __gb.viewer, r = v.renderer, info = r.info, mats = new Set(); let perFish = 0, meshes = 0; for (const vp of v.vps) vp.scene?.traverse(o => { if (o.isMesh) meshes++; for (const m of (Array.isArray(o.material) ? o.material : o.material ? [o.material] : [])) { if (!mats.has(m)) { mats.add(m); if (m.userData?.perFish) perFish++; } } }); return { geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? null, materials: mats.size, perFishMaterials: perFish, meshes, fish: v.drifters.length }; })()`);
    return { dist, scene: sceneKey, loadMs: +loadMs.toFixed(1), loadTaskMs: +((metric(m1, 'TaskDuration') - metric(m0, 'TaskDuration')) * 1000).toFixed(1), loadScriptMs: +((metric(m1, 'ScriptDuration') - metric(m0, 'ScriptDuration')) * 1000).toFixed(1),
      heapLoad, rebuilds, heapSteady, allocBytesPerFrame: Math.round(total / FR), allocTop: top, cpuMedMs: med(steady.cpu), cpuRaw: steady.cpu, calls: steady.calls, tris: steady.tris, ...res };
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} } // synchronous: the browser is gone before the next run starts
}

const all = [];
for (let rep = 1; rep <= REPS; rep++) for (let si = 0; si < SCENES.length; si++) {
  const order = (rep + si) % 2 ? [['A', DA], ['B', DB]] : [['B', DB], ['A', DA]];
  for (const [tag, dist] of order) {
    let r; try { r = await run(dist, SCENES[si]); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 120)}); one retry`); r = await run(dist, SCENES[si]); } r.tag = tag; r.rep = rep; all.push(r);
    writeFileSync(join(OUT, `run-${SCENES[si]}-${tag}-r${rep}.json`), JSON.stringify(r));
    console.log(`${SCENES[si]} ${tag} r${rep}: load ${r.loadMs} ms, rebuild wall med ${med(r.rebuilds.map(x => x.wallMs))}, heap steady ${(r.heapSteady / 1048576).toFixed(1)} MiB, alloc ${r.allocBytesPerFrame} B/frame, cpu ${r.cpuMedMs}, progs ${r.programs}, mats ${r.materials}`);
  }
}
const summary = { when: new Date().toISOString(), a: DA, b: DB, reps: REPS, rebuilds: RB, frames: FR, scenes: {} };
for (const sk of SCENES) {
  const g = t => all.filter(r => r.scene === sk && r.tag === t), one = (t, f) => med(g(t).map(f));
  const row = t => ({ loadMs: one(t, r => r.loadMs), loadTaskMs: one(t, r => r.loadTaskMs), loadScriptMs: one(t, r => r.loadScriptMs), rebuildWallMs: one(t, r => med(r.rebuilds.map(x => x.wallMs))), rebuildTaskMs: one(t, r => med(r.rebuilds.map(x => x.taskMs))), rebuildScriptMs: one(t, r => med(r.rebuilds.map(x => x.scriptMs))), rebuildBuildSyncMs: one(t, r => med(r.rebuilds.map(x => x.buildSyncMs))), rebuildBuildCalls: one(t, r => med(r.rebuilds.map(x => x.builds))),
    heapLoadMiB: one(t, r => r.heapLoad / 1048576), heapSteadyMiB: one(t, r => r.heapSteady / 1048576), heapAfterLastRebuildMiB: one(t, r => r.rebuilds.at(-1).heapAfterGc / 1048576), rebuildHeapDriftMiB: one(t, r => (r.rebuilds.at(-1).heapAfterGc - r.rebuilds[0].heapAfterGc) / 1048576),
    allocBytesPerFrame: one(t, r => r.allocBytesPerFrame), cpuMedMs: one(t, r => r.cpuMedMs), geometries: one(t, r => r.geometries), textures: one(t, r => r.textures), programs: one(t, r => r.programs), materials: one(t, r => r.materials), perFishMaterials: one(t, r => r.perFishMaterials), meshes: one(t, r => r.meshes), calls: one(t, r => r.calls), tris: one(t, r => r.tris), fish: one(t, r => r.fish), allocTopB: g(t)[0]?.allocTop });
  const A = row('A'), B = row('B'), d = {}; for (const k of Object.keys(A)) if (typeof A[k] === 'number' && typeof B[k] === 'number') d[k] = +(B[k] - A[k]).toFixed(3);
  const paired = f => med(Array.from({ length: REPS }, (_, i) => { const a = g('A').find(r => r.rep === i + 1), b = g('B').find(r => r.rep === i + 1); return a && b ? f(b) - f(a) : null; }));
  summary.scenes[sk] = { A, B, medianDeltaBminusA: d, pairedPerRepDelta: { loadMs: paired(r => r.loadMs), rebuildWallMs: paired(r => med(r.rebuilds.map(x => x.wallMs))), heapSteadyMiB: paired(r => r.heapSteady / 1048576), allocBytesPerFrame: paired(r => r.allocBytesPerFrame), cpuMedMs: paired(r => r.cpuMedMs) } };
}
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary.scenes, null, 1).slice(0, 4000));
for (const u of Object.values(servers)) void u; process.exit(0);
