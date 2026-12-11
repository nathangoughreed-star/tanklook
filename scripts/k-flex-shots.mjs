// R256: side-on close-ups of each pilot species at three gait states (glide 0.4 BL/s, cruise 2 BL/s, burst / dart 4.5 BL/s), before and after the flex change.
//   node scripts/k-flex-shots.mjs <baseUrl> [species,...]     e.g. http://localhost:5243/
// Headless Chrome over CDP (software WebGL). The fish is frozen in place, upright and broadside to the camera; the pose inputs the sim would give it at that speed (old and new
// mapping, mirrored from tailSim.ts / undSim.ts) are fed to the renderer, and the beat clock is set so the tail is at its peak. Writes research/behavior/s2/k-flex-raw-*.jpg.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] ?? 'http://localhost:5243/', PORT = 9400 + (process.pid % 500), OUT = 'research/behavior/s2', ONLY = (process.argv[3] ?? 'angel,kribensis,peacockgudgeon,pandacory,betta,kuhli').split(',');
mkdirSync(OUT, { recursive: true });
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,800', '--user-data-dir=' + (tempProfile('kf-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 800, deviceScaleFactor: 3, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=bh1&bh' });
for (let i = 0; i < 180; i++) { if (await ev('!!window.__bhSim && !!window.__gb?.viewer?.vps?.[0]?.meshById?.size').catch(() => false)) break; await sleep(1000); }
await sleep(5000);
// in page: the fish of each species, the pose override, the framing
await ev(`(() => { const vp = window.__gb.viewer.vps[0], S = window.__bhSim, orig = S.pose.bind(S); window.__ov = null; window.__ids = {};
  for (const [fid, m] of vp.meshById) { const r = m.userData.roam; if (r) (window.__ids[r.spec.kind] ??= []).push(fid); }
  S.pose = i => { const p = orig(i); if (!window.__ov || i !== window.__ov.id) return p; const o = window.__ov; return { ...p, x: o.x, y: o.y, z: o.z, yaw: o.yaw, pitch: 0, roll: 90, ...o.in }; };
  window.__go = (fid, inp) => { const m = vp.meshById.get(fid), p = orig(fid), len = m.userData.roam.spec.len, cam = vp.cam.position;
    const dx = p.x - cam.x, dz = p.z - cam.z; // forward (cos yaw, -sin yaw) perpendicular to the view direction
    const fx = -dz, fz = dx, yaw = Math.atan2(-fz, fx) * 180 / Math.PI;
    window.__ov = { id: fid, x: p.x, y: p.y, z: p.z, yaw, in: inp }; return { len, yaw }; };
  window.__phase = (fid, kuhli) => { const m = vp.meshById.get(fid), len = m.userData.roam.spec.len, hz = Math.min(3.4, Math.max(1.1, 2.6 * Math.pow(60 / len, 0.35))), ph = (m.position.x + fid * 137.3) * 0.0173 + (m.position.z + fid * 71.1) * 0.0291;
    return (Math.PI / 2 + (kuhli ? 7.5 : 5) - ph) / (2 * Math.PI * hz); };
  window.__cam = fid => { const m = vp.meshById.get(fid), v0 = window.__gb.viewer, q = m.getWorldPosition(vp.cam.position.clone()).project(vp.cam), b = v0.renderer.domElement.getBoundingClientRect(); return { rect: [b.left + (q.x + 1) / 2 * b.width, b.top + (1 - q.y) / 2 * b.height], dist: m.getWorldPosition(vp.cam.position.clone()).distanceTo(vp.cam.position), fov: vp.cam.fov, h: b.height }; };
  return true; })()`);
const LENS = JSON.parse(await ev('JSON.stringify(Object.fromEntries(Object.entries(window.__ids).map(([k, v]) => [k, v])))'));
// the pose inputs at a given speed (body lengths / s): old = the R254 mapping, new = R256 (tailSim.ts, undSim.ts)
const inputs = (kind, ver, state, len) => {
  const sp = { glide: 0.4, cruise: 2, burst: 4.5 }[state], dart = state === 'burst', big = Math.min(1.6, Math.max(0.5, len / 80));
  if (kind === 'kuhli') { const v = { glide: 0.3, cruise: 0.8, burst: 1 }[state], und = Math.min(1, 0.45 + 0.55 * v); return ver === 'old' ? { und, thrust: und, calm: 0, beat: dart ? 1.8 : 1, headWhip: 0 } : { und: und * 1.45, thrust: und, calm: 0, beat: dart ? 1.8 : 1, headWhip: 0 }; }
  if (ver === 'old') { const strong = dart ? 1 : Math.max(0, Math.min(1, (sp - 1.2) / 3.5)), kick = dart ? 1 : 0, glidePh = state === 'glide';
    return { und: (dart ? 1 : strong * strong) * 0.95, thrust: dart ? 1 : 0.7 * strong, beat: 1, calm: (glidePh ? 0.06 : 1) * (0.3 + 0.7 * Math.min(1, sp / 3)) * (dart ? 1 + 0.9 * big * (0.4 + 0.6 * kick) * strong : 1) }; }
  const x = Math.min(1, sp / 3.5), sm = Math.min(1, Math.max(0, (sp - 0.05) / 0.25)), kick = dart ? 1 : 0, strong = dart ? 1 : Math.max(0, Math.min(1, (sp - 1.2) / 3.5));
  return { und: sm * (0.25 + 0.55 * x + (dart ? 0.2 * (0.5 + 0.5 * kick) : 0.2 * kick)), thrust: dart ? 1 : Math.max(0.15 * sm + 0.85 * x * x, 0.9 * kick), beat: 0.7 + 0.8 * x, calm: sm * (1.6 + 0.9 * x + 0.6 * x * x * x + 0.4 * big * kick * strong) * (state === 'glide' ? 0.8 : 1) };
};
for (const kind of ONLY) {
  const fid = LENS[kind]?.[Number(process.env.FIDX ?? 0)]; if (fid == null) { console.log('no fish', kind); continue; }
  for (const ver of ['old', 'new']) for (const state of ['glide', 'cruise', 'burst']) {
    const len = await ev(`window.__go(${fid}, {}).len`), inp = inputs(kind, ver, state, len);
    await ev(`window.__go(${fid}, ${JSON.stringify({ ...inp, beat: 0 })}); true`);
    for (let k = 0; k < 3; k++) { const T = await ev(`window.__phase(${fid}, ${kind === 'kuhli'})`); await ev(`vp0 = window.__gb.viewer.vps[0]; vp0.meshById.get(${fid}).userData.beatT = ${T}; true`).catch(() => {}); await ev('window.__gb.viewer.setSwim(true); true'); await sleep(900); }
    const c = await ev(`window.__cam(${fid})`), pxPerMm = c.h / (2 * Math.tan(c.fov * Math.PI / 360) * c.dist), W = Math.max(60, len * pxPerMm * 1.7), H = W * 0.62;
    const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: Math.max(0, c.rect[0] - W / 2), y: Math.max(0, c.rect[1] - H / 2), width: W, height: H, scale: 1 } });
    (await import('node:fs')).writeFileSync(`${OUT}/k-flex-raw-${kind}-${ver}-${state}.jpg`, Buffer.from(q.result.data, 'base64')); console.log(kind, ver, state, Math.round(W), 'px');
  }
}
ch.kill(); ws.close(); process.exit(0);
