// Smoke of e20-probe.mjs on the ER2 E1 branch dev server (one run, arm B). Always kills the dev server.
import { spawn, spawnSync, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const WT = 'C:/Users/nreed/Glass Box/.claude/worktrees/er2-e1-probe', D = 'research/programs/perf-campaign';
const out = process.argv[2] ?? `${D}/data/w2/e20-smoke.json`, arm = process.argv[3] ?? 'fx=roomshader';
if (!existsSync(WT)) { spawnSync('git', ['worktree', 'add', '--detach', WT, 'origin/er2/e1-code'], { stdio: 'inherit' }); spawnSync('powershell', ['-NoProfile', '-Command', `New-Item -ItemType Junction -Path '${WT}\\node_modules' -Target 'C:\\Users\\nreed\\Glass Box\\node_modules' | Out-Null`]); }
const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5174', '--strictPort'], { cwd: WT, stdio: 'ignore' });
try {
  await new Promise(r => setTimeout(r, 15000));
  const r = spawnSync('node', [`${D}/scripts/e20-probe.mjs`, '--url', 'http://127.0.0.1:5174/', '--scene', 'research/visual/er1/scenes/fig1.json', '--arm', arm, '--out', out, '--frames', '100'], { encoding: 'utf8' });
  console.log(r.stdout, r.stderr?.slice(-500));
} finally { try { execSync(`taskkill /F /T /PID ${srv.pid}`, { stdio: 'ignore' }); } catch {} }
