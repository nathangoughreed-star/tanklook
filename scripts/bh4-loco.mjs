// BH4 locomotion telemetry: ONE fish in the bare ?scene=loco1 tank, sim stepped by hand at 0.02 s (deterministic given the seed), full pose + rendered-midline log.
//   node scripts/bh4-loco.mjs <baseUrl> <species> <seconds> <label>  -> research/behavior/loco/<label>-<species>.json (analysed by scripts/bh4-loco-analyze.py)
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const BASE = process.argv[2] ?? 'http://localhost:5173/', SP = process.argv[3] ?? 'danio', SECS = Number(process.argv[4] ?? 120), LABEL = process.argv[5] ?? 'now', PORT = 9400 + (process.pid % 500), OUT = 'research/behavior/loco';
mkdirSync(OUT, { recursive: true });
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,800', '--user-data-dir=' + (tempProfile('bh4-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 800, deviceScaleFactor: 3, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=loco1&bh&fish=' + SP + '' });
for (let i = 0; i < 180; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]?.meshById?.get(1)').catch(() => false)) break; await sleep(1000); }
await sleep(5000);

await sleep(3000);
const R = await ev(`(async () => {
  const S = window.__bhSim, F = await import('/src/behavior/bodyFlex.ts'); const m = window.__gb.viewer.vps[0].meshById.get(1); const len = m.userData.roam?.spec?.len ?? 40;
  const SS = Array.from({ length: 21 }, (_, i) => i / 20), out = [], n = Math.round(${SECS} / 0.02); let beatT = 0; const dt = 0.02;
  for (let k = 0; k < n; k++) { S.step(dt); const p = S.pose(1); beatT += dt * (p.beat ?? 1);
    const fi = { calm: p.calm ?? 1, thrust: p.thrust, und: p.und ?? 0, bend: p.bend ?? 0, headWhip: p.headWhip ?? 0, headWhipHz: p.headWhipHz, beat: 1, curl: p.curl ?? 0, ss: p.ss ?? 0 };
    out.push([+(k * dt).toFixed(2), +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.yaw.toFixed(3), +p.pitch.toFixed(3), +p.roll.toFixed(3), +(p.dip || 0).toFixed(4), S.act(1), SS.map(s => +F.lateral(fi, len, s, beatT).toFixed(5))]); }
  return { len, field: [window.__bhSim.map ? 1 : 0], rows: out };
})()`);
const f = await ev(`(() => { const S = window.__bhSim; return null; })()`);
writeFileSync(`${OUT}/${LABEL}-${SP}.json`, JSON.stringify(R));
console.log('rows', R.rows.length, 'len', R.len);
ch.kill(); ws.close(); process.exit(0);
