// AX1 (R328) M3: matched OFF / ON close-up strip of idle breathing (?breathe flag), from ?scene=mouth1 hold (pose channels 0; frozen clock via __breatheT). node scripts/ax1-breathe-shots.mjs [--out research/screens/AX1] [--sp oscar]. Vite on 5200 unless --url. Per-draw JS time only; heavy benchmarks are PX1.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; }, has = k => argv.includes('--' + k);
const OUT = opt('out', 'research/screens/AX1'), PAIRS = +opt('pairs', 60); mkdirSync(OUT, { recursive: true });
const DO_ST = has('stills') || !(has('clip') || has('perf')), DO_CL = has('clip') || !(has('stills') || has('perf')), DO_PF = has('perf');
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let dev, URL_ = opt('url', '');
if (!URL_) { const { createServer } = await import('vite'); dev = await createServer({ server: { port: 5200, strictPort: false }, logLevel: 'warn' }); await dev.listen(); URL_ = dev.resolvedUrls.local[0]; }
const profile = tempProfile('ax1-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (process.env.MG2_LOG && (m.method === 'Runtime.consoleAPICalled' || m.method === 'Runtime.exceptionThrown')) console.log('PAGE', m.method, JSON.stringify(m.params).slice(0, 300)); const p = m.id && pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable'); await s('Runtime.enable'); await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false });
const ev = async (expression, timeout = 300000) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
const ready = async () => { for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && !!__gb.viewer && __gb.viewer.active.length > 0 && !!window.__mouthPhase').catch(() => false)) break; await sleep(200); } await sleep(3500); };
const RAF = 'new Promise(r => requestAnimationFrame(() => r()))';
const shot = async (name, clip, scale = 2) => { const png = await s('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale } }); writeFileSync(join(OUT, name), Buffer.from(png.data, 'base64')); };
// head position on screen: the unit body frame's (0.43, -0.035) point of the first fish
const headAt = () => ev(`(() => { const vp = __gb.viewer.active[0]; let o; vp.scene.traverse(x => { if ((x.userData.roam || x.userData.cling || x.userData.crawl) && !o) o = x; }); const g = o.children.find(c => c.type === "Group"); g.updateMatrixWorld(true); const V = o.position.constructor; const p = g.localToWorld(new V(0.43, -0.035, 0)).project(vp.cam), r = __gb.viewer.renderer.domElement.getBoundingClientRect(); return [(p.x + 1) / 2 * r.width, (1 - p.y) / 2 * r.height]; })()`);
// canvas grab (the UI panels float over the page, so crop the WebGL canvas itself, redrawn in the same task so the buffer is valid)
const grab = async (name, cx, cy, w, h) => { const d = await ev(`(() => { const v = __gb.viewer; v.draw(); const c = v.renderer.domElement, k = c.width / c.getBoundingClientRect().width, o = document.createElement('canvas'); o.width = ${w} * k; o.height = ${h} * k; o.getContext('2d').drawImage(c, (${cx} - ${w} / 2) * k, (${cy} - ${h} / 2) * k, ${w} * k, ${h} * k, 0, 0, o.width, o.height); return o.toDataURL('image/png').split(',')[1]; })()`); writeFileSync(join(OUT, name), Buffer.from(d, 'base64')); };

const setup = async (az, el, zoom) => { await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); __gb.viewer.roam.update = () => {}; __gb.store.update(sc => { const t = sc.tanks[0]; t.fish.forEach(f => { f.x = ${process.env.MG5_X ?? 332}; f.y = 200; f.depth = 300; f.yaw = 0; f.pitch = 0; f.roll = 0; }); t.camera = { dist: 700, az: ${az}, el: ${el}, zoom: ${zoom} }; }, { kind: 'scene' }); 1`); await sleep(3000); };
// ---- AX1 body ----
const BOT = !!process.env.AX1_BOTTOM; // crawlers keep their own height: solve with x and depth instead of x and y
const moveFish = async (x, y, d) => { await ev(`__gb.store.update(sc => { sc.tanks[0].fish.forEach(f => { f.x = ${x}; f.y = ${y}; f.depth = ${d}; }); }, { kind: 'scene' }); 1`); await ev(RAF); await sleep(300); };
const center = async () => { // put the head mid-canvas: probe pixels per mm for x and (y or depth), then solve
  let fx = +(process.env.MG5_X ?? 457), fy = +(process.env.AX1_FY ?? 200), fd = 300; const mv = () => moveFish(fx, fy, fd);
  await mv(); const a = await headAt(); fx += 40; await mv(); const b = await headAt(); fx -= 40; if (BOT) fd += 40; else fy += 40; await mv(); const c = await headAt(); if (BOT) fd -= 40; else fy -= 40;
  const J = [[(b[0] - a[0]) / 40, (c[0] - a[0]) / 40], [(b[1] - a[1]) / 40, (c[1] - a[1]) / 40]], det = J[0][0] * J[1][1] - J[0][1] * J[1][0], ex = 256 - a[0], ey = 208 - a[1];
  const u = (J[1][1] * ex - J[0][1] * ey) / det, v = (-J[1][0] * ex + J[0][0] * ey) / det; fx += u; if (BOT) fd += v; else fy += v; await mv(); await sleep(500);
};
// AX1 run 9: ventral glass-side view. Freezes the crawler / cling sims, turns the fish belly-to-camera (head up the screen) and puts its snout at the orbit target. AX1_VENTRAL=1
const ventral = () => ev(`(() => { const v = __gb.viewer; v.crawl.update = () => {}; v.cling.update = () => {}; v.crawl.feed = () => {}; const vp = v.active[0]; let o; vp.scene.traverse(x => { if ((x.userData.roam || x.userData.cling || x.userData.crawl) && !o) o = x; });
  const V = o.position.constructor, Q = o.quaternion.constructor, M = (new V()).constructor === V ? null : null; vp.cam.updateMatrixWorld(true);
  const f = vp.cam.getWorldDirection(new V()), up = new V(0, 1, 0).applyQuaternion(vp.cam.quaternion), xa = up.clone().normalize(), ya = f.clone(), za = new V().crossVectors(xa, ya).normalize();
  const m4 = new (vp.cam.matrixWorld.constructor)().makeBasis(xa, ya, za); o.quaternion.setFromRotationMatrix(m4); o.scale.set(1, 1, 1); o.updateMatrixWorld(true);
  const g = o.children.find(c => c.type === 'Group'), tgt = vp.cam.position.clone().add(f.clone().multiplyScalar(+${process.env.AX1_DIST ?? 700})), head = g.localToWorld(new V(0.43, -0.035, 0));
  o.position.add(tgt.sub(head)); o.updateMatrixWorld(true); return [o.position.x, o.position.y, o.position.z]; })()`);
const SP = opt('sp', 'oscar'), W_ = +(process.env.AX1_W ?? 300), H_ = +(process.env.AX1_H ?? 230), NC = 6;
await s('Page.navigate', { url: URL_ + `?scene=mouth1&mouthmode=hold&sp=${SP}${(process.env.AX1_MODE || '').startsWith('fin') ? '&finart=1' : process.env.AX1_MODE === 'lips' ? '&lips=1' : ''}${process.env.AX1_XQ ?? ''}` }); await ready(); if (process.env.AX1_FORCEPX) await ev(`__detailPx(${process.env.AX1_FORCEPX})`);
await setup(38, 3, 7); await sleep(2500);
const cell = async (on, t) => { // one frame: flag, frozen clock, redraw, crop the canvas around the head
  await ev(`document.querySelectorAll("dialog[open]").forEach(d => d.close()); __mouthHold(0, 0, 0, 0); ${process.env.AX1_MODE === "fin" ? `__finSet(${on}); __finForce(${on ? Math.min(1, (t - 10) / (period / NC) / (NC - 1)) : 0});` : ["strike", "fincalm", "lips", "vent"].includes(process.env.AX1_MODE) ? "" : `__breatheSet(${on}); __breatheT(${t});`} 1`); if (process.env.AX1_MODE === "vent") await ev(`(() => { let o; __gb.viewer.active[0].scene.traverse(x => { if ((x.userData.roam || x.userData.cling || x.userData.crawl) && !o) o = x; }); o.userData.breath = ${on ? 1 : 0}; return 1; })()`);
if (process.env.AX1_MODE === "lips") await ev(`(async () => { const m = await import('/src/render/lipDrive.ts'); m.LIPS_FORCE.v = ${on ? 1 : 0}; m.LIPS.now = () => ${t / (NC) / 1.6 * 1.0 + 0.0}; let n = 0, d = 0; __gb.viewer.active[0].scene.traverse(x => { const mt = x.material; if (x.isMesh && mt && mt.userData && mt.userData.lips) { n++; if (x.geometry.attributes.aBrb && x.geometry.attributes.position.count > 200) d++; } }); return n + ' lips meshes, ' + d + ' disc-sized'; })()`).then(r => { if (process.env.AX1_LOG) console.log(r); });
if (process.env.AX1_MODE === "fincalm") await ev(`(async () => { const m = await import('/src/render/finArt.ts'); m.FINART.on = ${on}; m.FINART.force = null; let o; __gb.viewer.active[0].scene.traverse(x => { if (x.userData.moA && !o) o = x; }); const u = o.userData; u.fbT = u.fbC = u.fbP = u.fbB = undefined; const tend = 0.1 + [0.02, 0.1, 0.2, 0.35, 0.6, 1.0][${t}]; let tt = 0; m.FINART.now = () => tt; for (tt = 0; tt <= tend + 1e-9; tt += 0.02) { u.calm = tt < 0.1 ? 1 : 0.15; m.finDraw(u); } return u.fbB; })()`);
if (process.env.AX1_MODE === "strike") await ev(`(async () => { const m = await import('/src/render/strikeDrive.ts'); m.STRIKE.on = ${on}; let o; __gb.viewer.active[0].scene.traverse(x => { if (x.userData.moA && !o) o = x; }); m.STRIKE.now = () => 5 + ${0.08 + 0.84 * t / (NC - 1)} * m.STRIKE_PROFILE.dur; o.userData.strikeT0 = 5; return 1; })()`); await ev(RAF); await sleep(250);
  const [x, y0] = await headAt(), y = y0 + +(process.env.AX1_DY ?? 0); if (process.env.AX1_LOG) console.log("head", x.toFixed(0), y0.toFixed(0), await ev("JSON.stringify(__gb.viewer.renderer.domElement.getBoundingClientRect())"));
  const [L, T] = await ev(`(() => { __gb.viewer.draw(); const r = __gb.viewer.renderer.domElement.getBoundingClientRect(); return [r.left, r.top]; })()`);
  const png = await s('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, L + x - W_ / 2), y: Math.max(0, T + y - H_ / 2), width: W_, height: H_, scale: +(process.env.AX1_SC ?? 2) } });
  return 'data:image/png;base64,' + png.data;
};
if (process.env.AX1_DUMP) { console.log(await ev(`(() => { const vp = __gb.viewer.active[0], out = []; vp.scene.traverse(x => { if (x.userData && (x.userData.roam || x.userData.moA || x.userData.crawl)) out.push([x.type, x.name, Object.keys(x.userData).join(','), x.children.map(c => c.type + ':' + c.children.length).join(' ')].join(' | ')); }); return out.join('\\n'); })()`)); }
const Z = +(process.env.AX1_ZOOM ?? 7), views = ['lips', 'vent'].includes(process.env.AX1_MODE) && process.env.AX1_EL ? [['below', +(process.env.AX1_AZ ?? 38), +process.env.AX1_EL, Z]] : process.env.AX1_MODE === 'fincalm' ? [['front', 80, 3, Z]] : process.env.AX1_MODE === 'fin' ? [['above', 25, 40, Z], ['front', 80, 3, Z]] : [['three-quarter', 38, 3, Z], ['front', 80, 3, Z]];
const hz = SP === 'oscar' ? 1.27 : 1.6, period = 1 / hz;
for (const [vn, az, el, zoom] of views) {
  await setup(az, el, zoom); await sleep(1500); if (process.env.AX1_VENTRAL) { await ventral(); await sleep(500); } else if (!process.env.AX1_NOCENTER) await center();
  const rows = [['OFF (flag default)', false], ['ON ?breathe=1', true]], imgs = [];
  for (const [, on] of rows) for (let k = 0; k < NC; k++) imgs.push(await cell(on, ['strike', 'fincalm', 'lips', 'vent'].includes(process.env.AX1_MODE) ? k : 10 + k * period / NC));
  const png = await ev(`(async () => { const imgs = ${JSON.stringify(imgs)}, ims = await Promise.all(imgs.map(u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; }))), w = ims[0].width, h = ims[0].height, c = document.createElement('canvas'); c.width = w * ${NC}; c.height = h * 2 + 28; const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '20px sans-serif'; g.fillStyle = '#fff';
    ims.forEach((im, i) => { const r = Math.floor(i / ${NC}), col = i % ${NC}; g.drawImage(im, col * w, r * h + 28); }); g.fillText('${SP} ${vn}: top row OFF (flag default), bottom row ON (${process.env.AX1_MODE === "vent" ? "existing mouth working (userData.breath 1), no flag" : process.env.AX1_MODE === "lips" ? "?lips=1, barbel sweep at full activity (placeholder)" : process.env.AX1_MODE === "fincalm" ? "?finart=1, brake from calm 1 to 0.15 (real trigger)" : process.env.AX1_MODE === "strike" ? "?strike=1, __strikeFire, placeholder profile" : "?breathe=1"}), ${NC} phases across one ${process.env.AX1_MODE === "lips" ? "sweep cycle (1.6 Hz)" : process.env.AX1_MODE === "fincalm" ? "time after the stop (0.02-1.0 s)" : process.env.AX1_MODE === "strike" ? "strike (8-92 % of 0.28 s)" : "breath cycle"} (frozen clock), pose channels 0', 8, 20); return c.toDataURL('image/png').split(',')[1]; })()`);
  writeFileSync(join(OUT, `ax1-${process.env.AX1_MODE === 'fin' ? 'finbrake' : process.env.AX1_MODE === 'strike' ? 'strike' : process.env.AX1_MODE === 'fincalm' ? 'finbrake-calm' : process.env.AX1_MODE === 'vent' ? 'ventral' : process.env.AX1_MODE === 'lips' ? 'lips' : 'breathe'}-${SP}-${vn}-off-on.png`), Buffer.from(png, 'base64')); console.log('strip', vn); if (process.env.AX1_XQ) console.log('dpx', await ev(`(() => { let o; __gb.viewer.active[0].scene.traverse(x => { if (x.userData.moA && !o) o = x; }); return o ? o.userData.dpx : null; })()`));
}
const cost = await ev(`(async () => { const m = await import('/src/render/breathDrive.ts'); const ud = { moTl: 300 }, o = [0, 0, 0], N = 200000; const t = performance.now(); for (let i = 0; i < N; i++) m.breathChannels(ud, o); return { ns_per_call: +((performance.now() - t) / N * 1e6).toFixed(0), note: 'JS only, per mesh draw of a fish with anatomy; the shader and its uniforms are unchanged by the flag' }; })()`);
if (!['strike', 'fincalm', 'lips', 'vent'].includes(process.env.AX1_MODE)) { console.log('cost', JSON.stringify(cost)); writeFileSync(join(OUT, 'ax1-cost.json'), JSON.stringify(cost, null, 1)); }
try { await send('Browser.close'); } catch { /* gone */ } proc.kill(); if (dev) await dev.close(); await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
process.exit(0);
