// R279 stage 1b: LIVE-TANK capture of a danio school in the real app (headless Chrome, hand-stepped sim, one frame per 1/FPS s of sim time) with synchronized telemetry.
// node scripts/r279-live-capture.mjs <base> <old|D|Dbend|Dcalm|Dbendcalm> <outDir> [seconds=24] [fps=50] ; scene = ?scene=bh1&bh&danio=10 (hardscape + plants, 10 danios), same seed for every label.
// Writes NNNN.jpg and telemetry.json: per frame per danio [id, x, y, z, yaw, pulse, curl, bend, calm, screenX, screenY] plus the pulse cancel log ([frame, fish, why bits]).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const [BASE, LABEL, OUT, SEC = '24', FPS = '50'] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), sleep = ms => new Promise(r => setTimeout(r, ms));
const q = { old: '', D: '&pulse=D', Dbend: '&pulse=D&pulsebend', Dcalm: '&pulse=D&pulsecalm', Dbendcalm: '&pulse=D&pulsebend&pulsecalm' }[LABEL], PAIR = false;   // (a paired same-frame render is not possible: the sim caches its poses per step; pairing is numeric, see r279-twitch-paired.mjs)
const url = '?scene=bh1&bh&danio=10' + q;
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1280,720', '--user-data-dir=' + tempProfile('r279live-' + Date.now()), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__pulseCancelLog = []; ' + (PAIR ? 'window.__pulseCalmPair = true; window.__pulseCalm = false;' : '') });
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: Number(process.env.DSF ?? 1), mobile: false });
await send('Page.navigate', { url: BASE + url });
for (let i = 0; i < 240; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]').catch(() => false)) break; await sleep(1000); }
await sleep(4000); mkdirSync(OUT, { recursive: true });
await ev(`(() => { const cv = window.__gb.viewer.renderer.domElement, keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e); document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !cv.contains(e) && !e.contains(cv)) e.style.visibility = 'hidden'; }); window.__gb.store.cam(c => { c.el = ${process.env.EL ?? 10}; c.az = 0; if (${process.env.ZOOM ?? 0}) c.zoom = ${process.env.ZOOM ?? 0}; }); return true; })()`);
await ev(`(() => { for (const b of document.querySelectorAll('button')) if (/got it/i.test(b.textContent)) b.click(); window.dispatchEvent(new MouseEvent('mousemove')); return true; })()`);
await sleep(1500);
console.log(await ev(`(() => { const S = window.__bhSim; window.__rawStep = S.step.bind(S); S.step = () => {}; if (S.reset) S.reset(); window.__ids = []; for (let i = 1; i < 60; i++) { try { const p = S.pose(i); if (p && window.__gb.viewer.vps[0].meshById.get(i)?.userData?.roam?.spec?.kind === 'danio') window.__ids.push(i); } catch {} } window.__pulseCancelLog.length = 0; const vp = window.__gb.viewer.vps[0]; return 'danios ' + window.__ids.length + ' vpkeys ' + Object.keys(vp).join(',') + ' pulse? ' + !!window.__pulseTurn; })()`));
const CL = await ev(`(() => { const b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; })()`);
const N = Math.round(Number(SEC) * Number(FPS)), DT = 1 / Number(FPS), SUBS = Math.max(1, Math.round(DT / 0.01)), tel = [], canc = [];
const poseRows = `(() => { const S = window.__bhSim, vp = window.__gb.viewer.vps[0], cam = vp.camera || vp.cam || window.__gb.viewer.camera, cvs = window.__gb.viewer.renderer.domElement.getBoundingClientRect();
  return window.__ids.map(i => { const p = S.pose(i); let sx = 0, sy = 0; try { const v = new cam.position.constructor(p.x, p.y, p.z).project(cam); sx = (v.x * 0.5 + 0.5) * cvs.width; sy = (-v.y * 0.5 + 0.5) * cvs.height; } catch {} return [i, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), +p.yaw.toFixed(2), +(p.pulse || 0).toFixed(3), +(p.curl || 0).toFixed(4), +(p.bend || 0).toFixed(4), +(p.calm ?? 1).toFixed(3), +sx.toFixed(0), +sy.toFixed(0)]; }); })()`;
const telB = [];
for (let f = 0; f < N; f++) {
  const cl = await ev(`(() => { window.dispatchEvent(new Event('pointermove')); const S = window.__bhSim; for (let k = 0; k < ${SUBS}; k++) window.__rawStep(${DT / SUBS}); return window.__pulseCancelLog.splice(0).map(c => ({ i: c.i, why: c.why, A: c.A })); })()`);
  for (const c of cl) canc.push([f, c.i, c.why, +c.A.toFixed(2)]);
  if (PAIR) await ev('window.__pulseCalm = false; true');
  await ev('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'); tel.push(await ev(poseRows));
  if (!process.env.NOSHOT) { const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72, clip: { ...CL, scale: 1 } }); writeFileSync(`${OUT}/${PAIR ? 'A' : ''}${String(f).padStart(4, '0')}.jpg`, Buffer.from(s.result.data, 'base64')); }
  if (PAIR) { await ev('window.__pulseCalm = true; new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'); telB.push(await ev(poseRows)); if (!process.env.NOSHOT) { const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72, clip: { ...CL, scale: 1 } }); writeFileSync(`${OUT}/B${String(f).padStart(4, '0')}.jpg`, Buffer.from(s.result.data, 'base64')); } }
}
writeFileSync(`${OUT}/telemetry.json`, JSON.stringify({ label: LABEL, fps: Number(FPS), ids: tel[0].map(r => r[0]), cols: ['id', 'x', 'y', 'z', 'yaw', 'pulse', 'curl', 'bend', 'calm', 'sx', 'sy'], tel, telB, cancels: canc })); console.log(LABEL, N, 'frames', canc.length, 'cancels');
ch.kill(); ws.close(); process.exit(0);
