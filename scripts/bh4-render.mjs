// BH4: rendered frames of a prescribed turn in ?scene=loco1 (headless software GL, slow). node scripts/bh4-render.mjs <base> <label old|pulse> <outDir> [cases dphi:speed:yaw,...]
// Frame every FRAME_MS of sim time (default 8) for SPAN s (default 0.8), canvas rect screenshot (jpeg), plus centre.json (projected fish centre in canvas px per frame).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const BASE = process.argv[2], LABEL = process.argv[3], OUT = process.argv[4], CASES = (process.argv[5] ?? '40:2:0').split(',').map(c => c.split(':').map(Number));
const FM = Number(process.env.FRAME_MS ?? 8) / 1000, SPAN = Number(process.env.SPAN ?? 0.4), VIEW = process.env.VIEW ?? 'top', PORT = 9400 + (process.pid % 500), pulse = LABEL.startsWith('pulse'), PV = LABEL.slice(5);
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,800', '--user-data-dir=' + (tempProfile('bh4r-' + LABEL)), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 800, deviceScaleFactor: 2, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=loco1&bh&fish=danio' + (pulse ? '&pulse' + (PV ? '=' + PV : '') : '') });
for (let i = 0; i < 180; i++) { if (await ev('!!window.__bhSim && !!window.__loco && !!window.__gb?.viewer?.vps?.[0]?.meshById?.get(1)').catch(() => false)) break; await sleep(1000); }
await sleep(3000); await ev(`window.__loco.view(${JSON.stringify(VIEW)}); true`); await sleep(1500);
for (const [dphi, v, yaw] of CASES) {
  const name = `${LABEL}-d${dphi}-v${v}-h${yaw}`, dir = `${OUT}/${name}`; mkdirSync(dir, { recursive: true });
  await ev(`(() => { const S = window.__bhSim; if (!window.__rawStep) window.__rawStep = S.step.bind(S); S.step = () => {}; window.__loco.run(0, ${v}, ${yaw}); for (let k = 0; k < 400; k++) window.__rawStep(0.002); const r = window.__loco.run(${dphi}, ${v}, ${yaw}); window.__rawStep(0.0001); return JSON.stringify([r, S.pose(1).yaw, location.search]); })()`).then(x => process.env.DBG && console.log('run', x)); await sleep(400);
  const n = Math.round(SPAN / FM), cen = [];
  for (let f = 0; f < n; f++) {
    const c = await ev(`(() => { const S = window.__bhSim; if (${f} > 0) for (let k = 0; k < ${Math.round(FM / 0.002)}; k++) window.__rawStep(0.002); const vp = window.__gb.viewer.vps[0], m = vp.meshById.get(1), q = m.getWorldPosition(vp.cam.position.clone()).project(vp.cam), b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); const pp = S.pose(1); return { mry: +(m.rotation.y*57.3).toFixed(1), mrz: +(m.rotation.z*57.3).toFixed(1), yaw: +pp.yaw.toFixed(1), pul: +(pp.pulse || 0).toFixed(2), curl: +(pp.curl || 0).toFixed(3), cx: (q.x + 1) / 2 * b.width, cy: (1 - q.y) / 2 * b.height, rect: [b.left, b.top, b.width, b.height] }; })()`);
    await sleep(Number(process.env.SETTLE ?? 700)); cen.push(c); if (process.env.DBG) console.log(f, c.yaw, c.pul, c.curl);
    const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x: c.rect[0], y: c.rect[1], width: c.rect[2], height: c.rect[3], scale: 1 } });
    writeFileSync(`${dir}/${String(f).padStart(3, '0')}.jpg`, Buffer.from(q.result.data, 'base64'));
  }
  writeFileSync(`${dir}/centre.json`, JSON.stringify({ frameMs: FM * 1000, cen })); console.log(name, n, 'frames');
}
ch.kill(); ws.close(); process.exit(0);
