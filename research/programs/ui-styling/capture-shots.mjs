// UI-styling baseline captures of the LIVE site (our own UI only). Usage: node research/programs/ui-styling/capture-shots.mjs [baseUrl] [outDir]
// Headless Edge over CDP, fresh temp profile. Loads src/examples/planted.json into localStorage for the tank screens.
import { tempProfile } from '../../../scripts/lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const BASE = process.argv[2] ?? 'https://tanklook.com/', OUT = process.argv[3] ?? 'research/programs/ui-styling/shots'; mkdirSync(OUT, { recursive: true });
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const PLANTED = readFileSync('src/examples/planted.json', 'utf8'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const profile = tempProfile('ui1-');
const proc = spawn(EXE, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port] = readFileSync(portFile, 'utf8').trim().split('\n');
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch {} await sleep(300); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result.result?.value; };
// click the first visible button/link whose aria-label or text starts with / equals `t`
const click = t => ev(`(() => { const t = ${JSON.stringify(t)}.toLowerCase(); const els = [...document.querySelectorAll('button,a,[role=button]')].filter(e => e.offsetParent); const m = els.find(e => ((e.getAttribute('aria-label') || '') + '|' + (e.getAttribute('title') || '') + '|' + e.textContent.trim()).toLowerCase().split('|').some(s => s === t)) || els.find(e => (e.getAttribute('aria-label') || e.textContent).trim().toLowerCase().startsWith(t)); if (m) { m.click(); return true; } return false; })()`);
const log = []; const shot = async (name) => { await sleep(1200); const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, name + '.png'), Buffer.from(r.result.data, 'base64')); };
const step = async (label, name, stay) => { await click('Not now'); if (!stay) { await click('Back to the tank'); await sleep(600); await click('Done'); await sleep(600); } let ok = await click(label); if (!ok) { await click('More'); await sleep(700); ok = await click(label); } log.push(`${name}: click "${label}" ${ok}`); await shot(name); };
await send('Page.enable');
for (const [dev, w, h, dsf, mobile] of [['desktop', 1440, 900, 1, false], ['phone', 390, 844, 2, true]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dsf, mobile });
  await send('Page.navigate', { url: BASE }); await sleep(2500);
  await ev(`localStorage.clear(); 1`); await send('Page.navigate', { url: BASE }); await sleep(5000);
  await shot(`${dev}-01-start-sheet`);
  await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(PLANTED)}); 1`);
  await send('Page.navigate', { url: BASE });
  for (let i = 0; i < 60; i++) { if (await ev('!!(window.__gb && __gb.viewer)').catch(() => false)) break; await sleep(500); }
  await sleep(4000); if (await ev(`!!document.querySelector('.dlg, .start')`)) { log.push(dev + ': start sheet still open, trying Escape'); await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(800); }
  await click('Not now'); await click('Done'); await sleep(800);
  await shot(`${dev}-02-tank-view`);
  await step('Discover', `${dev}-03-discover`);
  await step('Animals', `${dev}-04-animals`);
  await step('Schooling fish', `${dev}-05-animals-schooling-list`, true); await ev(`(() => { const g = document.querySelector('[role=listbox], .tgrid, .tcards') || document.querySelector('.sec-body'); const h = [...document.querySelectorAll('.cap')].find(e => /schooling fish/i.test(e.textContent)); if (h) h.scrollIntoView({ block: 'start' }); return !!h; })()`); await shot(`${dev}-05b-animals-schooling-cards`);
  await step('Plants', `${dev}-06-plants`);
  await step('Equipment', `${dev}-07-equipment`);
  await step('Cost and time', `${dev}-08-cost-and-time`);
  // System Evaluation: the header button only exists when the scene has issues; not present in planted.json (see inventory)
  await step('Habitat check', `${dev}-10-habitat-check`);
  await step('Settings', `${dev}-11-settings`);
}
writeFileSync(join(OUT, 'capture-log.txt'), log.join('\n') + '\n'); console.log(log.join('\n'));
ws.close(); proc.kill();
process.exit(0);
