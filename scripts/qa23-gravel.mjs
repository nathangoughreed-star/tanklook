// Lane QA23 (R355): gravel cover / gap colour. System Edge over CDP, node built-ins only. A `vite preview` of dist must be running.
//   URL=http://localhost:5441/ MODE=shots   node scripts/qa23-gravel.mjs   -> pictures research/screens/QA23/*.png + data/shots.json (stone vs gap colour, coverage)
//   URL=http://localhost:5441/ MODE=perf    node scripts/qa23-gravel.mjs   -> data/perf.json (fresh-page ABBA 30000 vs 60000 cap, A/A control, p50 / p95)
//   MODE=jpg FILE=<jpg>  measures the owner's phone screenshot the same way -> data/phone-shot.json
// Takes %TEMP%/gb-browser-c38.lock (waits while another lane holds it), removes it in finally.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_ = process.env.URL ?? 'http://localhost:5441/', MODE = process.env.MODE ?? 'shots';
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const SHOTS = process.env.RAW ?? 'research/screens/QA23', DATA = 'research/chatgpt/data/QA23-gravel'; mkdirSync(SHOTS, { recursive: true }); mkdirSync(DATA, { recursive: true });
const LOCK = join(process.env.TEMP ?? tmpdir(), 'gb-browser-c38.lock');
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; existsSync(LOCK); i++) { if (i > 300) throw new Error('browser lock still held after 150 min'); await sleep(30000); }
writeFileSync(LOCK, 'QA23');
let proc, profile;
const GRAVEL = { grain: 'gravel', color: process.env.GRAVEL ?? '#b9b9b5', share: 100 };
const TANKS = { g24: null, g75: { L: 1232, H: 540, D: 470 }, g125: { L: 1829, H: 559, D: 457 } };
// camera: the owner's close-up from above, and the ordinary front view
const CAMS = { close: { az: 0, el: 80, zoom: 8 }, front: { az: 0, el: 6, zoom: 1 } };
try {
  profile = mkdtempSync(join(tmpdir(), 'qa23-'));
  proc = spawn(EXE, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  const [port] = readFileSync(portFile, 'utf8').trim().split('\n');
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch { /* retry */ } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  await send('Page.enable');

  // Otsu split of a luminance histogram: coverage of the bright cluster and the mean sRGB of each cluster (in-page, on a canvas or image)
  const ANALYZE = `(src, box) => { const W = src.width ?? src.naturalWidth, H = src.height ?? src.naturalHeight, [x0, y0, x1, y1] = box.map((v, i) => Math.round(v * (i % 2 ? H : W)));
    const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; const g = c.getContext('2d'); g.drawImage(src, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
    const d = g.getImageData(0, 0, c.width, c.height).data, hist = new Array(256).fill(0), N = d.length / 4;
    for (let i = 0; i < d.length; i += 4) hist[Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2])]++;
    let sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t]; let wB = 0, sB = 0, best = 0, th = 0;
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = N - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; th = t; } }
    const hi = [0, 0, 0], lo = [0, 0, 0]; let nh = 0, nl = 0;
    for (let i = 0; i < d.length; i += 4) { const l = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]); if (l > th) { nh++; for (let k = 0; k < 3; k++) hi[k] += d[i + k]; } else { nl++; for (let k = 0; k < 3; k++) lo[k] += d[i + k]; } }
    const f = (a, n) => a.map(v => Math.round(v / Math.max(1, n)));
    return { w: c.width, h: c.height, threshold: th, stoneShare: +(nh / N).toFixed(3), gapShare: +(nl / N).toFixed(3), stoneRGB: f(hi, nh), gapRGB: f(lo, nl), gapOverStone: +((lo[0] + lo[1] + lo[2]) / Math.max(1, nl) / ((hi[0] + hi[1] + hi[2]) / Math.max(1, nh))).toFixed(3) }; }`;

  if (MODE === 'jpg') {
    const b64 = readFileSync(process.env.FILE).toString('base64');
    const r = await ev(`(async () => { const img = await createImageBitmap(await (await fetch('data:image/jpeg;base64,${b64}')).blob()); const an = ${ANALYZE};
      return { image: [img.width, img.height], lowerStones: an(img, [0.0, 0.58, 1.0, 0.8]) }; })()`);
    writeFileSync(join(DATA, 'phone-shot.json'), JSON.stringify(r, null, 1)); console.log(JSON.stringify(r));
  } else {
    const load = async (q, tankKey, cam, w, h, dpr) => {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false });
      await send('Page.navigate', { url: 'about:blank' }); await sleep(300);
      await send('Page.navigate', { url: URL_ + q });
      for (let i = 0; i < 150; i++) { if (await ev('!!(window.__gb && __gb.viewer && __gb.viewer.active.length)').catch(() => false)) break; await sleep(500); }
      await sleep(2500);
      await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Just look around')?.click(); 1`);
      const T = TANKS[tankKey];
      await ev(`__gb.store.edit(t => { ${T ? `t.tank = { ...t.tank, L: ${T.L}, H: ${T.H}, D: ${T.D} };` : ''} t.substrate = { ...t.substrate, show: true, fl: 25.4, fr: 25.4, bl: 76, br: 76, type: 'custom', custom: { grains: [${JSON.stringify(GRAVEL)}], mix: 0.5 } }; t.items = (t.items ?? []).filter(() => false); t.camera = { ...t.camera, az: ${cam.az}, el: ${cam.el}, zoom: ${cam.zoom} }; }); 1`);
      await sleep(3000);
      for (let i = 0; i < 120 && (await ev(`document.body.innerText.includes('Building the tank')`)); i++) await sleep(500);
      await sleep(2500);
    };
    const counts = () => ev(`(() => { let n = 0, m = 0; __gb.viewer.active[0].scene.traverse(o => { if (o.userData.grains && o.isInstancedMesh) { n += o.count; m++; } }); return { grainInstances: n, grainMeshes: m }; })()`);
    const cvs = '__gb.viewer.renderer.domElement';
    if (MODE === 'shots') {
      const out = [];
      for (const [name, q, cam] of [['off-close', '', 'close'], ['on-close', '?gapmatch', 'close'], ['off-front', '', 'front'], ['on-front', '?gapmatch', 'front']]) {
        await load(q, 'g24', CAMS[cam], 1000, 700, 1);
        await ev('__gb.viewer.draw(); 1');
        const an = await ev(`(() => { const an = ${ANALYZE}; __gb.viewer.draw(); const c = ${cvs}; return an(c, ${cam === 'close' ? '[0.15, 0.2, 0.85, 0.9]' : '[0.25, 0.62, 0.75, 0.88]'}); })()`);
        const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(r.result.data, 'base64'));
        out.push({ name, query: q, cam: CAMS[cam], tank: '24x12x12 in (new-tank default), custom gravel ' + GRAVEL.color, ...(await counts()), ...an });
        console.log(name, JSON.stringify(out.at(-1)));
      }
      writeFileSync(join(DATA, 'shots.json'), JSON.stringify({ when: new Date().toISOString(), url: URL_, results: out }, null, 1));
    } else if (MODE === 'backings') {
      // block 2: backings compared at a FIXED grain count: same tank, same grains (count asserted equal), ?gapmatch off (painted tile backing) vs on (flat matched backing), two gravel colours; cropped + labelled
      const out = [];
      for (const [cname, col] of [['light', '#b9b9b5'], ['dark', '#5b4a3a']].filter(([n]) => !process.env.ONLY || process.env.ONLY.includes(n))) {
        GRAVEL.color = col;
        for (const [flag, q] of [['off', ''], ['on', '?gapmatch']]) {
          await load(q, 'g24', CAMS.close, 1000, 700, 1);
          let an; for (let t = 0; t < 6; t++) { await ev('__gb.viewer.draw(); 1'); an = await ev(`(() => { const an = ${ANALYZE}; __gb.viewer.draw(); return an(${cvs}, [0.15, 0.2, 0.85, 0.9]); })()`); if (an.stoneShare < 0.99) break; await sleep(4000); } // a blank first frame (headless, right after the rebuild) is retried
          const c = await counts();
          await ev(`(() => { document.getElementById('qa23lbl')?.remove(); const d = document.createElement('div'); d.id = 'qa23lbl'; d.textContent = '${cname} gravel ${col} | gapmatch ${flag} | ${c.grainInstances} grains'; d.style.cssText = 'position:fixed;left:160px;top:150px;z-index:99999;background:#000c;color:#fff;font:16px sans-serif;padding:4px 8px'; document.body.appendChild(d); return 1; })()`);
          const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 150, y: 140, width: 700, height: 440, scale: 1 } }); writeFileSync(join(SHOTS, `block2-${cname}-${flag}.png`), Buffer.from(r.result.data, 'base64'));
          out.push({ colour: cname, hex: col, flag, ...c, ...an }); console.log(cname, flag, JSON.stringify(out.at(-1)));
        }
      }
      writeFileSync(join(DATA, process.env.ONLY ? 'block2-backings-' + process.env.ONLY + '.json' : 'block2-backings.json'), JSON.stringify({ when: new Date().toISOString(), url: URL_, tank: '24x12x12 in new-tank default, close camera', results: out }, null, 1));
    } else if (MODE === 'perf') {
      // fresh page per run: A = default cap (30000), B = ?grainmax=60000, order A B B A per tank, then an A A A A control per tank
      const FRAMES = +(process.env.FRAMES ?? 240), res = [];
      const frames = () => ev(`(async () => { const v = __gb.viewer, gl = v.renderer.getContext(), ms = []; for (let i = 0; i < 40; i++) { v.draw(); gl.finish(); }
        for (let i = 0; i < ${FRAMES}; i++) { const t = performance.now(); v.draw(); gl.finish(); ms.push(performance.now() - t); await new Promise(r => setTimeout(r, 0)); } return ms; })()`);
      const stat = a => { const s = [...a].sort((x, y) => x - y), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { p50: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3), n: s.length }; };
      for (const tank of (process.env.TANKS ?? 'g75,g125').split(',')) {
        for (const [phase, order] of [['ABBA', 'ABBA'], ['AA-control', 'AAAA']]) {
          for (const [k, lab] of [...order].entries()) {
            await load(lab === 'B' ? '?grainmax=60000' : '', tank, CAMS.front, 1280, 800, 1);
            for (const camName of ['front', 'close']) {
              if (camName === 'close') { await ev(`__gb.store.edit(t => { t.camera = { ...t.camera, az: ${CAMS.close.az}, el: ${CAMS.close.el}, zoom: ${CAMS.close.zoom} }; }); 1`); await sleep(2500); }
              const c = await counts(), ms = await frames();
              res.push({ tank, phase, run: k + 1, label: lab, cam: camName, ...c, ...stat(ms), frames: ms.map(v => +v.toFixed(2)) });
              console.log(tank, phase, k + 1, lab, camName, c.grainInstances, JSON.stringify(stat(ms)));
            }
          }
        }
      }
      writeFileSync(join(DATA, 'perf.json'), JSON.stringify({ when: new Date().toISOString(), url: URL_, resolution: '1280x800 css @1x', frames: FRAMES, results: res }));
    }
  }
  ws.close();
} finally { try { proc?.kill(); } catch { /* gone */ } await sleep(1500); try { if (profile) (await import('node:fs')).rmSync(profile, { recursive: true, force: true }); } catch { /* still locked */ } try { (await import('node:fs')).rmSync(LOCK, { force: true }); } catch { /* gone */ } }
