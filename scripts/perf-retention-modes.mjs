// A4 retention investigation (PF2): post-GC retention under four controlled workloads, one page, one server.
//   node scripts/perf-retention-modes.mjs --url http://127.0.0.1:5651/ --mode rotate|reload|pair|idle [--cycles 6] [--scenes a,b,c,d,e,f]
//        [--idle-ms 25000] [--keep-history] [--prod] [--snapshot 2,6 --snapdir <dir>] --out f.json
// A cycle ends at a settled return to the reference scene (scenes[0]) and takes a checkpoint: post-GC JS heap, backing storage, DOM
// counters, renderer geometry/texture/program counts, live-instance counts of the main object kinds (Runtime.queryObjects), and
// the byte total of live ArrayBuffers. Modes (same number of loads per cycle except idle/pair):
//   rotate: load scenes 1..n-1 then the reference (the original harness cycle).   reload: the reference scene loaded n times.
//   pair:   reference + scene 1 only.   idle: no scene change, wait --idle-ms (harness / CDP / dev-server control).
// --prod: page served by `vite preview` of a VITE_GB_HANDLE=1 build; the dev-only imports are unavailable, so scenes load with
// JSON.parse + store.replace (no validator) and "quiet" means no build/reveal/hold plus a stable draw-call count. Local servers only.
// Take scripts/lowprio.ps1 (the heavy lock) around it; one run at a time.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, createWriteStream } from 'node:fs';
import { tmpdir, platform } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const flag = n => args.includes('--' + n);
const base = new URL(opt('url', 'http://127.0.0.1:5173/'));
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('local servers only');
const mode = opt('mode', 'rotate'), cycles = Number(opt('cycles', '6')), idleMs = Number(opt('idle-ms', '25000')), prod = flag('prod'), keepHistory = flag('keep-history');
const names = opt('scenes', 'planted,iwagumi,ss2-blackwater,reef,ss2-clownnano,betta-bowl').split(',');
const snapAt = (opt('snapshot', '') || '').split(',').filter(Boolean).map(Number), snapDir = opt('snapdir', '');
const out = opt('out', 'perf-retention-modes.json'), timeoutMs = 240000, settleMs = 1000;
const raw = names.map(n => readFileSync(n.endsWith('.json') ? n : `src/examples/${n}.json`, 'utf8'));
const exe = opt('browser', process.env.BROWSER_EXE ?? ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync));
if (!exe) throw Error('Set BROWSER_EXE or --browser.');
const profile = mkdtempSync(join(tmpdir(), 'ya-ret2-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bargs = ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,800', '--js-flags=--expose-gc'];
if (platform() === 'win32') bargs.push('--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization');
const proc = spawn(exe, [...bargs, 'about:blank'], { stdio: 'ignore' });
const report = { time: new Date().toISOString(), mode, cycles, prod, keepHistory, idleMs, base: base.href, scenes: names, browser: exe, records: [] };
let ws;
try {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(file); i++) await sleep(100);
  const [port, path] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(), chunks = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data), p = pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(Error(m.error.message)) : p.res(m.result); } else if (m.method === 'HeapProfiler.addHeapSnapshotChunk') chunks.get('w')?.write(m.params.chunk); else if (m.method === 'Runtime.exceptionThrown') (report.pageErrors ??= []).push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
  const send = (method, params = {}, sid) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId: sid })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const ev = async (ex, ro = true) => { const r = await s('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: ro, timeout: timeoutMs }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return ro ? r.result.value : r.result; };
  await s('Page.enable'); await s('Runtime.enable'); await s('HeapProfiler.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await s('Page.addScriptToEvaluateOnNewDocument', { source: `if(location.origin===${JSON.stringify(base.origin)}){localStorage.setItem('tanklook.scene',${JSON.stringify(raw[0])});localStorage.setItem('tanklook.swim','0');}` });
  await s('Page.navigate', { url: base.href });
  const wait = async (label, ex) => { const t = Date.now(); while (Date.now() - t < timeoutMs) { try { if (await ev(ex)) return; } catch (e) { } await sleep(200); } throw Error('timeout ' + label); };
  await wait('app handle', '!!window.__gb && !!__gb.viewer');
  if (!prod) await ev(`(async()=>{const {parseScene}=await import('/src/scene/validate.ts');const {prebuildState}=await import('/src/render/items.ts');window.__ret={parseScene,prebuildState};})()`);
  else await ev(`window.__ret={parseScene:null,prebuildState:null}`);
  await ev(`(()=>{__gb.viewer.setSwim(false);__gb.viewer.setSway(false);})()`);
  const quiet = prod
    ? `(()=>{const v=__gb.viewer;const c=v.renderer.info.render.calls;const ok=!v.needsBuild&&!v.reveal&&!v.buildHold&&c>0&&window.__lastCalls===c;window.__lastCalls=c;return ok;})()`
    : `(()=>{const v=__gb.viewer,p=__ret.prebuildState();return !v.needsBuild&&!v.reveal&&!v.buildHold&&!p.busy&&!p.queued&&!p.uploads&&p.inFlight.length===0&&v.renderer.info.render.calls>0;})()`;
  const settle = async () => { await wait('quiet', quiet); await sleep(settleMs); await wait('quiet2', quiet); if (prod) await sleep(4000); };
  async function load(i) {
    await ev(`(()=>{const st=__gb.store;const raw=${JSON.stringify(raw[i])};const scene=__ret.parseScene?__ret.parseScene(raw).scene:JSON.parse(raw);st.replace(scene);${keepHistory ? '' : 'st.undoStack.length=0;st.redoStack.length=0;'}})()`);
    await settle();
  }
  report.gpu = await ev(`(()=>{const gl=__gb.viewer.renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):null})()`);
  await settle(); // the first build must exist before prototypes are read from its scene
  // live-instance counts by prototype found from live objects (no three import needed)
  await ev(`(()=>{const v=__gb.viewer,P={};const walk=(o,name)=>{for(let p=o;p;p=Object.getPrototypeOf(p))if(p.constructor&&p.constructor.name===name)return p;};
    let mesh,mat,geo,tex;v.vps[0].scene.traverse(o=>{if(!mesh&&o.isMesh){mesh=o;mat=o.material.map?o.material:Array.isArray(o.material)?o.material[0]:o.material;geo=o.geometry;}if(!tex&&o.material&&o.material.map)tex=o.material.map;});
    if(!tex){v.vps[0].scene.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k in m)if(!tex&&m[k]&&m[k].isTexture)tex=m[k];});}
    P.Object3D=walk(mesh,'Object3D');P.Material=walk(mat,'Material');P.BufferGeometry=walk(geo,'BufferGeometry');if(tex)P.Texture=walk(tex,'Texture');
    P.Canvas=HTMLCanvasElement.prototype;P.Image=HTMLImageElement.prototype;P.ImageBitmap=typeof ImageBitmap!=='undefined'?ImageBitmap.prototype:null;P.ArrayBuffer=ArrayBuffer.prototype;P.Map=Map.prototype;P.Set=Set.prototype;P.Promise=Promise.prototype;P.Function=Function.prototype;
    window.__protos=P;})()`);
  async function counts() {
    const out = {};
    for (const k of ['Object3D', 'Material', 'BufferGeometry', 'Texture', 'Canvas', 'Image', 'ImageBitmap', 'ArrayBuffer', 'Map', 'Set', 'Promise']) {
      try {
        const p = await ev(`window.__protos.${k}||null`, false); if (!p.objectId) { out[k] = null; continue; }
        const q = await s('Runtime.queryObjects', { prototypeObjectId: p.objectId });
        const r = await s('Runtime.callFunctionOn', { objectId: q.objects.objectId, functionDeclaration: k === 'ArrayBuffer' ? 'function(){let n=0,b=0;for(const x of this){n++;b+=x.byteLength;}return [n,b];}' : 'function(){return [this.length,0];}', returnByValue: true });
        out[k] = r.result.value[0]; if (k === 'ArrayBuffer') out.ArrayBufferBytes = r.result.value[1];
        await s('Runtime.releaseObject', { objectId: q.objects.objectId });
      } catch (e) { out[k] = 'err'; }
    }
    return out;
  }
  const t0 = Date.now();
  async function checkpoint(cycle) {
    await s('HeapProfiler.collectGarbage'); await ev('globalThis.gc&&gc()'); await s('HeapProfiler.collectGarbage');
    const heap = await s('Runtime.getHeapUsage'), dom = await s('Memory.getDOMCounters').catch(() => null);
    const st = await ev(`(()=>{const v=__gb.viewer,r=v.renderer,i=r.info;return {gpuGeometries:i.memory.geometries,gpuTextures:i.memory.textures,programs:i.programs?.length??null,drawCalls:i.render.calls,triangles:i.render.triangles,undo:__gb.store.undoStack?.length,redo:__gb.store.redoStack?.length}})()`);
    const row = { cycle, tSec: Math.round((Date.now() - t0) / 1000), heapMiB: +(heap.usedSize / 1048576).toFixed(2), backingMiB: heap.backingStorageSize != null ? +(heap.backingStorageSize / 1048576).toFixed(2) : null, dom, ...st, counts: await counts() };
    report.records.push(row); console.log(JSON.stringify(row));
    if (snapAt.includes(cycle) && snapDir) {
      const f = join(snapDir, `${mode}-c${cycle}.heapsnapshot`); chunks.set('w', createWriteStream(f));
      await s('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); await new Promise(r => chunks.get('w').end(r)); chunks.delete('w'); report.snapshots = [...(report.snapshots ?? []), f];
    }
  }
  await load(0); await checkpoint(0);
  for (let c = 1; c <= cycles; c++) {
    if (mode === 'rotate') { for (let i = 1; i < names.length; i++) await load(i); await load(0); }
    else if (mode === 'reload') { for (let i = 0; i < names.length; i++) await load(0); }
    else if (mode === 'pair') { await load(1); await load(0); }
    else if (mode === 'probe') { // dev only: does setGearShown still reach the live gear meshes of every loaded scene?
      for (let i = 0; i < names.length; i++) { await load(i); (report.gearProbe ??= []).push({ scene: names[i], ...(await ev(`(async()=>{const G=await import('/src/render/gear3d.ts');const v=__gb.viewer;const m=[];v.vps[0].scene.traverse(o=>{if(o.userData&&o.userData.gearPieces)m.push(o)});const was=G.gearShown();G.setGearShown(false);const off=m.filter(o=>!o.visible).length;G.setGearShown(true);const on=m.filter(o=>o.visible).length;G.setGearShown(was);return {gearRoots:m.length,hiddenWhenOff:off,visibleWhenOn:on};})()`)) }); }
    }
    else if (mode === 'idle') { await sleep(idleMs); }
    else throw Error('mode?');
    await checkpoint(c);
  }
  report.complete = true;
} catch (e) { report.error = String(e?.stack ?? e); process.exitCode = 1; console.error(report.error); }
finally { writeFileSync(out, JSON.stringify(report, null, 2) + '\n'); try { ws?.close(); } catch { } proc.kill(); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { } console.log('Report: ' + out); }
