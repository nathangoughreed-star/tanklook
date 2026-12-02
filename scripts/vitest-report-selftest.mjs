// Self-test for scripts/vitest-report.mjs (QU1 2026-12-02): runs a deliberately flaky test (fails once, passes on the retry) through the
// real vitest JSON reporter and checks that vitest-report.mjs still sees the failed-then-passed test. If a vitest upgrade ever stops
// keeping that information in the report, the train's build job fails here instead of silently masking flaky tests.
//   node scripts/vitest-report-selftest.mjs      (needs node_modules; the build job runs it after npm ci)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const dir = fs.mkdtempSync(path.join(process.cwd(), '.selftest-'));
const fail = (m) => { console.error('vitest-report selftest FAILED: ' + m); fs.rmSync(dir, { recursive: true, force: true }); process.exit(1); };
try {
  fs.mkdirSync(path.join(dir, 'test'));
  fs.writeFileSync(path.join(dir, 'test', 'flaky.test.ts'), "import { it, expect } from 'vitest';\nlet n = 0;\nit('flaky once', () => { n++; expect(n).toBeGreaterThan(1); });\nit('steady', () => { expect(1).toBe(1); });\n");
  const out = path.join(dir, 'out.json');
  const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--root', dir, '--retry=1', '--reporter=json', `--outputFile=${out}`], { encoding: 'utf8' });
  if (r.status !== 0) fail('vitest run itself failed: ' + (r.stdout + r.stderr).slice(-400));
  const rep = path.join(dir, 'retries.txt');
  const m = path.join(dir, 'manifest.json');
  fs.writeFileSync(m, JSON.stringify({ files: ['test/flaky.test.ts'] }));
  const v = spawnSync('node', ['scripts/vitest-report.mjs', out, '--retries', rep, '--manifest', m], { encoding: 'utf8' });
  if (v.status !== 0) fail('vitest-report exited ' + v.status + ': ' + v.stdout);
  const text = fs.existsSync(rep) ? fs.readFileSync(rep, 'utf8') : '';
  if (!/flaky once/.test(text)) fail('the retried test was not detected; retries file: ' + JSON.stringify(text));
  if (/steady/.test(text)) fail('a steady test was reported as retried');
  console.log('vitest-report selftest ok: the flaky-once test is reported as passed-on-retry, the steady one is not, partition check passes');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
