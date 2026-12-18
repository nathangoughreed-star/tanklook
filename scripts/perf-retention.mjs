// Single-page, repeated-scene retention and animation CPU benchmark. Run against a LOCAL Vite dev server.
// Node 22+, no npm dependencies beyond the app. Never run against a real visitor's browser/profile.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, platform } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args[i+1]; };
const base = new URL(opt('url', 'http://127.0.0.1:5173/'));
if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname) || !['http:', 'https:'].includes(base.protocol)) throw Error('Use a local Vite dev server.');
const names = opt('scenes', 'planted,iwagumi,ss2-blackwater,reef,ss2-clownnano,betta-bowl').split(',');
const rounds = Number(opt('rounds', '3')), frames = Number(opt('frames','60'));
const settleMs = Number(opt('settle-ms','1000')), timeoutMs = Number(opt('timeout-ms','180000'));
if (names.length < 2 || !Number.isInteger(rounds) || rounds < 2 || !Number.isInteger(frames) || frames < 0 || !Number.isFinite(settleMs) || settleMs < 0 || !Number.isFinite(timeoutMs) || timeoutMs <= 0) throw Error('Need >=2 scenes and rounds; frames >=0; valid settle/timeout values.');
const paths = names.map(n => n.endsWith('.json') ? n : `src/examples/${n}.json`);
const raw = paths.map(p => readFileSync(p,'utf8'));
const candidates = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const exe = opt('browser',process.env.BROWSER_EXE ?? candidates.find(existsSync));
if (!exe) throw Error('Set BROWSER_EXE or --browser.');
const profile = tempProfile('ya-retention-');
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const git = (...a) => { try { return execFileSync('git',a,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(); } catch { return null; } };
const report = { commit:git('rev-parse','HEAD'), dirty:git('status','--porcelain','--','src','test'), time:new Date().toISOString(), browser:exe, base:base.href, rounds,frames,settleMs,scenes:paths, records:[], timings:[] };
const browserArgs=['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--remote-debugging-port=0',`--user-data-dir=${profile}`];
if (platform()==='win32') browserArgs.push('--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu-rasterization');
const proc = spawn(exe,[...browserArgs,'about:blank'],{stdio:'ignore'});
let launchError; proc.on('error', e => { launchError=e; });
let ws, send, sessionId;
const out = opt('out','perf-retention.json');
try {
  const file = join(profile,'DevToolsActivePort');
  // Edge's launcher process can exit 0 while the real (headless) browser keeps running under the same --user-data-dir (W2 2026-12-17: two attempts died here with 'Browser exited 0' and left live browsers). Only a NON-zero exit is a launch failure; wait up to 60 s for the DevToolsActivePort file.
  for(let i=0;i<600&&!existsSync(file);i++) { if(launchError) throw launchError; if(proc.exitCode!==null && proc.exitCode!==0) throw Error(`Browser exited ${proc.exitCode}`); await sleep(100); }
  if(!existsSync(file)) throw Error('Browser never wrote DevToolsActivePort (launcher exit '+proc.exitCode+')');
  const [port, path] = readFileSync(file,'utf8').trim().split(/\r?\n/);
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let id=0; const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data), p=pending.get(m.id);if(!p){if(m.method==='Runtime.exceptionThrown'){(report.pageErrors??=[]).push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);}return;}pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);};
  ws.onclose=()=>{for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('CDP closed'));}pending.clear();};
  send=(method,params={},sid)=>new Promise((resolve,reject)=>{const i=++id; const timer=setTimeout(()=>{pending.delete(i);reject(Error(`CDP timeout: ${method}`));},timeoutMs+5000);pending.set(i,{resolve,reject,timer});ws.send(JSON.stringify({id:i,method,params,sessionId:sid}));});
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  ({sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}));
  const s=(method,params)=>send(method,params,sessionId);
  const ev=async expression=>{const r=await s('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,timeout:timeoutMs});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
  await s('Page.enable');await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await s('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin===${JSON.stringify(base.origin)}){localStorage.setItem('tanklook.scene',${JSON.stringify(raw[0])});localStorage.setItem('tanklook.swim','0');localStorage.setItem('tanklook.sway','0');}`});
  const navigation=await s('Page.navigate',{url:base.href}); if(navigation.errorText)throw Error(`Navigation failed: ${navigation.errorText}`);
  const wait=async (label,expr)=>{const start=Date.now();while(Date.now()-start<timeoutMs){try{if(await ev(expr))return;}catch(e){if(!/context|Cannot find|navigation/i.test(String(e)))throw e;}await sleep(200);}throw Error(`Timed out waiting for ${label}`);};
  await wait('app handle','!!window.__gb && !!__gb.viewer');
  await ev(`(async()=>{const {parseScene}=await import('/src/scene/validate.ts');const {prebuildState}=await import('/src/render/items.ts');window.__retention={parseScene,prebuildState};__gb.viewer.setSwim(false);__gb.viewer.setSway(false);window.__fx?.time(12);return true;})()`);
  const quiet=`(()=>{const v=__gb.viewer,p=__retention.prebuildState();return !v.needsBuild&&!v.reveal&&!v.buildHold&&!p.busy&&!p.queued&&!p.uploads&&p.inFlight.length===0&&v.renderer.info.render.calls>0;})()`;
  const settle=async()=>{await wait('scene and plant worker',quiet);await sleep(settleMs);await wait('settled scene',quiet);};
  await settle();
  // Use the real validator on every fixture; do not assume old examples use today's schema.
  report.fixtures=await ev(`(()=>${JSON.stringify(raw)}.map((raw,i)=>{const {scene,warnings}=__retention.parseScene(raw);return {index:i,species:[...new Set(scene.tanks.flatMap(t=>t.fish.map(f=>f.species)))],fish:scene.tanks.reduce((n,t)=>n+t.fish.length,0),items:scene.tanks.reduce((n,t)=>n+t.items.length,0),warnings};}))()`);
  report.uniqueSpecies=[...new Set(report.fixtures.flatMap(x=>x.species))].sort();
  report.gpu=await ev(`(()=>{const gl=__gb.viewer.renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return {vendor:x?gl.getParameter(x.UNMASKED_VENDOR_WEBGL):null,renderer:x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):null,version:gl.getParameter(gl.VERSION)};})()`);
  // Benchmark-only removal of intentional undo retention. No application source or user's profile changed.
  async function load(index){
    await ev(`(()=>{const st=__gb.store;const {scene}=__retention.parseScene(${JSON.stringify(raw[index])});st.replace(scene);if(!Array.isArray(st.undoStack)||!Array.isArray(st.redoStack))throw Error('Store history layout changed; update benchmark');st.undoStack.length=0;st.redoStack.length=0;st.loadDepth=0;return true;})()`);
    await settle();
  }
  async function checkpoint(round,index){
    await s('HeapProfiler.collectGarbage');
    const heap=await s('Runtime.getHeapUsage'), dom=await s('Memory.getDOMCounters').catch(()=>null);
    const stats=await ev(`(()=>{const v=__gb.viewer,r=v.renderer,info=r.info,geos=new Set(),textures=new Set(),buffers=new Set();let activeGeometryBytes=0;
      function add(a){const b=a?.array?.buffer??a?.data?.array?.buffer;if(b&&!buffers.has(b)){buffers.add(b);activeGeometryBytes+=b.byteLength;}}
      for(const vp of v.vps)vp.scene?.traverse(o=>{const g=o.geometry;if(g&&!geos.has(g)){geos.add(g);for(const a of Object.values(g.attributes))add(a);add(g.index);for(const xs of Object.values(g.morphAttributes??{}))for(const a of xs)add(a);}for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[]))for(const val of Object.values(m))if(val?.isTexture)textures.add(val);});
      return {gpuGeometries:info.memory.geometries,gpuTextures:info.memory.textures,programs:info.programs?.length??null,activeGeometries:geos.size,activeMaterialTextures:textures.size,activeGeometryBytes,drawCalls:info.render.calls,triangles:info.render.triangles,worker:__retention.prebuildState(),history:__gb.store.snapshotAll().undo.length};})()`);
    const row={round,scene:names[index],index,heapUsedBytes:heap.usedSize,heapTotalBytes:heap.totalSize,embedderHeapUsedBytes:heap.embedderHeapUsedSize??null,backingStorageBytes:heap.backingStorageSize??null,dom,...stats};
    report.records.push(row); console.log(JSON.stringify(row));
  }
  async function animation(index){
    if(!frames)return;
    const row=await ev(`(async()=>{const v=__gb.viewer,r=v.renderer,gl=r.getContext(),original=r.setSize;let sizeCalls=0; r.setSize=function(...a){sizeCalls++;return original.apply(this,a);};
      const times=[],warm=10; const old={swim:v.swim,sway:v.sway,swimAuto:v.swimAuto,lastInput:v.lastInput};
      try{v.swim=true;v.sway=true;v.swimAuto=false;v.lastInput=-Infinity;v.dirty=false;v.resetRoam();v.draw();v.dirty=false;
        for(let i=0;i<warm+${frames};i++){await new Promise(requestAnimationFrame);gl.finish();if(i===warm)sizeCalls=0;v.swayT+=33;v.swayFrame=true;const t=performance.now();try{v.draw();}finally{v.swayFrame=false;}const dt=performance.now()-t;gl.finish();if(i>=warm)times.push(dt);}
      }finally{r.setSize=original;v.swim=old.swim;v.sway=old.sway;v.swimAuto=old.swimAuto;v.lastInput=old.lastInput;v.invalidate();}
      times.sort((a,b)=>a-b);return {frames:times.length,medianMs:times[Math.floor(times.length/2)],p95Ms:times[Math.ceil(times.length*.95)-1],sizeCalls,rawMs:times,drawCalls:r.info.render.calls,triangles:r.info.render.triangles};})()`);
    report.timings.push({scene:names[index],...row});console.log('ANIMATION',JSON.stringify(report.timings.at(-1)));
    await settle();
  }
  // Start the first measurement after the same explicit load path as subsequent reference returns.
  await load(0);await checkpoint(0,0);await animation(0);
  for(let round=1;round<=rounds;round++){
    for(let i=1;i<names.length;i++){await load(i);await checkpoint(round,i);if(round===1)await animation(i);}
    await load(0);await checkpoint(round,0);
  }
  report.referenceReturns=report.records.filter(x=>x.index===0);
  report.complete=true;
} catch(e){report.error=String(e?.stack??e);process.exitCode=1;console.error(report.error);}
finally{
  writeFileSync(out,JSON.stringify(report,null,2)+'\n');
  if(send&&ws?.readyState===1){try{await Promise.race([send('Browser.close'),sleep(1500)]);}catch{}}
  ws?.close();proc.kill();try{if(process.platform==='win32')execFileSync('powershell',['-NoProfile','-Command',`Get-CimInstance Win32_Process -Filter "Name='msedge.exe' or Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${profile.replace(/'/g,"''")}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`],{stdio:'ignore'});}catch{}await sleep(500);try{rmSync(profile,{recursive:true,force:true});}catch{}
  console.log(`Report: ${out}`);
}
