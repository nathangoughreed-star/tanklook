// ER1: blank-first-scene check. Cold loads (fresh browser profile each time) of ONE saved scene against two production builds served by
// vite preview, alternating A,B,A,B... Nothing touches the page for the first 20 s (read-only samples only). Per load: ms to the first frame
// with draw calls, draw calls in a 1 s window at 5/10/20 s, console errors, WebGL context loss, and a screenshot at 20 s (canvas crop is
// judged afterwards by scripts/er1-blank-judge.py). If the 20 s view looks empty (no draw calls in the window) one resize is sent, then
// (if still empty) one small camera drag, each followed by a read.
// Run through scripts/er1-run.mjs (browser slot):  node scripts/er1-run.mjs scripts/er1-blank.mjs --a http://127.0.0.1:4312 --b http://127.0.0.1:4311 --n 12
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const BUILDS = { A: opt('a', ''), B: opt('b', '') }, LABEL = { A: opt('alabel', 'origin/main'), B: opt('blabel', 'er1-room-form') };
const N = +opt('n', 12), OUT = opt('dir', 'research/visual/er1/blank'), SCENE = opt('scene', 'research/visual/er1/scenes/fig1.json'), QUERY = opt('query', '?ui=1');
const NOSCENE = args.includes('--noscene'); // the default first-visit page: no saved scene, no perf pref
const [W, H] = opt('size', '1187x870').split('x').map(Number);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const exe = process.env.BROWSER_EXE ?? BROWSERS.find(existsSync);
mkdirSync(OUT, { recursive: true });
const sceneJson = NOSCENE ? '' : readFileSync(SCENE, 'utf8');

// runs before the page's own scripts: scene into localStorage (as vf-shots does), draw-call counter on every WebGL context, loss listener
const INIT = `(() => { ${NOSCENE ? '' : `try { localStorage.setItem('tanklook.scene', ${JSON.stringify(sceneJson)}); localStorage.setItem('tanklook.perf', '{"level":0,"auto":false}'); } catch (e) {}`}
  const T = window.__blank = { draws: 0, ctx: 0, loss: 0, lossAt: null, restored: 0, firstAt: null, frames: 0, lastFrameDraws: 0, lastFrameAt: null, hist: [] };
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) { const g = orig.call(this, t, ...a);
    if (g && /webgl/.test(t) && !g.__w) { g.__w = 1; T.ctx++;
      for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const f = g[k]; if (f) g[k] = function (...x) { T.draws++; return f.apply(this, x); }; }
      this.addEventListener('webglcontextlost', () => { T.loss++; T.lossAt = performance.now(); });
      this.addEventListener('webglcontextrestored', () => { T.restored++; }); }
    return g; };
  let prev = 0; const tick = () => { const d = T.draws - prev; prev = T.draws; T.frames++; if (d > 0) { T.lastFrameDraws = d; T.lastFrameAt = performance.now(); if (T.firstAt === null && d >= 20) T.firstAt = performance.now(); } requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})();`;

async function launch() {
  const profile = tempProfile('er1blank-');
  const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', `--window-size=${W},${H}`,
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(), events = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } } else events.push({ ...m, at: Date.now() }); };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable'); await s('Log.enable');
  const ev = async expression => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout: 30000 }); if (r.exceptionDetails) throw new Error('page: ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)); return r.result.value; };
  return { s, ev, events, close: async () => { try { await send('Browser.close'); } catch { /* gone */ } proc.kill(); await sleep(700); try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ } } };
}

const sample = br => br.ev(`(() => { const T = window.__blank; if (!T) return null; const cs = [...document.querySelectorAll('canvas')].map(c => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }).sort((a, b) => b.w * b.h - a.w * a.h);
  return { t: performance.now(), draws: T.draws, frames: T.frames, lastFrameDraws: T.lastFrameDraws, lastFrameAt: T.lastFrameAt, firstAt: T.firstAt, loss: T.loss, ctx: T.ctx, canvas: cs[0] ?? null, canvases: cs.length }; })()`);
const window1s = async br => { const a = await sample(br); await sleep(1000); const b = await sample(br); return a && b ? { drawsIn1s: b.draws - a.draws, framesIn1s: b.frames - a.frames, lastFrameDraws: b.lastFrameDraws, canvas: b.canvas, firstAt: b.firstAt, loss: b.loss } : null; };
const shot = async (br, file) => { const r = await br.s('Page.captureScreenshot', { format: 'png' }); writeFileSync(file, Buffer.from(r.data, 'base64')); };
const errsOf = events => events.filter(m => (m.method === 'Runtime.exceptionThrown') || (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') || (m.method === 'Log.entryAdded' && m.params.entry.level === 'error'))
  .map(m => m.method === 'Runtime.exceptionThrown' ? 'EXC ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 200) : m.method === 'Runtime.consoleAPICalled' ? 'console.error ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 200) : 'log ' + m.params.entry.text.slice(0, 120) + ' ' + (m.params.entry.url ?? '').slice(0, 80)).slice(0, 8);

const rows = [], T0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s]`, ...a);
for (let i = 0; i < N * 2; i++) {
  const k = i % 2 ? 'B' : 'A', n = Math.floor(i / 2) + 1, url = BUILDS[k] + '/' + QUERY;
  const br = await launch(); const row = { build: LABEL[k], key: k, n, url, samples: {} };
  try {
    await br.s('Page.addScriptToEvaluateOnNewDocument', { source: INIT });
    const t0 = Date.now(); await br.s('Page.navigate', { url });
    // read-only samples only: 5, 10 and 20 s after the navigation started
    for (const sec of [5, 10, 20]) {
      await sleep(Math.max(0, t0 + sec * 1000 - 1000 - Date.now()));   // the 1 s window ends at `sec`
      row.samples[sec] = await window1s(br);
    }
    row.firstFrameMs = row.samples[20]?.firstAt != null ? Math.round(row.samples[20].firstAt) : null;
    await shot(br, join(OUT, `${k}-${String(n).padStart(2, '0')}-20s.png`)); row.shot20 = `${k}-${String(n).padStart(2, '0')}-20s.png`; row.canvas = row.samples[20]?.canvas ?? null;
    row.contextLost = row.samples[20]?.loss ?? null;
    // the app draws on demand (draw calls stop once the scene is still), so 'blank' is judged on the picture: a JPEG of the canvas area, a uniform picture is tiny
    const jpegBytes = async () => { const c = row.canvas; const r = await br.s('Page.captureScreenshot', { format: 'jpeg', quality: 50, ...(c ? { clip: { x: c.x, y: c.y, width: c.w, height: c.h, scale: 1 } } : {}) }); return Buffer.from(r.data, 'base64').length; };
    row.jpegBytes20 = await jpegBytes();
    const blank = !row.samples[20] || row.samples[20].firstAt == null || row.jpegBytes20 < 15000;
    row.emptyAt20 = blank;
    if (blank) {   // does a resize (or a small camera move) make it appear? separates "never asked to draw" from "failed to build"
      await br.s('Emulation.setDeviceMetricsOverride', { width: W - 40, height: H - 30, deviceScaleFactor: 1, mobile: false });
      await sleep(2500); row.afterResize = await window1s(br); row.afterResize.jpegBytes = await jpegBytes(); await shot(br, join(OUT, `${k}-${String(n).padStart(2, '0')}-resize.png`));
      if (!row.afterResize || row.afterResize.jpegBytes < 15000) {
        const cx = Math.round((W - 40) / 2), cy = Math.round((H - 30) / 2);
        await br.s('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx, y: cy });
        await br.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', clickCount: 1 });
        for (let j = 1; j <= 6; j++) { await br.s('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx + j * 6, y: cy, button: 'left', buttons: 1 }); await sleep(30); }
        await br.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx + 36, y: cy, button: 'left', clickCount: 1 });
        await sleep(2500); row.afterDrag = await window1s(br); row.afterDrag.jpegBytes = await jpegBytes(); await shot(br, join(OUT, `${k}-${String(n).padStart(2, '0')}-drag.png`));
      }
    }
    row.consoleErrors = errsOf(br.events);
    row.loseContextEvents = br.events.filter(m => m.method === 'Log.entryAdded' && /context.*lost|CONTEXT_LOST/i.test(m.params.entry.text)).length;
  } catch (e) { row.error = String(e.message ?? e).slice(0, 300); }
  await br.close(); rows.push(row);
  log(`${k} ${LABEL[k]} #${n}: first frame ${row.firstFrameMs} ms, draws/1s at 5/10/20 s ${[5, 10, 20].map(s => row.samples[s]?.drawsIn1s ?? '-').join('/')}, empty@20 ${row.emptyAt20} (jpeg ${row.jpegBytes20} B), loss ${row.contextLost}, errors ${row.consoleErrors?.length ?? '-'}${row.afterResize ? `, resize->${row.afterResize.jpegBytes} B` : ''}${row.afterDrag ? `, drag->${row.afterDrag.jpegBytes} B` : ''}${row.error ? ', ERROR ' + row.error : ''}`);
}
writeFileSync(join(OUT, 'blank-loads.json'), JSON.stringify({ when: new Date().toISOString(), browser: exe, size: [W, H], scene: NOSCENE ? null : SCENE, query: QUERY, noScene: NOSCENE, builds: LABEL, urls: BUILDS, rows }, null, 1));
log('wrote', join(OUT, 'blank-loads.json'));
