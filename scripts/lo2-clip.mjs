// LO2 (R327): copy of lo1-clip.mjs for the ?beatpolicy review tank (`?scene=lo2&bhsp=kribensis&lo2pace=...`): follows the fastest PLATY (ids 1-6) and the fastest ANGELFISH (ids 7-9) of the window, off vs on.
// node scripts/lo2-clip.mjs <base> <flagQuery e.g. beatpolicy&beatb=1&beatamp=0.2> <outDir> [warmS=20] [spanS=4] [fps=12.5] [paceQuery=platy:2.2,angel:4.5]. Writes off-/on- platy|angel -NNN.jpg, picks.json (with mean speeds, BL/s). Needs the dev server.
// (was) LO1 (R327): matched off/on MOTION frame sequences (same tank, same seed, hand-stepped sim, the viewer's animation clock driven by hand so the tail beat and the glide are real motion between frames).
// node scripts/lo1-clip.mjs <base e.g. http://localhost:5199/> <flagQuery glide|beatspeed> <outDir> <mode tank|follow> [warmS=20] [spanS=4] [fps=12.5] [danios=10]
//   tank   : the whole tank canvas, off-<n>.jpg / on-<n>.jpg
//   follow : crop around the FASTEST and the SLOWEST swimmer of the window (picked by a scan pass on the off run), off-fast-<n>.jpg, on-slow-<n>.jpg ...
// Montage / animated GIF: python scripts/lo1-gif.py <outDir>. Headless software GL: slow (about 1 s a frame). Needs the dev server running.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const [BASE, FLAG, OUT, WARM = '20', SPAN = '4', FPS = '12.5', PACE = 'platy:2.2,angel:4.5'] = process.argv.slice(2), MODE = 'follow', sleep = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
let ids = null;
async function run(on, scan) {
  const PORT = 9300 + Math.floor(Math.random() * 500);
  const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1600,1000', '--user-data-dir=' + (tempProfile('lo1c-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: MODE === 'follow' ? 2 : 1, mobile: false });
  await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: 'let a=123456789;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}; let _s; Object.defineProperty(window,"__bhSim",{configurable:true,get(){return _s},set(v){ if(v&&!window.__rawStep){ if(v.step) window.__rawStep=v.step.bind(v); Object.defineProperty(v,"step",{configurable:true,get(){return ()=>{}},set(f){ window.__rawStep=f.bind(v); }}); } _s=v; }});' });
  await send('Page.navigate', { url: `${BASE}?scene=lo2&bhsp=kribensis&lo2pace=${PACE}` + (on ? '&' + FLAG : '') });
  for (let i = 0; i < 240; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]').catch(() => false)) break; await sleep(1000); }
  await sleep(4000); console.log('dbg', await ev('typeof window.__rawStep + " " + typeof window.__bhSim + " " + (window.__bhSim ? JSON.stringify(Object.getOwnPropertyDescriptor(window.__bhSim, "step"), (k,v)=>typeof v=="function"?"fn":v) : "")'));
  await ev(`(() => { const cv = window.__gb.viewer.renderer.domElement, keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e); document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !cv.contains(e) && !e.contains(cv)) e.style.visibility = 'hidden'; }); window.__gb.store.cam(c => { c.el = 10; c.az = 0; c.zoom = ${Number(process.env.LO2_ZOOM ?? 2.6)}; }); return true; })()`);
  await sleep(1500);
  // freeze the app's own sim stepping and its real-time animation clock; both are driven by hand from here on
  await ev(`(() => { const S = window.__bhSim, v = window.__gb.viewer; if (S.reset) S.reset(); let T = v.swayT; window.__T = () => T; window.__adv = ms => { T += ms; v.dirty = true; }; Object.defineProperty(v, 'swayT', { get: () => T, set: () => {}, configurable: true }); return true; })()`);
  const FM = 1 / Number(FPS), steps = Math.round(FM / 0.01);
  const adv = s => ev(`(() => { for (let k = 0; k < ${Math.round(s / 0.01)}; k++) window.__rawStep(0.01); return true; })()`);
  await adv(Number(WARM));
  if (scan) {   // mean speed per fish over the span, no drawing; the sim is the same seed in the capture runs so the picks carry over
    const r = await ev(`(() => { const S = window.__bhSim, ks = [...window.__gb.viewer.vps[0].meshById.keys()].filter(i => S.pose(i)), dist = {}, last = {}; for (const i of ks) { const p = S.pose(i); last[i] = [p.x, p.y, p.z]; dist[i] = 0; } for (let k = 0; k < ${Math.round(Number(SPAN) / 0.01)}; k++) { window.__rawStep(0.01); for (const i of ks) { const p = S.pose(i); dist[i] += Math.hypot(p.x - last[i][0], p.y - last[i][1], p.z - last[i][2]); last[i] = [p.x, p.y, p.z]; } } return JSON.stringify(dist); })()`);
    const d = Object.entries(JSON.parse(r)).map(([i, v]) => [v, Number(i)]), best = (lo, hi) => d.filter(([, i]) => i >= lo && i <= hi).sort((a, b) => b[0] - a[0])[0][1], LEN = { platy: 50, angel: 70 }, sp = Number(SPAN);
    ids = { platy: best(1, 6), angel: best(7, 9), meanBLps: Object.fromEntries(d.map(([v, i]) => [i, +(v / sp / (i <= 6 ? LEN.platy : i <= 9 ? LEN.angel : 1)).toFixed(2)])) }; if (!d.length) throw new Error('no posed fish found'); console.log('scan', JSON.stringify(ids)); writeFileSync(`${OUT}/picks.json`, JSON.stringify(ids)); ch.kill(); ws.close(); return;
  }
  console.log(on ? 'on' : 'off', 'sig', await ev(`JSON.stringify([${ids?.platy ?? 0}, ${ids?.angel ?? 0}].map(i => { const p = window.__bhSim.pose(i); return p && [Math.round(p.x), Math.round(p.z)]; }))`));
  const CL = await ev(`(() => { const b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; })()`);
  const n = Math.round(Number(SPAN) / FM), tag = on ? 'on' : 'off', targets = MODE === 'follow' ? Object.entries({ platy: ids.platy, angel: ids.angel }) : [['all', 0]];
  // follow mode captures the two picked fish in the SAME frames (one page): per frame, one shot per target
  for (let f = 0; f < n; f++) {
    await ev(`(() => { for (let k = 0; k < ${steps}; k++) window.__rawStep(0.01); window.__adv(${FM * 1000}); return true; })()`);
    await ev(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))`);
    for (const [name, fid] of targets) {
      let clip = { ...CL, scale: 1 };
      if (fid) {
        const c = await ev(`(() => { const vp = window.__gb.viewer.vps[0], m = vp.meshById.get(${fid}), q = m.getWorldPosition(vp.cam.position.clone()).project(vp.cam), b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return [b.left + (q.x + 1) / 2 * b.width, b.top + (1 - q.y) / 2 * b.height]; })()`);
        const w = Number(process.env.LO2_W ?? 440), h = Number(process.env.LO2_H ?? 280); clip = { x: Math.max(CL.x, Math.min(CL.x + CL.width - w, c[0] - w / 2)), y: Math.max(CL.y, Math.min(CL.y + CL.height - h, c[1] - h / 2)), width: w, height: h, scale: 1 };
      }
      const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip });
      writeFileSync(`${OUT}/${tag}${MODE === 'follow' ? '-' + name : ''}-${String(f).padStart(3, '0')}.jpg`, Buffer.from(q.result.data, 'base64'));
    }
  }
  ch.kill(); ws.close();
}
if (MODE === 'follow') await run(false, true);
await run(false, false); await run(true, false); console.log('done', OUT); process.exit(0);
