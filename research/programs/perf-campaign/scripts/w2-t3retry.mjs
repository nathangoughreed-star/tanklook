// T3 single retry (first attempt: "Browser exited 0"). Always kills the dev server.
import { spawn, spawnSync, execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const D = 'research/programs/perf-campaign/data/w2';
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173', '--strictPort'], { stdio: 'ignore' });
try {
  await new Promise(r => setTimeout(r, 15000));
  const r = spawnSync('node', ['scripts/perf-retention.mjs', '--scenes', 'planted,iwagumi,ss2-blackwater,reef,ss2-clownnano,betta-bowl', '--rounds', '12', '--frames', '60', '--out', `${D}/t3-retention.json`], { encoding: 'utf8', maxBuffer: 1 << 28 });
  writeFileSync(`${D}/t3-retry.txt`, `exit ${r.status}\n` + (r.stdout ?? '').slice(-4000) + '\n--stderr--\n' + (r.stderr ?? '').slice(-2000));
} finally { try { execSync(`taskkill /F /T /PID ${srv.pid}`, { stdio: 'ignore' }); } catch {} }
