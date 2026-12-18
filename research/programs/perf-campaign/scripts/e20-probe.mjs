// E2.0 handle-only probe (harness; no app code): positive arm-activation probe (e), memory ledger (d), first-interaction timing cold+warm (c),
// feature-level per-frame uniform alternation with A/A (a). Runs against a DEV server of the ER2 E1 branch (er2/e1-code, exposes __gb and __rsu).
//   node e20-probe.mjs --url http://127.0.0.1:5174/ --scene <scene.json> --arm "fx=roomshader" --out run.json [--frames 300]
// One invocation = one fresh headless Edge. Not covered (needs product code): (b) two-slot arm alternation, (a2) carrying cost (compile-out define).
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1]; };
const URL0 = opt('url'), SCENE = readFileSync(opt('scene'), 'utf8'), ARM = opt('arm', ''), OUT = opt('out'), FR = +opt('frames', 300), NV = process.argv.includes('--nvidia');
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'e20probe-')); let ws, proc; const res = { arm: ARM, scene: opt('scene'), at: new Date().toISOString() };
try {
  proc = spawn(exe, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...(NV ? ['--force_high_performance_gpu'] : []), 'about:blank'], { stdio: 'ignore' });
  const f = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 600 && !existsSync(f); i++) await sleep(100);
  const [port, path] = readFileSync(f, 'utf8').trim().split(/\r?\n/);
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); pend.get(m.id)?.(m); };
  const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId: sid } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sid);
  const ev = async (expression, aw = true) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: aw, returnByValue: true, timeout: 300000 }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'eval'); return r.result.result.value; };
  await s('Page.enable'); await s('Emulation.setDeviceMetricsOverride', { width: 1050, height: 850, deviceScaleFactor: 1, mobile: false });
  await s('Page.navigate', { url: URL0 }); await sleep(1500);
  await ev(`localStorage.clear(); localStorage.setItem('tanklook.scene', ${JSON.stringify(SCENE)}); localStorage.setItem('tanklook.swim','0'); localStorage.setItem('tanklook.sway','0'); 1`);
  const t0 = Date.now(); await s('Page.navigate', { url: URL0 + (ARM ? '?' + ARM : '') });
  for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(200); }
  for (let i = 0; i < 600; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild').catch(() => false)) break; await sleep(200); }
  for (let i = 0; i < 20; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(300); }
  res.loadToReadyMs = Date.now() - t0;
  res.hw = await ev(`(() => { const g = __gb.viewer.renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return { renderer: d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?', timer: !!g.getExtension('EXT_disjoint_timer_query_webgl2') }; })()`);
  // (c) first interaction, cold (first after load) then 5 warm: CDP mouse drag on the canvas; dt = pointerdown event timeStamp -> first render after the first pointermove
  await ev(`window.__fi = []; const cv = __gb.viewer.renderer.domElement; cv.addEventListener('pointerdown', e => { window.__cur = { t0: e.timeStamp, f0: __gb.viewer.renderer.info.render.frame, t1: null }; window.__fi.push(window.__cur); }, true);
    (function tick() { const c = window.__cur; if (c && c.t1 == null && __gb.viewer.renderer.info.render.frame > c.f0 + 1) c.t1 = performance.now(); requestAnimationFrame(tick); })(); 1`);
  const box = await ev(`(() => { const r = __gb.viewer.renderer.domElement.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  for (let k = 0; k < 6; k++) {
    await s('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y }); await s('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', buttons: 1, clickCount: 1 });
    for (let j = 1; j <= 6; j++) { await s('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x + j * 12, y: box.y, button: 'left', buttons: 1 }); await sleep(30); }
    await s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x + 72, y: box.y, button: 'left', buttons: 0, clickCount: 1 }); await sleep(900);
  }
  res.firstInteractionMs = (await ev('window.__fi.map(c => c.t1 == null ? null : +(c.t1 - c.t0).toFixed(1))', false)); // [0] = cold, rest warm
  // (e) positive activation probe
  res.activation = await ev(`(() => { const v = __gb.viewer, arms = {}, progs = v.renderer.info.programs?.length ?? null; for (const vp of v.vps ?? v.active ?? []) { const a = vp.scene?.userData?.roomArm ?? 'cur'; arms[a] = (arms[a] ?? 0) + 1; let rm = {}; vp.scene?.traverse(o => { const m = o.material; for (const mm of (Array.isArray(m) ? m : m ? [m] : [])) if (mm.userData?.room) rm[mm.userData.roomArm ?? 'cur'] = (rm[mm.userData.roomArm ?? 'cur'] ?? 0) + 1; }); arms.materials = rm; } const R = window.__rsu?.RSU; return { sceneArms: arms, programs: progs, rsuPresent: !!window.__rsu, uRsK: R ? R.uRsK.value.toArray() : null, uRsStd: R ? R.uRsStd.value : null, rsuActiveField: window.__rsu?.active ?? 'absent (needs product code; harness probe above used instead)' }; })()`);
  // (d) memory ledger: renderer.info.memory + computed texture bytes over the scene (unique textures, w*h*4*1.33 if mipmapped)
  res.ledger = await ev(`(() => { const v = __gb.viewer, seen = new Set(); let bytes = 0, n = 0; const add = t => { if (!t || seen.has(t)) return; seen.add(t); const im = t.image; const w = im?.width ?? im?.videoWidth ?? 0, h = im?.height ?? 0; bytes += w * h * 4 * (t.generateMipmaps ? 1.333 : 1); n++; };
    for (const vp of v.vps ?? v.active ?? []) vp.scene?.traverse(o => { const m = o.material; for (const mm of (Array.isArray(m) ? m : m ? [m] : [])) for (const k in mm) if (mm[k]?.isTexture) add(mm[k]); }); const i = v.renderer.info; return { geometries: i.memory.geometries, textures: i.memory.textures, sceneTextureObjects: n, sceneTextureMiB: +(bytes / 1048576).toFixed(2), programs: i.programs?.length ?? null, note: 'render-target bytes not included (not enumerable from the handle)' }; })()`);
  // (a) per-frame uniform alternation: cycle [on, off, off2, off3] (order flipped every other cycle); effect = on - off, A/A = off2 - off3; GPU timer query per draw
  res.alt = await ev(`(async () => { const v = __gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), R = window.__rsu?.RSU; if (!ext || !R) return { error: 'no timer ext or __rsu (not the ER2 E1 branch build)' };
    const k0 = R.uRsK.value.x, set = on => { R.uRsK.value.x = on ? k0 : 0; }, qs = [], N = ${FR};
    for (let i = 0; i < 120; i++) { v.invalidate?.(); v.draw(); await new Promise(r => requestAnimationFrame(r)); }
    for (let c = 0; c < N; c++) { const flip = c % 2, seq = flip ? ['off', 'on', 'off3', 'off2'] : ['on', 'off', 'off2', 'off3']; for (const st of seq) { set(st === 'on'); const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); v.invalidate?.(); v.draw(); gl.endQuery(ext.TIME_ELAPSED_EXT); qs.push({ st, c, q }); } if (c % 20 === 0) await new Promise(r => requestAnimationFrame(r)); }
    set(true); gl.finish(); await new Promise(r => setTimeout(r, 500)); const disj = gl.getParameter(ext.GPU_DISJOINT_EXT); const by = {}; let valid = 0;
    for (const { st, c, q } of qs) { if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { (by[c] ??= {})[st] = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; valid++; } }
    const eff = [], aa = []; for (const c of Object.values(by)) { if (c.on != null && c.off != null) eff.push(c.on - c.off); if (c.off2 != null && c.off3 != null) aa.push(c.off2 - c.off3); }
    const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; }; return { frames: qs.length, valid, disjoint: disj, effectMedianMs: med(eff), aaMedianMs: med(aa), effectN: eff.length, aaN: aa.length, effect: eff, aa }; })()`);
} catch (e) { res.error = String(e); } finally {
  try { ws?.close(); proc?.kill(); execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore' }); } catch {}
  await sleep(800); try { rmSync(profile, { recursive: true, force: true }); } catch {}
  writeFileSync(OUT, JSON.stringify(res)); console.log(OUT, res.error ?? 'ok');
}
