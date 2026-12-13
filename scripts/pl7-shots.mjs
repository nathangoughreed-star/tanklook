// PL7 (R369): planted tank, default (round stalks) vs ?roundstalk=0, desktop and 412 px, two zooms.
//   node scripts/pl6-shots.mjs --url http://127.0.0.1:5765/ --sha <sha> --out research/screens/PL7 [--only sword,fern] [--list]
// Dev server only (local). Takes %TEMP%/gb-browser-c38.lock as "PL7" (waits while another lane holds it). Picture only: no src change.
// Crop box = where the plant differs from the same tank without the plant (flag-off pass), padded; both flags use that box.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const base = new URL(opt('url', 'http://127.0.0.1:5765/')), sha = opt('sha', 'dev'), outDir = opt('out', 'research/screens/PL7');
const only = opt('only', '') ? opt('only', '').split(',') : null, listOnly = args.includes('--list');
const scene = JSON.parse(readFileSync('research/chatgpt/data/PL4-stalks/pl4-rosette-scene.json', 'utf8'));
scene.tanks[0].fish = [];
const TAG = opt('tag', 'run');
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('local only');
mkdirSync(outDir, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOCK = join(process.env.TEMP ?? tmpdir(), 'gb-browser-c38.lock');
for (let i = 0; existsSync(LOCK); i++) { if (i > 240) throw new Error('browser lock still held after 2 h'); await sleep(30000); }
writeFileSync(LOCK, 'PL7');
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const profile = tempProfile('pl7-shots-');
const proc = spawn(exe, ['--headless=new', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1100,700', '--use-angle=d3d11', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
let ws;
try {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(file); i++) await sleep(100);
  const [port, path] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sid) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId: sid })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const ev = async ex => { const r = await s('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true, timeout: 180000 }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await s('Page.enable'); await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: 1100, height: 700, deviceScaleFactor: 2, mobile: false });
  await s('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('tanklook.scene',${JSON.stringify(JSON.stringify(scene))});localStorage.setItem('tanklook.swim','0');` });
  const wait = async (ex, lim = 180000) => { const t = Date.now(); while (Date.now() - t < lim) { try { if (await ev(ex)) return; } catch { } await sleep(200); } throw Error('timeout ' + ex.slice(0, 60) + ' state ' + await ev(`(()=>{const v=__gb.viewer,p=__p();return JSON.stringify({nb:v.needsBuild,rev:!!v.reveal,bh:v.buildHold,busy:p.busy,q:p.queued,up:p.uploads,inf:p.inFlight.length,calls:v.renderer.info.render.calls})})()`).catch(e => String(e))); };
  const idle = `(()=>{const v=__gb.viewer,p=__p();return !v.needsBuild&&!v.reveal&&!v.buildHold&&!p.busy&&!p.queued&&!p.uploads&&p.inFlight.length===0&&v.renderer.info.render.calls>0;})()`;

  const load0 = async (flag, w, h, mobile) => {
    await s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile });
    const u = new URL(base.href); if (flag) u.searchParams.set('roundstalk', flag);
    await s('Page.navigate', { url: u.href });
    await wait('!!window.__gb && !!__gb.viewer');
    await ev(`(async()=>{const {prebuildState}=await import('/src/render/items.ts');window.__p=prebuildState;})()`);
    await wait(idle, 90000);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close())`);
  };
  const load = async (...a) => { for (let k = 0; ; k++) { try { return await load0(...a); } catch (e) { if (k >= 2) throw e; console.log('load retry'); } } };
  const cams = [{ n: 'wide', az: 8, el: 6, zoom: 1 }, { n: 'close', az: 20, el: 8, zoom: 2.6 }];
  for (const dev of [{ n: 'desktop', w: 1100, h: 700, m: false }, { n: 'mobile', w: 412, h: 800, m: true }]) for (const flag of ['', '0']) {
    await load(flag, dev.w, dev.h, dev.m);
    for (const c of cams) {
      await ev(`(()=>{const st=__gb.store;st.cam(k=>{k.az=${c.az};k.el=${c.el};k.zoom=${c.zoom}},0);__gb.viewer.setSwim(false);__gb.viewer.setSway(false);__gb.viewer.dirty=true;})()`); await sleep(1500);
      const rc = JSON.parse(await ev(`(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0].getBoundingClientRect();return JSON.stringify({x:c.x,y:c.y,width:c.width,height:c.height,scale:1})})()`));
      const r = await s('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: rc });
      const f = join(outDir, `pl7-${TAG}-${dev.n}-${c.n}-${flag === '0' ? 'flat' : 'default'}.jpg`); writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('wrote', f);
    }
  }
  console.log('done');
} catch (e) { console.error(String(e?.stack ?? e)); process.exitCode = 1; }
finally { try { ws?.close(); } catch { } proc.kill(); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { } try { unlinkSync(LOCK); } catch { } }
