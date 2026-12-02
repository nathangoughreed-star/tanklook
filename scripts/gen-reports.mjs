// Regenerates the tracked research/ reports that vitest tests only write on request.
// Usage: npm run reports   (tests never write these on a normal run, so git status stays clean)
import { spawnSync } from 'node:child_process';
const env = { ...process.env };
for (const k of ['GEN_SOURCES', 'GEN_REASON', 'GEN_RULE_STATUS', 'DA3_AUDIT', 'DA4_AUDIT', 'DA4_CARDS', 'GEN_SPACE_AUDIT', 'GEN_CLEARANCE', 'GEN_BENCH', 'GEN_SWIMPACE']) env[k] = '1';
const files = ['sources', 'reasonable', 'hvNoRedAudit', 'da3Warnings', 'da4SoldSex', 'spaceaudit', 'minimum', 'benchmarkBaseline', 'swimPace'].map(f => `test/${f}.test.ts`);
const r = spawnSync('npx', ['vitest', 'run', ...files, ...process.argv.slice(2)], { stdio: 'inherit', env, shell: true });
process.exit(r.status ?? 1);
