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
const clickText = re => ev(`(() => { const b = [...document.querySelectorAll('button,[role=tab],summary,a')].find(x => ${re}.test(((x.getAttribute('aria-label') || '') + ' ' + (x.innerText || '') + ' ' + (x.title || '')).trim())); if (!b) return false; b.click(); return true })()`);
try {
  for (const [tag, w, h, mobile] of [['desktop', 1400, 1000, false], ['phone', 375, 812, true]].slice(0, Number(process.env.N ?? 2))) {
    await load(BASE, w, h, mobile, false);
    if (mobile) { await clickText(/^more$/i); await sleep(600); }
    console.log('file menu', await clickText(/^file menu/i)); await sleep(600);
    console.log('items', await ev(`[...document.querySelectorAll('button')].map(b => b.innerText.trim().slice(0, 24)).filter(Boolean).slice(0, 60).join(' / ')`)); console.log('open', await clickText(/^open/i)); await sleep(2500);
    console.log('ex', await ev(`(() => { const b = document.querySelector('.libcard button, [data-ex]'); if (!b) return false; b.click(); return true })()`)); await sleep(6000);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`);
    await send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.FCPU ?? 8) }); await sleep(25000);
    log(tag + ' events after throttle', await ev(`window.__q`)); log(tag + ' notice', await note()); await shot(`${tag}-2-fish-paused-attempt`);
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    console.log(tag, 'idle wait 70 s with no input');
    await sleep(70000); await ev(`window.__q.push(document.querySelectorAll('canvas').length)`);
    log(tag + ' events', await ev(`window.__q`)); log(tag + ' notice', await note());
    await shot(`${tag}-3-idle-notice`);
    await ev(`document.querySelector('.qualnote button')?.click()`); await sleep(500);
    if (mobile) { await clickText(/^more$/i); await sleep(600); }
    console.log('settings', await clickText(/^settings/i)); await sleep(2500);
    console.log('perf', await clickText(/performance|graphics/i)); await sleep(800);
    console.log('notes btn', await ev(`[...document.querySelectorAll('button')].map(b=>b.innerText.trim()).filter(t=>/graphics notes/i.test(t)).join(',')`));
    await shot(`${tag}-4-settings-graphics-notes`);
    console.log('notes click', await clickText(/graphics notes/i)); await sleep(800); log(tag + ' notice after', await note());
    await shot(`${tag}-5-notes-reopened`);
  }
} finally { ch.kill(); }
process.exit(0);
