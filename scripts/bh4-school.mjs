// V31 (BH4): school bend / roll / fin state. node scripts/bh4-school.mjs <baseUrl> stats|strip
//  stats: steps the live mixed sim 120 s with the flex off then on (same code, window.__noFlex) and prints per-school bend / roll / finCalm / finAmp stats.
//  strip: finds a turning neon, then for 8 frames (0.1 s apart) shoots the SAME pose twice: flex off (before) and on (after). Output research/behavior/s2/bh4-school-{before,after}-N.png
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const BASE = process.argv[2] ?? 'http://localhost:5173/', MODE = process.argv[3] ?? 'stats', PORT = 9400 + (process.pid % 500), OUT = 'research/behavior/s2';
mkdirSync(OUT, { recursive: true });
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,800', '--user-data-dir=' + (tempProfile('bh4-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 800, deviceScaleFactor: 3, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=bh1&bh' });
for (let i = 0; i < 180; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]?.meshById?.get(17)').catch(() => false)) break; await sleep(1000); }
await sleep(5000);
const NEON = [17, 18, 19, 20, 21, 22, 23, 24], HARL = [25, 26, 27, 28, 29, 30];
if (MODE === 'stats') {
  const run = async flexOff => ev(`(() => { const S = window.__bhSim; window.__noFlex = ${flexOff}; const ids = ${JSON.stringify([...NEON, ...HARL])}, acc = {}; for (const i of ids) acc[i] = { b: [], r: [], c: [], a: [] };
    for (let k = 0; k < 2400; k++) { S.step(0.05); if (k % 4 === 0) for (const i of ids) { const p = S.pose(i); acc[i].b.push(p.bend || 0); acc[i].r.push(p.roll); acc[i].c.push(p.finCalm || 0); acc[i].a.push(p.finAmp ?? 1); } }
    const sd = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); }, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const out = {}; for (const [name, grp] of [['neon', ${JSON.stringify(NEON)}], ['harlequin', ${JSON.stringify(HARL)}]]) { const all = k => grp.flatMap(i => acc[i][k]); out[name] = { bendSd: +sd(all('b')).toFixed(4), bendAbsMax: +Math.max(...all('b').map(Math.abs)).toFixed(3), frames0: +(all('b').filter(x => x === 0).length / all('b').length).toFixed(3), rollSd: +sd(all('r')).toFixed(2), finCalmMean: +mean(all('c')).toFixed(3), finCalmMax: +Math.max(...all('c')).toFixed(2), finAmpSd: +sd(all('a')).toFixed(3) }; }
    window.__noFlex = false; return out; })()`);
  console.log('BEFORE (flex off):', JSON.stringify(await run(true)));
  console.log('AFTER  (flex on): ', JSON.stringify(await run(false)));
} else {
  await ev(`(() => { const v0 = window.__gb.viewer, vp0 = v0.vps[0]; window.__cam = i => { const m = vp0.meshById.get(i); const q = m.getWorldPosition(vp0.cam.position.clone()).project(vp0.cam), b = v0.renderer.domElement.getBoundingClientRect(); return [b.left + (q.x + 1) / 2 * b.width, b.top + (1 - q.y) / 2 * b.height]; }; return true; })()`);
  // find a turn: a neon whose yaw changes > 40 deg in 0.4 s while moving
  let pick = -1;
  for (let k = 0; k < 4000 && pick < 0; k++) { const r = await ev(`(() => { const S = window.__bhSim; window.__noFlex = false; const ids = ${JSON.stringify(NEON)}; const y0 = ids.map(i => S.pose(i).yaw); for (let n = 0; n < 8; n++) S.step(0.05); return ids.map((i, j) => { const d = ((S.pose(i).yaw - y0[j] + 540) % 360) - 180; return Math.abs(d); }); })()`); const j = r.findIndex(d => d > 45); if (j >= 0) pick = NEON[j]; }
  console.log('turning neon:', pick); if (pick < 0) { ch.kill(); process.exit(1); }
  // frame the shot: 150x100 css px around the fish
  const shot = async (name) => { const c = await ev(`window.__cam(${pick})`); const W = 110, H = 72; const q = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, c[0] - W / 2), y: Math.max(0, c[1] - H / 2), width: W, height: H, scale: 1 } }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(q.result.data, 'base64')); };
  for (let f = 0; f < 8; f++) {
    await ev(`(() => { const S = window.__bhSim; for (let n = 0; n < 2; n++) S.step(0.05); window.__noFlex = true; S.step(0.0001); return true; })()`); await sleep(500); await shot(`bh4-school-before-${f}`);
    await ev(`(() => { const S = window.__bhSim; window.__noFlex = false; S.step(0.0001); return true; })()`); await sleep(500); await shot(`bh4-school-after-${f}`);
    console.log(f, JSON.stringify(await ev(`(() => { const p = window.__bhSim.pose(${pick}); return { yaw: +p.yaw.toFixed(1), bend: +p.bend.toFixed(3), roll: +p.roll.toFixed(1) }; })()`)));
  }
}
ch.kill(); ws.close(); process.exit(0);
