// Lane SP2 (Pour substrate brush): headless pictures of real pour strokes in the Hardscape > Substrate panel.
//   node scripts/sp2-shots.mjs [url=http://localhost:5193/] [out=research/screens/SP2]
// Needs a dev server already running at url. Drives a headless Edge / Chrome over CDP: opens Hardscape > Substrate,
// turns on Pour, presses and holds on the tank (real mouse events), and saves before / after pictures at 1280 and 390.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const opt = (k, d) => process.argv.slice(2).find(a => a.startsWith(k + '='))?.slice(k.length + 1) ?? d;
const URL0 = opt('url', 'http://localhost:5193/'), OUT = opt('out', 'research/screens/SP2');
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)), log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const exe = process.env.BROWSER_EXE ?? BROWSERS.find(existsSync);
const profile = tempProfile('sp2-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
try {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  await sleep(300); // the browser may still be writing it
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable');
  const ev = async expression => {
    const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  const size = (w, h, mobile = false) => s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  const shot = async name => { await sleep(700); const { data } = await s('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, name), Buffer.from(data, 'base64')); log('saved', name); };
  const click = text => ev(`(() => { const b = [...document.querySelectorAll('button,[role=tab]')].find(e => e.offsetParent && e.textContent.trim() === ${JSON.stringify(text)}); if (!b) return false; b.click(); return true; })()`);
  const mouse = (type, x, y, extra = {}) => s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...extra });
  /** Screen point of floor-plan spot (x, depth) mm at height y, in the active view. */
  const at = (x, d, y = 30) => ev(`(() => { const { viewer } = window.__gb, vp = viewer.active[0], c = viewer.canvas.getBoundingClientRect();
    const p = new vp.cam.position.constructor(${x}, ${y}, ${-d}).project(vp.cam); return [c.x + vp.x + (p.x + 1) / 2 * vp.w, c.y + vp.y + (1 - p.y) / 2 * vp.h]; })()`);
  /** Press at the first floor spot, hold `ms` while moving along the path, release. Shift = flip pour / scoop. */
  const stroke = async (path, ms, shift = false) => {
    const mods = shift ? 8 : 0, pts = [];
    for (const [x, d] of path) pts.push(await at(x, d));
    if (pts.length === 1) pts.push(pts[0]);
    let [x, y] = pts[0]; await mouse('mouseMoved', x, y, { button: 'none', buttons: 0, modifiers: mods }); await mouse('mousePressed', x, y, { modifiers: mods });
    const n = Math.max(1, Math.round(ms / 50));
    for (let k = 1; k <= n; k++) {
      const f = k / n * (pts.length - 1), i = Math.min(Math.floor(f), pts.length - 2), u = f - i, A = pts[i], B = pts[Math.min(i + 1, pts.length - 1)] ?? A;
      x = A[0] + (B[0] - A[0]) * u; y = A[1] + (B[1] - A[1]) * u; await mouse('mouseMoved', x, y, { modifiers: mods }); await sleep(50);
    }
    await mouse('mouseReleased', x, y, { modifiers: mods });
  };
  const cam = (el, az = 0, zoom = 1) => ev(`(() => { window.__gb.store.cam(c => { c.el = ${el}; c.az = ${az}; c.zoom = ${zoom}; }); return true; })()`);
  const peak = () => ev(`(() => { const t = window.__gb.store.tank.terrain; return t.on ? { cols: t.cols, max: Math.max(...t.h), min: Math.min(...t.h) } : 'off'; })()`);
  const swatch = label => ev(`(() => { const b = [...document.querySelectorAll('button.wssw')].find(e => e.title === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true; })()`);
  const scrollPour = () => ev(`(() => { const p = document.querySelector('.pourblock'); p && p.scrollIntoView({ block: 'center' }); })()`);

  await size(1280, 800);
  await s('Page.navigate', { url: URL0 }); await sleep(6000);
  log('hardscape', await click('Hardscape')); await sleep(1500);
  log('substrate', await click('Substrate')); await sleep(800);
  log('white sand', await swatch('White sand')); await cam(32, 0, 1); await sleep(800);
  await shot('1-before-1280.png');
  log('pour', await click('Pour substrate')); await scrollPour();
  await shot('2-pour-on-1280.png');
  // the same 3-second held pour: once in white sand (left), once in natural gravel (right)
  { const [x, y] = await at(170, 150); log('under press', await ev(`(() => { const e = document.elementFromPoint(${x}, ${y}); return e ? e.tagName + '.' + e.className + ' | ' + e.innerText.slice(0, 200) + ' | ' + getComputedStyle(e).background : null; })()`), x, y); }
  // an invisible scrim sits over the view on a fresh load (not the Pour brush's; see the SP2 note): one click on it clears it
  if (await ev(`!!document.querySelector('.scrim')`)) { const [x, y] = await at(170, 150); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y, { buttons: 0 }); await sleep(500); log('scrim after click', await ev(`!!document.querySelector('.scrim')`)); }
  await stroke([[170, 150]], 3000); log('sand pile', JSON.stringify(await peak()));
  await shot('3-sand-pile-1280.png');
  log('gravel', await swatch('Natural gravel')); await sleep(300); await scrollPour();
  await stroke([[440, 150]], 3000); log('gravel pile', JSON.stringify(await peak()));
  await shot('4-sand-left-gravel-right-1280.png');
  await cam(2, 0, 1.15); await sleep(800);
  await shot('5-profile-sand-left-gravel-right-1280.png');
  await cam(32, 0, 1); await sleep(500);
  // a ridge dragged along the back, then a scoop (Shift) in the front middle; hover to show the ring
  await stroke([[80, 250], [530, 250]], 3500); await stroke([[305, 70]], 1500, true);
  { const [x, y] = await at(380, 90); await mouse('mouseMoved', x, y, { button: 'none', buttons: 0 }); }
  log('after ridge + scoop', JSON.stringify(await peak()));
  await shot('6-ridge-and-scoop-1280.png');
  await ev(`(() => { window.__gb.store.undo(); return true; })()`).catch(e => log('undo', String(e)));
  await shot('7-undo-one-stroke-1280.png');
  await size(390, 844, true); await sleep(1500); await scrollPour();
  await shot('8-ui-390.png');
} finally {
  try { proc.kill(); } catch { /* gone */ }
  await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
}
