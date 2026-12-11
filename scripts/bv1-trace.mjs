// BV1 (R326): trace a species' speed outliers and height in the bh1 review tank. One page per call:
//   node scripts/bv1-trace.mjs <baseUrl> <off|on> [species=pandacory] [simSeconds=3600] [seeds=1]
// Steps the sim by hand (0.05 s), records per fish per step: speed in body lengths/s, mind state (cur), behavior string, height above the lowest
// point seen. Writes research/screens/BV1/<species>-<label>-trace.json: speed histogram, frames over 3 BL/s by state (episodes, durations, max),
// air trips per fish per hour, share of time above the floor by state, largest single-step jump.
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const [BASE, LABEL, SP = 'pandacory', SECS = '3600', SEEDS = '1'] = process.argv.slice(2), PORT = 9400 + (process.pid % 500), OUT = 'research/screens/BV1';
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=900,600', '--user-data-dir=' + (tempProfile('bv1t-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(e.slice(0, 80) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
await send('Page.navigate', { url: BASE + '?scene=bh1&bhsp=' + (LABEL === 'on' ? SP : 'none') });
for (let i = 0; i < 240; i++) { if (await ev('!!window.__gb?.viewer?.vps?.[0]?.meshById').catch(() => false)) break; await sleep(1000); }
await sleep(4000);
await ev(`(() => { const r = window.__gb.viewer.roam, o = r.update.bind(r); r.update = (m, dt, on, p) => o(m, 0, on, p); return true; })()`);
for (let i = 0; i < 120; i++) { if (await ev('!!window.__gb.viewer.roam.sim').catch(() => false)) break; await sleep(1000); }
const out = [];
for (let seed = 0; seed < Number(SEEDS); seed++) {
  if (seed > 0) { await ev('window.__gb.viewer.roam.reset(); true'); for (let i = 0; i < 120; i++) { if (await ev('window.__gb.viewer.roam.key !== ""').catch(() => false)) break; await sleep(1000); } await sleep(1000); }
  const r = await ev(`(() => { const S = window.__gb.viewer.roam.sim, ids = []; for (const [, m] of window.__gb.viewer.vps[0].meshById) { const s = m.userData.roam?.spec; if (s && s.kind === '${SP}') ids.push([s.id, s.len]); }
    window.__dbgOut = [];
    const hot = []; let prevYaw = new Map();
    const BIN = [0.1, 0.5, 1, 2, 3, 4, 4.8, 6, 8, 10, 1e9], hist = BIN.map(() => 0), ev3 = {}, hi = {}, air = {}; let n = 0, maxJump = 0, minY = 1e9, ys = [];
    const prev = new Map(), runs = new Map(), steps = Math.round(${SECS} / 0.05);
    for (let k = 0; k < steps; k++) { S.step(0.05);
      for (const [i, len] of ids) { const p = S.pose(i), q = prev.get(i), m = S.mind ? S.mind(i) : null, st = (m ? m.cur : '') + '|' + (S.behavior ? S.behavior(i) : '');
        if (p.y < minY) minY = p.y; ys.push([i, st, p.y]);
        if (q) { const d = Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) / len, v = d / 0.05; if (d > maxJump) maxJump = d; if (v > 10 && hot.length < 12) hot.push({ t: +(k * 0.05).toFixed(2), fish: i, st, v: +v.toFixed(1), dx: +((p.x - q[0]) / len).toFixed(3), dy: +((p.y - q[1]) / len).toFixed(3), dz: +((p.z - q[2]) / len).toFixed(3), dyaw: +(p.yaw - q[3]).toFixed(1), since: m ? +m.since.toFixed(2) : null }); n++; hist[BIN.findIndex(b => v < b)]++;
          const run = runs.get(i);
          if (v > 3) { const e = ev3[st] ??= { frames: 0, episodes: 0, max: 0, longest: 0 }; e.frames++; if (v > e.max) e.max = v; if (!run) { e.episodes++; runs.set(i, { st, f: 1 }); } else run.f++; if (run) { if (run.f > e.longest) e.longest = run.f; } }
          else if (run) { const e = ev3[run.st]; if (run.f > e.longest) e.longest = run.f; runs.delete(i); } }
        prev.set(i, [p.x, p.y, p.z, p.yaw]); } }
    const byState = {}; for (const [, st, y] of ys) { const b = byState[st] ??= { n: 0, hi: 0 }; b.n++; if (y > minY + 80) b.hi++; }
    const counts = ids.map(([i]) => S.mind ? S.mind(i)?.count : null);
    const airs = ids.map(([i]) => { const m = S.mind ? S.mind(i) : null; return m && m.count ? m.count.air ?? 0 : null; });
    const above = ys.filter(t => t[2] > minY + 80).length / ys.length;
    return { counts, hot, fish: ids.length, steps: n, hist: BIN.map((b, j) => [b, hist[j] / n]), over3: ev3, maxJumpBL: maxJump, airTotals: airs, airPerFishPerHour: airs.every(a => a != null) ? airs.map(a => a * 3600 / ${SECS}) : null, minY, shareAbove80mm: above,
      stateShares: Object.fromEntries(Object.entries(byState).map(([k, v]) => [k, { share: v.n / ys.length, hiShare: v.hi / v.n }]).sort((a, b) => b[1].share - a[1].share).slice(0, 14)) }; })()`);
  console.log(JSON.stringify(r)); out.push(r);
}
writeFileSync(`${OUT}/${SP}-${LABEL}-trace.json`, JSON.stringify({ label: LABEL, species: SP, simSeconds: Number(SECS), runs: out }, null, 1));
ch.kill(); ws.close(); process.exit(0);
