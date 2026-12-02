// Time-balanced test sharding (QU1 2026-12-02): vitest's own --shard splits by file hash, which left shard 4 at ~16 min while the
// others took 5-9. This prints the test files of shard N of TOTAL so that every shard gets about the same total seconds
// (longest-processing-time-first). Weights: seconds per file from a times.json ({"test/x.test.ts": 12.3}), kept on the train/state
// branch and refreshed after every green batch; a file with no entry is estimated from its size. Every shard job gets the SAME
// times.json (the plan job passes it along), so the shards always partition the whole suite exactly once.
//   node scripts/shard-files.mjs manifest <total> [times.json]   -> JSON {total, shards: {"1": [files], ...}}, made ONCE by the plan job
//   node scripts/shard-files.mjs pick <shard> <manifest.json>    -> the files of one shard, read from that single manifest
// A shard never computes its own partition and never falls back to vitest's --shard, so the shards cannot overlap or omit a file;
// vitest-report.mjs --manifest checks afterwards that every manifest file actually ran.
import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2];
if (mode === 'pick') {
  const m = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
  const list = m.shards?.[process.argv[3]];
  if (!Array.isArray(list) || !list.length) { console.error('shard-files: no files for that shard in the manifest'); process.exit(2); }
  const gone = list.filter((f) => !fs.existsSync(f));
  if (gone.length) { console.error('shard-files: manifest lists files missing from this checkout: ' + gone.join(' ')); process.exit(2); }
  console.log(list.join(' ')); process.exit(0);
}
if (mode !== 'manifest') { console.error('usage: shard-files.mjs manifest <total> [times.json] | pick <shard> <manifest.json>'); process.exit(2); }
const [total, timesFile] = [Number(process.argv[3]), process.argv[4]];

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
if (process.env.SHARD_DEBUG) console.error(bins.map((b, i) => `shard ${i + 1}: ${b.files.length} files, ~${Math.round(b.t)} s`).join(String.fromCharCode(10)) + ` (${known.length} measured)`);
const all = bins.flatMap((b) => b.files).sort();
if (all.length !== files.length || new Set(all).size !== files.length) { console.error('shard-files: partition is not exact'); process.exit(3); }
console.log(JSON.stringify({ total, shards: Object.fromEntries(bins.map((b, i) => [String(i + 1), b.files.sort()])), files: files }));
