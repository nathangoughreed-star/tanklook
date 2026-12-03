// Reads vitest JSON reports (QU1 2026-12-02). Two jobs:
//  1. RETRIES ARE EXCEPTIONS, not silent: a test that failed and then passed on retry (status passed with failureMessages) is
//     listed as a ::warning annotation, in the job summary, and written to --retries <file> so the train can log it.
//  2. TIMES: per-file seconds (endTime - startTime) merged into --times <file> (the previous times.json is read from it
//     first; new values are blended 50/50 with the old so one slow run does not whipsaw the shard balance).
//  3. COMPLETENESS: with --manifest m.json, every file of the manifest must appear in some report exactly once (exit 3 otherwise).
//   node scripts/vitest-report.mjs out/vitest-1.json [more.json ...] [--retries retries.txt] [--times times.json] [--manifest m.json]
import fs from 'node:fs';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const retriesOut = opt('--retries'), timesOut = opt('--times'), manifestIn = opt('--manifest');
const reports = args.filter((a) => fs.existsSync(a));

const retried = [], seen = [];
let times = {};
if (timesOut && fs.existsSync(timesOut)) { try { times = JSON.parse(fs.readFileSync(timesOut, 'utf8') || '{}'); } catch { times = {}; } }
const rel = (p) => p.replace(/\\/g, '/').replace(/^.*?\/(test\/.*)$/, '$1');
for (const r of reports) {
  const d = JSON.parse(fs.readFileSync(r, 'utf8'));
  for (const f of d.testResults ?? []) {
    const name = rel(f.name); seen.push(name);
    for (const t of f.assertionResults ?? []) {
      if (t.status === 'passed' && (t.failureMessages ?? []).length) retried.push(`${name} > ${t.fullName}`);
      // failed tests become annotations on the test file (job logs are unreadable without admin rights, annotations are not)
      if (t.status === 'failed') console.log(`::error file=${name},title=test failed::${t.fullName} :: ${String((t.failureMessages ?? [])[0] ?? '').replace(/\s+/g, ' ').slice(0, 200)}`);
    }
    if (f.status === 'failed' && !(f.assertionResults ?? []).some((t) => t.status === 'failed')) console.log(`::error file=${name},title=test file failed::${String(f.message ?? '').replace(/\s+/g, ' ').slice(0, 200)}`);
    const s = (f.endTime - f.startTime) / 1000;
    if (Number.isFinite(s) && s > 0) times[name] = times[name] ? Math.round((times[name] * 0.5 + s * 0.5) * 10) / 10 : Math.round(s * 10) / 10;
  }
}
for (const t of retried) console.log(`::warning title=test passed only on retry::${t}`);
if (process.env.GITHUB_STEP_SUMMARY && retried.length) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Tests that passed only on retry (${retried.length})\n${retried.map((t) => `- ${t}`).join('\n')}\n`);
}
if (retriesOut) fs.writeFileSync(retriesOut, retried.join('\n') + (retried.length ? '\n' : ''));
if (timesOut) fs.writeFileSync(timesOut, JSON.stringify(times, null, 0));
if (manifestIn) {
  const want = JSON.parse(fs.readFileSync(manifestIn, 'utf8')).files ?? [];
  const missing = want.filter((f) => !seen.includes(f)), dup = seen.filter((f, i) => seen.indexOf(f) !== i), extra = seen.filter((f) => !want.includes(f));
  if (missing.length || dup.length || extra.length) {
    console.log(`::error title=shard partition incomplete::missing ${missing.length}, duplicated ${dup.length}, unexpected ${extra.length}: ${[...missing, ...dup, ...extra].slice(0, 8).join(' ')}`);
    process.exitCode = 3;
  } else console.log(`partition complete: ${want.length} test files ran exactly once`);
}
console.log(`${reports.length} report(s), ${retried.length} retried test(s), ${Object.keys(times).length} file timings`);
