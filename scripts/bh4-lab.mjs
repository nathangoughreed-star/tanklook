// BH4 lab: PRESCRIBED turns on the danio in ?scene=loco1 (needs &pulse for the candidate; without it the OLD rigid turn is the baseline), sim stepped by hand at 2 ms, full pose + rendered midline log.
//   node scripts/bh4-lab.mjs <baseUrl> <label> [cases]    cases = "dphi:speedBL:yaw,..." default "40:2:0,-40:2:0,40:0.5:90,80:2:0,-120:2:180"
//   -> research/behavior/loco/lab/<label>-<case>.json   (analysed by scripts/bh4-lab-analyze.py)
// pass SHOTS=1 to also save a rendered frame every 32 ms (headless software GL: slow) to research/behavior/loco/lab/shots/<label>-<case>-NN.png, camera = the page's current view
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const BASE = process.argv[2] ?? 'http://localhost:5173/', LABEL = process.argv[3] ?? 'pulse', CASES = (process.argv[4] ?? '40:2:0,-40:2:0,40:0.5:90,80:2:0,-120:2:180').split(',').map(c => c.split(':').map(Number)), PORT = 9400 + (process.pid % 500), OUT = 'research/behavior/loco/lab';
const SHOTS = !!process.env.SHOTS, DT = Number(process.env.DT ?? 0.002), VIEW = process.env.VIEW ?? 'top', DUR = Number(process.env.DUR ?? 1.6);
mkdirSync(OUT, { recursive: true }); if (SHOTS) mkdirSync(OUT + '/shots', { recursive: true });
const pulse = LABEL.startsWith('pulse');
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,800', '--user-data-dir=' + (tempProfile('bh4lab-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 800, deviceScaleFactor: 2, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=loco1&bh&fish=danio' + (pulse ? '&pulse' : '') });
for (let i = 0; i < 180; i++) { if (await ev('!!window.__bhSim && !!window.__loco && !!window.__gb?.viewer?.vps?.[0]?.meshById?.get(1)').catch(() => false)) break; await sleep(1000); }
await sleep(3000);
await ev(`window.__loco.view(${JSON.stringify(VIEW)}); true`); await sleep(1500);
for (const [dphi, v, yaw] of CASES) {
  const name = `${LABEL}-d${dphi}-v${v}-h${yaw}`;
  const R = await ev(`(async () => {
    const S = window.__bhSim, F = await import('/src/behavior/bodyFlex.ts'), L = ${50}, SS = Array.from({ length: 21 }, (_, i) => i / 20), out = [], n = Math.round(${DUR} / ${DT}); let beatT = 0;
    if (!window.__loco.run(${dphi}, ${v}, ${yaw})) return { err: 'lab refused (flag/species?)' };
    S.step(0.0001);
    for (let k = 0; k < n; k++) { S.step(${DT}); const p = S.pose(1); beatT += ${DT} * (p.beat ?? 1);
      const fi = { calm: p.calm ?? 1, thrust: p.thrust, und: p.und ?? 0, bend: p.bend ?? 0, curl: p.curl ?? 0, ss: p.ss ?? 0, beat: 1 };
      out.push([+(k * ${DT}).toFixed(4), +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.yaw.toFixed(3), +p.pitch.toFixed(3), +p.roll.toFixed(3), +(p.curl || 0).toFixed(4), +(p.bend || 0).toFixed(4), +(p.calm ?? 1).toFixed(3), SS.map(s => +F.lateral(fi, L, s, beatT).toFixed(5))]); }
    return { rows: out }; })()`);
  if (R.err) { console.log(name, R.err); continue; }
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ len: 50, dt: DT, dphi, v, yaw, label: LABEL, rows: R.rows })); console.log(name, R.rows.length, 'rows');
  if (SHOTS) {
    await ev(`window.__loco.run(${dphi}, ${v}, ${yaw}); true`); await sleep(400);
    const n = Math.round(1.0 / 0.032);
    for (let f = 0; f < n; f++) {
      await ev(`(() => { const S = window.__bhSim; for (let k = 0; k < ${Math.round(0.032 / DT)}; k++) S.step(${DT}); return true; })()`); await sleep(900);
      const c = await ev(`(() => { const vp = window.__gb.viewer.vps[0], m = vp.meshById.get(1), q = m.getWorldPosition(vp.cam.position.clone()).project(vp.cam), b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return [b.left + (q.x + 1) / 2 * b.width, b.top + (1 - q.y) / 2 * b.height]; })()`);
      const q = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, c[0] - 90), y: Math.max(0, c[1] - 60), width: 180, height: 120, scale: 1 } }); writeFileSync(`${OUT}/shots/${name}-${String(f).padStart(2, '0')}.png`, Buffer.from(q.result.data, 'base64'));
    }
  }
}
ch.kill(); ws.close(); process.exit(0);
