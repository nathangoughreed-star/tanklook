// B-10 regression matrix (lane RM1, 2026-12-05): regenerate test/fixtures/matrix/baseline.json from today's engine output, then
// rerun the matrix test (which must now pass) and copy its gap report into research/sprint-2026-12-04/B10-matrix.md.
//   node scripts/matrix-baseline.mjs           regenerate, check, refresh the gap table
//   node scripts/matrix-baseline.mjs --report  only rerun the test and refresh the gap table (baseline untouched)
// Then READ `git diff test/fixtures/matrix/baseline.json`: every changed line is an advice change your work made. Commit it with the change.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const TEST = 'test/regressionMatrix.test.ts', GAPS = 'test/fixtures/matrix/out/gaps.md', DOC = 'research/sprint-2026-12-04/B10-matrix.md';
const run = (env) => spawnSync(`npx vitest run ${TEST}`, { stdio: ['ignore', 'pipe', 'inherit'], shell: true, env: { ...process.env, ...env }, encoding: 'utf8' });

if (!process.argv.includes('--report')) {
  const u = run({ MATRIX_UPDATE: '1' });
  if (u.status !== 0) { process.stdout.write(u.stdout ?? ''); console.error('matrix-baseline: the update run failed'); process.exit(1); }
  console.log('baseline.json regenerated');
}
const c = run({});
if (c.status !== 0) { process.stdout.write(c.stdout ?? ''); console.error('matrix-baseline: the check run failed after regenerating'); process.exit(1); }
const gaps = fs.readFileSync(GAPS, 'utf8').trim();
const doc = fs.readFileSync(DOC, 'utf8'), a = '<!-- gaps:start -->', b = '<!-- gaps:end -->';
if (doc.includes(a) && doc.includes(b)) {
  fs.writeFileSync(DOC, doc.slice(0, doc.indexOf(a) + a.length) + `\n${gaps}\n` + doc.slice(doc.indexOf(b)));
  console.log(`gap table refreshed in ${DOC}`);
}
console.log(gaps.split('\n')[0]);
console.log('Now review: git diff --stat test/fixtures/matrix/baseline.json');
