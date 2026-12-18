// Window-2 part 2 driver. node w2-driver3.mjs <stage>: stage a = quiet-wait + build + T3 retry + P5 (Arc); b = P5 (NVIDIA); c = E2.0 blocks (ER2 E1 branch dev server, Arc).
// Sequential only. Writes data/w2/driver3-<stage>.json. Always kills dev servers it started and any browser by profile name (the tools do their own cleanup).
import { spawn, spawnSync, execSync } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
const D = 'research/programs/perf-campaign', stage = process.argv[2], st = { stage, steps: [], start: new Date().toISOString(), sha: execSync('git rev-parse HEAD').toString().trim() };
const save = () => writeFileSync(`${D}/data/w2/driver3-${stage}.json`, JSON.stringify(st, null, 1));
const step = (name, cmd, args, env = {}, cwd) => { const t = Date.now(); const r = spawnSync(cmd, args, { encoding: 'utf8', cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }); st.steps.push({ name, exit: r.status, sec: Math.round((Date.now() - t) / 1000), tail: ((r.stdout ?? '') + (r.stderr ?? '')).slice(-300) }); save(); return r.status; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function withServer(cwd, port, fn) { const srv = spawn('node', ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd, stdio: 'ignore' }); try { await sleep(15000); return await fn(); } finally { try { execSync(`taskkill /F /T /PID ${srv.pid}`, { stdio: 'ignore' }); } catch {} } }
mkdirSync(`${D}/data/w2`, { recursive: true });
if (stage === 'a') {
  if (step('quiet-watch', 'node', [`${D}/scripts/quiet-watch.mjs`, `${D}/data/w2/quiet-watch-b.json`]) !== 0) { st.result = 'NOT QUIET (timeout)'; save(); process.exit(2); }
  if (step('build', 'node', ['node_modules/vite/bin/vite.js', 'build', '--outDir', 'dist-perf2'], { VITE_GB_HANDLE: '1' }) !== 0) { st.result = 'BUILD FAILED'; save(); process.exit(3); }
  await withServer('.', 5173, async () => step('t3', 'node', ['scripts/perf-retention.mjs', '--scenes', 'planted,iwagumi,ss2-blackwater,reef,ss2-clownnano,betta-bowl', '--rounds', '12', '--frames', '60', '--out', `${D}/data/w2/t3-retention-b.json`]));
  step('p5-arc', 'node', [`${D}/scripts/p3-run.mjs`, 'p5']); step('p5-arc-analyze', 'node', [`${D}/scripts/p5-analyze.mjs`, `${D}/data/p5/arc`]);
} else if (stage === 'b') {
  step('p5-nv', 'node', [`${D}/scripts/p3-run.mjs`, 'p5'], { W2_GPU: 'nvidia' }); step('p5-nv-analyze', 'node', [`${D}/scripts/p5-analyze.mjs`, `${D}/data/p5/nv`]);
} else if (stage === 'c') {
  const WT = 'C:/Users/nreed/Glass Box/.claude/worktrees/er2-e1-probe', scenes = { fig1: 'research/visual/er1/scenes/fig1.json', 'betta-bowl': 'src/examples/betta-bowl.json' }, arms = { A: '', AA: 'x=2', B: 'fx=roomshader', C: 'fx=roomstd' };
  mkdirSync(`${D}/data/w2/e20`, { recursive: true });
  await withServer(WT, 5174, async () => { for (let rep = 1; rep <= 5; rep++) for (const [sn, sp] of Object.entries(scenes)) for (const [an, aq] of Object.entries(rep % 2 ? arms : Object.fromEntries(Object.entries(arms).reverse()))) step(`e20-${sn}-${an}-r${rep}`, 'node', [`${D}/scripts/e20-probe.mjs`, '--url', 'http://127.0.0.1:5174/', '--scene', sp, '--arm', aq, '--out', `${D}/data/w2/e20/${sn}-${an}-r${rep}.json`, '--frames', '300']); });
}
st.end = new Date().toISOString(); st.result = 'DONE'; save();
