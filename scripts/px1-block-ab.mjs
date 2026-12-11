// PX1: block-alternating A/B for a flag that changes which SIM runs (so per-frame alternation is invalid: every switch rebuilds the sim). Changes no app code.
// node scripts/px1-block-ab.mjs --dist dist-px1 --base '?scene=bh1' --a '&bhsp=none' --b '&bhsp=pandacory' [--cycles 12] [--block 60] [--settle 20] [--runs 3] [--out dir] [--pin 1]
// One fresh pinned headless Edge per run on a production build (static server). In one page, cycles of ABBA / BAAB blocks: at each switch the page address
// query changes (history.replaceState) and the sim is rebuilt (roam.key = ''); the first --settle frames of a block are dropped (the rebuild), the next --block frames are measured:
// CPU = viewer.draw() ms, SIM = ms inside roam.sim.step (the sim-step-only timer: the part a sim change can move), GPU = timer query ms. Frames step the sway clock by a fixed 33 ms.
// Per-cycle medians per condition are paired (A,B within one cycle, order alternated), so slow drift cancels; the A/A floor is the same with --b equal to --a.
// Output: <out>/run-N.json (raw per-frame arrays) and summary.json.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { killProfile, reapOnExit, reapStale } from './edge-reap.mjs';
reapStale(2); // leftovers from earlier killed runs (temp-profile headless Edge older than 2 h)
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-px1'), BASEQ = opt('base', '?scene=bh1'), QA = opt('a', '&bhsp=none'), QB = opt('b', '&bhsp=pandacory'), CYC = +opt('cycles', 12), BLOCK = +opt('block', 60), SETTLE = +opt('settle', 20), RUNS = +opt('runs', 3), OUT = opt('out', 'research/chatgpt/data/PX1-block-ab'), PIN = opt('pin', '1') === '1', SCENE = opt('scene', ''); // --scene file.json: loaded through localStorage like perf-harness (then --base is just e.g. '?x=1')
const W = +opt('w', 1050), H = +opt('h', 850), MASK = (0x5 << 4 | 0x5 << 8).toString(16); // cores 4,6,8,10 (one thread of four P cores), like perf-harness
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SEEDER = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const q = a => { const x = a.filter(v => v != null && isFinite(v)).sort((p, r) => p - r), at = f => x[Math.min(x.length - 1, Math.floor(f * x.length))]; return x.length ? { n: x.length, p50: +at(0.5).toFixed(3), p95: +at(0.95).toFixed(3) } : null; };
const med = a => q(a)?.p50;

async function run(n) {
  const profile = tempProfile('pxb-');
  const args = ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  const qq = s => (/[ ()]/.test(s) ? `"${s}"` : s);
  const line = `start "" ${PIN ? `/affinity ${MASK} /HIGH` : ''} /B ${qq(exe)} ${args.map(qq).join(' ')}`;
  reapOnExit(profile); // ends this browser even if the script is killed or throws (a finally does not run then)
  spawn('cmd.exe', ['/d', '/s', '/c', `"${line}"`], { windowsVerbatimArguments: true, stdio: 'ignore', windowsHide: true });
  let ws = null;
  try {
  const portFile = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); await s('Page.enable'); await s('Runtime.enable'); await s('Page.addScriptToEvaluateOnNewDocument', { source: SEEDER });
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async (expression, timeout = 900000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    if (SCENE) { await s('Page.navigate', { url: base }); await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(SCENE, 'utf8'))}); localStorage.setItem('tanklook.swim','1'); localStorage.setItem('tanklook.sway','1'); 1`); }
    await s('Page.navigate', { url: base + BASEQ + QA });
    for (let i = 0; i < 400; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.renderer.info.render.calls > 0').catch(() => false)) break; await sleep(250); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; } await sleep(3000);
    return await ev(`(async () => {
      const v = __gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), raf = () => new Promise(r => requestAnimationFrame(() => r()));
      if (window.__fx) __fx.time(1); v.swim = true; v.swimAuto = false; v.sway = true; v.scanMovers();
      let simMs = 0, wrapped = null; const wrap = () => { const S = v.roam.sim; if (S && S !== wrapped && typeof S.step === 'function') { const o = S.step.bind(S); S.step = (...a) => { const t = performance.now(); const r = o(...a); simMs += performance.now() - t; return r; }; wrapped = S; } };
      const info = v.renderer.info; info.autoReset = false;
      const url = { A: ${JSON.stringify(base + BASEQ + QA)}, B: ${JSON.stringify(base + BASEQ + QB)} };
      for (let i = 0; i < 40; i++) { v.swayT += 33; wrap(); v.draw(); await raf(); }
      const R = { A: [], B: [] }; const order = []; for (let c = 0; c < ${CYC}; c++) order.push(c % 2 ? ['B', 'A'] : ['A', 'B']);
      for (let c = 0; c < ${CYC}; c++) for (const k of order[c]) {
        history.replaceState(null, '', url[k]); v.roam.key = ''; wrapped = null;
        const rec = { cpu: [], sim: [], gpu: [] }, tags = [];
        for (let i = 0; i < ${SETTLE} + ${BLOCK}; i++) {
          v.swayT += 33; wrap(); simMs = 0; info.reset();
          const qy = ext ? gl.createQuery() : null; if (qy) gl.beginQuery(ext.TIME_ELAPSED_EXT, qy);
          const t = performance.now(); v.draw(); const cpu = performance.now() - t; if (qy) gl.endQuery(ext.TIME_ELAPSED_EXT);
          await raf();
          if (i >= ${SETTLE}) { rec.cpu.push(cpu); rec.sim.push(simMs); }
          if (qy) { for (let j = 0; j < 100 && !gl.getQueryParameter(qy, gl.QUERY_RESULT_AVAILABLE); j++) await raf(); const bad = gl.getParameter(ext.GPU_DISJOINT_EXT); if (i >= ${SETTLE}) rec.gpu.push(bad ? null : gl.getQueryParameter(qy, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(qy); }
        }
        R[k].push({ c, ...rec, mixed: !!window.__bhSim });
      }
      return { fish: v.drifters.length, crawlers: v.crawlers?.length ?? 0, R };
    })()`);
  } finally { try { ws?.close(); } catch {} killProfile(profile); } // synchronous: the browser is gone before the next run starts
}

const all = [];
for (let n = 1; n <= RUNS; n++) {
  const r = await run(n); writeFileSync(join(OUT, `run-${n}.json`), JSON.stringify(r)); all.push(r);
  const dm = k => r.R.A.map((a, i) => med(r.R.B[i][k]) - med(a[k]));
  console.log(`run ${n}: fish ${r.fish}+${r.crawlers}; B-A paired per-cycle median delta ms: cpu ${med(dm('cpu')).toFixed(2)} sim ${med(dm('sim')).toFixed(2)} gpu ${med(dm('gpu')).toFixed(2)}; cpu p50 A ${med(r.R.A.map(x => med(x.cpu)))} B ${med(r.R.B.map(x => med(x.cpu)))}; mixed A/B ${r.R.A.every(x => !x.mixed)}/${r.R.B.every(x => x.mixed)}`);
}
const flat = (k, c) => all.flatMap(r => r.R[c].flatMap(x => x[k]));
const dcyc = k => all.flatMap(r => r.R.A.map((a, i) => med(r.R.B[i][k]) - med(a[k])));
const summary = { when: new Date().toISOString(), dist: DIST, base: BASEQ, a: QA, b: QB, cycles: CYC, block: BLOCK, settle: SETTLE, runs: RUNS, pinned: PIN,
  A: { cpu: q(flat('cpu', 'A')), sim: q(flat('sim', 'A')), gpu: q(flat('gpu', 'A')) }, B: { cpu: q(flat('cpu', 'B')), sim: q(flat('sim', 'B')), gpu: q(flat('gpu', 'B')) },
  pairedDeltaBminusA: { cpu: q(dcyc('cpu')), sim: q(dcyc('sim')), gpu: q(dcyc('gpu')) }, perRunDeltaCpuP50: all.map(r => +med(r.R.A.map((a, i) => med(r.R.B[i].cpu) - med(a.cpu))).toFixed(3)), perRunDeltaSimP50: all.map(r => +med(r.R.A.map((a, i) => med(r.R.B[i].sim) - med(a.sim))).toFixed(3)), perRunDeltaGpuP50: all.map(r => +med(r.R.A.map((a, i) => med(r.R.B[i].gpu) - med(a.gpu))).toFixed(3)) };
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary));
srv.close(); process.exit(0);
