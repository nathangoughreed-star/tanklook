// Blank-tank probe (zero-width host on load). Headless Chrome over raw CDP, under browserSlot.
//   node scripts/zero-width-probe.mjs [--url http://localhost:6190/] [--runs 1] [--zero-ms 3000] [--shot out.png]
// --zero-ms N : the view host is forced to width 0 for the first N ms (0 = a plain load), and shader links report "still linking" for that long (a slow device),
// so the reveal is past its 150 ms grace and drawing part by part (the path that calls keepFrame) when the host has no width. Prints one line per run:
// drew = the "tank complete"/"tank at once" mark appeared within 25 s of the host getting its width; plus canvas size and page errors.
import { tempProfile } from './lib/temp-profile.mjs';
import { browserSlot } from './lib/browser-lock.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const URL = arg('url', 'http://localhost:6190/'), RUNS = +arg('runs', 1), ZERO = +arg('zero-ms', 0), SHOT = arg('shot', ''), PORT = +arg('port', 9361);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', sleep = ms => new Promise(r => setTimeout(r, ms));
const release = await browserSlot('zero-width-probe');
let blank = 0;
try {
  for (let n = 0; n < RUNS; n++) {
    const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,900', '--user-data-dir=' + tempProfile('zwp-'), '--no-first-run', ...(process.env.ZWGPU ? [] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])], { stdio: 'ignore' });
    try {
      let tabs; for (let i = 0; i < 100; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch {} await sleep(300); }
      const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
      let id = 0; const pend = new Map(), errs = [];
      ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.split('\n').slice(0, 4).join(' | ') ?? d.params.exceptionDetails.text); };
      const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
      const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
      await send('Runtime.enable'); await send('Page.enable');
      await send('Page.addScriptToEvaluateOnNewDocument', { source: ZERO ? `{ for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) { const o = C.prototype.getProgramParameter; C.prototype.getProgramParameter = function (p, n) { return n === 0x91B1 && performance.now() < ${ZERO} ? false : o.call(this, p, n); }; } const t0 = performance.now(), hide = () => { const h = document.querySelector('.vhost'); if (h) h.style.setProperty('display', 'none', 'important'); if (performance.now() - t0 < ${ZERO}) requestAnimationFrame(hide); else if (h) h.style.removeProperty('display'); }; requestAnimationFrame(hide); }` : '' });
      await send('Page.navigate', { url: URL });
      const t0 = Date.now(); let drew = false, info, early;
      while (Date.now() - t0 < ZERO + 25000) {
        await sleep(500); if (process.env.ZWDEBUG) console.log(Date.now() - t0, await ev(`document.querySelectorAll('style[data-zw]').length + ' ' + (document.querySelector('.vhost')?.clientWidth) + ' ' + document.readyState + ' ' + (document.querySelector('style[data-zw]')?.sheet?.cssRules.length) + ' ' + document.querySelector('style[data-zw]')?.textContent + ' ' + document.querySelector('.vhost')?.parentElement?.className + ' ' + JSON.stringify(performance.getEntriesByType('mark').filter(m => /tank/.test(m.name)).map(m => [m.name, Math.round(m.startTime)])) + (document.createElement('canvas').getContext('webgl2')?.getSupportedExtensions().includes('KHR_parallel_shader_compile'))`));
        info = await ev(`JSON.stringify({ marks: performance.getEntriesByType('mark').map(m => m.name).filter(x => /^tank (complete|at once)/.test(x)), cw: document.querySelector('.vcanvas')?.width, hw: document.querySelector('.vhost')?.clientWidth, st: !!document.querySelector('style[data-zw]'), disp: getComputedStyle(document.querySelector('.vhost')||document.body).display, v: document.querySelectorAll('.vhost').length })`).catch(() => null);
        if (ZERO && Date.now() - t0 < ZERO) early = info;   // what the page looked like while the host was held at width 0
        if (info && JSON.parse(info).marks.length && Date.now() - t0 > ZERO) { drew = true; break; }
      }
      if (SHOT && n === 0) { await sleep(1500); writeFileSync(SHOT, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')); }
      if (!drew) blank++;
      console.log(`run ${n + 1}: ${drew ? 'drew' : 'BLANK'} ${info} errors=${errs.length} early=${early}${errs.length ? ' first=' + errs[0] : ''}`);
      ws.close();
    } finally { ch.kill(); await sleep(2500); }
  }
  console.log(`blank ${blank}/${RUNS}`);
} finally { release(); }
