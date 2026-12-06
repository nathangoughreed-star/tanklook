// PX1 (R329): summarize a scripts/perf-retention.mjs report as per-scene steady-state numbers and a retention verdict.
//   node scripts/px1-retention-summary.mjs <report.json> [--max-slope 1.0] [--max-backing-slope 1.0] [--min-rounds 4] [--expect-scenes a,b,c] [--expect-commit <sha>] [--allow-dirty]
// Per scene, using rounds >= 2 (round 1 warms caches): least-squares slope of post-GC JS heap and of backing storage (ArrayBuffers) in MiB per cycle, and whether GPU geometries / textures grew after round 2.
// Verdict FAIL if the heap or backing slope exceeds its limit, or geometries or textures grew. Exit codes: 0 OK, 1 FAIL, 2 the evidence cannot support a verdict (hardened 2026-12-06 after the PR #3 review:
// a gate must never print OK for incomplete evidence). Exit 2 when: the report is incomplete; a limit is not a finite number; no scene was evaluated; an expected scene is missing (the report's own
// `scenes` list, or --expect-scenes); a scene lacks distinct, ascending rounds 1..N (N = the report's `rounds`, at least --min-rounds); a scene has fewer than 3 samples at rounds >= 2; any observation
// is not a finite number; the report's commit is missing, differs from --expect-commit, or the work tree was dirty (unless --allow-dirty). Diagnostic only (printed, never gating): DOM nodes, programs.
// Provenance printed first: commit, dirty flag, server base (a dev server address is NOT a production build: the build mode is not recorded in the report, so say which in the writeup), rounds, frames.
import { readFileSync } from 'node:fs';
const a = process.argv.slice(2), val = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; };
const skip = new Set(['--max-slope', '--max-backing-slope', '--min-rounds', '--expect-scenes', '--expect-commit']);
const file = a.find((x, i) => !x.startsWith('--') && !skip.has(a[i - 1]));
const maxSlope = +(val('max-slope') ?? 1.0), maxBacking = +(val('max-backing-slope') ?? 1.0), minRounds = +(val('min-rounds') ?? 4), allowDirty = a.includes('--allow-dirty');
const stop = (code, msg) => { console.error((code === 2 ? 'NO VERDICT: ' : '') + msg); process.exit(code); };
if (!file) stop(2, 'usage: px1-retention-summary.mjs <report.json> [options, see the header]');
if (![maxSlope, maxBacking, minRounds].every(Number.isFinite)) stop(2, 'a limit (--max-slope, --max-backing-slope, --min-rounds) is not a finite number');
const rep = JSON.parse(readFileSync(file, 'utf8')), MiB = 1048576;
if (!rep.complete) stop(2, 'report incomplete: ' + (rep.error ?? '').slice(0, 200));
if (!Array.isArray(rep.records) || !rep.records.length) stop(2, 'report has no records');
if (!rep.commit) stop(2, 'report names no commit');
const ec = val('expect-commit'); if (ec && !String(rep.commit).startsWith(ec)) stop(2, `report commit ${rep.commit} is not the expected ${ec}`);
if (rep.dirty && !allowDirty) stop(2, 'report was taken from a dirty work tree (' + String(rep.dirty).slice(0, 80) + '); pass --allow-dirty to accept');
const nameOf = p => String(p).replace(/\\/g, '/').split('/').pop().replace(/\.json$/, '');
const expected = (val('expect-scenes') ? val('expect-scenes').split(',') : (rep.scenes ?? [])).map(nameOf);
if (!expected.length) stop(2, 'no expected scene set (the report lists none and --expect-scenes was not given)');
const N = Number.isFinite(+rep.rounds) ? +rep.rounds : NaN;
if (!Number.isFinite(N) || N < minRounds) stop(2, `report has ${rep.rounds} rounds, fewer than the required ${minRounds}`);
const slope = ys => { const n = ys.length, mx = (n - 1) / 2, my = ys.reduce((s, y) => s + y, 0) / n; let num = 0, den = 0; ys.forEach((y, x) => { num += (x - mx) * (y - my); den += (x - mx) ** 2; }); return den ? num / den : 0; };
console.log(`provenance: commit ${String(rep.commit).slice(0, 10)} dirty=${rep.dirty ? 'YES' : 'no'} base=${rep.base ?? '?'} rounds=${N} frames=${rep.frames ?? '?'} time=${rep.time ?? '?'} gpu=${rep.gpu?.renderer ?? '?'}`);
let fail = false, evaluated = 0;
for (const name of expected) {
  const all = rep.records.filter(r => nameOf(r.scene) === name);
  if (!all.length) stop(2, `expected scene ${name} has no records`);
  const rounds = all.map(r => r.round).filter(r => r >= 1);
  const want = Array.from({ length: N }, (_, i) => i + 1);
  if (rounds.length !== N || !want.every((r, i) => rounds[i] === r)) stop(2, `scene ${name}: rounds ${JSON.stringify(rounds)} are not the distinct ascending 1..${N}`);
  const rs = all.filter(r => r.round >= 2);
  if (rs.length < 3) stop(2, `scene ${name}: only ${rs.length} samples at rounds >= 2`);
  for (const k of ['heapUsedBytes', 'backingStorageBytes', 'gpuGeometries', 'gpuTextures']) if (!rs.every(r => Number.isFinite(r[k]))) stop(2, `scene ${name}: ${k} is missing or not finite in a sample`);
  const col = k => rs.map(r => r[k]), grew = k => Math.max(...col(k)) > col(k)[0];
  const hs = slope(col('heapUsedBytes').map(x => x / MiB)), bs = slope(col('backingStorageBytes').map(x => x / MiB));
  const bad = hs > maxSlope || bs > maxBacking || grew('gpuGeometries') || grew('gpuTextures'); fail ||= bad; evaluated++;
  console.log(`${bad ? 'FAIL' : 'ok  '} ${name.padEnd(34)} heap ${(rs.at(-1).heapUsedBytes / MiB).toFixed(1)} MiB (${hs.toFixed(2)}/cycle) backing ${(rs.at(-1).backingStorageBytes / MiB).toFixed(0)} MiB (${bs.toFixed(2)}/cycle) geo ${rs.at(-1).gpuGeometries} tex ${rs.at(-1).gpuTextures} | diagnostic: dom nodes ${rs.at(-1).dom?.nodes ?? '?'} programs ${rs.at(-1).programs ?? '?'}`);
}
if (!evaluated) stop(2, 'no scene was evaluated');
console.log(fail ? 'RETENTION FAIL' : `RETENTION OK (${evaluated} scenes, rounds 1..${N}, heap slope <= ${maxSlope} and backing slope <= ${maxBacking} MiB/cycle, geometries and textures flat from round 2)`);
process.exit(fail ? 1 : 0);
