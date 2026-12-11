// LO1 (R327) CHAIN variant: finds the longest same-direction heading chain of a danio school WITH ?pulse (scan pass), then captures close-ups of that fish over the chain for ?pulse off and on (same seed and start; the off run diverges once pulses differ).
// node scripts/lo1-chain.mjs <base> <outDir> [warmS=10] [scanS=60] [fps=12.5] [danios=10]
// (derived from lo1-clip.mjs, see its header)
// LO1 (R327): matched off/on MOTION frame sequences (same tank, same seed, hand-stepped sim, the viewer's animation clock driven by hand so the tail beat and the glide are real motion between frames).
// node scripts/lo1-clip.mjs <base e.g. http://localhost:5199/> <flagQuery glide|beatspeed> <outDir> <mode tank|follow> [warmS=20] [spanS=4] [fps=12.5] [danios=10]
//   tank   : the whole tank canvas, off-<n>.jpg / on-<n>.jpg
//   follow : crop around the FASTEST and the SLOWEST swimmer of the window (picked by a scan pass on the off run), off-fast-<n>.jpg, on-slow-<n>.jpg ...
// Montage / animated GIF: python scripts/lo1-gif.py <outDir>. Headless software GL: slow (about 1 s a frame). Needs the dev server running.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const [BASE, OUT, WARM = '10', SCAN = '60', FPS = '12.5', N = '10'] = process.argv.slice(2), FLAG = 'pulse', MODE = 'follow', SPAN = '4', sleep = ms => new Promise(r => setTimeout(r, ms));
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
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 3, mobile: false });
  await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: 'let a=123456789;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}; let _s; Object.defineProperty(window,"__bhSim",{configurable:true,get(){return _s},set(v){ if(v&&!window.__rawStep){ if(v.step) window.__rawStep=v.step.bind(v); Object.defineProperty(v,"step",{configurable:true,get(){return ()=>{}},set(f){ window.__rawStep=f.bind(v); }}); } _s=v; }});' });
  await send('Page.navigate', { url: `${BASE}?scene=bh1&bh&danio=${N}` + (on ? '&' + FLAG : '') });
  for (let i = 0; i < 240; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]').catch(() => false)) break; await sleep(1000); }
  await sleep(4000); console.log('dbg', await ev('typeof window.__rawStep + " " + typeof window.__bhSim + " " + (window.__bhSim ? JSON.stringify(Object.getOwnPropertyDescriptor(window.__bhSim, "step"), (k,v)=>typeof v=="function"?"fn":v) : "")'));
  await ev(`(() => { const cv = window.__gb.viewer.renderer.domElement, keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e); document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !cv.contains(e) && !e.contains(cv)) e.style.visibility = 'hidden'; }); window.__gb.store.cam(c => { c.el = 10; c.az = 0; ${MODE === 'follow' ? 'c.zoom = 4.5;' : ''} }); return true; })()`);
  await sleep(1500);
  // freeze the app's own sim stepping and its real-time animation clock; both are driven by hand from here on
  await ev(`(() => { const S = window.__bhSim, v = window.__gb.viewer; if (S.reset) S.reset(); let T = v.swayT; window.__T = () => T; window.__adv = ms => { T += ms; v.dirty = true; }; Object.defineProperty(v, 'swayT', { get: () => T, set: () => {}, configurable: true }); return true; })()`);
  const FM = 1 / Number(FPS), steps = Math.round(FM / 0.01);
  const adv = s => ev(`(() => { for (let k = 0; k < ${Math.round(s / 0.01)}; k++) window.__rawStep(0.01); return true; })()`);
  await adv(Number(WARM) + (ids ? Math.max(0, ids.t0 - 0.8) : 0));
  if (scan) {   // longest same-direction heading chain of any fish over SCAN seconds (episodes over 60 deg/s, gaps under 0.5 s), WITH the flag on
    const r = await ev(`(() => { const S = window.__bhSim, ks = [...window.__gb.viewer.vps[0].meshById.keys()].filter(i => S.pose(i)), st = {}, best = { n: 0 }; const dt = 0.04; for (const i of ks) st[i] = { y: S.pose(i).yaw, sg: 0, ep: false, t0: 0, gapT: 9, ch: null };
      for (let k = 0; k < ${Math.round(Number(SCAN) / 0.04)}; k++) { for (let q = 0; q < 4; q++) window.__rawStep(0.01); const t = (k + 1) * dt;
        for (const i of ks) { const a = st[i], y = S.pose(i).yaw, d = ((y - a.y + 540) % 360) - 180, rate = d / dt; a.y = y; const sg = Math.abs(rate) > 60 ? Math.sign(rate) : 0;
          if (sg !== 0) { if (!a.ep) { a.ep = true; if (a.ch && a.ch.sg === sg && t - a.ch.last < 0.5) { a.ch.n++; } else a.ch = { sg, n: 1, t0: t, last: t, deg: 0 }; } a.ch.last = t; a.ch.deg += Math.abs(d); if (a.ch.n > best.n) { best.n = a.ch.n; best.id = i; best.t0 = a.ch.t0; best.t1 = t; best.deg = a.ch.deg; } } else a.ep = false; } }
      return JSON.stringify(best); })()`);
    ids = JSON.parse(r); if (!ids.n) throw new Error('no chain'); console.log('chain', JSON.stringify(ids)); writeFileSync(`${OUT}/picks.json`, JSON.stringify(ids)); ch.kill(); ws.close(); return;
  }
  console.log(on ? 'on' : 'off', 'sig', await ev(`JSON.stringify([${ids?.id ?? 0}].map(i => { const p = window.__bhSim.pose(i); return p && [Math.round(p.x), Math.round(p.z)]; }))`));
  const CL = await ev(`(() => { const b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; })()`);
  const n = Math.round(((ids ? ids.t1 - ids.t0 : 0) + 1.6) / FM), tag = on ? 'on' : 'off', targets = [['fish', ids.id]];
  // follow mode captures the two picked fish in the SAME frames (one page): per frame, one shot per target
  for (let f = 0; f < n; f++) {
    await ev(`(() => { for (let k = 0; k < ${steps}; k++) window.__rawStep(0.01); window.__adv(${FM * 1000}); return true; })()`);
    await ev(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))`);
    for (const [name, fid] of targets) {
      let clip = { ...CL, scale: 1 };
      if (fid) {
        const c = await ev(`(() => { const vp = window.__gb.viewer.vps[0], m = vp.meshById.get(${fid}), q = m.getWorldPosition(vp.cam.position.clone()).project(vp.cam), b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return [b.left + (q.x + 1) / 2 * b.width, b.top + (1 - q.y) / 2 * b.height]; })()`);
        const w = 260, h = 170; clip = { x: Math.max(CL.x, Math.min(CL.x + CL.width - w, c[0] - w / 2)), y: Math.max(CL.y, Math.min(CL.y + CL.height - h, c[1] - h / 2)), width: w, height: h, scale: 1 };
      }
      const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip });
      writeFileSync(`${OUT}/${tag}${MODE === 'follow' ? '-' + name : ''}-${String(f).padStart(3, '0')}.jpg`, Buffer.from(q.result.data, 'base64'));
    }
  }
  ch.kill(); ws.close();
}
await run(true, true);
await run(false, false); await run(true, false); console.log('done', OUT); process.exit(0);
