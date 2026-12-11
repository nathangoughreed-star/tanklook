// Counterbalanced multi-build A/B of viewer draw() CPU submission (PF2). Several local Vite dev servers (one per build) are opened
// as tabs of ONE headless browser; timing blocks of K animation-only draws are interleaved across the builds, and the block order
// is reversed every round (AB / BA ...), so slow drift on the shared machine hits every build alike.
//   node perf-ab.mjs --builds base=http://127.0.0.1:5641,a1=...,a2=...,both=... [--scenes planted,reef] [--rounds 12] [--block 15] [--out f.json]
// First build is the reference. Output: per scene and build, per-round block median, the ratio to the reference of the same round,
// pooled median / p95 of the frame times, and the count of valid frames. CPU draw submission only (not GPU time). Relative screening
// only: effects under ~10 % near 1.0 are inconclusive. Take scripts/lowprio.ps1 (heavy lock) around it.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, platform } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const builds = opt('builds', '').split(',').filter(Boolean).map(s => { const k = s.indexOf('='); return { name: s.slice(0, k), url: new URL(s.slice(k + 1)) }; });
if (builds.length < 2) throw Error('--builds name=url,name=url,...');
for (const b of builds) if (!['127.0.0.1', 'localhost'].includes(b.url.hostname)) throw Error('local dev servers only');
const names = opt('scenes', 'planted,reef,ss2-blackwater').split(',');
const rounds = Number(opt('rounds', '12')), K = Number(opt('block', '15')), timeoutMs = 180000, out = opt('out', 'perf-ab.json'), fn = opt('fn', 'draw'); // fn=lighting: ms per setLightUniforms call (A2's code path), 25 calls per sample
const raw = names.map(n => readFileSync(n.endsWith('.json') ? n : `src/examples/${n}.json`, 'utf8'));
const exe = opt('browser', process.env.BROWSER_EXE ?? ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync));
if (!exe) throw Error('Set BROWSER_EXE or --browser.');
const profile = tempProfile('ya-ab-');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bargs = ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,800'];
if (platform() === 'win32') bargs.push('--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization');
const proc = spawn(exe, [...bargs, 'about:blank'], { stdio: 'ignore' });
const report = { time: new Date().toISOString(), browser: exe, builds: builds.map(b => ({ name: b.name, url: b.url.href })), scenes: names, rounds, block: K, results: [] };
let ws;
const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const p95 = a => { const s = [...a].sort((x, y) => x - y); return s[Math.ceil(s.length * .95) - 1]; };
try {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(file); i++) await sleep(100);
  const [port, path] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sid) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId: sid })); });
  const tabs = [];
  for (const b of builds) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    const ev = async ex => { const r = await s('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true, timeout: timeoutMs }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.enable'); await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await s('Page.addScriptToEvaluateOnNewDocument', { source: `if(location.origin===${JSON.stringify(b.url.origin)}){localStorage.setItem('tanklook.scene',${JSON.stringify(raw[0])});localStorage.setItem('tanklook.swim','0');}` });
    await s('Page.navigate', { url: b.url.href });
    const wait = async ex => { const t = Date.now(); while (Date.now() - t < timeoutMs) { try { if (await ev(ex)) return; } catch (e) { } await sleep(200); } throw Error('timeout ' + ex.slice(0, 60)); };
    await wait('!!window.__gb && !!__gb.viewer');
    await ev(`(async()=>{const {parseScene}=await import('/src/scene/validate.ts');const {prebuildState}=await import('/src/render/items.ts');window.__ab={parseScene,prebuildState};})()`);
    const quiet = `(()=>{const v=__gb.viewer,p=__ab.prebuildState();return !v.needsBuild&&!v.reveal&&!v.buildHold&&!p.busy&&!p.queued&&!p.uploads&&p.inFlight.length===0&&v.renderer.info.render.calls>0;})()`;
    tabs.push({ b, ev, wait, quiet, s, targetId });
  }
  for (let si = 0; si < names.length; si++) {
    for (const t of tabs) {
      await send('Target.activateTarget', { targetId: t.targetId });
      await t.ev(`(()=>{const st=__gb.store;const {scene}=__ab.parseScene(${JSON.stringify(raw[si])});st.replace(scene);st.undoStack.length=0;st.redoStack.length=0;__gb.viewer.setSwim(false);__gb.viewer.setSway(false);})()`);
      await t.wait(t.quiet); await sleep(1000); await t.wait(t.quiet);
      await t.ev(`(()=>{const v=__gb.viewer;window.__ab.sizeCalls=0;const o=v.renderer.setSize;v.renderer.setSize=function(...a){window.__ab.sizeCalls++;return o.apply(this,a);};v.swim=true;v.sway=true;v.swimAuto=false;v.lastInput=-Infinity;v.dirty=false;v.resetRoam();v.draw();v.dirty=false;
        window.__ab.blk=(n)=>{const gl=v.renderer.getContext(),ts=[];for(let i=0;i<n;i++){gl.finish();v.swayT+=33;v.swayFrame=true;const t=performance.now();try{v.draw();}finally{v.swayFrame=false;}ts.push(performance.now()-t);}return ts;};window.__ab.blk(10);window.__ab.sizeCalls=0;})()`);
      if (fn === 'lighting') await t.ev(`(async()=>{const L=await import('/src/render/lighting.ts');const v=__gb.viewer;window.__ab.blk=(n)=>{const vp=v.vps[0],S=vp.S,ts=[];for(let i=0;i<n;i++){const t=performance.now();for(let j=0;j<25;j++)L.setLightUniforms(vp.T,S.light,S.lid,S.render.beams,S);ts.push((performance.now()-t)/25);}return ts;};window.__ab.blk(5);})()`);
    }
    const park = await send('Target.createTarget', { url: 'about:blank' }); await send('Target.activateTarget', { targetId: park.targetId }); await sleep(500); // no build tab stays in front
    const data = Object.fromEntries(builds.map(b => [b.name, []])); // per build: array of rounds -> frame times
    for (let r = 0; r < rounds; r++) {
      const order = r % 2 ? [...tabs].reverse() : tabs;
      for (const t of order) data[t.b.name].push(await t.ev(`window.__ab.blk(${K})`));
    }
    await send('Target.closeTarget', { targetId: park.targetId });
    const sizeCalls = {}; for (const t of tabs) sizeCalls[t.b.name] = await t.ev('window.__ab.sizeCalls');
    const ref = builds[0].name, res = { scene: names[si], sizeCalls, builds: {} };
    for (const b of builds) {
      const all = data[b.name].flat(), roundMed = data[b.name].map(median);
      const ratios = roundMed.map((m, i) => m / median(data[ref][i]));
      res.builds[b.name] = { validFrames: all.length, medianMs: median(all), p95Ms: p95(all), roundMedianMs: roundMed, roundRatioVsRef: ratios, medianRatio: median(ratios), meanLogBias: Math.exp(ratios.reduce((x, y) => x + Math.log(y), 0) / ratios.length), roundsBelow1: ratios.filter(x => x < 1).length };
    }
    report.results.push(res);
    console.log(names[si], sizeCalls, builds.map(b => `${b.name}: med ${res.builds[b.name].medianMs.toFixed(2)} p95 ${res.builds[b.name].p95Ms.toFixed(2)} ratio ${res.builds[b.name].medianRatio.toFixed(3)} (<1 in ${res.builds[b.name].roundsBelow1}/${rounds})`).join(' | '));
  }
  report.gpu = await tabs[0].ev(`(()=>{const gl=__gb.viewer.renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):null})()`);
  report.complete = true;
} catch (e) { report.error = String(e?.stack ?? e); process.exitCode = 1; console.error(report.error); }
finally { writeFileSync(out, JSON.stringify(report, null, 2) + '\n'); try { ws?.close(); } catch { } proc.kill(); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { } console.log('Report: ' + out); }
