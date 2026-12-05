// PO1 paired fixed-camera frozen-clock stills with A/A control.
//   node scripts/po1-pixels.mjs --dist D --scene path --queries "?x=1,?po1=unicache" --name n --dir out [--w 1050 --h 850] [--set "<js run before the shot>"]
// For each query: fresh browser, seeded random, fx clock frozen, sway time fixed, draws, canvas PNG saved. The first query is loaded twice
// (A1, A2): that pair is the noise floor. Each later query is compared with A1: pixels differing (any channel), differing by > 8/255, max delta.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist'), SCENE = opt('scene'), DIR = opt('dir', 'research/perf/po1/pixels'), W = +opt('w', 1050), H = +opt('h', 850), NAME = opt('name', 'shot');
const QS = opt('queries', '').split(','), SET = opt('set', process.env.PO1_SET ?? '');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
mkdirSync(DIR, { recursive: true });

/** A browser with a devtools session; close() kills it and removes the profile. */
async function browser(tag) {
  const profile = mkdtempSync(join(tmpdir(), `po1p-${tag}-`));
  const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
  const pf = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(pf); i++) await sleep(100);
  const [port, p] = readFileSync(pf, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${p}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const x = m.id && pend.get(m.id); if (x) { pend.delete(m.id); m.error ? x.rej(new Error(m.error.message)) : x.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, x) => send(m, x, sessionId);
  const ev = async e => { const r = await s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, timeout: 600000 }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  return { s, ev, close: async () => { try { await send('Browser.close'); } catch { /* gone */ } try { ws.close(); } catch { /* gone */ } try { proc.kill(); } catch { /* gone */ } await sleep(800); try { rmSync(profile, { recursive: true, force: true }); } catch { /* busy */ } } };
}

async function shot(q, tag) {
  const b = await browser(tag);
  try {
    const { s, ev } = b; await s('Page.enable'); await s('Runtime.enable'); await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await s('Page.navigate', { url: base }); await ev(`localStorage.clear(); localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); localStorage.setItem('tanklook.swim','0'); localStorage.setItem('tanklook.sway','0'); 1`);
    await s('Page.navigate', { url: base + q });
    for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0')) break; await sleep(200); }
    for (let i = 0; i < 300; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild')) break; await sleep(200); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; }
    await sleep(2500); if (SET) await ev(SET); await sleep(800);
    const png = await ev(`(async () => { const v = __gb.viewer; if (window.__fx) __fx.time(1); v.swayT = 1000; for (let i = 0; i < 3; i++) { v.draw(); await new Promise(r => requestAnimationFrame(r)); } v.draw(); return v.renderer.domElement.toDataURL('image/png'); })()`);
    const stats = await ev('({ tris: __gb.viewer.renderer.info.render.triangles, calls: __gb.viewer.renderer.info.render.calls, uni: window.__po1uni || null })');
    writeFileSync(join(DIR, `${NAME}-${tag}.png`), Buffer.from(png.split(',')[1], 'base64'));
    return { png, stats };
  } finally { await b.close(); }
}

const results = [await shot(QS[0], 'A1'), await shot(QS[0], 'A2')];
for (let i = 1; i < QS.length; i++) results.push(await shot(QS[i], 'B' + i));
const names = ['A1', 'A2', ...QS.slice(1).map((_, i) => 'B' + (i + 1))];
const cmp = await browser('cmp');
try {
  const out = await cmp.ev(`(async () => { const L = ${JSON.stringify(results.map(r => r.png))}; const px = async u => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
    const A = await px(L[0]); const o = []; for (let k = 1; k < L.length; k++) { const B = await px(L[k]); let d = 0, big = 0, mx = 0; for (let i = 0; i < A.length; i += 4) { const m = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (m) { d++; if (m > 8) big++; if (m > mx) mx = m; } } o.push({ k, differing: d, over8: big, maxDelta: mx, total: A.length / 4 }); } return o; })()`);
  const res = { scene: SCENE, queries: QS, comparedTo: 'A1', results: out.map(o => ({ vs: names[o.k], differing: o.differing, over8: o.over8, maxDelta: o.maxDelta, total: o.total })), stats: results.map(r => r.stats) };
  writeFileSync(join(DIR, `${NAME}-result.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
} finally { await cmp.close(); srv.close(); }
process.exit(0);
