// PX1: exact per-draw uniform trace for `?po1=fishu` (option A, src/render/swim.ts). Changes no app code.
// node scripts/px1-fishu-trace.mjs --view planted [--flags 1] [--steps 6] [--mode natural|perturbed|noanat] [--out file.json]
// For each step: the three draws below run at the SAME sway time and the SAME frozen AX1 clocks, so the dt of every sim is 0 after the first and
// the userData each draw reads is identical. A = flag off, A2 = flag off again (proves the harness is deterministic), B = flag on.
// Every fish mesh's onBeforeRender is wrapped to record, right after the hook ran (= the values the draw is submitted with), every shared fish uniform
// (SWIM incl. the mouth set, FINART_U, LIP_U) as raw doubles. Pass = A, A2, B have the same draw count, mesh order and every value bit-for-bit.
// --flags 1: page loaded with ?breathe=1&finart=1&lips=1&strike=1 (+ a strike fired every step); the 'on' path of AX1 condition 6.
// --mode perturbed: roam frozen, every fish's pose channels set to random values; noanat: every third fish has its anatomy (moA) removed (AX1 condition 1).
// Needs the vite dev server (the page imports the modules by path). Seeded Math.random as in perf-harness.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const VIEW = opt('view', 'planted'), FLAGS = opt('flags', '0') === '1', STEPS = +opt('steps', 6), MODE = opt('mode', 'natural'), OUT = opt('out', ''), NEG = opt('neg', '0') === '1', STILLS = opt('stills', '');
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
  const q = '?po1=fishu' + (FLAGS ? '&breathe=1&finart=1&lips=1&strike=1' : '');
  await s('Page.navigate', { url: base + q });
  for (let i = 0; i < 400; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
  for (let i = 0; i < 300; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild').catch(() => false)) break; await sleep(200); }
  for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev('__gb.viewer.renderer.domElement.width > 890')) break; } await sleep(2500);
  const res = await ev(`(async () => {
    const v = __gb.viewer, raf = () => new Promise(r => requestAnimationFrame(() => r()));
    const M = { sw: await import('/src/render/swim.ts'), mo: await import('/src/render/mouth.ts'), fa: await import('/src/render/finArt.ts'), lp: await import('/src/render/lipDrive.ts'), br: await import('/src/render/breathDrive.ts'), st: await import('/src/render/strikeDrive.ts') };
    if (window.__fx) __fx.time(1); v.scanMovers(); v.swim = true; v.swimAuto = false; v.sway = true;
    if (${FLAGS}) { window.__breatheSet?.(true); window.__finSet(true); window.__strikeSet?.(true); }
    let T = 100; for (const k of ['br', 'st', 'fa', 'lp']) { const o = M[k]; const obj = o.BREATHE ?? o.STRIKE ?? o.FINART ?? o.LIPS; obj.now = () => T; }
    M.fa.FINART.now = () => T; M.lp.LIPS.now = () => T; if (M.br.BREATHE) M.br.BREATHE.now = () => T; if (M.st.STRIKE) M.st.STRIKE.now = () => T;
    for (let i = 0; i < 30; i++) { v.swayT += 33; T += 0.033; v.draw(); await raf(); }
    const roots = v.drifters.slice(); const rnd = (() => { let a = 7; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })();
    if ('${MODE}' === 'perturbed') { v.roam.update = () => {}; v.crawl.update = () => {}; }
    const stash = new Map(); if ('${MODE}' === 'noanat') roots.forEach((r, i) => { if (i % 3 === 1 && r.userData.moA) { stash.set(r, r.userData.moA); r.userData.moA = undefined; } });
    // wrap every per-fish mesh hook
    let rec = null; const meshes = [];
    for (const r of roots) r.traverse(o => { if (o.isMesh && o.material?.userData?.perFish && o.onBeforeRender) { const f = o.onBeforeRender; meshes.push(o); o.onBeforeRender = function (...a) { f.apply(this, a); if (rec) { const S = M.sw.SWIM, row = [o.uuid]; for (const k of Object.keys(S).sort()) { const x = S[k].value; if (typeof x === 'number') row.push(x); else if (x.elements) row.push(...x.elements); else row.push(...x.toArray()); } for (const k of Object.keys(M.fa.FINART_U).sort()) row.push(M.fa.FINART_U[k].value); row.push(M.lp.LIP_U.uBrb.value); rec.push(row); } }; } });
    const keys = Object.keys(M.sw.SWIM).sort().concat(Object.keys(M.fa.FINART_U).sort(), ['uBrb']);
    const names = ['calm','breath','beatT','bend','und','curl','ss','dip','fold','flare','thrust','finAmp','finCalm','pelvicAmp','headWhip','headWhipHz','contact','restY','dfold','gape','oper','protr','throat','branchio','dig','pecBrake','pecTurn','pecRev'];
    const out = { fish: roots.length, meshes: meshes.length, steps: [], keys };
    const run = async (on) => { M.sw.FISHU.on = on; rec = []; v.draw(); const t = rec; rec = null; return t; };
    for (let st = 0; st < ${STEPS}; st++) {
      v.swayT += 33; T += 0.033;
      if ('${MODE}' === 'perturbed') for (const r of roots) { const u = r.userData; for (const n of names) u[n] = n === 'thrust' ? rnd() * 2 - 1 : n === 'headWhipHz' ? 2 + rnd() * 8 : n === 'beatT' ? rnd() * 10 : rnd() * (n === 'calm' ? 1.4 : 1); u.contactN = [rnd() - 0.5, 1, rnd() - 0.5]; }
      if (${FLAGS}) for (let i = 0; i < 3; i++) window.__strikeFire?.();
      const A = await run(false), A2 = await run(false); if (${NEG}) roots[0].userData.calm = 0.123; const B = await run(true); // --neg 1: a deliberate change before B, the comparator must flag it
      const cmp = (X, Y) => { let bad = 0, first = null; if (X.length !== Y.length) return { bad: -1, nx: X.length, ny: Y.length }; for (let i = 0; i < X.length; i++) for (let j = 0; j < X[i].length; j++) if (!Object.is(X[i][j], Y[i][j])) { bad++; if (!first) first = { draw: i, col: j < 1 ? 'uuid' : keys[0] && j, a: X[i][j], b: Y[i][j] }; } return { bad, draws: X.length, first }; };
      out.steps.push({ aVsA2: cmp(A, A2), aVsB: cmp(A, B) });
      await raf();
    }
    if ('${STILLS}') { // pixel stills: draw, copy the canvas in the same task, compare. A vs A2 = the floor, A vs B = the flag
      const c = v.renderer.domElement, cp = document.createElement('canvas'); cp.width = c.width; cp.height = c.height; const cx = cp.getContext('2d', { willReadFrequently: true });
      const grab = on => { M.sw.FISHU.on = on; v.draw(); cx.drawImage(c, 0, 0); return { px: cx.getImageData(0, 0, cp.width, cp.height).data, url: cp.toDataURL('image/png') }; };
      const diff = (X, Y) => { let n = 0, mx = 0; for (let i = 0; i < X.length; i += 4) { const d = Math.max(Math.abs(X[i] - Y[i]), Math.abs(X[i + 1] - Y[i + 1]), Math.abs(X[i + 2] - Y[i + 2])); if (d) { n++; if (d > mx) mx = d; } } return { pixelsDiffer: n, maxChannelDiff: mx }; };
      out.stills = []; for (let st = 0; st < 3; st++) { v.swayT += 33; T += 0.033; await raf(); const A = grab(false), A2 = grab(false), B = grab(true); out.stills.push({ total: cp.width * cp.height, aVsA2: diff(A.px, A2.px), aVsB: diff(A.px, B.px) }); if (st === 0) out.stillUrls = { off: A.url, on: B.url }; }
      M.sw.FISHU.on = false;
    }
    return out;
  })()`);
  const bad = res.steps.reduce((n, x) => n + (x.aVsB.bad !== 0 ? 1 : 0), 0), badAA = res.steps.reduce((n, x) => n + (x.aVsA2.bad !== 0 ? 1 : 0), 0);
  const summary = { view: VIEW, flags: FLAGS, mode: MODE, fish: res.fish, meshes: res.meshes, draws: res.steps[0].aVsB.draws, steps: res.steps.length, stepsWhereAvsA2Differ: badAA, stepsWhereOffVsOnDiffer: bad, detail: res.steps };
  console.log(JSON.stringify({ ...summary, detail: undefined }));
  if (bad || badAA) console.log(JSON.stringify(res.steps.find(x => x.aVsB.bad !== 0 || x.aVsA2.bad !== 0)));
  if (res.stills) { summary.stills = res.stills; console.log(JSON.stringify({ stills: res.stills })); if (OUT) for (const k of ['off', 'on']) writeFileSync(OUT.replace(/\.json$/, `-still-${k}.png`), Buffer.from(res.stillUrls[k].split(',')[1], 'base64')); }
  if (OUT) writeFileSync(OUT, JSON.stringify(summary, null, 1));
  code = bad || badAA ? 2 : 0;
} finally { try { proc.kill(); } catch {} await dev.close(); }
process.exit(code);
