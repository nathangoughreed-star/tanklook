// BH5: wall-approach / hardscape-avoidance scenarios for the danio pulse pilot. node scripts/bh5-scen.mjs <base> <wall|rock> <old|pulseA|pulseD> [seconds]
// Hand-stepped sim (10 ms), one fish released toward a glass wall (wall) or toward a rock pile (rock, ?decor=1). Prints a summary line (min distance, turns by kind, peak yaw rate).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
const [BASE, SC, LABEL, SEC = '8'] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), sleep = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=900,600', '--user-data-dir=' + (tempProfile('bh5s-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Page.navigate', { url: BASE + '?scene=loco1&bh&fish=danio' + (SC === 'rock' ? '&decor=1' : '') + (LABEL.startsWith('pulse') ? '&pulse=' + (LABEL.slice(5) || 'A') : '') });
for (let i = 0; i < 180; i++) { if (await ev('!!window.__bhSim && !!window.__loco').catch(() => false)) break; await sleep(1000); }
await sleep(2000);
const start = SC === 'wall' ? 'x: 700, z: -229' : 'x: 420, z: -190';
const R = await ev(`(() => { const S = window.__bhSim, DT = 0.01, n = ${SEC} / DT; S.lab(1, { ${start}, y: 150, yawDeg: 0, speedBL: 2 }); for (let k = 0; k < 300; k++) S.step(0.002); S.lab(1, null);
  const A = []; for (let k = 0; k < n; k++) { S.step(DT); const p = S.pose(1); A.push([p.x, p.z, p.yaw, p.pulse || 0]); }
  let minWall = 1e9, minRock = 1e9, pk = 0, pulseSteps = 0, yawUn = [A[0][2]]; for (let k = 1; k < n; k++) { let d = A[k][2] - A[k - 1][2]; d = ((d + 540) % 360) - 180; yawUn.push(yawUn[k - 1] + d); }
  const rate = yawUn.map((y, k) => k ? (y - yawUn[k - 1]) / DT : 0); for (let k = 0; k < n; k++) { minWall = Math.min(minWall, 914.4 - A[k][0], A[k][0], -A[k][1], 457.2 + A[k][1]); minRock = Math.min(minRock, Math.hypot(A[k][0] - 640, A[k][1] + 190)); pk = Math.max(pk, Math.abs(rate[k])); if (A[k][3] > 0) pulseSteps++; }
  let rigid = 0, inPulse = false; for (let k = 0; k < n; k++) { const pl = A[k][3] > 0; if (!pl && Math.abs(rate[k]) > 60) rigid++; }
  return { seconds: ${SEC}, minWallMm: +minWall.toFixed(0), minDistToPileCentreMm: +minRock.toFixed(0), peakYawRateDegS: +pk.toFixed(0), totalTurnDeg: +yawUn.reduce((a, y, k) => a + (k ? Math.abs(y - yawUn[k - 1]) : 0), 0).toFixed(0), pulseStepsMs: pulseSteps * 10, nonPulseFastTurnStepsMs: rigid * 10, x1: A[0][0], xEnd: A[n - 1][0] }; })()`);
console.log(SC, LABEL, JSON.stringify(R)); ch.kill(); ws.close(); process.exit(0);
