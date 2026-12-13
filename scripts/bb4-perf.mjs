// Lane BB4 (R350 / R363): ?co2mist default decision. Fresh-page ABBA perf in the app's NORMAL render loop (no manual draw loop).
//   DIST=<dist of a VITE_GB_HANDLE=1 build> CONFIG=diffuser|diffuser-air|big ROUNDS=16 node scripts/bb4-perf.mjs run     (through scripts/lowprio.ps1)
//   node scripts/bb4-perf.mjs analyze                                    (reads research/chatgpt/data/BB4-co2mist-perf/*.json, prints + writes verdict.json)
// A = no flag (static mist), B = ?co2mist. One page per condition per load. Waits for %TEMP%/gb-browser-c38.lock, takes it as "BB4", removes it in finally.
// Per page: draw() CPU via a timing wrapper (the loop calls this.draw()), rAF timestamps, GPU timer queries when exposed. The rule is in the writeup, declared before the runs.
import { tempProfile } from './lib/temp-profile.mjs';
import { makeGpuQueue } from './gpu-query-queue.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
const MODE = process.argv[2] ?? 'run', DATA = 'research/chatgpt/data/BB4-co2mist-perf'; mkdirSync(DATA, { recursive: true });
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const STATS = ['cpuP50', 'cpuP95', 'cpuP99', 'dtP50', 'dtP95', 'dtP99', 'dropped', 'drawsPerSec', 'cpuMsPerSec', 'gpuP50', 'gpuP95'];
const TESTED = ['cpuP95', 'dtP95', 'gpuP95'];
const CONFIGS = {
  diffuser: { scene: 'planted', rows: { air: 'none', co2: 'pressurized' } },
  'diffuser-air': { scene: 'planted', rows: { air: 'airstone', co2: 'pressurized' } },
  big: { scene: 'bench-stress', rows: { air: 'none', co2: 'pressurized' } },
  quiet: { scene: 'planted', rows: { air: 'none', co2: 'pressurized' }, strip: true }, // R2: no plants and no fish, so the mist is the only thing that moves
};
const TAG = process.env.TAG ?? ''; // '' = first run, 'r2' = the quiet-machine re-run (files <config><TAG>.json)

if (MODE === 'analyze') {
  const out = { when: new Date().toISOString(), configs: {} }; let anyCost = false, anyInconclusive = false, fidelityOk = true;
  for (const id of Object.keys(CONFIGS)) {
    const f = join(DATA, `${id}${TAG}.json`); if (!existsSync(f)) { out.configs[id] = 'missing'; anyInconclusive = true; continue; }
    const d = JSON.parse(readFileSync(f, 'utf8')), r = { rounds: { ab: d.ab.length, aa: d.aa.length }, stats: {} };
    const delta = (rounds, stat) => rounds.map(rd => { const xs = rd.pages.filter(p => p.cond === 'A').map(p => p.s[stat]), ys = rd.pages.filter(p => p.cond === 'B').map(p => p.s[stat]); if ([...xs, ...ys].some(v => v == null || Number.isNaN(v))) return null; return ys.reduce((a, b) => a + b, 0) / ys.length - xs.reduce((a, b) => a + b, 0) / xs.length; }).filter(v => v != null);
    for (const st of STATS) {
      const ab = delta(d.ab, st), aa = delta(d.aa, st);
      const spread = aa.length ? q(aa.map(Math.abs), 0.9) : null;
      const cov = st === 'gpuP95' ? Math.min(d.gpuCoverage?.A ?? 0, d.gpuCoverage?.B ?? 0) : 1;
      const tested = TESTED.includes(st) && (st !== 'gpuP95' || cov >= 0.8);
      const cost = tested && ab.length >= 16 && med(ab) > 0 && med(ab) > spread;
      r.stats[st] = ab.length ? { abMedian: +med(ab).toFixed(3), abMean: +(ab.reduce((a, b) => a + b, 0) / ab.length).toFixed(3), abRange: [+Math.min(...ab).toFixed(2), +Math.max(...ab).toFixed(2)], aaMedian: +med(aa).toFixed(3), aaSpreadP90abs: +spread?.toFixed(3), nAB: ab.length, nAA: aa.length, tested, cost } : { nAB: 0, note: 'no samples in one condition (flag-off tank is idle)', tested: false, cost: false, abMedian: NaN, aaMedian: NaN, abRange: [], aaSpreadP90abs: null };
      if (cost) anyCost = true;
    }
    const valid = n => n >= 16; if (!valid(r.rounds.ab) || !valid(r.rounds.aa)) anyInconclusive = true;
    for (const st of ['cpuP95', 'dtP95']) if (Math.abs(r.stats[st].aaMedian) > 1) { anyInconclusive = true; r.biasedControl = (r.biasedControl ?? []).concat(st); }
    r.fidelity = d.fidelity; if (!d.fidelity?.ok) fidelityOk = false;
    r.gpuCoverage = d.gpuCoverage;
    out.configs[id] = r;
  }
  out.verdict = !fidelityOk || anyCost ? 'COST' : anyInconclusive ? 'INCONCLUSIVE' : 'NO COST';
  out.verdictDetail = { anyCost, anyInconclusive, fidelityOk };
  writeFileSync(join(DATA, `verdict${TAG}.json`), JSON.stringify(out, null, 1));
  for (const [id, r] of Object.entries(out.configs)) { console.log('==', id, JSON.stringify(r.rounds ?? r), 'fidelity', JSON.stringify(r.fidelity), 'gpuCov', JSON.stringify(r.gpuCoverage), r.biasedControl ? 'BIASED CONTROL ' + r.biasedControl : ''); for (const st of STATS) if (r.stats) console.log('  ', st.padEnd(12), 'A/B median', String(r.stats[st].abMedian).padStart(8), 'range', JSON.stringify(r.stats[st].abRange), ' A/A median', String(r.stats[st].aaMedian).padStart(8), 'spread', r.stats[st].aaSpreadP90abs, r.stats[st].cost ? 'COST' : ''); }
  console.log('VERDICT', out.verdict, JSON.stringify(out.verdictDetail)); process.exit(0);
}

const CONFIG = process.env.CONFIG, C = CONFIGS[CONFIG]; if (!C) throw new Error('CONFIG=' + Object.keys(CONFIGS).join('|'));
const ROUNDS = +(process.env.ROUNDS ?? 16), DIST = process.env.DIST, PORT = +(process.env.PORT ?? 5491), REC_MS = +(process.env.REC_MS ?? 7000), WARM_MS = 2000;
const VITE = join(dirname(createRequire(import.meta.url).resolve('vite/package.json')), 'bin/vite.js');
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const LOCK = join(process.env.TEMP ?? tmpdir(), 'gb-browser-c38.lock'), SCENE = readFileSync(`src/examples/${C.scene}.json`, 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; existsSync(LOCK); i++) { if (i > 120) throw new Error('browser lock still held after 60 min'); await sleep(30000); }
writeFileSync(LOCK, 'BB4 ' + CONFIG);
let proc, profile, server, ws;
try {
  server = spawn(process.execPath, [VITE, 'preview', '--outDir', DIST, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' }); await sleep(4000);
  profile = tempProfile('bb4-');
  proc = spawn(EXE, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  const [port] = readFileSync(portFile, 'utf8').trim().split('\n');
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch {} await sleep(300); }
  ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 120000 }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 2, mobile: false });
  const origin = `http://127.0.0.1:${PORT}`;
  const { result: sr } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.origin === ${JSON.stringify(origin)}) localStorage.setItem('tanklook.scene', ${JSON.stringify(SCENE)});` }).then(r => r);
  const info = { gl: null };
  const page = async cond => { for (let a = 1; ; a++) { try { return await pageOnce(cond); } catch (e) { if (a >= 3) throw e; console.log('retry page', cond, String(e.message).slice(0, 80)); } } };
  const pageOnce = async cond => {
    const qs = cond === 'B' ? '?co2mist' : '';
    await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: `${origin}/${qs}` });
    for (let i = 0; i < 200; i++) { if (await ev('!!(window.__gb && __gb.viewer && __gb.viewer.active.length)').catch(() => false)) break; await sleep(300); }
    await sleep(1200);
    await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button, a, div')].find(e => e.textContent.trim() === 'Just look around')?.click(); 1`);
    await ev(`__gb.store.edit(t => { t.tech = { ...(t.tech ?? {}), filters: undefined, rows: { ...(t.tech?.rows ?? {}), ...${JSON.stringify(C.rows)} } }; t.camera = { ...t.camera, az: 12, el: 6, zoom: 1 }; ${C.strip ? "t.items = (t.items ?? []).filter(i => (i.kind ?? i.type) !== 'plant'); t.fish = [];" : ''} }); 1`);
    await sleep(1500); for (let i = 0; i < 150 && (await ev(`document.body.innerText.includes('Building the tank')`)); i++) await sleep(300); await sleep(1500);
    // measure in the real loop: wrap Viewer.draw (the loop calls this.draw()), record rAF timestamps, keep "input" fresh so the idle rest does not stop the animation
    const raw = await ev(`(async () => { const makeGpuQueue = ${makeGpuQueue.toString()};
      const v = __gb.viewer, gl = v.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const rec = { draws: [], raf: [], on: false }, L = { gpu: [] }, cov = { byCond: {} }, gq = ext ? makeGpuQueue(gl, ext, L, cov) : null;
      const orig = v.draw.bind(v); let k = 0;
      v.draw = function () { const t = performance.now(); let qy = null; if (gq && rec.on) { qy = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, qy); }
        const r = orig(); if (qy) { gl.endQuery(ext.TIME_ELAPSED_EXT); gq.add(qy, k++, 0); } if (rec.on) rec.draws.push([t, performance.now() - t]); if (gq) gq.drain(); return r; };
      const keep = setInterval(() => v.noteInput(), 300);
      const tick = ts => { if (rec.on) rec.raf.push(ts); if (!rec.stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      await new Promise(r => setTimeout(r, ${WARM_MS}));
      rec.on = true; const t0 = performance.now(); await new Promise(r => setTimeout(r, ${REC_MS})); const t1 = performance.now(); rec.on = false; rec.stop = true; clearInterval(keep);
      if (gq) await gq.finish(() => new Promise(r => requestAnimationFrame(r)), 120);
      v.draw = orig;
      // fidelity: the mist bubble mesh
      const vp = v.active[0], ms = []; vp.scene.traverse(o => { if (o.userData.bubbles) ms.push({ vis: o.visible, verts: o.geometry.attributes.position?.count ?? 0 }); });
      return { draws: rec.draws, raf: rec.raf, ms: t1 - t0, gpu: L.gpu.filter(x => x != null), cov, hasExt: !!ext, bubbleMeshes: ms, dpr: devicePixelRatio, w: innerWidth, h: innerHeight, calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles }; })()`);
    const cpu = raw.draws.map(d => d[1]), none = !raw.draws.length, dt = raw.raf.slice(1).map((t, i) => t - raw.raf[i]);
    const s = { cpuP50: none ? null : med(cpu), cpuP95: none ? null : q(cpu, .95), cpuP99: none ? null : q(cpu, .99), dtP50: med(dt), dtP95: q(dt, .95), dtP99: q(dt, .99), dropped: dt.filter(x => x > 25).length, drawsPerSec: cpu.length / (raw.ms / 1000), cpuMsPerSec: cpu.reduce((a, b) => a + b, 0) / (raw.ms / 1000), gpuP50: raw.gpu.length ? med(raw.gpu) : null, gpuP95: raw.gpu.length ? q(raw.gpu, .95) : null };
    for (const k of Object.keys(s)) if (typeof s[k] === 'number') s[k] = +s[k].toFixed(3);
    return { cond, s, n: { draws: cpu.length, frames: dt.length, gpu: raw.gpu.length }, gpuCov: raw.cov, hasExt: raw.hasExt, bubbleMeshes: raw.bubbleMeshes, calls: raw.calls, tris: raw.tris, dpr: raw.dpr, w: raw.w, h: raw.h, raw: { cpu, dt, gpu: raw.gpu } };
  };
  const out = { when: new Date().toISOString(), config: CONFIG, scene: C.scene, rows: C.rows, recMs: REC_MS, warmMs: WARM_MS, resolution: '1400x900 css at devicePixelRatio 2', cpuModel: cpus()[0].model, cpuThreads: cpus().length, browser: EXE, ab: [], aa: [] };
  const rounds = (key, X, Y) => async () => { for (let r = 0; r < ROUNDS; r++) { const ord = r % 2 === 0 ? [X, Y, Y, X] : [Y, X, X, Y], pages = []; for (const c of ord) { const p = await page(c); p.cond = c === X ? 'A' : 'B'; p.slot = ord.length; pages.push(p); } const rep = (c) => pages.filter(p => p.cond === c).map(p => `${p.s.cpuP95}/${p.s.dtP95}`).join(' '); out[key].push({ round: r + 1, order: ord.join(''), pages }); console.log(CONFIG, key, 'round', r + 1, ord.join(''), 'A', rep('A'), 'B', rep('B')); writeFileSync(join(DATA, `${CONFIG}${TAG}.json`), JSON.stringify(out)); } };
  // A/B: A = '' , B = '?co2mist'. A/A: both conditions are the plain page (labelled A and B, B being the second A).
  const ab = ROUNDS; await rounds('ab', 'A', 'B')();
  const pageAA = page; // A/A reuses page() but with B mapped to the no-flag URL
  const pageOrig = page;
  const rA = async () => { for (let r = 0; r < ROUNDS; r++) { const ord = r % 2 === 0 ? ['A', 'A2', 'A2', 'A'] : ['A2', 'A', 'A', 'A2'], pages = []; for (const c of ord) { const p = await pageOrig('A'); p.cond = c === 'A' ? 'A' : 'B'; pages.push(p); } out.aa.push({ round: r + 1, order: ord.join(''), pages }); console.log(CONFIG, 'aa round', r + 1, pages.map(p => p.s.cpuP95 + '/' + p.s.dtP95).join(' ')); writeFileSync(join(DATA, `${CONFIG}${TAG}.json`), JSON.stringify(out)); } };
  await rA();
  const covOf = (rounds, cond) => { const ps = rounds.flatMap(r => r.pages.filter(p => p.cond === cond)); return ps.length ? ps.reduce((a, p) => a + (p.gpuCov?.valid ?? 0), 0) / Math.max(1, ps.reduce((a, p) => a + (p.gpuCov?.total ?? 0), 0)) : 0; };
  out.gpuCoverage = { A: +covOf(out.ab, 'A').toFixed(3), B: +covOf(out.ab, 'B').toFixed(3), extExposed: out.ab[0].pages[0].hasExt };
  const bm = c => out.ab.flatMap(r => r.pages.filter(p => p.cond === c)).map(p => p.bubbleMeshes);
  const onOk = bm('B').every(m => m.length >= 1 && m.every(x => x.vis && x.verts > 0)), offOk = bm('A').every(m => m.length === (C.rows.air === 'airstone' ? 1 : 0));
  out.fidelity = { ok: onOk && offOk, flagOnAllHaveVisibleMistMesh: onOk, flagOffNoMistMesh: offOk, sampleOn: bm('B')[0], sampleOff: bm('A')[0] };
  writeFileSync(join(DATA, `${CONFIG}${TAG}.json`), JSON.stringify(out));
  console.log('done', CONFIG, JSON.stringify(out.gpuCoverage), JSON.stringify(out.fidelity));
} finally { try { ws?.close(); } catch {} try { proc?.kill(); } catch {} try { server?.kill(); } catch {} try { rmSync(LOCK, { force: true }); } catch {} }
