// R407 S3: does the WebGL powerPreference hint move TankLook to the fast GPU on a dual-GPU laptop at the Windows default, and does it help?
// For the owner's dual-GPU laptop (R406-test-plan.md section 5). Harness only: production code is NOT modified. The hint is injected by
// wrapping HTMLCanvasElement.prototype.getContext before the page loads (the arm `hp` forces powerPreference 'high-performance'; the arm
// `default` passes the page's own attributes through), so the same live build is measured both ways.
//   node research/programs/perf-campaign/scripts/r407-gpuhint.mjs            6 runs (ABABAB), a VISIBLE Edge window each, about 5 min
//   node research/programs/perf-campaign/scripts/r407-gpuhint.mjs --smoke    headless, about:blank, no rendering: checks the wrapper only
// Options: --url <site> (default https://tanklook.com/), --reps N (pairs, default 3), --dur S (default 10), --scene <json>.
// Leave the Windows graphics setting for Edge at its default; plug in or not, the power state is recorded. Close other heavy apps.
// Each run: fresh browser + profile; scene = the P5 20-gal long, 5 mm gravel, no fish (the substrate-heavy case of DF03); 8 s settle,
// then a scripted mouse-drag orbit on the tank for --dur seconds. Recorded per run: UNMASKED_RENDERER and the context's powerPreference
// as created, rAF interval median / p95 / p99 / max, counts over 50 / 100 ms, frames actually drawn (gl.clear calls, the activation check:
// a run with no drawn frames is invalid, never "fast"). Output: data/r407/s3/s3-<time>.json (no personal data: no host or user name).
// The renderer string decides which GPU ran; never infer a discrete GPU from detecting an integrated one.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const argv = process.argv.slice(2), has = k => argv.includes('--' + k), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const SMOKE = has('smoke'), URL0 = opt('url', 'https://tanklook.com/'), REPS = +opt('reps', 3), DUR = +opt('dur', 10);
const SCENE = opt('scene', 'research/programs/perf-campaign/data/p5/scenes/g20L-g5.json');
const exe = process.env.BROWSER_EXE ?? ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!exe) { console.error('Edge not found (set BROWSER_EXE)'); process.exit(2); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ps = c => { try { return execFileSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' }).trim(); } catch { return ''; } };
// Injected before any page script. Records every WebGL context (attributes as created) and counts gl.clear calls (= frames drawn).
const WRAP = hp => `(() => { const og = HTMLCanvasElement.prototype.getContext; window.__r407 = { ctx: [], clears: 0 };
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (/webgl/.test(String(type))) { attrs = { ...(attrs || {}) }; ${hp ? "attrs.powerPreference = 'high-performance';" : ''} const g = og.call(this, type, attrs);
      if (g && !g.__r407) { g.__r407 = 1; const x = g.getExtension('WEBGL_debug_renderer_info'); window.__r407.ctx.push({ type, w: this.width, h: this.height, asked: attrs.powerPreference ?? null, got: g.getContextAttributes()?.powerPreference ?? null, renderer: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : null });
        const oc = g.clear.bind(g); g.clear = m => { window.__r407.clears++; return oc(m); }; }
      return g; }
    return og.call(this, type, attrs); }; })()`;
const MEASURE = dur => `(async () => { const raf = () => new Promise(r => requestAnimationFrame(r)); const iv = [], drawn = []; let last = performance.now(), c0 = __r407.clears;
  const t0 = performance.now(); while (performance.now() - t0 < ${dur} * 1000) { await raf(); const n = performance.now(); iv.push(n - last); last = n; drawn.push(__r407.clears > c0 ? 1 : 0); c0 = __r407.clears; }
  const s = [...iv].sort((a, b) => a - b), q = p => +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2);
  const big = __r407.ctx.reduce((a, b) => (b.w * b.h > (a?.w ?? 0) * (a?.h ?? 0) ? b : a), null);
  return { frames: iv.length, drawnFrames: drawn.reduce((a, b) => a + b, 0), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: +s[s.length - 1].toFixed(2), over50: iv.filter(x => x > 50).length, over100: iv.filter(x => x > 100).length, mainCtx: big, contexts: __r407.ctx, intervals: iv.map(x => +x.toFixed(2)) }; })()`;
async function run(arm, idx) {
  const profile = mkdtempSync(join(tmpdir(), 'r407s3-')); let ws, proc; const out = { arm, idx, at: new Date().toISOString() };
  try {
    proc = spawn(exe, [...(SMOKE ? ['--headless=new'] : []), '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
    const file = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(file); i++) await sleep(100);
    const [port, path] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
    ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
    let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); p(m); } };
    const send = (method, params = {}, sessionId) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
    const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    const ev = async e => { const r = await s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'eval failed'); return r.result?.result?.value; };
    await s('Page.enable'); await s('Runtime.enable'); await s('Page.addScriptToEvaluateOnNewDocument', { source: WRAP(arm === 'hp') });
    out.browser = (await send('Browser.getVersion')).result?.product;
    if (SMOKE) { await s('Page.navigate', { url: 'about:blank' }); await sleep(500); out.smoke = await ev("(() => { const c = document.createElement('canvas'); c.getContext('webgl2', { powerPreference: 'default' }); return __r407.ctx[0]; })()"); return out; }
    await s('Page.navigate', { url: URL0 }); await sleep(3000);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); 1`);
    await s('Page.navigate', { url: URL0 });
    for (let i = 0; i < 120 && !(await ev('(window.__r407?.clears ?? 0) > 5')); i++) await sleep(250);
    for (let i = 0; i < 10; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(300); }
    await sleep(8000);
    const box = await ev("(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.55 }; })()");
    const meas = ev(MEASURE(DUR)); // the drag runs while the page records
    const m = (type, x, y) => s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
    await m('mousePressed', box.x, box.y); const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < DUR * 1000) { const x = box.x + 160 * Math.sin(k / 40); await m('mouseMoved', x, box.y + 20 * Math.sin(k / 23)); k++; await sleep(16); }
    await m('mouseReleased', box.x, box.y);
    Object.assign(out, await meas); out.valid = out.drawnFrames > out.frames * 0.5 && !!out.mainCtx?.renderer;
  } catch (e) { out.error = String(e); out.valid = false; } finally {
    try { ws?.close(); proc?.kill(); } catch {}
    ps(`Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`);
    await sleep(1500); try { rmSync(profile, { recursive: true, force: true }); } catch {}
  }
  return out;
}
const adapters = (() => { try { return JSON.parse(ps('Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion | ConvertTo-Json -Compress') || '[]'); } catch { return []; } })();
const onAC = ps('(Get-CimInstance Win32_Battery | Select-Object -First 1).BatteryStatus'); // 2 = on AC; empty = no battery
const runs = [], order = SMOKE ? ['default', 'hp'] : Array.from({ length: REPS }, () => ['default', 'hp']).flat();
for (const [i, arm] of order.entries()) { const r = await run(arm, i); runs.push(r); console.log(arm, r.error ?? (SMOKE ? JSON.stringify(r.smoke) : `${r.mainCtx?.renderer} | p50 ${r.p50} p95 ${r.p95} p99 ${r.p99} max ${r.max} >50ms ${r.over50} drawn ${r.drawnFrames}/${r.frames}${r.valid ? '' : ' INVALID'}`)); }
const sum = arm => { const v = runs.filter(r => r.arm === arm && r.valid); const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  return { valid: v.length, renderers: [...new Set(v.map(r => r.mainCtx.renderer))], p50: med(v.map(r => r.p50)), p95: med(v.map(r => r.p95)), p99: med(v.map(r => r.p99)), max: med(v.map(r => r.max)), over50: med(v.map(r => r.over50)) }; };
const res = { r407: 'S3', smoke: SMOKE, at: new Date().toISOString(), url: URL0, scene: SCENE, durS: DUR, adapters, batteryStatus: onAC || null, summary: SMOKE ? null : { default: sum('default'), hp: sum('hp') }, runs };
const dir = 'research/programs/perf-campaign/data/r407/s3'; mkdirSync(dir, { recursive: true });
const f = `${dir}/s3-${SMOKE ? 'smoke-' : ''}${res.at.replace(/[:.]/g, '-')}.json`; writeFileSync(f, JSON.stringify(res, null, 1));
console.log(SMOKE ? '' : `default: ${JSON.stringify(res.summary.default)}\nhp:      ${JSON.stringify(res.summary.hp)}`);
console.log('wrote', f);
