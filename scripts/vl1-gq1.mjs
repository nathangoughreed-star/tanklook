// GQ1 (R338): screenshots of the graphics-lowered notice on a local production build (npm run build; vite preview on :4173).
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/gq1-shots.mjs   Shots: research/screens/VL1/
// Real triggers: orbit the camera on a heavy scene (?bench=stress) in software GL so the motion-time governor steps down. SYNTH=1 dispatches the events by hand instead.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const HEAVY = JSON.stringify(readFileSync('src/examples/bench-stress.json', 'utf8'));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', BASE = process.env.BASE ?? 'http://127.0.0.1:4173/', PORT = 9394;
mkdirSync('research/screens/VL1', { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,1000', '--user-data-dir=' + (tempProfile('vl1g-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 120) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); writeFileSync(`research/screens/VL1/${name}.jpg`, Buffer.from(r.result.data, 'base64')); console.log('shot', name); };
const mouse = (type, x, y, buttons = 1) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : buttons, clickCount: 1 });
const orbit = async (cx, cy, secs) => { await mouse('mousePressed', cx, cy); const t0 = Date.now(); let k = 0; while (Date.now() - t0 < secs * 1000) { k++; await mouse('mouseMoved', cx + 180 * Math.sin(k / 15), cy + 40 * Math.sin(k / 23)); await sleep(16); } await mouse('mouseReleased', cx, cy); };
let inj = null;
const load = async (url, w, h, mobile, heavy = false) => {
  if (inj) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: inj }); inj = null;
  if (heavy) inj = (await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (!sessionStorage.__seeded) { localStorage.setItem('tanklook.scene', ${HEAVY}); sessionStorage.__seeded = 1; } } catch {}` })).result.identifier;
  else { await send('Page.navigate', { url: 'about:blank' }); await send('Network.enable'); await ev(`0`); }
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url });
  for (let i = 0; i < 120; i++) { if (await ev(`document.querySelectorAll('button').length > 5`).catch(() => false)) break; await sleep(1000); }
  await ev(`window.__q = []; addEventListener('tank:quality', e => window.__q.push(e.detail))`);
  await sleep(3000); await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`);
  await ev(`[...document.querySelectorAll('button,a')].find(b => /just look around/i.test(b.innerText))?.click()`); await sleep(1500);
};
const note = () => ev(`document.querySelector('.qualnote')?.innerText ?? ''`);
const log = (n, v) => console.log(n, '::', typeof v === 'string' ? v.replace(/\n/g, ' | ') : JSON.stringify(v));
const synth = !!process.env.SYNTH;
try { await send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU ?? 1) });
  for (const [tag, w, h, mobile] of [['desktop', 1400, 1000, false], ['phone', 390, 844, true]]) {
    await load(BASE, w, h, mobile, true);
    await shot(`${tag}-0-before-orbit`);
    if (synth) await ev(`dispatchEvent(new CustomEvent('tank:quality', { detail: { kind: 'motion', on: true, scale: 0.64 } }))`);
    else for (let r = 0; r < 4 && !(await note()); r++) await orbit(w / 2, h / 2, 6);
    if (!(await note())) { console.log(tag, 'governor did not step in 24 s of orbiting; event dispatched by hand (SYNTHETIC)'); await ev(`dispatchEvent(new CustomEvent('tank:quality', { detail: { kind: 'motion', on: true, scale: 0.64 } }))`); await sleep(300); }
    log(tag + ' events', await ev(`window.__q`)); log(tag + ' notice', await note());
    await shot(`${tag}-1-notice`);
  }
  // no-notice case: a light scene (empty default tank), orbit the same way
  await send('Network.enable'); await send('Storage.clearDataForOrigin', { origin: new URL(BASE).origin, storageTypes: 'all' }); await load(BASE, 1400, 1000, false); await orbit(700, 500, 4); await sleep(500);
  log('light events', await ev(`window.__q`)); log('light notice', await note()); await shot('desktop-2-light-no-notice');
} finally { ch.kill(); }
process.exit(0);
