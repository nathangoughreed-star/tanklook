// Window-2 driver 2: T3 (retention, dev server) then T4 (a4-perf). Output to data/w2/t3.txt, t4.json/t4.txt. Always kills the dev server.
import { spawn, spawnSync, execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const D = 'research/programs/perf-campaign/data/w2', st = { steps: [], start: new Date().toISOString(), sha: execSync('git rev-parse HEAD').toString().trim() };
const save = () => writeFileSync(`${D}/driver2.json`, JSON.stringify(st, null, 1));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173', '--strictPort'], { stdio: 'ignore' });
try {
  await sleep(15000);
  let t = Date.now(); let r = spawnSync('node', ['scripts/perf-retention.mjs', '--scenes', 'planted,iwagumi,ss2-blackwater,reef,ss2-clownnano,betta-bowl', '--rounds', '12', '--frames', '60'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  writeFileSync(`${D}/t3.txt`, (r.stdout ?? '') + '\n--stderr--\n' + (r.stderr ?? '')); st.steps.push({ name: 't3', exit: r.status, sec: Math.round((Date.now() - t) / 1000) }); save();
} finally { try { execSync(`taskkill /F /T /PID ${srv.pid}`, { stdio: 'ignore' }); } catch {} }
const t = Date.now(); const r = spawnSync('node', ['scripts/a4-perf.mjs', '--pairs', '60', '--out', `${D}/t4.json`], { encoding: 'utf8', maxBuffer: 1 << 28 });
writeFileSync(`${D}/t4.txt`, (r.stdout ?? '') + '\n--stderr--\n' + (r.stderr ?? '')); st.steps.push({ name: 't4', exit: r.status, sec: Math.round((Date.now() - t) / 1000) });
st.end = new Date().toISOString(); st.result = 'DONE'; save();
