// Lane VR0 (V35): the saved-scene regression harness. Renders the 10 stock scenes (R269) from their SAVED JSON, so seed, fish
// positions, camera and every render setting are fixed by the file, with the water clock frozen and sway / swim off.
//   node scripts/vr0-shots.mjs url=http://localhost:5193/ [ids=09,07] [views=09:side,top;07:side,top] [out=research/visual/vr0/render] [probe=1]
//   (heavy: run through  powershell -File scripts/lowprio.ps1 node scripts/vr0-shots.mjs ...  ; needs a dev server at url)
// Writes <out>/<id>.png (the saved camera), <id>-<view>.png for each extra view, manifest.json (commit, fx flags, viewport) and,
// with probe=1, gaps.json: for every solid piece (stone / wood / cave / coral) the contact gap to what is under it, in inches.
// V36: overlays=attach,support,collide also saves <id>-ov.png per scene with those dev overlays on (scripts/vr0-overlay.js, page side only) and logs their counts.
// V37: perf=1 adds perf.json + perf.md: per scene, GPU ms (EXT_disjoint_timer_query_webgl2; CPU ms alongside) of the change B against baseline A on ALTERNATING draws, plus an A/A run
//   (same state twice, the same alternation) whose |delta| is the noise floor: a change smaller than the A/A p95 is not a result. pairs=40 per run.
//   ab= names the change: ov (default: all three overlays on) or a JS arrow  (on) => {...}  that puts the scene in state B when on, back to A when not
//   (e.g. ab="on => __gb.viewer.setSway(on)"). Run perf alone (ids=...) and with other chats idle if you can; alternation, not quiet, is what makes it fair.
// Views are camera overrides on top of the saved camera: front (saved), side (az 90, el 2), top (el 80), low (el -3 is not allowed, so el 0).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const opt = (k, d) => process.argv.slice(2).find(a => a.startsWith(k + '='))?.slice(k.length + 1) ?? d;
const URL0 = opt('url', 'http://localhost:5193/'), OUT = opt('out', 'research/visual/vr0/render'), SCENES = opt('scenes', 'research/visual/vr0/scenes');
const PRE = opt('pre', ''), IDS = opt('ids', '').split(',').filter(Boolean), PROBE = opt('probe', '1') === '1';
const VIEWS = Object.fromEntries(opt('views', '').split(';').filter(Boolean).map(s => { const [id, v] = s.split(':'); return [id, v.split(',')]; }));
const VIEW_CAM = { front: {}, side: { az: 90, el: 2 }, top: { el: 80 }, low: { el: 0 }, left: { az: -90, el: 2 } };
const OVERLAYS = opt('overlays', ''), PERF = opt('perf', '') === '1', PAIRS = +opt('pairs', 40), AB = opt('ab', 'ov'); // V36 / V37, see below
const FRAME_T = 12; // seconds on the frozen water / caustics clock
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)), log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const files = readdirSync(SCENES).filter(f => f.endsWith('.json')).sort().filter(f => !IDS.length || IDS.includes(f.slice(0, 2)));
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const exe = process.env.BROWSER_EXE ?? BROWSERS.find(existsSync);
const profile = tempProfile('vr0-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

// Page side. LOAD puts a saved scene in the store (camera override cam = {az, el, ...} or null) and freezes the clock.
const LOAD = `async (json, cam, t) => {
  const { store, viewer } = window.__gb;
  const { parseScene } = await import('/src/scene/validate.ts');
  const { scene } = parseScene(json);
  if (cam) scene.tanks[0].camera = { ...scene.tanks[0].camera, ...cam };
  viewer.setSway(false); viewer.setSwim(false);
  store.replace(scene);
  window.__fx.time(t);
  await new Promise(r => setTimeout(r, 400));
  return { name: scene.name, items: scene.tanks[0].items.length, fish: scene.tanks[0].fish.length, camera: scene.tanks[0].camera };
}`;
const FULLSCREEN = `(() => { const h = window.__gb.viewer.host; if (!window.__vr0css) { const st = document.createElement('style'); st.textContent =
  'body > * { visibility: hidden !important } #__vr0host, #__vr0host * { visibility: visible !important }'; document.head.appendChild(st); window.__vr0css = 1; }
  let n = h; while (n && n !== document.body) { for (const [k, v] of [['position', 'fixed'], ['inset', '0'], ['width', '100vw'], ['height', '100vh'], ['z-index', '99999'], ['visibility', 'visible'], ['margin', '0'], ['padding', '0'], ['transform', 'none']]) n.style.setProperty(k, v, 'important'); n = n.parentElement; }
  h.id = '__vr0host'; window.dispatchEvent(new Event('resize')); return h.getBoundingClientRect().width + 'x' + h.getBoundingClientRect().height; })()`;
// Contact gap of every solid piece: from the lowest quarter of its vertices, a ray straight down onto the ground and the other pieces.
const PROBE_JS = `(async () => {
  const url = performance.getEntriesByType('resource').map(r => r.name).find(n => /deps\\/three\\.js/.test(n)); const THREE = await import(url);
  const vp = window.__gb.viewer.current, S = vp.S, IN = 25.4, kindOf = new Map(S.items.map(i => [i.id, i]));
  const ground = []; vp.scene.traverse(o => { if (o.userData?.ground && !o.userData.grains && o.isMesh) ground.push(o); });
  const items = vp.itemMeshes.filter(m => { const k = kindOf.get(m.userData.item)?.kind; return k && k !== 'plant'; });
  vp.scene.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), out = [];
  for (const m of items) {
    const it = kindOf.get(m.userData.item), p = m.geometry.attributes.position, v = new THREE.Vector3(), ws = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); ws.push([v.x, v.y, v.z]); }
    ws.sort((a, b) => a[1] - b[1]);
    const low = ws.slice(0, Math.max(8, Math.floor(ws.length * 0.25))), step = Math.max(1, Math.floor(low.length / 300)), others = [...ground, ...items.filter(o => o !== m)];
    const gaps = [];
    for (let i = 0; i < low.length; i += step) {
      const [x, y, z] = low[i]; rc.set(new THREE.Vector3(x, y + 0.5, z), down); const h = rc.intersectObjects(others, false)[0];
      gaps.push(h ? y - h.point.y : y); // no hit: the glass floor (y = 0)
    }
    gaps.sort((a, b) => a - b);
    const q = f => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * f))];
    out.push({ id: it.id, kind: it.kind, variant: it.variant, x_in: +(it.x / IN).toFixed(1), depth_in: +(it.depth / IN).toFixed(1), lift_in: +(it.lift / IN).toFixed(2), size_in: +(it.size / IN).toFixed(1),
      lowest_in: +(ws[0][1] / IN).toFixed(2), gap_min_in: +(gaps[0] / IN).toFixed(2), gap_p10_in: +(q(0.1) / IN).toFixed(2), gap_median_in: +(q(0.5) / IN).toFixed(2), touch_share: +(gaps.filter(g => g < 6.4).length / gaps.length).toFixed(2) });
  }
  return out;
})()`;
const OVJS = readFileSync(new URL('./vr0-overlay.js', import.meta.url), 'utf8');
const PERF_JS = `(() => {
  const v = () => __gb.viewer, gl = () => v().renderer.getContext(), ext = gl().getExtension('EXT_disjoint_timer_query_webgl2');
  const raf = () => new Promise(r => requestAnimationFrame(() => r()));
  const timed = fn => { const g = gl(); if (!ext) { const t = performance.now(); fn(); return { cpu: performance.now() - t }; } const q = g.createQuery(); g.beginQuery(ext.TIME_ELAPSED_EXT, q); const t = performance.now(); fn(); const cpu = performance.now() - t; g.endQuery(ext.TIME_ELAPSED_EXT); return { cpu, q }; };
  const resolve = async q => { if (!q) return null; const g = gl(); for (let i = 0; i < 300; i++) { if (g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) { const bad = g.getParameter(ext.GPU_DISJOINT_EXT), ns = g.getQueryParameter(q, g.QUERY_RESULT); g.deleteQuery(q); return bad ? null : ns / 1e6; } await raf(); } return null; };
  const sorted = a => a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y);
  const q = (a, f) => { const s = sorted(a); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * f))].toFixed(3) : null; };
  // one run: apply(on) is called before each draw, alternating off / on (swap the order every pair so a drift hits both alike)
  const run = async (apply, pairs, aa) => {
    const GA = [], GB = [], CA = [], CB = [], D = [];
    for (let i = 0; i < 6; i++) { await apply(i % 2 === 0); v().draw(); await raf(); } // warm-up
    for (let i = 0; i < pairs; i++) {
      const out = {};
      for (const on of (i % 2 ? [true, false] : [false, true])) {
        await apply(aa ? false : on); const t = timed(() => v().draw()); await raf(); out[on] = { cpu: t.cpu, gpu: await resolve(t.q) };
      }
      if (out.false.gpu != null && out.true.gpu != null) { GA.push(out.false.gpu); GB.push(out.true.gpu); } CA.push(out.false.cpu); CB.push(out.true.cpu);
      if (out.false.gpu != null && out.true.gpu != null) D.push(out.true.gpu - out.false.gpu);
    }
    await apply(false);
    return { gpuA: q(GA, .5), gpuB: q(GB, .5), gpuDelta: q(D, .5), absDeltaP95: q(D.map(Math.abs), .95), cpuA: q(CA, .5), cpuB: q(CB, .5), cpuDelta: +(q(CB, .5) - q(CA, .5)).toFixed(3), samples: D.length, timer: !!ext };
  };
  return { run };
})()`;
let manifest = { commit: '', fx: null, saved: [] };
try { manifest.commit = execSync('git rev-parse --short HEAD').toString().trim(); } catch { /* not a checkout */ }
const gaps = {}, perf = {};
try {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  await sleep(300);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') log('PAGE EXC', (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300)); const p = m.id && pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable');
  const ev = async expression => {
    const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  await s('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await s('Page.navigate', { url: URL0 }); await sleep(7000);
  await ev(`(() => { const b = [...document.querySelectorAll('button,a,[role=button]')].find(e => e.textContent.trim() === 'Just look around'); if (b) b.click(); })()`); await sleep(1500);
  const json0 = JSON.parse(readFileSync(join(SCENES, files[0]), 'utf8'));
  await ev(`(${LOAD})(${JSON.stringify(json0)}, null, ${FRAME_T})`); await ev(FULLSCREEN); await sleep(10000); // warm-up: the first scene after a load draws blank
  manifest.fx = await ev(`window.__fx.get()`);
  await ev(OVJS); // defines window.__vr0ov (async: three.js is imported by URL)
  await ev(`window.__vr0perf = ${PERF_JS}; 1`);
  manifest.viewport = await ev(FULLSCREEN);
  for (const f of files) {
    const sid = f.slice(0, 2), json = JSON.parse(readFileSync(join(SCENES, f), 'utf8'));
    const views = ['front', ...(VIEWS[sid] ?? []).filter(v => v !== 'front')];
    for (const v of views) {
      const r = await ev(`(${LOAD})(${JSON.stringify(json)}, ${JSON.stringify(v === 'front' ? null : VIEW_CAM[v])}, ${FRAME_T})`);
      await ev(FULLSCREEN); await sleep(9000); // the canvas takes ~9 s to redraw after a store.replace on this machine
      if (PRE) { const pr = await ev(PRE); if (pr !== undefined) log('pre', JSON.stringify(pr)); await sleep(3000); } // pre=<js>: debug hook run on the loaded scene (hide meshes, recolour) before the shot
      const { data } = await s('Page.captureScreenshot', { format: 'png' });
      const name = v === 'front' ? `${sid}.png` : `${sid}-${v}.png`;
      writeFileSync(join(OUT, name), Buffer.from(data, 'base64')); manifest.saved.push({ file: name, scene: r.name, camera: r.camera, items: r.items, fish: r.fish });
      log('saved', name, JSON.stringify(r.camera));
      if (OVERLAYS && v === 'front') { // V36: same camera, dev overlays on
        const on = Object.fromEntries(OVERLAYS.split(',').map(k => [k, true])), c = await ev(`window.__vr0ov.set(${JSON.stringify(on)})`); await sleep(3000);
        const ov = await s('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, `${sid}-ov.png`), Buffer.from(ov.data, 'base64'));
        await ev(`window.__vr0ov.set({})`); log('  overlays', sid, JSON.stringify(c));
      }
      if (PERF && v === 'front') { // V37
        const apply = AB === 'ov' ? `async on => { await window.__vr0ov.set(on ? ${JSON.stringify(Object.fromEntries((OVERLAYS || 'attach,support,collide').split(',').map(k => [k, true])))} : {}); }` : AB;
        const aa = await ev(`__vr0perf.run(${apply}, ${PAIRS}, true)`), ab = await ev(`__vr0perf.run(${apply}, ${PAIRS}, false)`);
        perf[sid] = { name: r.name, change: AB, aa, ab, beyondNoise: ab.gpuDelta != null && aa.absDeltaP95 != null ? Math.abs(ab.gpuDelta) > aa.absDeltaP95 : null };
        log('  perf', sid, `A ${ab.gpuA} B ${ab.gpuB} delta ${ab.gpuDelta} ms (A/A noise p95 ${aa.absDeltaP95})`);
      }
      if (PROBE && v === 'front') { gaps[sid] = await ev(PROBE_JS); log('  probe', sid, gaps[sid].length, 'pieces'); }
    }
  }
} finally { proc.kill(); }
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
if (PROBE) writeFileSync(join(OUT, 'gaps.json'), JSON.stringify(gaps, null, 1));
if (PERF) {
  writeFileSync(join(OUT, 'perf.json'), JSON.stringify(perf, null, 1));
  const f = x => x == null ? 'n/a' : x.toFixed(2), rows = Object.entries(perf).map(([id, p]) => `| ${id} ${p.name} | ${f(p.ab.gpuA)} | ${f(p.ab.gpuB)} | ${f(p.ab.gpuDelta)} | ${f(p.ab.cpuDelta)} | ${f(p.aa.absDeltaP95)} | ${p.beyondNoise == null ? 'n/a' : p.beyondNoise ? 'yes' : 'no (noise)'} |`);
  const NL = String.fromCharCode(10), head = `Change: ${AB}. Alternating A/B draws, ${PAIRS} pairs, medians, GPU ms (EXT_disjoint_timer_query_webgl2; n/a = timer unavailable). A/A p95 = the noise floor.`;
  writeFileSync(join(OUT, 'perf.md'), [head, '', '| scene | GPU A | GPU B | GPU B-A | CPU B-A | A/A abs-delta p95 | beyond noise |', '|---|---|---|---|---|---|---|', ...rows, ''].join(NL));
}
process.exit(0);
