// RV2 (R377): serve public/review-live/index.html next to the LIVE app (everything else is proxied from https://tanklook.com, so the page and
// its iframes are same-origin, exactly as they will be on tanklook.com/review-live/), drive it in headless Chrome over CDP, verify every
// decision's baseline and variant URL loads its scene, measure frame rate of the two running viewports, and save screenshots.
//   node scripts/rv2-shots.mjs --out research/screens/RV2 [--verify] [--shots] [--only pandacory,beat] [--origin http://127.0.0.1:5791]
// Takes %TEMP%/gb-browser-c38.lock as "RV2" (waits while another lane holds it; never breaks it). Picture and measurement only: no src change.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const out = opt('out', 'research/screens/RV2'), only = opt('only', '') ? opt('only', '').split(',') : null, PORT = 5791;
const SUBDIR = opt('sub', ''); const doVerify = args.includes('--verify'), doShots = args.includes('--shots');
const dpr = +opt('dpr', '1');
mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = readFileSync('public/review-live/index.html');
const cache = new Map();
const srv = createServer(async (rq, rs) => {
  try {
    if (rq.url.startsWith('/review-live/')) { rs.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return rs.end(readFileSync('public/review-live/index.html')); }
    let r = cache.get(rq.url);
    if (!r) { const f = await fetch('https://tanklook.com' + rq.url); r = { st: f.status, ct: f.headers.get('content-type') ?? 'application/octet-stream', b: Buffer.from(await f.arrayBuffer()) }; if (r.st === 200 && !rq.url.startsWith('/?')) cache.set(rq.url, r); }
    rs.writeHead(r.st, { 'content-type': r.ct }); rs.end(r.b);
  } catch (e) { rs.writeHead(502); rs.end(String(e)); }
}).listen(PORT, '127.0.0.1');
import { browserSlot } from 'file:///C:/Users/nreed/Glass-Box-c41/scripts/lib/browser-lock.mjs'; // two-slot lock; the verify run measures frame rate, so it takes both slots
const release = await browserSlot('RV2', { exclusive: args.includes("--exclusive"), waitMin: 60 });
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const profile = tempProfile('rv2-shots-');
const proc = spawn(exe, ['--headless=new', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,900', '--use-angle=d3d11', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
let ws; const res = [];
try {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(file); i++) await sleep(100);
  const [port, path] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sid) => new Promise((r, j) => { const i = ++id; pend.set(i, { res: r, rej: j }); ws.send(JSON.stringify({ id: i, method, params, sessionId: sid })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const ev = async ex => { const r = await s('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true, timeout: 120000 }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await s('Page.enable'); await s('Runtime.enable');
  const view = async (w, h, mobile) => s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : dpr, mobile: !!mobile });
  const shot = async (name, clipSel) => {
    let clip; if (clipSel) { const b = await ev(`(()=>{const r=document.querySelector(${JSON.stringify(clipSel)}).getBoundingClientRect();return [r.left+scrollX,r.top+scrollY,r.width,r.height]})()`); clip = { x: b[0], y: b[1], width: b[2], height: b[3], scale: 1 }; }
    const r = await s('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: !!clip }); writeFileSync(join(out, name + '.png'), Buffer.from(r.data, 'base64')); console.log('shot', name);
  };
  const open = async (w, h, mobile) => { await view(w, h, mobile); await s('Page.navigate', { url: `http://127.0.0.1:${PORT}/review-live/` }); for (let i = 0; i < 60; i++) { await sleep(500); try { if (await ev(`!!window.__rv2page`)) break; } catch { } } await ev(`localStorage.clear()`); };
  // run one pair: click play, wait, measure frame rate in both iframes
  const runPair = async (idv, idx, secs) => {
    await ev(`(()=>{const P=__rv2page.pairs.get(${JSON.stringify(idv)});if(P.sel){P.sel.value=${idx};P.sel.onchange()}P.host.closest('section').scrollIntoView({block:'start'});P.go.click();})()`);
    const t0 = Date.now(); let ok = false;
    while (Date.now() - t0 < 90000) { if (await ev(`__rv2page.pairs.get(${JSON.stringify(idv)}).state`) === 'running') { ok = true; break; } await sleep(300); }
    if (!ok) return { id: idv, idx, error: 'did not reach running' };
    await sleep(2500);
    await ev(`(()=>{const P=__rv2page.pairs.get(${JSON.stringify(idv)});for(const v of P.vps){const w=v.ifr.contentWindow;w.__n=0;w.__t=w.performance.now();(function f(){w.__n++;w.requestAnimationFrame(f)})();}})()`);
    await sleep(secs * 1000);
    const m = await ev(`(()=>{const P=__rv2page.pairs.get(${JSON.stringify(idv)});return P.vps.map(v=>{const w=v.ifr.contentWindow,c=w.document.querySelector('canvas'),sim=w.__bhSim;return{url:w.location.search,fps:+(w.__n/((w.performance.now()-w.__t)/1000)).toFixed(1),canvas:c?[c.width,c.height]:null,bhSim:!!sim,gated:!!v.gate,dpr:w.devicePixelRatio}})})()`);
    // pause check: Pause must freeze both frame loops, Resume must restart them
    await ev(`__rv2page.pairs.get(${JSON.stringify(idv)}).pb.click()`); await sleep(400);
    const n0 = await ev(`__rv2page.pairs.get(${JSON.stringify(idv)}).vps.map(v=>v.ifr.contentWindow.__n)`); await sleep(1500);
    const n1 = await ev(`__rv2page.pairs.get(${JSON.stringify(idv)}).vps.map(v=>v.ifr.contentWindow.__n)`);
    await ev(`__rv2page.pairs.get(${JSON.stringify(idv)}).pb.click()`); await sleep(1500);
    const n2 = await ev(`__rv2page.pairs.get(${JSON.stringify(idv)}).vps.map(v=>v.ifr.contentWindow.__n)`);
    return { id: idv, idx, secs, vps: m, pausedFrames: n1.map((x, i) => x - n0[i]), resumedFrames: n2.map((x, i) => x - n1[i]) };
  };
  if (doVerify) {
    await open(1280, 900);
    const ids = await ev(`__rv2page.D.map(d=>[d.id,d.pairs.length])`);
    for (const [idv, n] of ids) { if (only && !only.includes(idv)) continue; for (let k = 0; k < n; k++) { const r = await runPair(idv, k, 6); console.log(JSON.stringify(r)); res.push(r); } }
    await ev(`__rv2page.running&&__rv2page.running.stop(true)`);
    writeFileSync(join(out, 'verify.json'), JSON.stringify(res, null, 1));
  }
  if (opt('eval', '')) {
    await open(1280, 900); await runPair('pandacory', 0, 1);
    console.log(JSON.stringify(await ev(`(()=>{const w=__rv2page.pairs.get('pandacory').vps[0].ifr.contentWindow;return (${opt('eval', '')})(w)})()`), null, 1));
  }
  if (doShots) {
    const pick = (only ?? ['pandacory', 'glide', 'turning', 'beat', 'small']);
    await open(1280, 900);
    await shot('desktop-top', null);
    for (const idv of pick) { const r = await runPair(idv, 0, 4); console.log(JSON.stringify(r)); await shot('desktop-' + idv, `#${idv}`); }
    await ev(`__rv2page.running&&__rv2page.running.stop(true)`);
    await open(412, 900, true);
    await shot('mobile-top', null);
    for (const idv of pick.slice(0, 3)) { const r = await runPair(idv, 0, 4); console.log(JSON.stringify(r)); await shot('mobile-' + idv, `#${idv}`); }
    // notes: set a verdict, type, read the copy text
    await ev(`(()=>{const l=document.querySelector('#pandacory .verdict label input');l.click();const t=document.querySelector('#pandacory textarea');t.value='scoots look right, none in the cave';t.dispatchEvent(new Event('input'))})()`);
    console.log('copytext', JSON.stringify(await ev(`document.querySelector('#out').value`)));
    await ev(`document.querySelector('#notes').scrollIntoView()`); await sleep(300); await shot('mobile-notes', '#notes');
    await ev(`__rv2page.running&&__rv2page.running.stop(true)`);
  }
} catch (e) { console.error("FAILED", e); } finally { try { proc.kill(); } catch { } srv.close(); release(); process.exit(0); }
