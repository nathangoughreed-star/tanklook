// Time-balanced test sharding (QU1 2026-12-02): vitest's own --shard splits by file hash, which left shard 4 at ~16 min while the
// others took 5-9. This prints the test files of shard N of TOTAL so that every shard gets about the same total seconds
// (longest-processing-time-first). Weights: seconds per file from a times.json ({"test/x.test.ts": 12.3}), kept on the train/state
// branch and refreshed after every green batch; a file with no entry is estimated from its size. Every shard job gets the SAME
// times.json (the plan job passes it along), so the shards always partition the whole suite exactly once.
//   node scripts/shard-files.mjs <shard 1..total> <total> [times.json]
import fs from 'node:fs';
import path from 'node:path';

const [shard, total, timesFile] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
if (!(shard >= 1 && shard <= total)) { console.error('usage: shard-files.mjs <shard> <total> [times.json]'); process.exit(2); }

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.posix.join(dir, e.name);
    if (e.isDirectory()) walk(p); else if (/\.test\.ts$/.test(e.name)) files.push(p);
  }
})('test');
files.sort();

let times = {};
try { if (timesFile && fs.existsSync(timesFile)) times = JSON.parse(fs.readFileSync(timesFile, 'utf8') || '{}'); } catch { times = {}; }
// Known heavy files until the first measurements exist (rockBudget: ~6 min locally, it cannot be split across workers).
const SEED = { 'test/rockBudget.test.ts': 360 };
const known = Object.values(times).filter(Number.isFinite);
const sec = (f) => times[f] ?? SEED[f] ?? Math.max(0.5, fs.statSync(f).size / 4000);

const bins = Array.from({ length: total }, () => ({ t: 0, files: [] }));
for (const f of [...files].sort((a, b) => sec(b) - sec(a) || (a < b ? -1 : 1))) {
  const b = bins.reduce((m, x) => (x.t < m.t ? x : m), bins[0]);
  b.files.push(f); b.t += sec(f);
}
if (process.env.SHARD_DEBUG) console.error(bins.map((b, i) => `shard ${i + 1}: ${b.files.length} files, ~${Math.round(b.t)} s`).join('\n') + `\n(${known.length} measured)`);
console.log(bins[shard - 1].files.sort().join(' '));
