import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { defaultScene } from '../src/scene/defaults';
import { makeItem } from '../src/scene/items';
import { runJob, plant3d, type JobOut, type PlantJob } from '../src/render/plant3d';

// Lane WK1 (A5): a worker error left the plans of the job in flight in the inFlight map (a terminated worker never lands them).
class MockWorker {
  static all: MockWorker[] = [];
  posted: PlantJob[] = []; terminated = 0;
  onmessage: ((e: { data: JobOut }) => void) | null = null; onerror: (() => void) | null = null;
  constructor() { MockWorker.all.push(this); }
  postMessage(j: PlantJob) { this.posted.push(j); }
  terminate() { this.terminated++; }
  /** Answer the job at index i as the real worker would (same runJob). */
  answer(i: number) { this.onmessage!({ data: runJob(this.posted[i]) }); }
}
async function load(withWorker: boolean) {
  vi.resetModules(); MockWorker.all = [];
  if (withWorker) vi.stubGlobal('Worker', MockWorker); else vi.stubGlobal('Worker', undefined);
  return await import('../src/render/items');
}
const scene = (kind: 'stem' | 'carpet') => {
  const S = defaultScene().tanks[0], T = S.tank;
  S.items = [makeItem(T, kind, 1, 7, T.L / 2, T.D / 2, { growth: 0.6 }, S)];
  return S;
};
const pos = (m: THREE.Mesh) => Array.from((m.geometry as THREE.BufferGeometry).attributes.position.array as ArrayLike<number>);
afterEach(() => { vi.unstubAllGlobals(); plant3d.gpu = true; });

describe('plant prebuild worker error', () => {
  it('clears busy, queue, inFlight and the worker; terminates once; the plant builds on the main thread as before', async () => {
    const base = await load(false), S0 = scene('stem');
    const want = pos(base.itemMesh(S0, S0.tank, S0.items[0])!);

    const M = await load(true), S = scene('stem');
    M.prebuildPlants(S);
    const w = MockWorker.all[0], before = M.prebuildState();
    console.log('before error', JSON.stringify(before));
    expect(before.busy).toBe(true); expect(before.inFlight.length).toBeGreaterThanOrEqual(1); expect(w.posted.length).toBe(1);
    w.onerror!();
    const after = M.prebuildState();
    console.log('after error ', JSON.stringify(after), 'terminated', w.terminated);
    expect(after).toMatchObject({ busy: false, queued: 0, inFlight: [], worker: false });
    expect(w.terminated).toBe(1);
    M.prebuildPlants(S); // sticky null: no new worker, no new job
    expect(MockWorker.all.length).toBe(1); expect(w.posted.length).toBe(1);
    expect(pos(M.itemMesh(S, S.tank, S.items[0])!)).toEqual(want);
  });
  it('a successful job is unchanged: lands, empties inFlight, warms the plant, worker stays', async () => {
    const M = await load(true), S = scene('stem');
    M.prebuildPlants(S);
    const w = MockWorker.all[0];
    expect(M.plantWarm(S, S.items[0])).toBe(false);
    w.answer(0);
    expect(M.prebuildState()).toMatchObject({ busy: false, queued: 0, inFlight: [], worker: true });
    expect(M.plantWarm(S, S.items[0])).toBe(true); expect(w.terminated).toBe(0);
  });
  it('error in a carpet\'s anchor phase: cleaned up, and no late send to the terminated worker', async () => {
    vi.useFakeTimers();
    let clock = 0; const pn = vi.spyOn(performance, 'now').mockImplementation(() => (clock += 10)); // (one leaflet per 4 ms slice: the lookup spans several timers)
    try {
      const M = await load(true), S = scene('carpet');
      M.prebuildPlants(S);
      const w = MockWorker.all[0];
      w.answer(0); // anchors in; spotsFor now runs between frames
      expect(w.posted.length).toBe(1); // (not finished yet)
      expect(M.prebuildState().inFlight.length).toBe(1);
      w.onerror!();
      expect(M.prebuildState()).toMatchObject({ busy: false, queued: 0, inFlight: [], worker: false });
      vi.runAllTimers();
      expect(w.posted.length).toBe(1); expect(w.terminated).toBe(1);
    } finally { pn.mockRestore(); vi.useRealTimers(); }
  });
});
