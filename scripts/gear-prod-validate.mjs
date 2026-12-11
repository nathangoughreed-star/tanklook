// PF2 A4 production validation of the gear3d `live` fix: drives a PRODUCTION build (VITE_GB_HANDLE=1, `vite preview`) through the real UI.
//   node scripts/gear-prod-validate.mjs --url http://127.0.0.1:5661/ --outdir <dir> [--second iwagumi]
// 1. Show > Equipment switch (the real toolbar) off / on: gear roots hidden / visible in the live scene; export PNG with gear off and on.
// 2. Compare (viewer.showPair, as Discover does) with two different tanks: BOTH viewports' gear roots hide / show with the same switch; export in pair state.
// PNGs are written to --outdir as <step>.png for a byte / pixel comparison between builds. Local servers only; take the heavy lock around it.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, platform } from 'node:os';
import { join } from 'node:path';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const base = new URL(opt('url', 'http://127.0.0.1:5661/')); if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('local only');
const outdir = opt('outdir', 'gear-prod'); mkdirSync(outdir, { recursive: true });
const first = readFileSync('src/examples/planted.json', 'utf8'), second = readFileSync(`src/examples/${opt('second', 'iwagumi')}.json`, 'utf8');
const exe = opt('browser', ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync));
const profile = tempProfile('ya-gear-'), sleep = ms => new Promise(r => setTimeout(r, ms)), timeoutMs = 120000;
const bargs = ['--headless=new', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,800'];
if (platform() === 'win32') bargs.push('--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization');
const proc = spawn(exe, [...bargs, 'about:blank'], { stdio: 'ignore' });
const report = { time: new Date().toISOString(), base: base.href, steps: {} }; let ws;
try {
  const file = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 200 && !existsSync(file); i++) await sleep(100);
  const [port, path] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sid) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId: sid })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const ev = async ex => { const r = await s('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true, timeout: timeoutMs }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await s('Page.enable'); await s('Runtime.enable'); await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await s('Page.addScriptToEvaluateOnNewDocument', { source: `if(location.origin===${JSON.stringify(base.origin)}){localStorage.setItem('tanklook.scene',${JSON.stringify(first)});localStorage.setItem('tanklook.swim','0');}` });
  await s('Page.navigate', { url: base.href });
  const wait = async (label, ex) => { const t = Date.now(); while (Date.now() - t < timeoutMs) { try { if (await ev(ex)) return; } catch { } await sleep(200); } throw Error('timeout ' + label); };
  await wait('app', '!!window.__gb && !!__gb.viewer');
  const quiet = `(()=>{const v=__gb.viewer;const c=v.renderer.info.render.calls;const ok=!v.needsBuild&&!v.reveal&&!v.buildHold&&c>0&&window.__lc===c;window.__lc=c;return ok;})()`;
  const settle = async () => { await wait('quiet', quiet); await sleep(1500); await wait('quiet2', quiet); await sleep(4000); };
  await ev(`(()=>{const v=__gb.viewer;v.setSwim(false);v.setSway(false);window.__roots=(i)=>{const r=[];v.vps[i]?.scene?.traverse(o=>{if(o.userData&&o.userData.gearPieces)r.push(o)});return {n:r.length,visible:r.filter(o=>o.visible).length};};
    window.__png=async(m)=>{const b=await v.exportPNG(m);const buf=await b.arrayBuffer();const h=await crypto.subtle.digest('SHA-256',buf);let bin='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=32768)bin+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return {sha:[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16),bytes:u.length,b64:btoa(bin)};};})()`);
  await settle();
  const png = async (name) => { const r = await ev(`__png(1)`); writeFileSync(join(outdir, name + '.png'), Buffer.from(r.b64, 'base64')); return { sha: r.sha, bytes: r.bytes }; };
  // the real toolbar: Show button, then the Equipment switch
  const switchEquip = async (want) => { // want: boolean (desired on state)
    await ev(`(()=>{const b=document.querySelector('[data-testid="show-btn"]');if(!b)throw Error('no show button');if(b.getAttribute('aria-expanded')!=='true')b.click();})()`); await sleep(300);
    const st = await ev(`(()=>{const t=[...document.querySelectorAll('[role="dialog"] button[role="switch"]')].find(x=>/Equipment/i.test(x.textContent));if(!t)throw Error('no Equipment switch');const was=t.getAttribute('aria-checked')==='true';if(was!==${want})t.click();return was;})()`);
    await sleep(600); await ev(`__gb.viewer.invalidate()`); await sleep(800); return st;
  };
  const roots = async (i) => ev(`__roots(${i})`);
  // 1. single viewport
  const single = {}; single.start = await roots(0); single.pngOn0 = await png('single-on');
  await switchEquip(false); single.afterOff = await roots(0); single.pngOff = await png('single-off');
  await switchEquip(true); single.afterOn = await roots(0); single.pngOn1 = await png('single-on-again');
  report.steps.single = single;
  // 2. compare: two different tanks, both viewports
  const cmp = {};
  await ev(`(()=>{const v=__gb.viewer;const a=__gb.store.scene.tanks[0];const b=structuredClone(a);b.light={...b.light,kelvin:(b.light.kelvin||6500)>5000?3500:9000,watts:(b.light.watts||50)*0.5};v.showPair([a,b],{info:['A','B']});})()`); await sleep(8000); cmp.flags = await ev(`(()=>{const v=__gb.viewer;return {needsBuild:v.needsBuild,reveal:!!v.reveal,buildHold:!!v.buildHold,calls:v.renderer.info.render.calls,vps:v.vps.map(p=>!!p.scene),pairShown:!!v.pairShown}})()`); await sleep(4000);
  cmp.start = [await roots(0), await roots(1)]; cmp.pngOn = await png('compare-on');
  await switchEquip(false); cmp.afterOff = [await roots(0), await roots(1)]; cmp.pngOff = await png('compare-off');
  await switchEquip(true); cmp.afterOn = [await roots(0), await roots(1)]; cmp.pngOn2 = await png('compare-on-again');
  await ev(`__gb.viewer.showPair(null)`); await sleep(8000); cmp.backToSingle = await roots(0);
  report.steps.compare = cmp;
  report.ok = single.start.n > 0 && single.afterOff.visible === 0 && single.afterOn.visible === single.afterOn.n && cmp.start.every(r => r.n > 0) && cmp.afterOff.every(r => r.visible === 0) && cmp.afterOn.every(r => r.visible === r.n) && single.pngOff.sha !== single.pngOn0.sha && cmp.pngOff.sha !== cmp.pngOn.sha;
  report.complete = true;
} catch (e) { report.error = String(e?.stack ?? e); process.exitCode = 1; console.error(report.error); }
finally { writeFileSync(join(outdir, 'result.json'), JSON.stringify(report, null, 2)); console.log(JSON.stringify({ ok: report.ok, error: report.error?.slice(0, 200) })); try { ws?.close(); } catch { } proc.kill(); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { } }
