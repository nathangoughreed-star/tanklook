// BH4: free-wander A/B (same seed/scene): flag off vs on, hand-stepped sim, turn-episode statistics. node scripts/bh4-wander.mjs <base> [seconds=120] -> research/behavior/loco/lab/wander.json
import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs';
const BASE = process.argv[2], SEC = Number(process.argv[3] ?? 120), PORT = 9400 + (process.pid % 500), DT = 0.01;
const sleep = ms => new Promise(r => setTimeout(r, ms)); const res = {};
for (const label of ['old', 'pulse']) {
  const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1000,700', '--user-data-dir=' + (process.env.TEMP + '/bh4w-' + Date.now() + label), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  await send('Page.navigate', { url: BASE + '?scene=loco1&bh&fish=danio' + (label === 'pulse' ? '&pulse' : '') });
  for (let i = 0; i < 180; i++) { if (await ev('!!window.__bhSim && !!window.__loco').catch(() => false)) break; await sleep(1000); }
  await sleep(2000);
  res[label] = await ev(`(() => { const S = window.__bhSim, L = 50, n = Math.round(${SEC} / ${DT}); window.__loco.release(); S.step(0.0001); const A = []; let pulseSteps = 0; const T0 = performance.now();
    for (let k = 0; k < n; k++) { S.step(${DT}); const p = S.pose(1); A.push([p.x, p.z, p.yaw, p.curl || 0, p.pulse || 0]); if ((p.pulse || 0) > 0) pulseSteps++; }
    const stepUs = (performance.now() - T0) / n * 1000; const yaw = [A[0][2]]; for (let k = 1; k < n; k++) { let d = A[k][2] - A[k - 1][2]; d = ((d + 540) % 360) - 180; yaw.push(yaw[k - 1] + d); }
    const rate = yaw.map((y, k) => k ? (y - yaw[k - 1]) / ${DT} : 0), sp = A.map((a, k) => k ? Math.hypot(a[0] - A[k - 1][0], a[1] - A[k - 1][1]) / ${DT} / L : 0);
    const eps = []; let cur = null, gap = 0; for (let k = 0; k < n; k++) { if (Math.abs(rate[k]) > 30) { if (!cur) cur = { s: k, e: k, pk: 0, d0: yaw[k] }; cur.e = k; cur.pk = Math.max(cur.pk, Math.abs(rate[k])); gap = 0; } else if (cur && ++gap > 5) { cur.d1 = yaw[cur.e]; eps.push(cur); cur = null; } } if (cur) { cur.d1 = yaw[cur.e]; eps.push(cur); }
    const E = eps.map(e => ({ dur: (e.e - e.s + 1) * ${DT} * 1000, dphi: e.d1 - e.d0, pk: e.pk, spd: sp[e.s] })).filter(e => Math.abs(e.dphi) > 5);
    const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : 0; };
    return { stepUs, seconds: ${SEC}, episodes: E.length, pulseSteps, durMs: [q(E.map(e => e.dur), .1), q(E.map(e => e.dur), .5), q(E.map(e => e.dur), .9)], peakRate: [q(E.map(e => e.pk), .1), q(E.map(e => e.pk), .5), q(E.map(e => e.pk), .9)], dphi: [q(E.map(e => Math.abs(e.dphi)), .1), q(E.map(e => Math.abs(e.dphi)), .5), q(E.map(e => Math.abs(e.dphi)), .9)], speedAtStartBL: [q(E.map(e => e.spd), .1), q(E.map(e => e.spd), .5), q(E.map(e => e.spd), .9)], slowTurnFrac: E.filter(e => e.spd < 0.3).length / Math.max(1, E.length), slowTurnLongFrac: E.filter(e => e.spd < 0.3 && e.dur > 400).length / Math.max(1, E.length), maxStepYawDeg: Math.max(...yaw.map((y, k) => k ? Math.abs(y - yaw[k - 1]) : 0)), maxStepMoveBL: Math.max(...sp) * ${DT}, meanSpeedBL: sp.reduce((a, b) => a + b, 0) / n, maxSpeedBL: Math.max(...sp), firstEps: E.slice(0, 12) }; })()`);
  console.log(label, JSON.stringify(res[label]).slice(0, 600)); ch.kill(); ws.close(); await sleep(1500);
}
writeFileSync('research/behavior/loco/lab/wander.json', JSON.stringify(res, null, 1)); process.exit(0);
