// RV3 (R379/R380): headless-Chrome evidence for the strike (oscar fires under ?strike) and the tap hit marker (?cbend), from this worktree's dist/.
//   node scripts/rv3-evidence.mjs --out research/screens/RV3
// Takes one browser slot as "RV3" (never breaks a lock). Serves dist/ on 127.0.0.1:5793.
import { tempProfile } from './lib/temp-profile.mjs';
import { browserSlot } from './lib/browser-lock.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const out = opt('out', 'research/screens/RV3'), PORT = 5793; mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const srv = createServer((rq, rs) => { let p = decodeURIComponent(rq.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = join('dist', p); if (!existsSync(f)) { rs.writeHead(404); return rs.end(); } rs.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); rs.end(readFileSync(f)); }).listen(PORT, '127.0.0.1');
const release = await browserSlot('RV3', { waitMin: 60 });
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const profile = tempProfile('rv3-');
const proc = spawn(exe, ['--headless=new', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,900', '--use-angle=d3d11', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
const log = [];
try {
  for (let i = 0; i < 200 && !existsSync(join(profile, 'DevToolsActivePort')); i++) await sleep(100);
  const [port, path] = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').trim().split(/\r?\n/);
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sid) => new Promise((r, j) => { const i = ++id; pend.set(i, { res: r, rej: j }); ws.send(JSON.stringify({ id: i, method, params, sessionId: sid })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const ev = async ex => { const r = await s('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true, timeout: 60000 }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? 'eval'); return r.result.value; };
  await s('Page.enable'); await s('Runtime.enable');
  const open = async (url, w, h, mobile) => { await s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile: !!mobile }); await s('Page.navigate', { url: `http://127.0.0.1:${PORT}/${url}` }); for (let i = 0; i < 120; i++) { await sleep(500); try { if (await ev('!!(window.__gb && window.__gb.viewer && window.__gb.viewer.active && window.__gb.viewer.active.length)')) return true; } catch {} } return false; };
  const shot = async name => { const r = await s('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, name + '.png'), Buffer.from(r.data, 'base64')); console.log('shot', name); };
  // 1) strike: count strikeT0 changes on every fish that has mouth anatomy, 60 s, ?strike (bare) on the oscar review tank
  const ok = await open('?scene=fins1&strike', 1280, 800);
  log.push({ strikeSceneLoaded: ok });
  const res = await ev(`new Promise(res => { const seen = {}, T0 = performance.now(); const tick = () => { for (const vp of window.__gb.viewer.active) (vp.fishMeshes || []).forEach(fm => fm.traverse(o => { const u = o.userData; if (u && u.moA) { const k = (u.moArt || '?') + ':' + o.id; const t = u.strikeT0; const r = seen[k] ??= { n: 0, last: null, at: [] }; if (t !== undefined && t !== r.last) { r.n++; r.last = t; r.at.push(+((performance.now() - T0) / 1000).toFixed(1)); } } })); if (performance.now() - T0 > 60000) res(seen); else setTimeout(tick, 50); }; tick(); })`);
  log.push({ strikeFiresIn60s: res }); console.log(JSON.stringify(res));
  // 2) hit marker: real mouse tap on open water under ?cbend, desktop then 412 px
  for (const [name, w, h, mobile] of [['desktop', 1280, 800, false], ['mobile412', 412, 860, true]]) {
    await open('?scene=bh1&cbend', w, h, mobile); for (let i = 0; i < 60 && (await ev(`document.body.innerText.includes('Building the tank')`)); i++) await sleep(500); await sleep(2500);
    const cr = await ev(`(()=>{const c=document.querySelector('canvas').getBoundingClientRect();return [c.left,c.top,c.width,c.height]})()`); log.push({ canvas: cr });
    let [x, y] = [0, 0]; for (let tries = 0; tries < 20 && !x; tries++) { if (tries) await sleep(2000); [x, y] = await ev(`(()=>{const v=__gb.viewer;for(let yy=${mobile ? 300 : 110};yy<${mobile ? 500 : 400};yy+=15)for(let xx=60;xx<${w};xx+=20){if(v.startleAtPoint(xx,yy))return [xx,yy];}return [0,0]})()`); } log.push({ tapAt: [x, y] }); await shot('before-' + name); log.push({ diag: await ev(`JSON.stringify({el: (e=>e&&e.tagName+"."+e.className)(document.elementFromPoint(${x},${y})), ht: (r=>r&&{fish:r.fishId,item:r.itemId})(__gb.viewer.hitTest(${x},${y})), st: __gb.viewer.startleAtPoint(${x},${y})})`) });
    await s('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await s('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await sleep(120); await shot('hitmarker-' + name);
    log.push({ [name]: await ev(`document.querySelectorAll('.tl-hit-marker').length`) });
  }
  writeFileSync(join(out, 'rv3-evidence-log.json'), JSON.stringify(log, null, 1));
} finally { proc.kill(); srv.close(); release(); }
