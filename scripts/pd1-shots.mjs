// Lane PD1 (R235): fixed-scene before/after stills of two low-density patches (vallisneria, hairgrass) at growth 0 / 0.5 / 1.
//   npx vite --port 6411 --strictPort   (this build)   and   npx vite --port 6412 --strictPort   (the base commit, in another worktree)
//   node scripts/pd1-shots.mjs  -> research/screens/PD1/{before,after}-g{0,50,100}.jpg
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9547, sleep = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1280,800', '--user-data-dir=' + (tempProfile('pd1-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80)); return r.result.result.value; };
const waitFor = async (expr, ms = 120000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(700); } return false; };
const base = JSON.parse(readFileSync('research/visual/vf0/scenes/nathan-20g-long-2026-11-13.json', 'utf8'));
const scene = g => { const j = JSON.parse(JSON.stringify(base)), t = j.tanks[0]; t.fish = []; t.camera = { dist: 3000, az: 9, el: 21, zoom: 1.91 };
  const mk = (n, variant, x, size, spread, stems, seed) => ({ id: n, uid: 'i' + n, kind: 'plant', variant, seed, x, depth: t.tank.D * 0.5, lift: 0, yaw: 0, pitch: 0, tilt: 0, size, spread, stems, growth: g });
  t.items = process.env.SCENE === 'C' ? [mk(1, 'crypt', t.tank.L * 0.3, 150, 150, 2, 5), mk(2, 'balansae', t.tank.L * 0.7, 250, 150, 2, 8)] : process.env.SCENE === 'B' ? [mk(1, 'crypt', t.tank.L * 0.15, 150, 70, 2, 5), mk(2, 'sagittaria', t.tank.L * 0.38, 80, 70, 3, 9), mk(3, 'stem', t.tank.L * 0.62, 250, 50, 3, 14), mk(4, 'salvinia', t.tank.L * 0.85, 100, 80, undefined, 3)] : [mk(1, 'grass', t.tank.L * 0.3, 250, 100, 3, 11), mk(2, 'hairgrass', t.tank.L * 0.7, 60, 60, 3, 23)]; t.grow = { feed: 'low', time: 0, mode: 'rel' };
  return JSON.stringify(j); };
mkdirSync('research/screens/PD1', { recursive: true });
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
for (const [phase, port] of [['before', 6412], ['after', 6411]].filter(([p]) => !process.env.PHASES || process.env.PHASES.split(',').includes(p))) for (const g of [0, 0.25, 0.5, 0.75, 1]) {
  if (process.env.ONLY && process.env.ONLY !== phase + '-' + g) continue;
  const base = `http://localhost:${port}/`;
  await send('Page.navigate', { url: base }); await sleep(2500);
  await ev(`localStorage.clear(); localStorage.setItem('tanklook.scene', ${JSON.stringify(scene(g))}); true`);
  await send('Page.navigate', { url: base + '?ui=2' });
  await waitFor(`document.body.dataset.ui2 === 'ready' && !!window.__gb`); await sleep(9000);
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85, clip: { x: 64, y: 102, width: 512, height: 416, scale: 2 } });
  writeFileSync(`research/screens/PD1/${process.env.SCENE ? process.env.SCENE + '-' : ''}${phase}-g${Math.round(g * 100)}.jpg`, Buffer.from(r.result.data, 'base64')); console.log(phase, g);
}
ws.close(); ch.kill(); process.exit(0);
