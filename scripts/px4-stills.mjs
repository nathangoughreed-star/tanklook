// PX4: same-scene, same-camera stills of ?pl1 variants for the visual match check: off (no flag), trim (?pl1=all&pl1g=0, PL2's trimmed detail 0.4 on every species), tier (?pl1=all, PL3 tiers).
//   node scripts/px4-stills.mjs --dist dist-px4 --src-sha <sha> --scene <scene.json> --name <scene name> --out <dir> [--modes off,trim,tier]
// One fresh pinned headless Edge per mode, seeded Math.random, adaptive resolution off, sway/swim frozen at one time, fx clock frozen, viewport 1050 x 850 DPR 1; a full-size PNG per mode (analysis and compose: python scripts/px4-compose.py).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir, cpus } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
import { distId } from './px2-dist-id.mjs';
import { makeGpuQueue } from './gpu-query-queue.mjs';
reapStale(2);
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-px2'), NAME = opt('name', 'scene'), MODES = opt('modes', 'off,trim,tier').split(','), OUT = opt('out', 'research/screens/PX4'), SCENE = opt('scene', 'research/perf/px2/planted-pl1-scene.json');
const W = 1050, H = 850, MASK = (0x5 << 4 | 0x5 << 8).toString(16);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
await new Promise(r => srv.once('listening', r));
const ID = distId(DIST, opt('src-sha', ''));
console.log('dist id: ' + JSON.stringify(ID));
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;


// machine load during a run (other lanes' browser jobs, QA headless Chrome): CPU time of all cores and of the pinned cores 4,6,8,10 between the start and the end of the measured page, plus the chrome / msedge / node process counts at the start and end
const loadSnap = () => { const procs = {}; try { for (const l of execFileSync('tasklist', ['/FO', 'CSV', '/NH'], { encoding: 'utf8' }).split('\n')) { const m = l.match(/^"([^"]+)"/); if (m && /^(chrome|msedge|node)\.exe$/i.test(m[1])) procs[m[1].toLowerCase()] = (procs[m[1].toLowerCase()] ?? 0) + 1; } } catch {} return { cpus: cpus().map(c => ({ ...c.times })), procs, t: Date.now() }; };
const loadDiff = (a, b) => { const u = (x, y) => { const tot = ['user', 'nice', 'sys', 'idle', 'irq'].reduce((s, k) => s + (y[k] - x[k]), 0), idle = y.idle - x.idle; return tot > 0 ? 100 * (1 - idle / tot) : 0; }; const per = a.cpus.map((c, i) => u(c, b.cpus[i])); const pin = [4, 6, 8, 10].filter(i => i < per.length).map(i => per[i]); const oth = per.filter((_, i) => ![4, 6, 8, 10].includes(i)); return { machinePct: +(per.reduce((s, x) => s + x, 0) / per.length).toFixed(1), pinnedPct: +(pin.reduce((s, x) => s + x, 0) / pin.length).toFixed(1), nonPinnedPct: +(oth.reduce((s, x) => s + x, 0) / oth.length).toFixed(1), procsStart: a.procs, procsEnd: b.procs, seconds: +((b.t - a.t) / 1000).toFixed(1) }; };
async function run(flag) {
  const profile = tempProfile('pxl-');
  const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  const qq = s => (/[ ()]/.test(s) ? `"${s}"` : s);
  reapOnExit(profile);
  spawn('cmd.exe', ['/d', '/s', '/c', `"start "" /affinity ${MASK} /HIGH /B ${qq(exe)} ${args.map(qq).join(' ')}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
  let ws = null;
  try {
    const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
    const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
    ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
    let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
    ws.onclose = () => { for (const p of pend.values()) p.rej(new Error('browser connection closed (profile reaped or browser died)')); pend.clear(); }; // a killed browser must fail the page (retry), not hang it
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 1800000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await sleep(1500);
    await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`);
    await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Page.navigate', { url: base + ({ on: '?pl1=all', def: '?pl1=all&pl1g=0', trim: '?pl1=all&pl1g=0', tier: '?pl1=all', full: '?pl1=all&pl1g=0&pl1d=1', gate: '?pl1=all', nogate: '?pl1=all&pl1g=0' }[flag] ?? '?x=1') }); // def = PL2's trimmed default (pl1d 0.4), full = pl1d=1 (the first-look detail)
    for (let i = 0; i < 600; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(4000);
    const pl1 = await ev('document.location.search');
    const r = await ev(`(async () => { const v = __gb.viewer, raf = () => new Promise(r => requestAnimationFrame(() => r())); v.adaptive = false; if (window.__fx) __fx.time(1); v.swim = false; v.sway = false; v.scanMovers?.();
      for (let i = 0; i < 60; i++) { v.swayT = 33 * 80; v.draw(); await raf(); }
      v.swayT = 33 * 80; v.draw(); const c = v.renderer.domElement, k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0);
      let verts = 0; for (const vp of v.active) vp.scene.traverse(o => { if (o.isMesh && o.material && (o.geometry?.attributes?.aGrow || [].concat(o.material)[0]?.userData?.plantClip)) verts += o.geometry.attributes.position.count; });
      return { png: k.toDataURL('image/png'), w: c.width, h: c.height, verts }; })()`); r.search = pl1; return r;
  } finally { try { ws?.close(); } catch {} killProfile(profile); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}

for (const mode of MODES) {
  let r; try { r = await run(mode); } catch (e) { console.log(`run failed (${String(e.message).slice(0, 160)}); one retry`); r = await run(mode); }
  writeFileSync(join(OUT, `${NAME}-${mode}.png`), Buffer.from(r.png.split(',')[1], 'base64')); console.log(`${NAME} ${mode}: ${r.search} plant verts ${r.verts} (${r.w} x ${r.h})`);
}
srv.close(); process.exit(0);
