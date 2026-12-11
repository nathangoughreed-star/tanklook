// LO2 (R327): the `?beatpolicy` frequency check on the ?scene=lo2 review fixture, on PX2's virtual-clock method (scripts/px2-detail-visual.mjs): served dist, performance.now virtual, seeded Math.random, fixed settle.
//   node scripts/lo2-beat-visual.mjs --dist <dist> --src-sha <sha> [--out dir] [--frames 300] [--focus platy|angel] [--flags off,on,off2] [--b 1] [--amp 0.2]
// The render's beat clock (render/roam.ts: beatT += dt * pose.beat, dt = viewer swayT delta) is driven here by a fixed 1/30 s of swayT per frame, so beatT follows SIM time exactly. Every frame records, for every fish,
// the sim pose (beat, calm, position) and the render's beatT; the analysis derives tail phase and beats per sim-second from them (python scripts/lo2-beat-visual-analyze.py <dir>).
// The camera follows the focus fish at a fixed projected length from its lateral axis; every other mesh is hidden, so each crop shows only that fish. The scene, seed and frame count are identical on every page.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
import { distId } from './px2-dist-id.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist'), N = +opt('frames', 300), FLAGS = opt('flags', 'off,on,off2').split(','), FOCUS = opt('focus', 'platy'), EVERY = +opt('every', '1'), BB = opt('b', '1'), AMP = opt('amp', '0.2'), OUT = opt('out', 'research/chatgpt/data/LO2-tail-beat/visual');
const QS = '?scene=lo2&bhsp=kribensis&lo2pace=platy:2.2,angel:4.5';
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true });
const ID = distId(DIST, opt('src-sha', ''));
console.log('dist id: ' + JSON.stringify(ID));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
await new Promise(r => srv.once('listening', r));
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; window.__reseed = () => { s = 12345 >>> 0; }; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const real = performance.now.bind(performance); let virt = null; performance.now = () => virt === null ? real() : virt; window.__vclock = { start: b => { virt = b ?? real(); }, step: ms => { virt += ms; }, get: () => virt === null ? real() : virt }; })()`;

const PAGE = (n, focusKind) => `(async () => {
  const v = __gb.viewer, raf = () => new Promise(r => requestAnimationFrame(() => r())), DT = 1000 / 30;
  v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers?.();
  const sceneStr = (() => { const s = __gb.store.snapshotAll().scene; return typeof s === 'string' ? s : JSON.stringify(s); })();
  window.__vclock.start(1000000); window.__reseed();
  { const st = __gb.store; st.replace(JSON.parse(sceneStr)); st.undoStack.length = 0; st.redoStack.length = 0; }
  // a FIXED number of virtual frames; swayT (the clock roam.update takes its dt from) advances 1/30 s per frame, identically on every page
  for (let i = 0; i < 400; i++) { window.__vclock.step(DT); v.swayT += DT; v.draw(); await raf(); }
  const settled = !v.needsBuild && !v.reveal && !v.buildHold;
  v.adaptive = false; v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers?.();
  // determinism of the SIM itself: block the viewer's real-time sway path (swayT then moves only by the fixed steps), restart the roam sim from its fixed seed, restart the beat clocks, and settle again
  v.swayDue = () => false; v.roam.seed = 1337; v.roam.key = ''; v.roam.sim = null; v.roam.t = 0; v.roamT = v.swayT; window.__reseed();
  v.drifters.forEach(r => { r.userData.beatT = undefined; });
  for (let i = 0; i < 150; i++) { window.__vclock.step(DT); v.swayT += DT; v.draw(); await raf(); }
  const fish = v.drifters.slice(), info = fish.map(r => { const sp = r.userData.roam.spec; return { id: sp.id, kind: sp.kind ?? null, len: sp.len }; });
  const fi = info.findIndex(x => x.kind === '${focusKind}');
  if (fi < 0) throw new Error('no fish of kind ${focusKind}: ' + JSON.stringify(info));
  const F = fish[fi], len = info[fi].len;
  const vp0 = (v.active && v.active[0]) || (v.vps && v.vps[0]); const cam = vp0.camera || vp0.cam;
  const Hb = v.renderer.domElement.height;
  { const keep = new Set(); F.traverse(o => keep.add(o)); for (let p = F.parent; p; p = p.parent) keep.add(p); vp0.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !keep.has(o)) o.visible = false; }); }
  const P = F.getWorldPosition(F.position.clone());
  const ren = v.renderer, r0 = ren.render.bind(ren), PX = 230;
  ren.render = (scene, camera) => {
    if (camera === cam) {
      F.updateWorldMatrix(true, false); const e = F.matrixWorld.elements; const c = new (P.constructor)(e[12], e[13], e[14]), lat = new (P.constructor)(e[8], e[9], e[10]).normalize();
      if (cam.isPerspectiveCamera) { const d = len * Hb / (2 * Math.tan(cam.fov * Math.PI / 360) * PX); cam.position.copy(c).addScaledVector(lat, d); cam.up.set(0, 1, 0); cam.lookAt(c); }
      else { const h = (cam.top - cam.bottom); cam.zoom = len * Hb / (PX * h); cam.position.copy(c).addScaledVector(lat, 5); cam.lookAt(c); cam.updateProjectionMatrix(); }
      cam.updateMatrixWorld(true);
    }
    return r0(scene, camera);
  };
  const S = fish.map(() => ({ beatT: [], beat: [], calm: [], x: [], y: [], z: [], yaw: [] })), clock = [], crops = [];
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const cx = cv.getContext('2d');
  const CROP_EVERY = ${EVERY}, CROP_MAX = 90;
  for (let frame = 0; frame < ${n}; frame++) {
    window.__vclock.step(DT); v.swayT += DT; v.draw();
    clock.push(v.swayT);
    fish.forEach((r, i) => { const p = window.__bhSim ? window.__bhSim.pose(info[i].id) : null; const s = S[i]; s.beatT.push(r.userData.beatT ?? null); s.beat.push(p ? (p.beat ?? 1) : null); s.calm.push(r.userData.calm ?? null); s.x.push(p ? +p.x.toFixed(3) : null); s.y.push(p ? +p.y.toFixed(3) : null); s.z.push(p ? +p.z.toFixed(3) : null); s.yaw.push(p ? +p.yaw.toFixed(2) : null); });
    if (frame % CROP_EVERY === 0 && crops.length < CROP_MAX) {
      const q = F.getWorldPosition(P.clone()).project(cam), sx = (q.x + 1) / 2 * v.renderer.domElement.width, sy = (1 - q.y) / 2 * v.renderer.domElement.height;
      cx.fillStyle = '#000'; cx.fillRect(0, 0, 320, 180); cx.drawImage(v.renderer.domElement, Math.round(sx - 160), Math.round(sy - 90), 320, 180, 0, 0, 320, 180);
      crops.push({ f: frame, url: cv.toDataURL('image/png') });
    }
    await raf();
  }
  ren.render = r0;
  return { focus: { i: fi, kind: info[fi].kind, id: info[fi].id, len }, info, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], dtMs: DT, clock, S, crops, settled, bhSim: !!window.__bhSim, search: document.location.search };
})()`;

async function run(flag) {
  const profile = tempProfile('lo2v-');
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
    ws.onclose = () => { for (const p of pend.values()) p.rej(new Error('browser closed (killed by another lane\'s reap?)')); pend.clear(); };
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 1800000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Page.navigate', { url: base + QS + (flag === 'on' ? `&beatpolicy&beatb=${BB}&beatamp=${AMP}` : '') });
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(4000);
    return await ev(PAGE(N, FOCUS));
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}
for (const flag of FLAGS) {
  let r; try { r = await run(flag); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 300)}); one retry`); r = await run(flag); }
  r.flag = flag; r.distId = ID; r.beatb = BB; r.beatamp = AMP;
  // the crops (PNG data URLs, large) go to a sub folder that is not committed; the numeric series are the committed raw data
  mkdirSync(join(OUT, 'crops'), { recursive: true }); writeFileSync(join(OUT, 'crops', `lo2-${FOCUS}-${flag}.crops.json.gz`), gzipSync(JSON.stringify(r.crops))); r.cropFrames = r.crops.map(c => c.f); delete r.crops;
  writeFileSync(join(OUT, `lo2-${FOCUS}-${flag}.json.gz`), gzipSync(JSON.stringify(r)));
  console.log(`${FOCUS} ${flag}: ${r.search} focus ${JSON.stringify(r.focus)} fish ${r.info.length}, settled ${r.settled}, bhSim ${r.bhSim}, crops ${r.cropFrames.length}, clock ${r.clock[0]}..${r.clock[r.clock.length - 1]}`);
}
srv.close(); process.exit(0);
