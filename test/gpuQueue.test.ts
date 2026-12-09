import { describe, expect, it } from 'vitest';
import { makeGpuQueue } from '../scripts/gpu-query-queue.mjs';

// PX4: the GPU timer-query collector of the benchmark harness resolves late queries and counts every loss (total and per condition).
function fakeGl(readyAfter: (id: number) => number, disjointAt: Set<number> = new Set()) {
  let t = 0, next = 0; const live = new Set<number>(), made = new Map<number, number>();
  return {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    tick: () => { t++; },
    createQuery: () => { const id = ++next; live.add(id); made.set(id, t); return id; },
    deleteQuery: (id: number) => { live.delete(id); },
    getQueryParameter: (id: number, p: number) => p === 1 ? t - made.get(id)! >= readyAfter(id) : id * 1e6,
    getParameter: () => disjointAt.has(t),
    liveCount: () => live.size,
  };
}
const EXT = { GPU_DISJOINT_EXT: 3 };

describe('gpu query queue (PX4)', () => {
  it('resolves queries that take many frames, in order, with no loss', async () => {
    const gl = fakeGl(() => 7), L = { gpu: [] as (number | null)[] }, cov: any = {}, q = makeGpuQueue(gl, EXT, L, cov);
    for (let f = 0; f < 40; f++) { L.gpu.push(null); q.add(gl.createQuery(), f, f % 2); gl.tick(); q.drain(); }
    await q.finish(async () => gl.tick());
    expect(cov.total).toBe(40); expect(cov.valid).toBe(40); expect(cov.lost).toBe(0); expect(cov.disjoint).toBe(0);
    expect(L.gpu.every(x => x != null)).toBe(true);
    expect(L.gpu[0]).toBeCloseTo(1, 3); expect(L.gpu[39]).toBeCloseTo(40, 3);
    expect(gl.liveCount()).toBe(0);
  });

  it('counts overflow and never-ready queries as lost, per condition, and disjoint ones as disjoint', async () => {
    // condition 1 queries never become available (a stuck query blocks the in-order queue behind it until the bounded queue overflows)
    const gl = fakeGl(id => (id % 2 === 0 ? 1e9 : 1)), L = { gpu: [] as (number | null)[] }, cov: any = {}, q = makeGpuQueue(gl, EXT, L, cov, 4);
    for (let f = 0; f < 20; f++) { L.gpu.push(null); const id = gl.createQuery(); q.add(id, f, id % 2 === 0 ? 1 : 0); gl.tick(); q.drain(); }
    await q.finish(async () => gl.tick(), 5);
    expect(cov.total).toBe(20);
    expect(cov.valid + cov.disjoint + cov.lost).toBe(20);
    expect(cov.byCond[1].valid).toBe(0); expect(cov.byCond[1].lost).toBe(cov.byCond[1].total);
    expect(cov.byCond[0].total + cov.byCond[1].total).toBe(20);
    expect(cov.byCond[0].valid + cov.byCond[0].disjoint + cov.byCond[0].lost).toBe(cov.byCond[0].total);
    expect(cov.lost).toBeGreaterThan(0);
    expect(gl.liveCount()).toBe(0);
  });

  it('a disjoint GPU event invalidates the resolved sample (null) and is counted, not read as a time', async () => {
    const gl = fakeGl(() => 1, new Set([5])), L = { gpu: [] as (number | null)[] }, cov: any = {}, q = makeGpuQueue(gl, EXT, L, cov);
    for (let f = 0; f < 10; f++) { L.gpu.push(null); q.add(gl.createQuery(), f, 0); gl.tick(); q.drain(); }
    await q.finish(async () => gl.tick());
    expect(cov.disjoint).toBe(1); expect(cov.valid).toBe(9); expect(cov.byCond[0].disjoint).toBe(1);
    expect(L.gpu.filter(x => x == null).length).toBe(1);
  });
});
