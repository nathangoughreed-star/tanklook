// Lane QA37 (R366): Fish stand out + Water level typed values. Headless Edge over CDP, node built-ins only.
//   URL=http://localhost:5472/ TAG=after node scripts/qa37-shots.mjs  -> research/screens/QA37/{TAG}-{fish,level}-{desktop,412}.png (after also editing-*). PROBE=1 lists buttons.
// Takes %TEMP%/gb-browser-c38.lock (waits while another lane holds it), removes it in finally.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_ = process.env.URL ?? 'http://localhost:5472/', TAG = process.env.TAG ?? 'after';
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SHOTS = 'research/screens/QA37'; mkdirSync(SHOTS, { recursive: true });
const LOCK = join(process.env.TEMP ?? tmpdir(), 'gb-browser-c38.lock');
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; existsSync(LOCK); i++) { if (i > 300) throw new Error('lock held'); await sleep(30000); }
writeFileSync(LOCK, 'QA37');
let proc;
try {
  const profile = tempProfile('qa37-');
  proc = spawn(EXE, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  const [port] = readFileSync(portFile, 'utf8').trim().split('\n');
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch { /* retry */ } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  await send('Page.enable');
  const shotOf = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')); };
  const click = txt => ev(`(() => { const x = ${JSON.stringify(txt.toLowerCase())}, b = [...document.querySelectorAll('button,summary,[role=tab]')].find(e => (x === 'tank' ? e.textContent.trim().toLowerCase() === x : e.textContent.trim().toLowerCase().startsWith(x)) && e.offsetParent); if (b) b.click(); return !!b; })()`);
  const key = async k => { const c = { Enter: 13, Escape: 27 }[k]; for (const t of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type: t, key: k, code: k, windowsVirtualKeyCode: c }); };
  const typeIn = v => ev(`(() => { const i = document.querySelector('.pctedit.on input'); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
  const rowShot = async (name, sel) => { // scroll the row into view and clip to its group
    await ev(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); 1`); await sleep(400); await shotOf(name); };
  for (const [w, h, name] of [[1400, 900, 'desktop'], [412, 860, '412']].filter(x => !process.env.ONLY || x[2] === process.env.ONLY)) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
    await send('Page.navigate', { url: 'about:blank' }); await sleep(300);
    await send('Page.navigate', { url: URL_ });
    for (let i = 0; i < 150; i++) { if (await ev('!!(window.__gb && __gb.viewer && __gb.viewer.active.length)').catch(() => false)) break; await sleep(500); }
    await sleep(2000);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Just look around')?.click(); 1`);
    await sleep(1500);
    if (process.env.PROBE) console.log(await ev(`[...document.querySelectorAll('button,summary,[role=tab]')].filter(e => e.offsetParent).map(e => e.textContent.trim().slice(0, 24)).join(' | ')`));
    const sections = { fish: (process.env.FISH_PATH ?? (w < 700 ? 'More,Settings,Graphics' : 'Settings,Graphics')).split(','), level: (process.env.LEVEL_PATH ?? 'Tank,Water').split(',') };
    for (const [which, path] of Object.entries(sections)) {
      const sel = which === 'fish' ? 'input[aria-label="Fish stand out"]' : 'input[aria-label="Water level"]';
      await ev(`document.querySelector('.sec-head [aria-label=Close]')?.click(); 1`); await sleep(800);
      const here = () => ev(`!!document.querySelector(${JSON.stringify(sel)})?.offsetParent`);
      for (const t of path) { if (await here()) break; console.log(name, which, 'click', t, await click(t)); await sleep(1200); }
      if (!(await here())) { console.log('retry', path.at(-1), await click(path.at(-1))); await sleep(1200); }
      console.log(name, which, 'slider found', await ev(`!!document.querySelector(${JSON.stringify(sel)})`));
      await rowShot(`${TAG}-${which}-${name}`, sel);
      console.log(name, which, 'row', await ev(`document.querySelector(${JSON.stringify(sel)})?.parentElement.textContent`));
      if (TAG === 'after') {
        await ev(`document.querySelector(${JSON.stringify(sel)}).parentElement.querySelector('button.pctedit').click(); 1`); await sleep(300);
        await typeIn(which === 'fish' ? '60' : '7.5'); await sleep(300); await shotOf(`editing-${which}-${name}`);
        await key('Enter'); await sleep(600);
        console.log(name, which, 'after Enter', await ev(`(r => r.textContent + ' | slider ' + r.querySelector('input.slider').value)(document.querySelector(${JSON.stringify(sel)}).parentElement)`));
        await shotOf(`committed-${which}-${name}`);
        await ev(`document.querySelector(${JSON.stringify(sel)}).parentElement.querySelector('button.pctedit').click(); 1`); await sleep(200);
        await typeIn('999'); await key('Enter'); await sleep(500);
        console.log(name, which, 'typed 999 ->', await ev(`(r => r.textContent + ' | slider ' + r.querySelector('input.slider').value)(document.querySelector(${JSON.stringify(sel)}).parentElement)`));
        await ev(`document.querySelector(${JSON.stringify(sel)}).parentElement.querySelector('button.pctedit').click(); 1`); await sleep(200);
        await typeIn('1'); await key('Escape'); await sleep(400);
        console.log(name, which, 'Esc ->', await ev(`document.querySelector(${JSON.stringify(sel)}).parentElement.textContent`));
      }
    }
  }
  ws.close();
} finally { try { proc?.kill(); } catch { /* gone */ } try { rmSync(LOCK, { force: true }); } catch { /* gone */ } }
