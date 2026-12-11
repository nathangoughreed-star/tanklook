// PX2 R332: LIVE zoom-out / zoom-in visual check of ?detail=1 on versus off, with a braking fish and a rest transition crossing the detail thresholds (AX2 state-fix build).
//   node scripts/px2-detail-visual.mjs --dist <dist> --src-sha <sha> [--scene bw|planted] [--out dir] [--frames 600] [--flags off,on]
// --swim 1 keeps the tank simulation running (default 0: fish positions frozen so matched stills are pixel-comparable; the brake / rest drive is scripted either way).
// One fresh pinned headless Edge per flag state (?breathe=1&finart=1&strike=1 [+ &detail=1]). The page clock is VIRTUAL (performance.now advances exactly 16.667 ms per frame after load, seeded Math.random)
// so the two pages run the identical simulation and every state value and pixel is comparable frame by frame. One focus fish (adult length >= 64 mm so every capability exists, the one nearest 100 mm):
// the camera is dollied each frame (set just before renderer.render) along the fish's lateral axis so its projected body length goes 110 px -> 6 px -> 110 px on a log-cosine sweep over N frames (zoom out, then in),
// crossing every capability's ramp (gill 18..45 px, pec 14..40, lips 25..70, jaw 30..80) twice. Scripted drive of the focus fish, written onto its userData just before each of its meshes draws:
//   brakes: calm drops 1 -> 0.05 at frames 40 (large, control), 140 (ramp, going out), 395 (zero weight, going in); explicit pecBrake = 1 over 380..520 (a long brake spanning the in-ramp);
//   rest: userData.breath = 1 over frames 150..450 (spans the minimum; changes the pump rate and amplitude at both ends while the weights are ramping or zero).
// Per frame: the fish's state (fbB, fbP brake state; brPh, brT pump phase), the weights (ud.dpxW, ud.dpx), the shader uniform values actually used (uPecBrk, uMoK.xyz read from the renderer's program uniforms),
// and every 10th frame a 140 x 140 crop around the fish (PNG data URL) for matched stills. Compare: python scripts/px2-detail-visual-analyze.py <dir>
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
const DIST = opt('dist', 'dist-ax2'), N = +opt('frames', 600), FLAGS = opt("flags", "off,on,off2").split(','), SK = opt('scene', 'bw'), OUT = opt('out', 'research/chatgpt/data/PX2-detail-visual');
const SC = { planted: 'src/examples/planted.json', bw: 'src/examples/ss2-blackwater.json', stress: 'research/perf/stress-scene.json' };
const SCENE = SC[SK] ?? SK;
const SWIM_ON = opt('swim', '0') === '1';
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

const PAGE = (n, SWIM) => `(async () => {
  const v = __gb.viewer, gl = v.renderer.getContext(), raf = () => new Promise(r => requestAnimationFrame(() => r()));
  v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers?.();
  // determinism: rebuild the scene on a fixed virtual clock and a fresh seed, then run the build / reveal to quiet and a settle period, so both pages start the script from the same simulation state
  const sceneStr = (() => { const s = __gb.store.snapshotAll().scene; return typeof s === 'string' ? s : JSON.stringify(s); })();
  window.__vclock.start(1000000); window.__reseed();
  { const st = __gb.store; st.replace(JSON.parse(sceneStr)); st.undoStack.length = 0; st.redoStack.length = 0; }
  // a FIXED number of virtual frames (the clock must be identical on every page); the build / reveal being finished by then is checked and reported
  for (let i = 0; i < 400; i++) { window.__vclock.step(16.667); v.swayT += 33; v.draw(); await raf(); }
  const settled = !v.needsBuild && !v.reveal && !v.buildHold;
  v.adaptive = false; v.swim = ${SWIM}; v.swimAuto = false; v.sway = true; v.scanMovers?.();
  const fish = v.drifters.slice();
  const cand = fish.map((r, i) => ({ i, tl: r.userData.moTl ?? 0, len: r.userData.roam?.spec?.len ?? 0 })).filter(c => c.tl >= 64 && c.len > 0);
  if (!cand.length) throw new Error('no fish with tl >= 64');
  cand.sort((a, b) => Math.abs(a.tl - 100) - Math.abs(b.tl - 100));
  const fi = cand[0].i, F = fish[fi], ud = F.userData, len = cand[0].len, tl = cand[0].tl;
  fish.forEach((r, i) => { r.userData.brPh = ((i * 0.618034 + 0.1) % 1) * 6.2832; r.userData.brT = window.__vclock.get(); }); // the pump phase starts from a per-fish constant (its default comes from a module counter that depends on how many fish were built before)
  const vp0 = (v.active && v.active[0]) || (v.vps && v.vps[0]); const cam = vp0.camera || vp0.cam;
  const Hb = v.renderer.domElement.height;
  // the stills isolate the focus fish: every other mesh (plants, hardscape, glass, the other fish) is hidden, so nothing else (plant sway, caustics) can differ between pages and the crop shows only the fish
  { const keep = new Set(); F.traverse(o => keep.add(o)); for (let p = F.parent; p; p = p.parent) keep.add(p); vp0.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !keep.has(o)) o.visible = false; }); }
  const P = F.getWorldPosition(F.position.clone());
  let frame = 0; const NF = ${n};
  const pxT = f => 110 * Math.pow(6 / 110, 0.5 - 0.5 * Math.cos(2 * Math.PI * f / NF));
  // scripted drive of the focus fish
  const calmAt = f => (f >= 40 && f < 70) || (f >= 140 && f < 170) || (f >= 395 && f < 430) ? 0.05 : 1;
  const pbAt = f => f >= 380 && f < 520 ? 1 : 0;
  const restAt = f => f >= 150 && f < 450 ? 1 : 0;
  // camera pose just before every render call (the viewer may have moved it): along the fish's lateral axis at the distance that gives the target projected body length
  const ren = v.renderer, r0 = ren.render.bind(ren);
  ren.render = (scene, camera) => {
    if (camera === cam) {
      F.updateWorldMatrix(true, false); const e = F.matrixWorld.elements; const c = new (P.constructor)(e[12], e[13], e[14]), lat = new (P.constructor)(e[8], e[9], e[10]).normalize();
      if (cam.isPerspectiveCamera) { const d = len * Hb / (2 * Math.tan(cam.fov * Math.PI / 360) * pxT(frame)); cam.position.copy(c).addScaledVector(lat, d); cam.up.set(0, 1, 0); cam.lookAt(c); }
      else { const h = (cam.top - cam.bottom); cam.zoom = len * Hb / (pxT(frame) * h); cam.position.copy(c).addScaledVector(lat, 5); cam.lookAt(c); cam.updateProjectionMatrix(); }
      cam.updateMatrixWorld(true);
    }
    return r0(scene, camera);
  };
  let last = null;
  const props = v.renderer.properties;
  const readU = mesh => { try { const u = props.get(mesh.material).uniforms; if (!u) return null; return { pec: u.uPecBrk?.value ?? null, turn: u.uPecTurn?.value ?? null, K: u.uMoK ? [u.uMoK.value.x, u.uMoK.value.y, u.uMoK.value.z, u.uMoK.value.w] : null, brb: u.uBrb?.value ?? null }; } catch (e) { return null; } };
  F.traverse(o => { if (!Object.prototype.hasOwnProperty.call(o, 'onBeforeRender')) return; const ob = o.onBeforeRender; const self = o;
    o.onBeforeRender = function (...a) { ud.calm = calmAt(frame); ud.pecBrake = pbAt(frame); ud.breath = restAt(frame); ob.apply(this, a); const r = readU(self); if (r) { last ??= { pec: null, turn: null, K: null, brb: null }; if (r.pec !== null) last.pec = r.pec; if (r.turn !== null) last.turn = r.turn; if (r.K) last.K = r.K; if (r.brb !== null) last.brb = r.brb; } }; });
  const S = { f: [], px: [], w: [], dpx: [], fbB: [], fbP: [], brPh: [], brT: [], pec: [], turn: [], K: [], brb: [], calm: [], breath: [], clock: [], pos: [] }, crops = [];
  const cv = document.createElement('canvas'); cv.width = 140; cv.height = 140; const cx = cv.getContext('2d');
    for (let i = 0; i < 40; i++) { window.__vclock.step(16.667); v.swayT += 33; frame = 0; v.draw(); await raf(); }  // settle (frame 0 pose) on the virtual clock
  for (frame = 0; frame < NF; frame++) {
    window.__vclock.step(16.667); v.swayT += 33; last = null; v.draw();
    S.f.push(frame); S.px.push(pxT(frame)); S.w.push(ud.dpxW ? ud.dpxW.slice() : null); S.dpx.push(ud.dpx ?? null); S.fbB.push(ud.fbB ?? null); S.fbP.push(ud.fbP ?? null); S.brPh.push(ud.brPh ?? null); S.brT.push(ud.brT ?? null);
    S.pec.push(last ? last.pec : null); S.turn.push(last ? last.turn : null); S.K.push(last ? last.K : null); S.brb.push(last ? last.brb : null); S.calm.push(ud.calm); S.breath.push(ud.breath); S.clock.push(window.__vclock.get());
    { const e = F.matrixWorld.elements; S.pos.push([+e[12].toFixed(5), +e[13].toFixed(5), +e[14].toFixed(5)]); }
    if (frame % 10 === 0) {
      const q = F.getWorldPosition(P.clone()).project(cam), sx = (q.x + 1) / 2 * v.renderer.domElement.width, sy = (1 - q.y) / 2 * v.renderer.domElement.height;
      cx.fillStyle = '#000'; cx.fillRect(0, 0, 140, 140); cx.drawImage(v.renderer.domElement, Math.round(sx - 70), Math.round(sy - 70), 140, 140, 0, 0, 140, 140);
      crops.push({ f: frame, url: cv.toDataURL('image/png'), sx: Math.round(sx), sy: Math.round(sy) });
    }
    await raf();
  }
  ren.render = r0;
  return { focus: { i: fi, tl, len, name: F.name || null, species: ud.roam?.spec?.species ?? ud.roam?.spec?.key ?? null }, fishCount: fish.length, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], S, crops, uniformsReadable: S.pec.some(x => x !== null), settled, search: document.location.search };
})()`;

async function run(flag) {
  const profile = tempProfile('pxv-');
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
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 1800000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Page.navigate', { url: base + '?breathe=1&finart=1&strike=1' + (flag === 'on' ? '&detail=1' : '') });
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(4000);
    return await ev(PAGE(N, SWIM_ON));
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}
for (const flag of FLAGS) {
  let r; try { r = await run(flag); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 200)}); one retry`); r = await run(flag); }
  r.flag = flag; r.scene = SK; r.distId = ID;
  writeFileSync(join(OUT, `visual-${SK}-${flag}.json.gz`), gzipSync(JSON.stringify(r)));
  console.log(`${SK} ${flag}: ${r.search} focus ${JSON.stringify(r.focus)} fish ${r.fishCount}, uniforms readable ${r.uniformsReadable}, settled ${r.settled}, crops ${r.crops.length}`);
}
srv.close(); process.exit(0);
