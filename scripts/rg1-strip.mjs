// R409 royal gramma pilot: matched legacy/flagged capture strips + temporal telemetry in the rg1 tank. One page per call (run through scripts/lowprio.ps1):
//   node scripts/rg1-strip.mjs <baseUrl> <off|on> <outDir>      off = `?scene=rg1` (legacy swim sim), on = `?scene=rg1&bhsp=royalgramma`
// The sim is stepped by hand (headless software GL draws far below real time), 0.05 s steps, so both runs cover the same sim seconds. Writes <outDir>/<label>-<sec>s.jpg, <outDir>/<label>.json
// (per-fish positions every 0.5 s, CPU step cost, and the reference points) and, from the `on` run, <outDir>/places.json (home-kind places) that the `off` run reads so both measure against the same points.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
const [BASE, LABEL, OUT] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), SECS = 600;
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1200,700', '--user-data-dir=' + tempProfile('rg1-chrome-'), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(e.slice(0, 80) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 700, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=rg1' + (LABEL === 'on' ? '&bhsp=royalgramma' : '') });
for (let i = 0; i < 240; i++) { if (await ev('!!window.__gb?.viewer?.vps?.[0]?.meshById').catch(() => false)) break; await sleep(1000); }
await sleep(4000);
await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); true`); await sleep(1500);
await ev(`(() => { const r = window.__gb.viewer.roam, o = r.update.bind(r); r.update = (m, dt, on, p) => o(m, 0, on, p); return true; })()`);
for (let i = 0; i < 120; i++) { if (await ev('!!window.__gb.viewer.roam.sim && (' + (LABEL === 'on') + ' ? !!window.__bhSim : true)').catch(() => false)) break; await sleep(1000); }
await sleep(1500);
const ids = await ev(`(() => { const out = []; for (const [i, m] of window.__gb.viewer.vps[0].meshById) { const s = m.userData.roam?.spec; if (s && s.kind === 'royalgramma') out.push([s.id, s.len, s.home.x, s.home.y, s.home.z]); } return out; })()`);
console.log(LABEL, 'royal grammas', JSON.stringify(ids));
if (!ids.length) { console.log('none'); ch.kill(); process.exit(1); }
let places;
if (LABEL === 'on') { places = await ev(`window.__bhSim.map.places.filter(p => ['crevice','cave-mouth','overhang'].includes(p.tag)).map(p => ({ id: p.id, tag: p.tag, item: p.item, p: p.p, owner: p.owner }))`); writeFileSync(`${OUT}/places.json`, JSON.stringify(places)); }
else places = existsSync(`${OUT}/places.json`) ? JSON.parse(readFileSync(`${OUT}/places.json`, 'utf8')) : [];
// 1) telemetry + CPU: SECS sim seconds in 0.05 steps, positions every 0.5 s
const tele = await ev(`(() => { const S = window.__gb.viewer.roam.sim, ids = ${JSON.stringify(ids.map(x => x[0]))}, T = [], pos = ids.map(() => []), beh = ids.map(() => []);
  for (let k = 0; k < ${SECS / 0.05}; k++) { const t0 = performance.now(); S.step(0.05); T.push(performance.now() - t0);
    if (k % 10 === 9) ids.forEach((i, j) => { const p = S.pose(i); pos[j].push([+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]); beh[j].push(S.behavior ? S.behavior(i).split(':')[0] : ''); }); }
  const sorted = T.slice().sort((a, b) => a - b), q = f => sorted[Math.floor(f * (sorted.length - 1))];
  const owners = window.__bhSim ? window.__bhSim.map.places.filter(p => p.owner != null).map(p => [p.id, p.tag, p.item, p.owner]) : [];
  return { stepMsMean: T.reduce((a, b) => a + b, 0) / T.length, stepMsMedian: q(0.5), stepMsP95: q(0.95), pos, beh, owners }; })()`);
writeFileSync(`${OUT}/${LABEL}.json`, JSON.stringify({ label: LABEL, secs: SECS, sampleEveryS: 0.5, fish: ids.map(([id, len, x, y, z]) => ({ id, lenMm: len, start: [x, y, z] })), places, ...tele }));
console.log(LABEL, 'cpu ms mean/median/p95', tele.stepMsMean.toFixed(3), tele.stepMsMedian.toFixed(3), tele.stepMsP95.toFixed(3), 'owners', JSON.stringify(tele.owners));
// 2) strips: fresh start, shots at fixed sim times, whole tank view
await ev(`(() => { window.__gb.viewer.roam.reset(); return true; })()`);
for (let i = 0; i < 120; i++) { if (await ev('window.__gb.viewer.roam.key !== ""').catch(() => false)) break; await sleep(1000); }
await sleep(1000);
let t = 0;
for (const T of [5, 30, 90, 180, 300]) {
  await ev(`(() => { const S = window.__gb.viewer.roam.sim; for (let k = 0; k < ${Math.round((T - t) / 0.05)}; k++) S.step(0.05); return true; })()`); t = T;
  await ev('window.__gb.viewer.draw(); window.__gb.viewer.draw(); true'); await sleep(300);
  const rc = await ev(`(() => { const b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
  const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip: { x: rc[0], y: rc[1], width: rc[2], height: rc[3], scale: 1 } }); writeFileSync(`${OUT}/${LABEL}-${T}s.jpg`, Buffer.from(q.result.data, 'base64'));
  console.log('shot', LABEL, T);
}
ch.kill(); ws.close(); process.exit(0);
