// Window-2 driver: wait for quiet, build, run T5 then T6 sequentially, analyze. Writes data/w2/driver.json. Exits always (never leaves browsers).
import { spawnSync } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';
const D = 'research/programs/perf-campaign', st = { steps: [] };
const save = () => writeFileSync(`${D}/data/w2/driver.json`, JSON.stringify(st, null, 1));
const step = (name, cmd, args) => { const t = Date.now(); const r = spawnSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], shell: false, maxBuffer: 1 << 28 }); st.steps.push({ name, exit: r.status, sec: Math.round((Date.now() - t) / 1000), tail: ((r.stdout ?? '') + (r.stderr ?? '')).slice(-600) }); save(); return r.status; };
const w = step('quiet-watch', 'node', [`${D}/scripts/quiet-watch.mjs`, `${D}/data/w2/quiet-watch.json`]);
if (w !== 0) { st.result = 'NOT QUIET (timeout)'; save(); process.exit(2); }
if (!existsSync('node_modules')) step('junction', 'powershell', ['-NoProfile', '-Command', `New-Item -ItemType Junction -Path node_modules -Target 'C:\\Users\\nreed\\Glass Box\\node_modules' | Out-Null`]);
process.env.VITE_GB_HANDLE = '1';
if (step('build', 'node', ['node_modules/vite/bin/vite.js', 'build', '--outDir', 'dist-perf2']) !== 0) { st.result = 'BUILD FAILED'; save(); process.exit(3); }
for (const item of ['t5', 't6']) {
  step(`run-${item}`, 'node', [`${D}/scripts/p3-run.mjs`, item]);
  step(`analyze-${item}`, 'node', [`${D}/scripts/p3-analyze.mjs`, item]);
}
st.result = 'DONE'; save();
