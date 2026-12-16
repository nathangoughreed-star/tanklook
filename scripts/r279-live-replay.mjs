// R279 stage 1b: REAL RENDER of recorded sim poses in the live tank (paired footage). The headless probe (test/r279TwitchProbe.test.ts, R279_DUMP=1) records the full pose of every danio per 1/60 s frame; this script loads the
// live bh1 tank (?scene=bh1&bh&danio=10, no pulse flags), freezes its own sim and feeds the recorded poses to the real roam/shader renderer, one screenshot per recorded frame.
// node scripts/r279-live-replay.mjs <base> <dump.json> <outDir> <frame0> <frame1> [fishIdx=-1]  -> NNNN.jpg + replay.json (screen position of every fish per frame)
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const [BASE, DUMP, OUT, F0, F1] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = JSON.parse(readFileSync(DUMP, 'utf8')), win = dump.full.slice(+F0, +F1 + 1);
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1280,720', '--user-data-dir=' + tempProfile('r279rep-' + Date.now()), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const DSF = Number(process.env.DSF ?? 2);
await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: DSF, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=bh1&bh&danio=10' });
for (let i = 0; i < 240; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]').catch(() => false)) break; await sleep(1000); }
await sleep(4000); mkdirSync(OUT, { recursive: true });
await ev(`(() => { const cv = window.__gb.viewer.renderer.domElement, keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e); document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !cv.contains(e) && !e.contains(cv)) e.style.visibility = 'hidden'; }); window.__gb.store.cam(c => { c.el = ${process.env.EL ?? 10}; c.az = 0; if (${process.env.ZOOM ?? 0}) c.zoom = ${process.env.ZOOM ?? 0}; }); return true; })()`);
await sleep(1500);
console.log(await ev(`(() => { const S = window.__bhSim; S.step = () => {}; window.__ids = []; for (let i = 1; i < 60; i++) { try { const p = S.pose(i); if (p && window.__gb.viewer.vps[0].meshById.get(i)?.userData?.roam?.spec?.kind === 'danio') window.__ids.push(i); } catch {} } window.__rec = ${JSON.stringify(win)}; window.__rf = 0; const orig = S.pose.bind(S); S.pose = id => { const k = window.__ids.indexOf(id); return k >= 0 ? window.__rec[window.__rf][k] : orig(id); }; return 'danios ' + window.__ids.length + ' rec ' + window.__rec.length; })()`));
const CL = await ev(`(() => { const b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; })()`), pos = [];
for (let f = 0; f < win.length; f++) {
  const r = await ev(`(async () => { window.dispatchEvent(new Event('pointermove')); window.__rf = ${f}; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const vp = window.__gb.viewer.vps[0], cam = vp.cam, cvs = window.__gb.viewer.renderer.domElement.getBoundingClientRect();
    return window.__rec[${f}].map(p => { let sx = 0, sy = 0; try { const v = new cam.position.constructor(p.x, p.y, p.z).project(cam); sx = (v.x * 0.5 + 0.5) * cvs.width; sy = (-v.y * 0.5 + 0.5) * cvs.height; } catch {} return [Math.round(sx), Math.round(sy)]; }); })()`);
  pos.push(r); const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { ...CL, scale: 1 } }); writeFileSync(`${OUT}/${String(f).padStart(4, '0')}.jpg`, Buffer.from(s.result.data, 'base64'));
}
writeFileSync(`${OUT}/replay.json`, JSON.stringify({ f0: +F0, f1: +F1, cut: +(process.env.CUT ?? 8), dsf: DSF, pos })); console.log('replayed', win.length);
ch.kill(); ws.close(); process.exit(0);
