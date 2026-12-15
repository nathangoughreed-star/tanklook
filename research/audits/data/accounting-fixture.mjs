// Extracts the small replay fixture for test/accounting.test.ts from the records as they stood at 63fdee957 (before the audit corrections).
// Run from the repository root:  node research/audits/data/accounting-fixture.mjs > test/fixtures/accounting-replay.json
// The test never calls git; this script is the only place that does. Same evidence gatherer as scripts/status.mjs, pointed at the snapshot.
import { execFileSync } from 'node:child_process';
import { gatherAccounting } from '../../../scripts/accounting-evidence.mjs';
const SNAP = '63fdee957', NOW = '2026-12-15T20:56:00Z';
const git = (a, input) => { try { return execFileSync('git', a, { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'], maxBuffer: 1 << 27 }).trim(); } catch { return null; } };
const read = p => git(['show', `${SNAP}:${p}`]);
const g = gatherAccounting({ read, git, now: NOW, upstream: SNAP, live: null, head: SNAP });
const truth = { 'never started': 'R386 R98 R168 R180 R188 R189 R210 R273', 'built, never merged': 'R268 R318 R369 R267', 'partly done, rest dropped': 'R142 R143 R145 R171 R172 R190 R272 R348', 'found later': 'R275 R322 R326 R327 R328' };
const pick = new Map(); for (const [k, v] of Object.entries(truth)) for (const id of v.split(' ')) pick.set(id, k);
// controls: the audit called these closed with evidence or parked by him; the model wrongly named R166, R229 and (unreadable entry) R296
for (const id of 'R166 R229 R296 R217 R162 R287 R301 R302 R303 R35 R104 R209'.split(' ')) if (!pick.has(id)) pick.set(id, 'control');
const out = { snapshot: SNAP, now: NOW, cases: [] };
for (const c of g.commitments) { const k = pick.get(c.commitment.key); if (k) out.cases.push({ group: k, ...c }); }
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
