// R322: matched off/on frame strips (same tank, same seed) for a behaviour flag, in the pattern of scripts/bh5-free.mjs (hand-stepped sim, app loop frozen).
// node scripts/r322-strips.mjs <base> <flagQuery e.g. shoal | beatspeed> <outDir> [times=15,30,45,60,75,90] [danios=10]
// Writes <outDir>/off-<t>.jpg and on-<t>.jpg (same sim time, same seed); montage with scripts/r322-montage.py.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const [BASE, FLAG, OUT, TIMES = '15,30,45,60,75,90', N = '10'] = process.argv.slice(2), sleep = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
async function run(on) {
  const PORT = 9300 + Math.floor(Math.random() * 500);
  const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1800,1000', '--user-data-dir=' + (tempProfile('r322s-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  await send('Emulation.setDeviceMetricsOverride', { width: 1800, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `${BASE}?scene=bh1&bh&danio=${N}` + (on ? '&' + FLAG : '') });
  for (let i = 0; i < 240; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]').catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  await ev(`(() => { const cv = window.__gb.viewer.renderer.domElement, keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e); document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !cv.contains(e) && !e.contains(cv)) e.style.visibility = 'hidden'; }); window.__gb.store.cam(c => { c.el = 10; c.az = 0; }); return true; })()`);
  await sleep(1500);
  await ev(`(() => { const S = window.__bhSim; window.__rawStep = S.step.bind(S); S.step = () => {}; if (S.reset) S.reset(); return true; })()`);
  const CL = await ev(`(() => { const b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; })()`);
  let t = 0;
  for (const T of TIMES.split(',').map(Number)) {
    await ev(`(async () => { for (let k = 0; k < ${Math.round((T - t) / 0.01)}; k++) window.__rawStep(0.01); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return true; })()`); t = T;
    const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { ...CL, scale: 1 } }); writeFileSync(`${OUT}/${on ? 'on' : 'off'}-${T}.jpg`, Buffer.from(q.result.data, 'base64'));
  }
  ch.kill(); ws.close();
}
await run(false); await run(true); console.log('done', OUT); process.exit(0);
