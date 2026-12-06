// PX1: the retention gate (scripts/px1-retention-summary.mjs) must never print OK for evidence that cannot support it (PR #3 review, 2026-12-06).
import { describe, it, expect } from 'vitest';
// @ts-expect-error node only (no node types in this project)
const cp = await import('node:child_process');
// @ts-expect-error node only
const fs = await import('node:fs');
// @ts-expect-error node only
const os = await import('node:os');
// @ts-expect-error node only
const pth = await import('node:path');
const execPath = (globalThis as unknown as { process: { execPath: string } }).process.execPath;

const MiB = 1048576;
const rec = (scene: string, round: number, heap = 40, extra: Record<string, unknown> = {}) => ({ round, scene, heapUsedBytes: heap * MiB, backingStorageBytes: 100 * MiB, gpuGeometries: 600, gpuTextures: 100, programs: 60, dom: { nodes: 400 }, ...extra });
const good = (over: Record<string, unknown> = {}) => ({ complete: true, commit: 'abc1234567', dirty: '', base: 'http://127.0.0.1:1/', rounds: 4, frames: 10, scenes: ['src/examples/a.json', 'src/examples/b.json'],
  records: ['a', 'b'].flatMap(s => [0, 1, 2, 3, 4].map(r => rec(s, r))), ...over });
const run = (rep: unknown, args: string[] = []) => {
  const f = pth.join(fs.mkdtempSync(pth.join(os.tmpdir(), 'ret-')), 'r.json'); fs.writeFileSync(f, JSON.stringify(rep));
  const r = cp.spawnSync(execPath, ['scripts/px1-retention-summary.mjs', f, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};

describe('px1 retention gate', () => {
  it('passes a complete, flat report', () => { const r = run(good()); expect(r.code).toBe(0); expect(r.out).toContain('RETENTION OK'); });
  it('fails a growing heap', () => { const rep = good(); rep.records = ['a', 'b'].flatMap(s => [0, 1, 2, 3, 4].map(r => rec(s, r, 40 + 3 * r))); expect(run(rep).code).toBe(1); });
  it('fails growing backing storage', () => { const rep = good(); rep.records = ['a', 'b'].flatMap(s => [0, 1, 2, 3, 4].map(r => rec(s, r, 40, { backingStorageBytes: (100 + 5 * r) * MiB }))); expect(run(rep).code).toBe(1); });
  it('gives NO verdict (exit 2) for a completed but undersampled report', () => { const rep = good({ rounds: 2 }); rep.records = ['a', 'b'].flatMap(s => [0, 1, 2].map(r => rec(s, r))); expect(run(rep).code).toBe(2); });
  it('gives NO verdict when an expected scene has too few samples', () => { const rep = good(); rep.records = [...['a'].flatMap(s => [0, 1, 2, 3, 4].map(r => rec(s, r))), ...[0, 1, 2].map(r => rec('b', r))]; expect(run(rep).code).toBe(2); });
  it('gives NO verdict when a scene is missing', () => { const rep = good(); rep.records = [0, 1, 2, 3, 4].map(r => rec('a', r)); expect(run(rep).code).toBe(2); });
  it('gives NO verdict for zero eligible scenes', () => { expect(run(good({ scenes: [] })).code).toBe(2); });
  it('gives NO verdict for a non-finite limit', () => { expect(run(good(), ['--max-slope', 'abc']).code).toBe(2); });
  it('gives NO verdict when an observation is missing or not finite', () => { const rep = good(); rep.records = ['a', 'b'].flatMap(s => [0, 1, 2, 3, 4].map(r => rec(s, r, 40, r === 3 ? { heapUsedBytes: null } : {}))); expect(run(rep).code).toBe(2); });
  it('gives NO verdict for repeated or out-of-order rounds', () => { const rep = good(); rep.records = ['a', 'b'].flatMap(s => [0, 1, 2, 2, 4].map(r => rec(s, r))); expect(run(rep).code).toBe(2); });
  it('gives NO verdict for a dirty tree, a wrong commit, or an incomplete report', () => {
    expect(run(good({ dirty: ' M x' })).code).toBe(2); expect(run(good({ dirty: ' M x' }), ['--allow-dirty']).code).toBe(0);
    expect(run(good(), ['--expect-commit', 'zzz']).code).toBe(2); expect(run(good({ complete: false })).code).toBe(2);
  });
});
