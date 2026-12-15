// R369: flat | PL6 as approved (a worktree at 68f41a06b) | current branch, one sheet per plant, side view az 6 el 1, same camera. Picture only.
//   node scripts/r369-shots.mjs --mine http://127.0.0.1:5791/ --pl6 http://127.0.0.1:5792/ --sha <sha> --out research/screens/R369 [--only sword,ozelot,crypt]
import { tempProfile } from './lib/temp-profile.mjs';
import { browserSlot } from './lib/browser-lock.mjs';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const mine = new URL(opt('mine', 'http://127.0.0.1:5791/')), pl6 = new URL(opt('pl6', 'http://127.0.0.1:5792/')), sha = opt('sha', 'dev'), outDir = opt('out', 'research/screens/R369');
const only = opt('only', 'sword,ozelot,crypt').split(',');
const scene = JSON.parse(readFileSync('research/chatgpt/data/PL4-stalks/pl4-shots-scene.json', 'utf8'));
scene.tanks[0].fish = [];
for (const u of [mine, pl6]) if (!['127.0.0.1', 'localhost'].includes(u.hostname)) throw Error('local only');
mkdirSync(outDir, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const release = await browserSlot('R369');
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const profile = tempProfile('r369-shots-');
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
  const load0 = async flag => {
    const u = new URL((flag === 'pl6' ? pl6 : mine).href); if (flag === 'pl6') u.searchParams.set('roundstalk', '1'); if (flag === 'flat') u.searchParams.set('roundstalk', '0');
    await s('Page.navigate', { url: u.href });
    await wait('!!window.__gb && !!__gb.viewer');
    await ev(`(async()=>{const {prebuildState}=await import('/src/render/items.ts');window.__p=prebuildState;})()`);
    await wait(idle, 60000);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close())`);
  };
  const load = async flag => { for (let k = 0; ; k++) { try { return await load0(flag); } catch (e) { if (k >= 2) throw e; console.log('load retry', flag); } } };
  await load('flat');
  const presets = await ev(`(async()=>{const m=await import('/src/art/plants.ts');return Object.entries(m.PLANT3D).filter(([k,v])=>v.leaf&&v.leaf.pet>0).map(([k,v])=>({k,len:v.grow?.len??[100,300]}))})()`);
  const ORDER = ['sword', 'ozelot', 'crypt'];
  const rank = k => { const i = ORDER.indexOf(k); return i < 0 ? 99 : i; };
  const sel = presets.filter(p => !only || only.includes(p.k)).sort((a, b) => rank(a.k) - rank(b.k));
  const sizeOf = p => Math.round(Math.max(120, Math.min(400, Math.sqrt(p.len[0] * p.len[1]))));
  const BASE = true; // extra: the bottom ~40 % of the plant (where the stalks are), same camera as the side view
  const views = [{ name: 'side', cam: { az: +opt('az', 6), el: +opt('el', 1) } }];
  const zoomOf = p => Math.max(1.5, Math.min(3, 1.5 * 300 / sizeOf(p))) * ({ sword: 1.6, ozelot: 1.25 } [p.k] ?? 1.0);
  const setCam = async (v, z) => { await ev(`(()=>{const st=__gb.store;st.cam(c=>{c.az=${v.cam.az};c.el=${v.cam.el};c.zoom=${z}},0);__gb.viewer.setSwim(false);__gb.viewer.setSway(false);__gb.viewer.dirty=true;})()`); await sleep(1200); };
  const shot = async () => { const rc = JSON.parse(await ev(`(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0].getBoundingClientRect();return JSON.stringify({x:c.x,y:c.y,width:c.width,height:c.height,scale:1})})()`)); return (await s('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip: rc })).data; };
  const setItems = async (p, on) => { await ev(`__gb.store.edit(t=>{t.items=${on ? `[{id:8,kind:'plant',variant:'${p.k}',seed:174624431,x:451,depth:222,lift:0,yaw:0,pitch:0,tilt:0,size:${sizeOf(p)}}]` : '[]'};})`); await sleep(900); await wait(idle); await sleep(600); };
  const boxOf = async (aB64, bB64) => ev(`(async()=>{const L=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=src});const a=await L('data:image/jpeg;base64,${aB64}'),b=await L('data:image/jpeg;base64,${bB64}');
    const w=a.width,h=a.height,mk=i=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,w,h).data};const A=mk(a),B=mk(b);
    const col=new Int32Array(w),row=new Int32Array(h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>60){col[x]++;row[y]++;}}
    let x0=0,x1=w-1,y0=0,y1=h-1;while(x0<w&&col[x0]<3)x0++;while(x1>0&&col[x1]<3)x1--;while(y0<h&&row[y0]<3)y0++;while(y1>0&&row[y1]<3)y1--;return {x0,x1,y0,y1,w,h};})()`);
  const boxes = {}, imgs = {}, v = views[0];
  for (const flag of ['flat', 'pl6', 'mine']) {
    await load(flag);
    for (const p of sel) {
      await setCam(v, zoomOf(p));
      const key = p.k;
      if (flag === 'flat') { await setItems(p, false); const empty = await shot(); await setItems(p, true); const withP = await shot(); boxes[key] = await boxOf(empty, withP); (imgs[key] ??= {}).flat = withP; }
      else { await setItems(p, true); imgs[key][flag] = await shot(); }
      console.log(flag.padEnd(5), key, flag === 'flat' ? JSON.stringify(boxes[key]) : '');
    }
  }
  writeFileSync(join(outDir, 'boxes.json'), JSON.stringify({ sha, boxes, presets: sel.map(p => ({ ...p, size: sizeOf(p), zoom: +zoomOf(p).toFixed(2) })) }, null, 1));
  await s('Page.navigate', { url: 'about:blank' }); await sleep(300);
  const CELL = 480, HDR = 22;
  for (const p of sel) {
    const im = imgs[p.k], bx = boxes[p.k];
    const jpg = await ev(`(async()=>{const L=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=src});const im=${JSON.stringify(im)},bx=${JSON.stringify(bx)},CELL=${CELL},HDR=${HDR};
      const names=[['flat','FLAT (off)'],['pl6','PL6 as approved (68f41a06b)'],['mine','R369 branch (default)']],imgs=await Promise.all(names.map(n=>L('data:image/jpeg;base64,'+im[n[0]])));
      const c=document.createElement('canvas');c.width=CELL*3+12;c.height=HDR*3+CELL*2;document.body.innerHTML='';document.body.style.margin='0';document.body.append(c);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
      x.fillStyle='#000';x.font='bold 13px sans-serif';x.fillText('R369 ${p.k}: side-on (az ${v.cam.az}, el ${v.cam.el}) | top row whole plant, bottom row stalks close-up | ${sha}',6,16);
      const cx=(bx.x0+bx.x1)/2,cy=(bx.y0+bx.y1)/2,big=Math.min(Math.max(bx.x1-bx.x0,bx.y1-bx.y0)*1.08,bx.w,bx.h),sm=Math.max(bx.x1-bx.x0,bx.y1-bx.y0)*0.38;
      const crop=(sd,cyy)=>{sd=Math.min(sd,bx.w,bx.h);return [Math.max(0,Math.min(bx.w-sd,cx-sd/2)),Math.max(0,Math.min(bx.h-sd,cyy-sd/2)),sd]};
      const C1=crop(big,cy),C2=crop(sm,bx.y1-sm*0.55);
      for(let k=0;k<3;k++){x.fillText(names[k][1],6+k*(CELL+6),HDR+14);
        x.drawImage(imgs[k],C1[0],C1[1],C1[2],C1[2],k*(CELL+6),HDR+18,CELL,CELL);
        x.drawImage(imgs[k],C2[0],C2[1],C2[2],C2[2],k*(CELL+6),HDR+18+CELL,CELL,CELL);}
      return c.toDataURL('image/jpeg',0.9).split(',')[1];})()`);
    const f = join(outDir, `r369-${p.k}${opt('suffix', '')}.jpg`); writeFileSync(f, Buffer.from(jpg, 'base64')); console.log('wrote', f);
  }
  console.log('done');
} catch (e) { console.error(String(e?.stack ?? e)); process.exitCode = 1; }
finally { try { ws?.close(); } catch { } proc.kill(); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch { } release(); }
