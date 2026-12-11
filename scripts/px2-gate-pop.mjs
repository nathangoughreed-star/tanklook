// PX2 R331: does PL2's ?pl1 plant-count gate pop or hitch when the plant count crosses a gate step?
//   node scripts/px2-gate-pop.mjs --dist <dist> --src-sha <sha> [--scene research/perf/px2/gate-scenes/lotus-31.json] [--base 8] [--tiny 0] [--mode steps|probe] [--flags gate,nogate,off] [--out dir] [--raw dir]
// The gate (src/art/plantPL1.ts pl1Gate) builds ?pl1 at detail 0.4 up to 8 plants, easing to 0 at 30, in 0.05 steps, and the detail is part of the plant geometry cache key, so a count change that moves the 0.05 step re-keys and
// REBUILDS every plant of the scene. One fresh Edge page per flag state: gate (?pl1=all), nogate (?pl1=all&pl1g=0, the control: same adds, no re-key) and off (no flag). Page: the scene's first --base plants (the rest of the scene
// unchanged), then plants are ADDED one at a time up to the scene's full plant count and REMOVED one at a time back to --base, with the page frozen (swim off, sway off, fx clock frozen, adaptive resolution off) so a still is a function
// of the scene alone. Every step (store.update, as the UI does) records: whether the build ran, time until the viewer is quiet (no build, reveal or hold), the longest requestAnimationFrame gap from the edit to quiet + 30 frames
// (a hitch), and the steady draw CPU over 30 frames after; selected steps also save a still before and after (PNG, 700 px wide). Compare: python scripts/px2-gate-pop-analyze.py <raw dir> <out dir>
import { tempProfile } from './lib/temp-profile.mjs';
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
const DIST = opt('dist', 'dist-gate'), SCENE = opt('scene', 'research/perf/px2/gate-scenes/lotus-31.json'), BASE = +opt('base', 8), FLAGS = opt('flags', 'gate,nogate,off').split(','), OUT = opt('out', 'research/chatgpt/data/PX2-pl1-gate-pop'), RAW = opt('raw', join(tmpdir(), 'px2-gate-pop-raw'));
const MODE = opt('mode', 'steps'), PROBES = new Set(opt('probes', '9,10,14,15,22,29,30,31').split(',').map(Number)); // mode probe: add the plants one at a time as in steps, but after each add whose count is in PROBES do a FULL rebuild (viewer.rebuild(): every item is re-planned; an ordinary edit, and store.replace of an identical scene, re-plan only the items that changed) and compare before / after
const STILLS = new Set(opt('stills', '8,9,10,14,15,21,22,28,29,30').split(',').map(Number)); // the count BEFORE the step whose before / after stills are saved (adds go up from it, removes come down to it)
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true }); mkdirSync(RAW, { recursive: true });
const ID = distId(DIST, opt('src-sha', ''));
console.log('dist id: ' + JSON.stringify(ID));
const full = JSON.parse(readFileSync(SCENE, 'utf8'));
const plantsAll = full.tanks[0].items.filter(o => o.kind === 'plant');
const baseIds = new Set(plantsAll.slice(0, BASE).map(o => o.id));
const baseScene = JSON.parse(JSON.stringify(full)); baseScene.tanks[0].items = baseScene.tanks[0].items.filter(o => o.kind !== 'plant' || baseIds.has(o.id));
const TINY = +opt('tiny', 0); // --tiny S: the added plants get size S (a very small plant), so the new plant's own footprint in a still is a few pixels and every pixel that changes elsewhere is the existing plants being rebuilt at a new detail
const pool = plantsAll.slice(BASE).map(o => TINY ? { ...o, size: TINY } : o);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
await new Promise(r => srv.once('listening', r));
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const loadSnap = () => ({ cpus: cpus().map(c => ({ ...c.times })), t: Date.now() });
const loadDiff = (a, b) => { const u = (x, y) => { const tot = ['user', 'nice', 'sys', 'idle', 'irq'].reduce((s, k) => s + (y[k] - x[k]), 0); return tot > 0 ? 100 * (1 - (y.idle - x.idle) / tot) : 0; }; const per = a.cpus.map((c, i) => u(c, b.cpus[i])); const oth = per.filter((_, i) => ![4, 6, 8, 10].includes(i)); return { nonPinnedPct: +(oth.reduce((s, x) => s + x, 0) / oth.length).toFixed(1), machinePct: +(per.reduce((s, x) => s + x, 0) / per.length).toFixed(1), seconds: +((b.t - a.t) / 1000).toFixed(1) }; };

const SETUP = `(() => { const v = __gb.viewer; v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = false; v.swimAuto = false; v.sway = false;
  window.__raf = () => new Promise(r => requestAnimationFrame(t => r(t)));
  window.__quiet = () => !v.needsBuild && !v.reveal && !v.buildHold;
  window.__still = () => { v.draw(); const c = v.renderer.domElement, k = document.createElement('canvas'); k.width = 700; k.height = Math.round(700 * c.height / c.width); k.getContext('2d').drawImage(c, 0, 0, k.width, k.height); return k.toDataURL('image/png'); };
  window.__plantGeoms = () => { const m = new Map(); for (const vp of v.active) vp.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && o.geometry && o.material) { const mm = [].concat(o.material)[0], u = mm.userData ?? {}; if (u.plantClip || o.geometry.attributes?.aGrow) m.set(o.geometry.uuid, o.geometry.attributes?.position?.count ?? 0); } }); return m; };
  window.__plantCount = () => __gb.store.scene.tanks[0].items.filter(o => o.kind === 'plant').length;
  window.__step = async (kind, item, wantStill) => {
    const st = __gb.store, raf = window.__raf, before = wantStill ? window.__still() : null;
    for (let i = 0; i < 20; i++) { v.draw(); await raf(); }
    const calls0 = v.renderer.info.render.calls, geoms0 = v.renderer.info.memory.geometries, pg0 = window.__plantGeoms();
    const t0 = performance.now(); let last = await raf(); const gaps = [];
    if (kind === 'rebuild') v.rebuild(); else if (kind === 'add') st.update(s => { s.tanks[0].items.push(structuredClone(item)); }); else st.update(s => { const it = s.tanks[0].items; const j = it.map(o => o.id).lastIndexOf(item.id); if (j >= 0) it.splice(j, 1); });
    const t1 = performance.now(); let sawBuild = !!v.needsBuild || !!v.reveal || !!v.buildHold, quietAt = null, n = 0;
    for (let f = 0; f < 900; f++) { const t = await raf(); gaps.push(t - last); last = t; if (!window.__quiet()) { sawBuild = true; quietAt = null; } else if (quietAt === null) quietAt = t; if (quietAt !== null && t - quietAt > 500) break; }
    const toQuiet = quietAt === null ? null : quietAt - t0;
    const cpu = []; for (let i = 0; i < 30; i++) { const a = performance.now(); v.draw(); cpu.push(performance.now() - a); await raf(); }
    cpu.sort((a, b) => a - b);
    const after = wantStill ? window.__still() : null;
    const pg1 = window.__plantGeoms(); let kept = 0, vb = 0, va = 0; for (const [k, n] of pg0) { vb += n; if (pg1.has(k)) kept++; } for (const n of pg1.values()) va += n;
    return { kind, count: window.__plantCount(), sync: +(t1 - t0).toFixed(2), sawBuild, toQuietMs: toQuiet === null ? null : +toQuiet.toFixed(1), maxGapMs: +Math.max(...gaps).toFixed(1), gaps: gaps.slice(0, 40).map(x => +x.toFixed(1)), cpuP50: +cpu[15].toFixed(2), cpuMax: +cpu[29].toFixed(2), geomDelta: v.renderer.info.memory.geometries - geoms0, plantGeoms: [pg0.size, pg1.size, kept], plantVerts: [vb, va], before, after };
  };
  return true; })()`;

async function run(flag) {
  const profile = tempProfile('pxg-');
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
    const ev = async (expression, timeout = 600000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(JSON.stringify(baseScene))}); localStorage.setItem('tanklook.swim','0'); localStorage.setItem('tanklook.sway','0'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Page.navigate', { url: base + ({ gate: '?pl1=all', nogate: '?pl1=all&pl1g=0' }[flag] ?? '?x=1') });
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(4000);
    await ev(SETUP); for (let i = 0; i < 40; i++) { if (await ev('window.__quiet()')) break; await sleep(250); } await sleep(2000);
    const L0 = loadSnap(), steps = [], search = await ev('document.location.search'), c0 = await ev('window.__plantCount()');
    const seq = MODE === 'probe' ? pool.flatMap((it, i) => { const c = BASE + i + 1; return PROBES.has(c) ? [['add', it], ['rebuild', it]] : [['add', it]]; }) : [...pool.map(it => ['add', it]), ...pool.slice().reverse().map(it => ['remove', it])];
    for (const [kind, item] of seq) {
      const before = await ev('window.__plantCount()'), cnt = kind === 'remove' ? before - 1 : before;
      const wantStill = kind === 'rebuild' || (MODE !== 'probe' && STILLS.has(cnt));
      const r = await ev(`window.__step(${JSON.stringify(kind)}, ${JSON.stringify(item)}, ${wantStill})`);
      r.from = before; r.low = cnt;
      for (const w of ['before', 'after']) if (r[w]) { writeFileSync(join(RAW, `still-${flag}-${kind}-${before}-${w}.png`), Buffer.from(r[w].split(',')[1], 'base64')); delete r[w]; }
      steps.push(r);
      console.log(`${flag} ${kind} ${before} -> ${r.count}: built ${r.sawBuild}, quiet ${r.toQuietMs} ms, max rAF gap ${r.maxGapMs} ms, cpu p50 ${r.cpuP50}, geometries ${r.geomDelta >= 0 ? '+' : ''}${r.geomDelta}, plant geoms ${r.plantGeoms[0]}->${r.plantGeoms[1]} (${r.plantGeoms[2]} kept), plant verts ${r.plantVerts[0]}->${r.plantVerts[1]}`);
    }
    return { flag, search, startCount: c0, steps, load: loadDiff(L0, loadSnap()), distId: ID, scene: SCENE, base: BASE };
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}
for (const flag of FLAGS) {
  let r; try { r = await run(flag); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 200)}); one retry`); r = await run(flag); }
  writeFileSync(join(OUT, `${MODE === 'probe' ? 'probe' : 'pop'}-${flag}.json.gz`), gzipSync(JSON.stringify(r)));
  console.log(`${flag}: ${r.search} steps ${r.steps.length}, non-pinned load ${r.load.nonPinnedPct}%`);
}
srv.close(); process.exit(0);
