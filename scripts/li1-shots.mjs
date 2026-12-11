// LI1 (R339): screenshots + rough timings of the loading indicators on a LOCAL PRODUCTION BUILD (npm run build; npx vite preview --port 4391).
// Run: node scripts/li1-shots.mjs [explore]   (via scripts/lowprio.ps1; one browser job at a time). Shots: research/screens/LI1/*.jpg, timings: research/chatgpt/data/LI1-loading-indicators/timings.json
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', URL = process.env.URL ?? 'http://localhost:4391/', PORT = 9394;
const OUT = 'research/screens/LI1', DATA = 'research/chatgpt/data/LI1-loading-indicators';
mkdirSync(OUT, { recursive: true }); mkdirSync(DATA, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,1000', '--user-data-dir=' + (tempProfile('li1-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 120) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(r.result.data, 'base64')); console.log('shot', name); };
const net = (o) => send('Network.emulateNetworkConditions', o);
const ONLINE = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
const SLOW = { offline: false, latency: 4500, downloadThroughput: 20 * 1024, uploadThroughput: 30 * 1024 };   // about 480 kbit/s, 1.5 s latency: a bad mobile line
const OFFLINE = { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 };
const timings = {};
const clickText = (re) => ev(`(() => { const b = [...document.querySelectorAll('button,[role=tab],summary,a')].find(x => ${re}.test(((x.getAttribute('aria-label') || '') + ' ' + (x.innerText || '') + ' ' + (x.title || '')).trim())); if (!b) return false; b.click(); return true })()`);
const labels = () => ev(`[...document.querySelectorAll('button,[role=tab],summary')].map(b => (b.getAttribute('aria-label') || b.innerText || b.title || '').trim().replace(/\\s+/g, ' ').slice(0, 30)).filter(Boolean).join(' | ')`);
const ready = async () => { for (let i = 0; i < 120; i++) { if (await ev(`document.querySelectorAll('button').length > 5`).catch(() => false)) break; await sleep(1000); } await sleep(2500); await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`); await clickText(/just look around/i); await sleep(500); };
// a watcher in the page: records when [role=status].gbwait / .gbwaitfail appear (ms since t0) so timings come from the page itself
const watch = () => ev(`(() => { window.__w = { t0: performance.now(), seen: [] }; new MutationObserver(() => { for (const n of document.querySelectorAll('.gbwait')) { const k = (n.dataset.gbwait || n.dataset.loadfailed || '?') + (n.classList.contains('busyfail') ? ' (failed)' : ''); if (!window.__w.seen.some(s => s.k === k)) window.__w.seen.push({ k, at: Math.round(performance.now() - window.__w.t0) }); } }).observe(document.body, { childList: true, subtree: true }); return true })()`);
const nav = async re => { if (innerWidthIsPhone) { await clickText(/^more$/i); await sleep(600); } return clickText(re); };
let innerWidthIsPhone = false;
const seen = () => ev(`JSON.stringify(window.__w)`);
const sizes = process.argv.includes('mobile') ? [[390, 844, 'm']] : [[1400, 1000, 'd']];
for (const [W, H, tag] of sizes) {
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); await send('Network.setBypassServiceWorker', { bypass: true }); await send('Page.enable');
  innerWidthIsPhone = W < 500; await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 500 });
  await net(ONLINE);
  await send('Page.navigate', { url: URL }); await ready();
  console.log('buttons:', await labels());
  if (process.argv.includes('explore')) { ch.kill(); process.exit(0); }
  await watch();
  await ev(`window.__bus = []; addEventListener('app:busy', e => window.__bus.push(e.detail.label + ':' + e.detail.on + '@' + Math.round(performance.now())))`);
  const waitGone = async (max = 120) => { for (let i = 0; i < max && !(await ev(`!document.querySelector('.gbwait')`)); i++) await sleep(500); };
  // 1. a lazy panel loading on a slow line
  await net(SLOW);
  const t0 = Date.now();
  console.log('open Settings', await nav(/^settings/i));
  await sleep(900); await shot(`${tag}-1-lazy-panel-loading`);
  await sleep(2800); await shot(`${tag}-2-lazy-panel-long-wait-line`);
  await waitGone(); timings['settings-chunk-slow-line-ms'] = Date.now() - t0;
  await net(ONLINE); await shot(`${tag}-3-lazy-panel-loaded`);
  // 2. offline: a lazy panel that cannot load, then Retry once the line is back
  await net(OFFLINE);
  console.log('open Constraints', await nav(/^constraints/i)); await sleep(1500);
  await shot(`${tag}-4-lazy-panel-failed-retry`);
  await net(ONLINE);
  console.log('retry', await clickText(/^retry$/i)); const tr = Date.now(); await waitGone(); timings['retry-after-online-ms'] = Date.now() - tr;
  await sleep(500); await shot(`${tag}-5-lazy-panel-after-retry`);
  // 3. Discover: generation, main thread slowed 6x so the wait is long enough to see
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  console.log('open Discover', await nav(/^discover/i)); await sleep(2500);
  console.log('discover buttons', await ev(`[...document.querySelectorAll('button')].map(b => b.innerText.trim().slice(0, 30)).filter(Boolean).slice(0, 40).join(' | ')`));
await clickText(/^whole tank/i); await sleep(1500);  console.log('discover buttons2', await ev(`[...document.querySelectorAll('button')].map(b => b.innerText.trim().slice(0, 30)).filter(Boolean).slice(0, 40).join(' | ')`));  await ev(`window.__bus.length = 0`);  const td = Date.now(); console.log('go', await clickText(/three setups/i));  for (let k = 1; k <= 6; k++) { await sleep(350); await shot(`${tag}-6-discover-${k}`); }  await waitGone(); timings['discover-6x-cpu-ms'] = Date.now() - td; await clickText(/^show another/i); for (let k = 1; k <= 3; k++) await shot(`${tag}-7-rebuild-after-show-another-${k}`);  await send('Emulation.setCPUThrottlingRate', { rate: 1 });  timings.busEvents = await ev(`window.__bus.slice()`); console.log('bus', timings.busEvents.join(' ; '));
  // 5. examples on the slow line
  await net(SLOW);
  console.log('file menu', await clickText(/^file menu/i)); await sleep(600);
  console.log('items', await ev(`[...document.querySelectorAll('button')].map(b => b.innerText.trim().slice(0, 24)).filter(Boolean).slice(0, 70).join(' | ')`));
  console.log('open', await clickText(/^open…/i)); await sleep(2000); await shot(`${tag}-8-open-dialog`);
  console.log('tabs', await ev(`[...document.querySelectorAll('[role=tab],dialog button,.libcard button')].map(b => (b.innerText || '').trim().replace(/s+/g, ' ').slice(0, 28)).join(' | ')`));
  console.log('ex', await ev(`(() => { const b = document.querySelector('.libcard button, [data-ex]'); if (!b) return false; b.click(); return true })()`)); await sleep(1400); await shot(`${tag}-9-example-loading`);
  writeFileSync(`${DATA}/timings-${tag}.json`, JSON.stringify({ ...timings, watch: JSON.parse(await seen()) }, null, 1));
}
console.log('done'); ch.kill(); process.exit(0);
