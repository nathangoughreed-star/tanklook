// BV1 (R326): matched off/on strip for the per-species review switch. One page per call:
//   node scripts/bv1-strip.mjs <baseUrl> <off|on> [species=pandacory]      e.g. http://localhost:5198/ off
// off = ?scene=bh1&bhsp=none (old sim, every species; ?bhsp stops the review tank turning every pilot on); on = ?scene=bh1&bhsp=<species> (only that species on the new system). Same scene, same seed,
// natural per-frame stepping disabled, the sim is stepped by hand (headless software GL draws far below real time), so both runs see the same sim seconds.
// Writes research/screens/BV1/<species>-<label>-<sec>s.jpg and BV1/<species>-<label>.json (per-step CPU, rest share, speed stats for that species).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const [BASE, LABEL, SP = 'pandacory'] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), OUT = 'research/screens/BV1';
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1200,700', '--user-data-dir=' + (tempProfile('bv1-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(e.slice(0, 80) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 700, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '?scene=bh1' + (SP === 'all' ? '' : '&bhsp=' + (LABEL === 'off' ? 'none' : SP)) + (LABEL === 'leaf' ? '&bhleaf' : '') + (LABEL === 'stress' ? '&stress=1' : '') });
for (let i = 0; i < 240; i++) { if (await ev('!!window.__gb?.viewer?.vps?.[0]?.meshById').catch(() => false)) break; await sleep(1000); }
await sleep(4000);
await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); true`); await sleep(1500);
// freeze the natural stepping (dt 0 still builds the sim and applies poses), then wait for the sim
await ev(`(() => { const r = window.__gb.viewer.roam, o = r.update.bind(r); r.update = (m, dt, on, p) => o(m, 0, on, p); return true; })()`);
for (let i = 0; i < 120; i++) { if (await ev('!!window.__gb.viewer.roam.sim && (' + (LABEL !== 'off') + ' ? !!window.__bhSim : true)').catch(() => false)) break; await sleep(1000); }
await sleep(1500);
const ids = await ev(`(() => { const out = []; for (const [i, m] of window.__gb.viewer.vps[0].meshById) { const s = m.userData.roam?.spec; if (s && ('${SP}' === 'all' || s.kind === '${SP}')) out.push([s.id, s.len]); } return out; })()`);
const total = await ev(`window.__gb.viewer.vps[0].meshById.size`);
console.log('mind on cory:', await ev(`(() => { const S = window.__gb.viewer.roam.sim; return JSON.stringify([!!window.__bhSim, typeof S.mind, S.mind ? S.mind(${ids[0][0]}) !== null : null, location.search]); })()`));
console.log(LABEL, SP, 'ids', JSON.stringify(ids), 'fish in tank', total);
if (!ids.length) { console.log('no such species in the bh1 tank'); ch.kill(); process.exit(1); }
// 1) CPU: 300 sim seconds in 0.05 steps, timed, with the species' pose recorded each step (rest = speed under 0.1 body lengths per second)
const stats = await ev(`(() => { const S = window.__gb.viewer.roam.sim, ids = ${JSON.stringify(ids)}; const T = []; const prev = new Map(); let rest = 0, n = 0; const sp = [];
  const tally = {}, nn = []; const kinds = new Map(); for (const [i] of ids) { const m = window.__gb.viewer.vps[0].meshById.get(i); kinds.set(i, m?.userData.roam?.spec.kind); }
  window.__st = []; for (let k = 0; k < 6000; k++) { const t0 = performance.now(); S.step(0.05); T.push(performance.now() - t0);
    for (const [i, len] of ids) { const p = S.pose(i), q = prev.get(i); if (q) { const v = Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) / 0.05 / len; sp.push(v); if (v < 0.1) rest++; n++; } prev.set(i, [p.x, p.y, p.z]); }
    if (k % 10 === 0) { for (const [i, len] of ids) { const b = (S.behavior ? S.behavior(i) : '').split(':')[0]; tally[b] = (tally[b] || 0) + 1; const p = S.pose(i); let bd = 1e9; for (const [j] of ids) { if (j === i || kinds.get(j) !== kinds.get(i)) continue; const q = S.pose(j); bd = Math.min(bd, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)); } if (bd < 1e9) nn.push(bd / len); } } }
  const sorted = T.slice().sort((a, b) => a - b), spd = sp.slice().sort((a, b) => a - b), q = (a, f) => a[Math.floor(f * (a.length - 1))];
  return { stepMsMean: T.reduce((a, b) => a + b, 0) / T.length, stepMsMedian: q(sorted, 0.5), stepMsP95: q(sorted, 0.95), restShare: rest / n, speedBLmedian: q(spd, 0.5), speedBLp95: q(spd, 0.95), speedBLmax: spd.at(-1), simSeconds: 300, behaviorTally: tally, nearestSameKindBL: nn.length ? nn.reduce((a, b) => a + b, 0) / nn.length : null }; })()`);
console.log(JSON.stringify(stats));
// 2) the strip: a fresh start, shots at fixed sim times
await ev(`(() => { const r = window.__gb.viewer.roam; r.reset(); return true; })()`);
for (let i = 0; i < 120; i++) { if (await ev('window.__gb.viewer.roam.key !== ""').catch(() => false)) break; await sleep(1000); } // the sim is rebuilt lazily by the next draw: step only the NEW one
await sleep(1000);
let t = 0; const times = [6, 20, 40, 70];
for (const T of times) {
  await ev(`(() => { const S = window.__gb.viewer.roam.sim; for (let k = 0; k < ${Math.round((T - t) / 0.05)}; k++) S.step(0.05); return true; })()`); t = T;
  await ev('window.__gb.viewer.draw(); window.__gb.viewer.draw(); true'); await sleep(300); // draw() applies the stepped poses (the page only redraws on demand)
  console.log('t', T, 'species heights above the lowest (mm)', await ev(`(() => { const S = window.__gb.viewer.roam.sim; return JSON.stringify(${JSON.stringify(ids.map(x => x[0]))}.map(i => { const p = S.pose(i); return [i, Math.round(p.y), S.behavior ? S.behavior(i) : '']; })); })()`));
  const rc = await ev(`(() => { const b = window.__gb.viewer.renderer.domElement.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`); // the lower 55 % of the tank view (sand, where the corys live)
  const q = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { x: rc[0], y: rc[1] + rc[3] * 0.45, width: rc[2], height: rc[3] * 0.55, scale: 1.5 } }); writeFileSync(`${OUT}/${SP}-${LABEL}-${T}s.jpg`, Buffer.from(q.result.data, 'base64'));
  // a close crop on the highest fish of the species when one sits well above the floor (a leaf perch)
  const hi = await ev(`(() => { const S = window.__gb.viewer.roam.sim, v = window.__gb.viewer, vp = v.vps[0]; let best = null; for (const i of ${JSON.stringify(ids.map(x => x[0]))}) { const y = S.pose(i).y; if (!best || y > best[1]) best = [i, y]; } if (!best || best[1] < 95) return null; const m = vp.meshById.get(best[0]), qq = m.getWorldPosition(vp.cam.position.clone()).project(vp.cam), b = v.renderer.domElement.getBoundingClientRect(); return [b.left + (qq.x + 1) / 2 * b.width, b.top + (1 - qq.y) / 2 * b.height, best[0], best[1]]; })()`);
  if (hi) { const c = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85, clip: { x: Math.max(0, hi[0] - 140), y: Math.max(0, hi[1] - 90), width: 280, height: 180, scale: 2.5 } }); writeFileSync(`${OUT}/${SP}-${LABEL}-closeup-${T}s.jpg`, Buffer.from(c.result.data, 'base64')); console.log('closeup', T, 'fish', hi[2], 'y', Math.round(hi[3])); }
}
writeFileSync(`${OUT}/${SP}-${LABEL}.json`, JSON.stringify({ label: LABEL, species: SP, ids, fishInTank: total, ...stats }, null, 1));
ch.kill(); ws.close(); process.exit(0);
