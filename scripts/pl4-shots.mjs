// PL4 (R356): same tank, same camera, ?roundstalk off beside on. Dev server only (local).
//   node scripts/pl4-shots.mjs --url http://127.0.0.1:5742/ --scene research/chatgpt/data/PL4-stalks/pl4-rosette-scene.json --sha <sha> --out research/screens/PL4
// Writes <out>/closeup.jpg and <out>/front.jpg: left = flag off, right = ?roundstalk, each titled with the flag, build and URL.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const base = new URL(opt('url', 'http://127.0.0.1:5742/')), sha = opt('sha', 'dev'), outDir = opt('out', 'research/screens/PL4');
const scene = readFileSync(opt('scene', 'research/chatgpt/data/PL4-stalks/pl4-shots-scene.json'), 'utf8');
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('local only');
mkdirSync(outDir, { recursive: true });
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const profile = tempProfile('pl4-shots-'), sleep = ms => new Promise(r => setTimeout(r, ms));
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
  await s('Emulation.setDeviceMetricsOverride', { width: 1100, height: 700, deviceScaleFactor: 1, mobile: false });
  await s('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('tanklook.scene',${JSON.stringify(scene)});localStorage.setItem('tanklook.swim','0');` });
  const wait = async ex => { const t = Date.now(); while (Date.now() - t < 180000) { try { if (await ev(ex)) return; } catch { } await sleep(200); } throw Error('timeout ' + ex.slice(0, 60)); };
  const views = [{ name: 'closeup', cam: { az: 8, el: 2, zoom: 2.2 } }, { name: 'front', cam: { az: 12, el: 8, zoom: 1 } }];
  const shots = {};
  for (const flag of [false, true]) {
    const u = new URL(base.href); if (flag) u.searchParams.set('roundstalk', '1');
    await s('Page.navigate', { url: u.href });
    await wait('!!window.__gb && !!__gb.viewer');
    await ev(`(async()=>{const {prebuildState}=await import('/src/render/items.ts');window.__p=prebuildState;})()`);
    await wait(`(()=>{const v=__gb.viewer,p=__p();return !v.needsBuild&&!v.reveal&&!v.buildHold&&!p.busy&&!p.queued&&!p.uploads&&p.inFlight.length===0&&v.renderer.info.render.calls>0;})()`);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close())`);
    for (const v of views) {
      await ev(`(()=>{const st=__gb.store;st.cam(c=>{c.az=${v.cam.az};c.el=${v.cam.el};c.zoom=${v.cam.zoom}},0);__gb.viewer.setSwim(false);__gb.viewer.setSway(false);__gb.viewer.dirty=true;})()`);
      await sleep(1500);
      const rc = JSON.parse(await ev(`(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0].getBoundingClientRect();return JSON.stringify({x:c.x,y:c.y,width:c.width,height:c.height,scale:1})})()`));
      const r = await s('Page.captureScreenshot', { format: 'png', clip: rc });
      (shots[v.name] ??= {})[flag ? 'on' : 'off'] = r.data;
    }
  }
  // compose: left off, right on, each titled
  for (const v of views) {
    await s('Page.navigate', { url: 'about:blank' });
    const t = (flag) => `${flag ? 'ON ?roundstalk' : 'OFF default'} | ${sha} | ${v.name} | :5742/${flag ? '?roundstalk=1' : ''}`;
    const html = `(async()=>{const L=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=src});const a=await L('data:image/png;base64,${shots[v.name].off}'),b=await L('data:image/png;base64,${shots[v.name].on}');
      document.body.innerHTML='';const c=document.createElement('canvas');c.width=a.width*2+10;c.height=a.height+34;document.body.append(c);document.body.style.margin='0';const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(a,0,34);x.drawImage(b,a.width+10,34);x.fillStyle='#000';x.font='bold 11px sans-serif';x.fillText(${JSON.stringify(t(false))},6,22);x.fillText(${JSON.stringify(t(true))},a.width+16,22);return c.toDataURL('image/jpeg',0.82).split(',')[1];})()`;
    await sleep(300);
    const jpg = await ev(html);
    writeFileSync(join(outDir, v.name + '.jpg'), Buffer.from(jpg, 'base64'));
  }
  console.log('done');
} catch (e) { console.error(String(e?.stack ?? e)); process.exitCode = 1; }
finally { try { ws?.close(); } catch { } proc.kill(); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { } }
