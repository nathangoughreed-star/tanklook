// SB2 fork of the VR0 harness (substrate close-ups). Original: Lane VR0 (V35): the saved-scene regression harness. Renders the 10 stock scenes (R269) from their SAVED JSON, so seed, fish
// positions, camera and every render setting are fixed by the file, with the water clock frozen and sway / swim off.
//   node scripts/vr0-shots.mjs url=http://localhost:5193/ [ids=09,07] [views=09:side,top;07:side,top] [out=research/visual/vr0/render] [probe=1]
//   (heavy: run through  powershell -File scripts/lowprio.ps1 node scripts/vr0-shots.mjs ...  ; needs a dev server at url)
// Writes <out>/<id>.png (the saved camera), <id>-<view>.png for each extra view, manifest.json (commit, fx flags, viewport) and,
// with probe=1, gaps.json: for every solid piece (stone / wood / cave / coral) the contact gap to what is under it, in inches.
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
const FRAME_T = 12; // seconds on the frozen water / caustics clock
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)), log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const files = ['03-community-75-school.json'];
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
let manifest = { commit: '', fx: null, saved: [] };
try { manifest.commit = execSync('git rev-parse --short HEAD').toString().trim(); } catch { /* not a checkout */ }
const gaps = {};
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
  await s('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: Number(opt('dsf', '1')), mobile: false });
  await s('Page.navigate', { url: URL0 }); await sleep(7000);
  await ev(`(() => { const b = [...document.querySelectorAll('button,a,[role=button]')].find(e => e.textContent.trim() === 'Just look around'); if (b) b.click(); })()`); await sleep(1500);
  const INIT = opt('init', ''), PERF = opt('perf', '0') === '1';
const SUBS = opt('subs', 'gravel,onyx,clown').split(','), TAG = opt('tag', 'before');
const CAMS = { cross: { az: 0, el: 1, dist: 420, zoom: 1 }, top: { az: 0, el: 55, dist: 420, zoom: 1 }, tq: { az: 22, el: 22, dist: 420, zoom: 1 }, ...JSON.parse(opt('cams', '{}')) };
const json0 = JSON.parse(readFileSync(join(SCENES, files[0]), 'utf8'));
const LOAD2 = `async (json, sub, cam, t) => {
  const { store, viewer } = window.__gb; const { parseScene } = await import('/src/scene/validate.ts'); const { scene } = parseScene(json);
  const T = scene.tanks[0]; T.substrate.type = sub; T.items = []; T.fish = []; T.camera = { ...T.camera, ...cam };
  viewer.setSway(false); viewer.setSwim(false); store.replace(scene); window.__fx.time(t);
  await new Promise(r => setTimeout(r, 400)); return T.camera;
}`;
const PERF_JS = `(async () => {
  const v = window.__gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const raf = () => new Promise(r => requestAnimationFrame(() => r()));
  const SETS = { P0: ['00'], P1: ['00', '10'], P2: ['01', '10'], P3: ['01', '11'] }, ms = [];
  v.current.scene.traverse(o => { if (o.userData?.sb2 !== undefined) ms.push(o); });
  const show = k => { for (const m of ms) m.visible = SETS[k].includes(m.userData.sb2); };
  const tri = {}, g = {}, c = {}; for (const k in SETS) { g[k] = []; c[k] = []; }
  const resolve = async qq => { for (let i = 0; i < 300; i++) { if (gl.getQueryParameter(qq, gl.QUERY_RESULT_AVAILABLE)) { const bad = gl.getParameter(ext.GPU_DISJOINT_EXT), ns = gl.getQueryParameter(qq, gl.QUERY_RESULT); gl.deleteQuery(qq); return bad ? null : ns / 1e6; } await raf(); } return null; };
  for (let i = 0; i < 6; i++) { show('P' + (i % 4)); v.draw(); await raf(); }
  for (let n = 0; n < 40; n++) for (const k in SETS) {
    show(k); const info = v.renderer.info; info.autoReset = false; info.reset(); const qq = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, qq);
    const t = performance.now(); v.draw(); c[k].push(performance.now() - t); gl.endQuery(ext.TIME_ELAPSED_EXT); info.autoReset = true; tri[k] = info.render.triangles;
    await raf(); const r = await resolve(qq); if (r != null) g[k].push(r);
  }
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(3) : null; };
  const out = {}; for (const k in SETS) out[k] = { gpuMs: med(g[k]), cpuMs: med(c[k]), tris: tri[k], n: g[k].length };
  const cnt = {}; for (const m of ms) cnt[m.userData.sb2] = (cnt[m.userData.sb2] || 0) + m.count; out.instances = cnt; return out;
})()`;
if (INIT) await ev(INIT);
await ev(`(${LOAD2})(${JSON.stringify(json0)}, 'gravel', ${JSON.stringify(CAMS.cross)}, ${FRAME_T})`); await ev(FULLSCREEN); await sleep(10000);
manifest.fx = await ev(`window.__fx.get()`);
if (PERF) { for (const sub of SUBS) { await ev(`(${LOAD2})(${JSON.stringify(json0)}, ${JSON.stringify(sub)}, ${JSON.stringify(CAMS.cross)}, ${FRAME_T})`); await ev(FULLSCREEN); await sleep(9000); log('PERF', sub, JSON.stringify(await ev(PERF_JS))); } } else
for (const sub of SUBS) for (const [v, cam] of Object.entries(CAMS)) {
  if (INIT) await ev(INIT);
  await ev(`(${LOAD2})(${JSON.stringify(json0)}, ${JSON.stringify(sub)}, ${JSON.stringify(cam)}, ${FRAME_T})`); await ev(FULLSCREEN); await sleep(9000); if (PRE) { log("pre", JSON.stringify(await ev(PRE))); await sleep(3000); }
  const { data } = await s('Page.captureScreenshot', { format: 'png' }); const name = `${TAG}-${sub}-${v}.png`;
  writeFileSync(join(OUT, name), Buffer.from(data, 'base64')); manifest.saved.push(name); log('saved', name);
}
} finally { proc.kill(); }

process.exit(0);
