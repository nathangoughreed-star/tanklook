// AX1 run 4 item 3: the pectoral braking flare fired by a REAL fish's own calm in a running tank (no forced value). node scripts/ax1-finbrake-natural.mjs --scene <scene.json> --out <dir> [--secs 90] [--port 5400] [--thr 0.4]
// Runs the tank live with ?finart=1, watches every roaming fish's userData.fbB (derived from its real userData.calm), and the first time one passes --thr it freezes the flare clock and the sim, then saves that same frozen pose
// twice (flag off, flag on) as a crop around the fish, plus a JSON trace of every event (fish, calm before/after, peak brake).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const ROOT = resolve(opt('root', '.')), SCENE = opt('scene'), OUT = opt('out', 'research/screens/AX1'), PORT = +opt('port', 5400), SECS = +opt('secs', 90), THR = +opt('thr', 0.4), TAG = opt('tag', 'planted');
mkdirSync(OUT, { recursive: true });
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const { createServer } = await import('vite');
const dev = await createServer({ root: ROOT, server: { port: PORT, strictPort: true }, logLevel: 'error' }); await dev.listen();
const base = dev.resolvedUrls.local[0];
const profile = tempProfile('ax1n-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable'); await s('Runtime.enable'); await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
await s('Emulation.setDeviceMetricsOverride', { width: 1050, height: 850, deviceScaleFactor: 2, mobile: false });
const ev = async (expression, timeout = 300000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
try {
  await s('Page.navigate', { url: base });
  await ev(`localStorage.clear(); localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
  for (let attempt = 0; attempt < 5; attempt++) {
    await s('Page.navigate', { url: base + (opt('q', '') || '?x=1&finart=1' + (process.argv.includes('--bh') ? '&bh=1' : '')) });
    for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(200); }
    for (let i = 0; i < 300; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild').catch(() => false)) break; await sleep(200); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev('__gb.viewer.renderer.domElement.width > 1700')) break; }
    await sleep(2000);
    if (await ev('(__gb.viewer.draw(), __gb.viewer.renderer.info.render.calls > 100)')) break;
  }
  await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); 1`);
  // watcher: every rAF, read every roaming fish's real calm and flare state; on the first fish over THR freeze the flare clock and the sim
  const res = await ev(`(async () => {
    const v = __gb.viewer, fm = await import('/src/render/finArt.ts'), fish = [];
    v.adaptive = false; v.swim = true; v.sway = true; fm.FINART.on = true;
    for (const vp of v.active) vp.scene.traverse(o => { if (o.userData && o.userData.roam) fish.push(o); });
    const ev_ = [], last = new Map(); let mp = 0; const defd = new Set(), fc = new Set(), kinds = new Set(); let hit = null, frames = 0, nonNull = 0; const t0 = performance.now(), real = fm.FINART.now;
    while (performance.now() - t0 < ${SECS} * 1000 && !hit) {
      await new Promise(r => requestAnimationFrame(r)); frames++;
      for (const o of fish) { const u = o.userData, b = u.fbB; if (u.pecBrake !== undefined) defd.add(u.roam.spec.id); if (u.finCalm !== undefined) fc.add(u.roam.spec.id); kinds.add(u.roam.spec.kind ?? u.roam.spec.id); mp = Math.max(mp, Math.abs(u.pecTurn ?? 0), u.pecRev ?? 0, u.pecBrake ?? 0); if (b === undefined) continue; nonNull++; const st = last.get(o) ?? { on: false, pk: 0, calm0: 1 };
        if (b > 0.15 && !st.on) { st.on = true; st.pk = 0; st.calm0 = u.fbC; st.t = performance.now(); }
        if (st.on) { st.pk = Math.max(st.pk, b); if (b < 0.08) { ev_.push({ fish: u.roam.spec.id ?? u.roam.spec.name ?? '?', peak: +st.pk.toFixed(2), s: +((performance.now() - st.t) / 1000).toFixed(2) }); st.on = false; } }
        last.set(o, st);
        if (performance.now() - t0 < 12000) { st.on = false; ev_.length = 0; } // warm-up: the first seconds are the tank settling, not behaviour
        if (performance.now() - t0 >= 12000 && (${process.argv.includes('--pec') ? 'false' : 'b > ' + THR} || Math.abs(u.pecTurn ?? 0) > ${THR} || (u.pecRev ?? 0) > ${THR} || (u.pecBrake ?? 0) > ${THR}) && !hit) hit = { o, b, calm: u.calm, pt: u.pecTurn ?? 0, pr: u.pecRev ?? 0, pb: u.pecBrake ?? 0, id: u.roam.spec.id ?? u.roam.spec.name ?? '?' }; }
    }
    if (!hit) return { frames, fish: fish.length, nonNull, events: ev_, hit: null, maxPec: mp, fishWithPec: [...defd], fishWithFinCalm: [...fc], kinds: [...kinds] };
    const o = hit.o; v.roam.update = () => {}; v.crawl.update = () => {}; v.cling.update = () => {}; fm.FINART.now = () => o.userData.fbT; v.swim = true; v.sway = false; // frozen: b no longer decays, the pose no longer moves
    if (${process.argv.includes('--front')}) { // front view of the SAME frozen fish: turn it head-on to the camera and bring it closer (flare state fbB untouched)
      o.updateMatrixWorld(true); const g = o.children.find(c => c.type === 'Group'), V3 = o.position.constructor, Q = o.quaternion.constructor, cam = v.active[0].cam.position, p0 = g.localToWorld(new V3(0, 0, 0)), hd = g.localToWorld(new V3(1, 0, 0)).sub(p0).normalize(), want = cam.clone().sub(o.position).normalize();
      o.quaternion.premultiply(new Q().setFromUnitVectors(hd, want)); const k = 0.45; o.position.set(cam.x + (o.position.x - cam.x) * k, cam.y + (o.position.y - cam.y) * k, cam.z + (o.position.z - cam.z) * k); o.scale.multiplyScalar(1 / k * 0.6); o.updateMatrixWorld(true); }
    const view = () => { v.draw(); const c = v.renderer.domElement, r = c.getBoundingClientRect(); o.updateMatrixWorld(true); const g = o.children.find(c => c.type === 'Group'), V = g.localToWorld(new (o.position.constructor)(0.25, -0.03, 0)); V.project(v.active[0].cam); return [r.left + (V.x * 0.5 + 0.5) * r.width, r.top + (-V.y * 0.5 + 0.5) * r.height]; };
    const pos = view(); window.__hit = { calmNow: o.userData.calm, b: o.userData.fbB, id: hit.id, pos };
    return { frames, fish: fish.length, nonNull, events: ev_, hit: { id: hit.id, pecTurn: hit.pt, pecRev: hit.pr, pecBrake: hit.pb, b: +hit.b.toFixed(2), calm: +(hit.calm ?? 1).toFixed(3), pos } };
  })()`, (SECS + 120) * 1000);
  writeFileSync(join(OUT, `ax1-finbrake-natural-${TAG}${process.argv.includes('--front') ? '-front' : ''}-trace.json`), JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
  if (res.hit) {
    const [cx, cy] = res.hit.pos, W = 200, H = 150; const cell = async on => { await ev(`(async () => { const fm = await import('/src/render/finArt.ts'); fm.FINART.on = ${on}; __gb.viewer.draw(); return 1; })()`); await ev(`__gb.viewer.draw(), 1`); const png = await s('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, cx - W / 2), y: Math.max(0, cy - H / 2), width: W, height: H, scale: 5 } }); return png.data; };
    // the flag-off render must be drawn in the same task as the capture: draw, then capture immediately (preserveDrawingBuffer is not needed for CDP screenshots of the composited page)
    for (const [on, nm] of [[false, 'off'], [true, 'on']]) { const d = await cell(on); writeFileSync(join(OUT, `ax1-finbrake-natural-${TAG}${process.argv.includes('--front') ? '-front' : ''}-${nm}.png`), Buffer.from(d, 'base64')); }
  }
} catch (e) { console.log('ERR', String(e).slice(0, 600)); } finally {
  try { await send('Browser.close'); } catch { /* gone */ }
  proc.kill(); await dev.close(); await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
  process.exit(0);
}
