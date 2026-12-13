// QA41 / R374: a tank whose light came with a bundle (kit lock on the light); drag Room light to Dark. Before the fix a "Unlock this locked item" dialog opened; after, the room darkens and the light stays locked.
// Run: URL=http://localhost:5241/ MODE=before|after node scripts/qa41-shots.mjs   Shots: research/screens/QA41/. Holds the browser lock %TEMP%\gb-browser-c38.lock while it runs (waits, never breaks it).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', URL = process.env.URL ?? 'http://localhost:5241/', MODE = process.env.MODE ?? 'after', PORT = 9441;
const LOCK = tmpdir() + '/gb-browser-c38.lock', sleep = ms => new Promise(r => setTimeout(r, ms));
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'QA41');
// MODE=before: show the old behaviour by laying the pre-fix src/scene/locks.ts (git HEAD) over the fix for the run, then put the fix back
const FIXED = MODE === 'before' ? readFileSync('src/scene/locks.ts', 'utf8') : null;
if (FIXED) { writeFileSync('src/scene/locks.ts', execSync('git show HEAD:src/scene/locks.ts', { encoding: 'utf8', maxBuffer: 1e7 })); await sleep(4000); }
mkdirSync('research/screens/QA41', { recursive: true });
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,900', '--user-data-dir=' + tempProfile('qa41-chrome-'), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'], { stdio: 'ignore' });
let code = 0;
try {
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 100) + ' => ' + (r.result.exceptionDetails.exception?.description ?? '')); return r.result.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); writeFileSync(`research/screens/QA41/${MODE}-${name}.jpg`, Buffer.from(r.result.data, 'base64')); };
  const askOpen = () => ev(`/Unlock this locked item/.test(document.body.innerText)`);
  const roomWord = () => ev(`(()=>{const s=document.querySelector('input[aria-label="Room light"]'); return s ? s.parentElement.querySelector('.val').textContent : null})()`);
  for (const [tag, w, h, mob] of [['desktop', 1400, 900, false], ['phone412', 412, 860, true]]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: mob });
    await send('Page.navigate', { url: URL });
    for (let i = 0; i < 120; i++) { if (await ev(`!!window.__gb`).catch(() => false)) break; await sleep(1000); }
    await sleep(4000);
    await ev(`(()=>{ const t = window.__gb.store.tank; t.locks ??= { objects: [], roster: [] }; t.locks.objects.push({ target: 'light', kit: true }); window.__gb.store.update(()=>{}, { kind: 'view' }); })()`);
    await ev(`[...document.querySelectorAll('button')].find(b => /Camera, what is shown/.test(b.title))?.click()`); await sleep(700);
    const pre = await askOpen(); if (pre) { await ev(`[...document.querySelectorAll('dialog[open] button, [role=dialog] button')].find(b => /^Cancel$/.test(b.textContent))?.click()`); await sleep(500); }
    await ev(`(()=>{ const s = window.__gb.store, g = s.kitGate; window.__gates = []; s.kitGate = (hit, go) => { window.__gates.push(hit.map(h => h.name).join('+') + ' @ ' + new Error().stack.split('\\n').slice(2, 6).join(' | ')); g(hit, go); }; })()`);
    const w0 = await roomWord(); await shot(`${tag}-1-panel`);
    await ev(`(()=>{ const s = document.querySelector('input[aria-label="Room light"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(s,'0'); s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true})); })()`);
    await sleep(1500);
    const asked = await askOpen(), w1 = await roomWord();
    const locked = await ev(`window.__gb.store.tank.locks.objects.some(o => o.target==='light' && o.kit)`), room = await ev(`window.__gb.store.tank.light.room`);
    await shot(`${tag}-2-after-drag`);
    console.log(`${MODE} ${tag}: dialog before drag ${pre}; gates ${JSON.stringify(await ev('window.__gates'))}; word ${w0} -> ${w1}; unlock dialog ${asked}; light still kit-locked ${locked}; stored room ${room}`);
    if (MODE === 'after' && (asked || !locked || room !== 0)) code = 1;
    if (MODE === 'before' && !asked) code = 1;
    await ev(`[...document.querySelectorAll('dialog[open] button, [role=dialog] button')].find(b => /^Cancel$/.test(b.textContent))?.click()`);
  }
} finally { if (FIXED) writeFileSync('src/scene/locks.ts', FIXED); ch.kill(); try { rmSync(LOCK); } catch {} }
process.exit(code);
