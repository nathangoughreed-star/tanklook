// PX1: LIVE check of `?po1=fishu` (src/render/swim.ts) in the real animated loop: real clocks (nothing frozen), roam running, the camera orbiting, a thumbnail export every 40 frames
// (a second render path), optionally a review scene. Changes no app code.
// node scripts/px1-fishu-live.mjs --view planted [--frames 400] [--flags 1] [--scene mouth1] [--out file.json]
// Every fish mesh's hook is wrapped: with the flag ON it runs the hook (record or copy), snapshots every shared fish uniform, then runs the SAME mesh's hook again with the flag OFF (the unchanged
// code, computed fresh at that instant) and snapshots again. Any difference = the cache served a stale or wrong value in live motion. With AX1 flags off the two must be bit-identical; with them on the
// brake / strike states advance by microseconds between the two calls (real clocks), the AX1 clocks are therefore stepped once per frame (constant within a frame) so the two calls see the same instant; a tolerance of 1e-4 is applied and the strict count is reported too.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const VIEW = opt('view', 'planted'), FLAGS = opt('flags', '0') === '1', FRAMES = +opt('frames', 400), SCENE = opt('scene', ''), OUT = opt('out', '');
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sceneText = readFileSync(VIEW.endsWith('.json') ? VIEW : `src/examples/${VIEW}.json`, 'utf8');
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const { createServer } = await import('vite');
const dev = await createServer({ server: { port: 5198, strictPort: false }, logLevel: 'warn' }); await dev.listen();
const base = dev.resolvedUrls.local[0];
const profile = tempProfile('px1t-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
let code = 1;
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable'); await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
  await s('Emulation.setDeviceMetricsOverride', { width: 1050, height: 850, deviceScaleFactor: 1, mobile: false });
  const ev = async (expression, timeout = 600000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await s('Page.navigate', { url: base });
  await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(sceneText)}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
  const q = '?po1=fishu' + (SCENE ? '&scene=' + SCENE : '') + (FLAGS ? '&breathe=1&finart=1&lips=1&strike=1' : '');
  await s('Page.navigate', { url: base + q });
  for (let i = 0; i < 400; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
  for (let i = 0; i < 300; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild').catch(() => false)) break; await sleep(200); }
  for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev('__gb.viewer.renderer.domElement.width > 890')) break; } await sleep(2500);
  const res = await ev(`(async () => {
    const v = __gb.viewer, raf = () => new Promise(r => requestAnimationFrame(() => r()));
    const M = { sw: await import('/src/render/swim.ts'), fa: await import('/src/render/finArt.ts'), lp: await import('/src/render/lipDrive.ts'), br: await import('/src/render/breathDrive.ts'), sk: await import('/src/render/strikeDrive.ts') };
    let T = performance.now() / 1000; for (const o of [M.fa.FINART, M.lp.LIPS, M.br.BREATHE, M.sk.STRIKE]) if (o) o.now = () => T; // the AX1 clocks advance once per frame (live animation) but are constant inside a frame, so the two calls below see the same instant
    if (window.__fx) __fx.time(1); v.scanMovers(); v.swim = true; v.swimAuto = false; v.sway = true;
    if (${FLAGS}) { window.__breatheSet?.(true); window.__finSet(true); window.__strikeSet?.(true); }
    for (let i = 0; i < 40; i++) { v.swayT += 33; v.draw(); await raf(); }
    const roots = v.drifters.slice(), keys = Object.keys(M.sw.SWIM).sort();
    const snap = () => { const S = M.sw.SWIM, o = []; for (const k of keys) { const x = S[k].value; if (typeof x === 'number') o.push(x); else if (x.elements) o.push(...x.elements); else o.push(...x.toArray()); } for (const k of Object.keys(M.fa.FINART_U).sort()) o.push(M.fa.FINART_U[k].value); o.push(M.lp.LIP_U.uBrb.value); return o; };
    const st = { draws: 0, strict: 0, tol: 0, maxDiff: 0, first: null, renderCalls: 0 };
    for (const r of roots) r.traverse(o => { if (o.isMesh && o.material?.userData?.perFish && o.onBeforeRender) { const f = o.onBeforeRender; o.onBeforeRender = function (...a) {
      if (!M.sw.FISHU.on) return f.apply(this, a);
      f.apply(this, a); const A = snap(); M.sw.FISHU.on = false; f.apply(this, a); const B = snap(); M.sw.FISHU.on = true;
      st.draws++; let bad = false, big = false; for (let i = 0; i < A.length; i++) { const d = Math.abs(A[i] - B[i]); if (d > 0) { bad = true; if (d > st.maxDiff) st.maxDiff = d; if (d > 1e-4) { big = true; if (!st.first) st.first = { i, a: A[i], b: B[i] }; } } }
      if (bad) st.strict++; if (big) st.tol++; }; } });
    M.sw.FISHU.on = true; let az = 0, dir = 1;
    for (let k = 0; k < ${FRAMES}; k++) {
      __gb.store.cam(c => { c.az += 1.5 * dir; if (Math.abs(c.az - 12) > 25) dir = -dir; });
      T = performance.now() / 1000; if (${FLAGS} && k % 7 === 0) window.__strikeFire?.(); v.swayT += 33; if (k % 40 === 0 && v.thumbnail) { try { v.thumbnail(); } catch {} } else v.draw();
      await raf();
    }
    M.sw.FISHU.on = false; return { fish: roots.length, frames: ${FRAMES}, ...st, flags: ${FLAGS} };
  })()`);
  console.log(JSON.stringify(res));
  if (OUT) writeFileSync(OUT, JSON.stringify({ view: VIEW, scene: SCENE, ...res }, null, 1));
  code = res.tol === 0 && res.draws > 0 ? 0 : 2;
} finally { try { proc.kill(); } catch {} await dev.close(); }
process.exit(code);
