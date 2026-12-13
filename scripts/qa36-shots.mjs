// Lane QA36 (R365): the test dish's blend sliders and typed percents. System Edge (headless) over CDP, node built-ins only. A `vite preview` of dist must be running.
//   URL=http://localhost:5461/ TAG=after node scripts/qa36-shots.mjs   -> research/screens/QA36/{after,editing,committed}-{desktop,412}.png (TAG=before: only before-*, run on the old build); PROBE=1 lists the buttons.
// Takes %TEMP%/gb-browser-c38.lock (waits while another lane holds it), removes it in finally.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_ = process.env.URL ?? 'http://localhost:5441/', MODE = process.env.MODE ?? 'shots';
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SHOTS = 'research/screens/QA36'; mkdirSync(SHOTS, { recursive: true });
const LOCK = join(process.env.TEMP ?? tmpdir(), 'gb-browser-c38.lock');
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; existsSync(LOCK); i++) { if (i > 300) throw new Error('browser lock still held after 150 min'); await sleep(30000); }
writeFileSync(LOCK, 'QA36');
let proc;
try {
  const profile = tempProfile('qa36-');
  proc = spawn(EXE, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  const [port] = readFileSync(portFile, 'utf8').trim().split('\n');
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch { /* retry */ } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };

  await send('Page.enable');
  const TAG = process.env.TAG ?? 'after';
  const shotOf = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')); };
  const click = txt => ev(`(() => { const b = [...document.querySelectorAll('button,summary,[role=tab]')].find(e => e.textContent.trim().toLowerCase().includes(${JSON.stringify(txt.toLowerCase())}) && e.offsetParent); if (b) b.click(); return !!b; })()`);
  for (const [w, h, name] of [[1400, 900, 'desktop'], [412, 860, '412']]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
    await send('Page.navigate', { url: 'about:blank' }); await sleep(300);
    await send('Page.navigate', { url: URL_ });
    for (let i = 0; i < 150; i++) { if (await ev('!!(window.__gb && __gb.viewer && __gb.viewer.active.length)').catch(() => false)) break; await sleep(500); }
    await sleep(2000);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Just look around')?.click(); 1`);
    await sleep(1500);
    await ev(`__gb.store.edit(t => { t.substrate = { ...t.substrate, show: true, type: 'custom', custom: { ...t.substrate.custom, mix: 0.5, grains: [{ grain: 'sand', color: '#d9c9a0', share: 50 }, { grain: 'gravel', color: '#9a9a96', share: 50 }] } }; }); 1`);
    await sleep(2500);
    if (process.env.PROBE) console.log(await ev(`[...document.querySelectorAll('button,summary')].filter(e => e.offsetParent).map(e => e.textContent.trim().slice(0, 24)).join(' | ')`));
    for (const t of (process.env.PATH_ ?? 'Hardscape,Ground').split(',')) { console.log('click', t, await click(t)); await sleep(800); }
    console.log('dish btn', await ev(`(() => { const b = document.querySelector('[data-testdish]'); if (b) { b.scrollIntoView(); b.click(); } return !!b; })()`));
    for (let i = 0; i < 40 && !(await ev(`!!document.querySelector('.blend2 .bgrain .slider')`)); i++) await sleep(500);
    await sleep(2500);
    await shotOf(`${TAG}-${name}`);
    console.log(name, await ev(`[...document.querySelectorAll('.dishside .bgrain .slider')].map(e => Math.round(e.getBoundingClientRect().width)).join(',')`));
    if (TAG === 'after') {
      // edit a percent: click the Sand percent, type 70, then show the box mid-edit; Enter, then show the others renormalized
      await ev(`document.querySelector('.dishside .bgrain button.pctedit').click(); 1`); await sleep(300);
      await ev(`(() => { const i = document.querySelector('.dishside .pctedit input'); i.value = '70'; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`); await sleep(300);
      await shotOf(`editing-${name}`);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await sleep(600);
      console.log(name, 'after Enter', await ev(`[...document.querySelectorAll('.dishside .bgrain .bpct')].map(e => e.textContent).join(',') + ' | sliders ' + [...document.querySelectorAll('.dishside .bgrain .slider')].map(e => e.value).join(',')`));
      await shotOf(`committed-${name}`);
      // Escape cancels and does not close the dish
      await ev(`document.querySelector('.dishside .bgrain button.pctedit').click(); 1`); await sleep(200);
      await ev(`(() => { const i = document.querySelector('.dishside .pctedit input'); i.value = '10'; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(400);
      console.log(name, 'after Escape', await ev(`[...document.querySelectorAll('.dishside .bgrain .bpct')].map(e => e.textContent).join(',') + ' dish open: ' + !!document.querySelector('.dishside')`));
    }
  }
  ws.close();
} finally { try { proc?.kill(); } catch { /* gone */ } try { (await import('node:fs')).rmSync(LOCK, { force: true }); } catch { /* gone */ } }
