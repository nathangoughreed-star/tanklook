// BH5: sim-step CPU, one page per call: node scripts/bh5-cpu.mjs <base> <n fish> <old|pulseA|pulseD> [sim seconds]. Prints median and mean us per step (all fish) over 1-s chunks. Alternate labels from the shell (same seed, same machine state).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
const [BASE, N, LABEL, SEC = '60'] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), sleep = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=500,400', '--user-data-dir=' + (tempProfile('bh5c-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Page.navigate', { url: BASE + '?scene=loco1&bh&fish=danio&n=' + N + (LABEL.startsWith('pulse') ? '&pulse=' + (LABEL.slice(5) || 'A') : '') });
for (let i = 0; i < 180; i++) { if (await ev('!!window.__bhSim && !!window.__loco').catch(() => false)) break; await sleep(1000); }
await sleep(2000);
const R = await ev(`(() => { const S = window.__bhSim; window.__loco.release(); const T = []; for (let c = 0; c < ${SEC}; c++) { const t0 = performance.now(); for (let k = 0; k < 100; k++) S.step(0.01); T.push((performance.now() - t0) / 100 * 1000); } T.sort((a, b) => a - b); return { med: T[T.length >> 1], mean: T.reduce((a, b) => a + b, 0) / T.length, p90: T[Math.floor(T.length * .9)] }; })()`);
console.log(LABEL, 'n=' + N, 'us/step med', R.med.toFixed(1), 'mean', R.mean.toFixed(1), 'p90', R.p90.toFixed(1)); ch.kill(); ws.close(); process.exit(0);
