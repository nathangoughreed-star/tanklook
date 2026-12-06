// PX1 (R329): summarize a scripts/perf-retention.mjs report as per-scene steady-state numbers and a retention verdict.
//   node scripts/px1-retention-summary.mjs <report.json> [--max-slope 1.0]
// Per scene, using rounds >= 2 (round 1 warms caches): least-squares slope of post-GC JS heap and backing storage in MiB per
// cycle, and whether GPU geometries / textures / programs / DOM nodes grew. Verdict FAIL if heap slope > --max-slope (MiB per
// cycle) or geometries or textures grew after round 2. Exit code 1 on FAIL, so a new system can gate on it.
import { readFileSync } from 'node:fs';
const a = process.argv.slice(2), mi = a.indexOf('--max-slope');
const maxSlope = mi >= 0 ? +a[mi + 1] : 1.0, file = a.find((x, i) => !x.startsWith('--') && (mi < 0 || i !== mi + 1));
if (!file) { console.error('usage: px1-retention-summary.mjs <report.json> [--max-slope MiB]'); process.exit(2); }
const rep = JSON.parse(readFileSync(file, 'utf8')), MiB = 1048576;
if (!rep.complete) { console.error('report incomplete: ' + (rep.error ?? '').slice(0, 200)); process.exit(2); }
const slope = ys => { const n = ys.length, mx = (n - 1) / 2, my = ys.reduce((s, y) => s + y, 0) / n; let num = 0, den = 0; ys.forEach((y, x) => { num += (x - mx) * (y - my); den += (x - mx) ** 2; }); return den ? num / den : 0; };
let fail = false;
for (const name of [...new Set(rep.records.map(r => r.scene))]) {
  const rs = rep.records.filter(r => r.scene === name && r.round >= 2);
  if (rs.length < 3) continue;
  const col = k => rs.map(r => r[k]), grew = k => Math.max(...col(k)) > col(k)[0];
  const hs = slope(col('heapUsedBytes').map(x => x / MiB)), bs = slope(col('backingStorageBytes').map(x => x / MiB));
  const bad = hs > maxSlope || grew('gpuGeometries') || grew('gpuTextures');
  fail ||= bad;
  console.log(`${bad ? 'FAIL' : 'ok  '} ${name.padEnd(34)} heap ${(rs.at(-1).heapUsedBytes / MiB).toFixed(1)} MiB (${hs.toFixed(2)}/cycle) backing ${(rs.at(-1).backingStorageBytes / MiB).toFixed(0)} MiB (${bs.toFixed(2)}/cycle) geo ${rs.at(-1).gpuGeometries} tex ${rs.at(-1).gpuTextures} prog ${rs.at(-1).programs} nodes ${rs.at(-1).dom?.nodes} calls ${rs.at(-1).drawCalls} tris ${rs.at(-1).triangles}`);
}
console.log(fail ? 'RETENTION FAIL' : `RETENTION OK (heap slope <= ${maxSlope} MiB/cycle, geometries and textures flat, rounds >= 2)`);
process.exit(fail ? 1 : 0);
