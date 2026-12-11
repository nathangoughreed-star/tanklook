// PX2 (R295): pixel parity of the frosted-film transmission fix. One fresh Edge per dist. Frame A = iwagumi loaded fresh; frame B = iwagumi after planted -> iwagumi through store.replace (the rebuild
// path that disposes the old scene), compared pixel by pixel inside the page (gl.readPixels right after draw, swim and sway off, fx clock frozen); also an FNV hash of frame A so two dists can be compared.
//   node scripts/px2-frost-parity.mjs --dist dist-fix [--out file.json] [--scenes planted,iwagumi]
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-px1'), CYC = +opt('cycles', 12), OUT = opt('out', 'research/chatgpt/data/PX2-rotate/rotate-pf2-6scenes.json');
const names = opt('scenes', 'planted,iwagumi,ss2-blackwater,reef,ss2-clownnano,betta-bowl').split(',');
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(dirname(OUT), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const raw = names.map(n => readFileSync(n.endsWith('.json') ? n : `src/examples/${n}.json`, 'utf8'));
const profile = tempProfile('pxr-');
reapOnExit(profile);
const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
const qq = s => (/[ ()]/.test(s) ? `"${s}"` : s);
spawn('cmd.exe', ['/d', '/s', '/c', `"start "" /affinity ${MASK} /HIGH /B ${qq(exe)} ${args.map(qq).join(' ')}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
let ws = null; const report = { tool: 'px2-frost-parity', dist: DIST, when: new Date().toISOString() };
try {
  const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const ev = async (expression, timeout = 240000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const wait = async (label, expr, ms = 240000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(expr)) return; } catch (e) { if (!/context|Cannot find|navigation/i.test(String(e))) throw e; } await sleep(250); } throw new Error('timeout waiting for ' + label); };
  const [pl, iw] = [raw[0], raw[1]];
  await s('Page.navigate', { url: base }); await sleep(1500);
  await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(iw)}); localStorage.setItem('tanklook.swim','0'); localStorage.setItem('tanklook.sway','0'); 1`);
  await s('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()` });
  await s('Page.navigate', { url: base + '?x=1' }); await sleep(1500);
  await wait('app', '!!window.__gb && !!__gb.viewer && !!__gb.store.scene && __gb.store.scene.tanks.length > 0 && __gb.viewer.renderer.info.render.calls > 0');
  await ev(`(() => { __gb.viewer.setSwim(false); __gb.viewer.setSway(false); __gb.viewer.adaptive = false; if (window.__fx) __fx.time(1); })()`);
  const quiet = `(() => { const v = __gb.viewer, c = v.renderer.info.render.calls, ok = !v.needsBuild && !v.reveal && !v.buildHold && c > 0 && window.__lastCalls === c; window.__lastCalls = c; return ok; })()`;
  const settle = async () => { await wait('quiet', quiet); await sleep(1000); await wait('quiet2', quiet); await sleep(4000); };
  const SHOT = `(() => { const v = __gb.viewer, gl = v.renderer.getContext(); v.draw(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, p = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); let f = 2166136261; for (let i = 0; i < p.length; i++) { f ^= p[i]; f = Math.imul(f, 16777619) >>> 0; } return { w, h, hash: f, tex: v.renderer.info.memory.textures, bytes: p }; })()`;
  await settle(); await ev(`window.__A = ${SHOT}; 1`);
  report.A = await ev(`({ w: __A.w, h: __A.h, hash: __A.hash, textures: __A.tex })`);
  const SNAP = '(() => { const s = __gb.store.snapshotAll().scene; return typeof s === "string" ? s : JSON.stringify(s); })()';
  const first = await ev(SNAP);
  // planted through the app's own parse, captured once
  await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(pl)}); 1`); await s('Page.navigate', { url: base + '?x=1' }); await sleep(1500);
  await wait('app planted', '!!window.__gb && !!__gb.viewer && !!__gb.store.scene && __gb.store.scene.tanks.length > 0 && __gb.viewer.renderer.info.render.calls > 0'); await sleep(3000);
  const plantedParsed = await ev(SNAP);
  await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(iw)}); 1`); await s('Page.navigate', { url: base + '?x=1' }); await sleep(1500);
  await wait('app iw', '!!window.__gb && !!__gb.viewer && !!__gb.store.scene && __gb.store.scene.tanks.length > 0 && __gb.viewer.renderer.info.render.calls > 0');
  await ev(`(() => { __gb.viewer.setSwim(false); __gb.viewer.setSway(false); __gb.viewer.adaptive = false; if (window.__fx) __fx.time(1); })()`); await settle();
  await ev(`window.__A = ${SHOT}; 1`);
  const DIFF = `(() => { const B = ${SHOT}, A = window.__A; let diff = 0, max = 0; for (let i = 0; i < A.bytes.length; i++) { const d = Math.abs(A.bytes[i] - B.bytes[i]); if (d) { diff++; if (d > max) max = d; } } return { w: B.w, h: B.h, hash: B.hash, textures: B.tex, bytesDiffering: diff, maxChannelDiff: max, hashEqualToA: B.hash === A.hash }; })()`;
  report.noiseFloor = await ev(DIFF); // a second frame of the same loaded scene, no rebuild in between: what differs without any rebuild
  const rep = [];
  for (let c = 0; c < 3; c++) {
    for (const j of [plantedParsed, first]) { await ev(`(() => { const st = __gb.store; st.replace(JSON.parse(${JSON.stringify(j)})); st.undoStack.length = 0; st.redoStack.length = 0; })()`); await settle(); }
    rep.push({ cycle: c + 1, ...(await ev(DIFF)) });
  }
  if (opt('dump', '')) { // raw RGBA of frame A (fresh load) and of the frame after the last rebuild, for a cross-build pixel diff in python (px2-frost-diff.py); kept out of the repo
    const b64 = async expr => ev(`(() => { const b = ${expr}, c = 32768; let s = ''; for (let i = 0; i < b.length; i += c) s += String.fromCharCode.apply(null, b.subarray(i, i + c)); return btoa(s); })()`);
    writeFileSync(opt('dump', '') + '.A.rgba', Buffer.from(await b64('window.__A.bytes'), 'base64'));
    await ev(`window.__B = ${SHOT}; 1`); writeFileSync(opt('dump', '') + '.B.rgba', Buffer.from(await b64('window.__B.bytes'), 'base64'));
  }
  report.afterRebuilds = rep; report.complete = true; console.log(JSON.stringify(report));
} catch (e) { report.error = String(e?.stack ?? e); process.exitCode = 1; console.error(report.error); }
finally { writeFileSync(OUT, JSON.stringify(report, null, 1)); try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} srv.close(); }
process.exit(process.exitCode ?? 0);
