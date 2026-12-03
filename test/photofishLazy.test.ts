import { describe, expect, it, vi } from 'vitest';
import { loadPhotoFish } from '../src/art/photofish';

const anat = import.meta.glob('../src/data/fishart/*.anatomy.json', { eager: true, import: 'default' }) as Record<string, any>;

describe('anatomy filename / art contract (A3 lazy loading)', () => {
  it('every photo-bearing anatomy file (approved or not) is named after its render.photo.art, and arts are unique', () => {
    const seen = new Set<string>();
    let n = 0;
    for (const [f, J] of Object.entries(anat)) {
      const R = J?.anatomy?.render?.photo;
      if (!R) continue;
      n++;
      expect(f.split('/').pop(), f).toBe(`${R.art}.anatomy.json`);
      expect(seen.has(R.art), 'duplicate ' + R.art).toBe(false);
      seen.add(R.art);
    }
    expect(n).toBeGreaterThan(100);
  });
});

describe('loadPhotoFish lazy registry', () => {
  // a loader whose anatomy fails the job after the import (no render.photo match) so no image / DOM work is needed
  const key = (id: string) => `../data/fishart/${id}.anatomy.json`;
  const mk = () => {
    const calls: string[] = [];
    const bad = (id: string, J: any = { anatomy: { render: { photo: { art: 'other' } } } }) => () => { calls.push(id); return Promise.resolve(J); };
    return { calls, bad };
  };
  const warn = () => vi.spyOn(console, 'warn').mockImplementation(() => {});

  it('an empty set imports nothing', async () => {
    const { calls, bad } = mk(); const w = warn();
    expect([...await loadPhotoFish(new Set(), { [key('a')]: bad('a'), [key('b')]: bad('b') })]).toEqual([]);
    expect(calls).toEqual([]); w.mockRestore();
  });
  it('single / multiple requests import only the requested files, once each, in parallel', async () => {
    const { calls, bad } = mk(); const w = warn();
    const L = { [key('a')]: bad('a'), [key('b')]: bad('b'), [key('c')]: bad('c') };
    await loadPhotoFish(new Set(['b']), L);
    expect(calls).toEqual(['b']);
    calls.length = 0;
    const pending: Array<() => void> = [];
    const gated = (id: string) => () => { calls.push(id); return new Promise<any>(r => pending.push(() => r(null))); };
    const p = loadPhotoFish(new Set(['a', 'c']), { [key('a')]: gated('a'), [key('c')]: gated('c'), [key('b')]: bad('b') });
    await Promise.resolve(); await Promise.resolve();
    expect(calls.sort()).toEqual(['a', 'c']);   // both started before either resolved: no waterfall
    pending.forEach(f => f()); await p; w.mockRestore();
  });
  it('concurrent requests for the same art share one import', async () => {
    const { calls, bad } = mk(); const w = warn();
    const L = { [key('dup')]: bad('dup') };
    await Promise.all([loadPhotoFish(new Set(['dup']), L), loadPhotoFish(new Set(['dup']), L), loadPhotoFish(new Set(['dup', 'dup']), L)]);
    expect(calls).toEqual(['dup']); w.mockRestore();
  });
  it('a missing, rejected or mismatched loader fails only that art', async () => {
    const { bad } = mk(); const w = warn();
    const L = { [key('rej')]: () => Promise.reject(new Error('net')), [key('mis')]: bad('mis') };
    const done = await loadPhotoFish(new Set(['rej', 'mis', 'absent']), L);
    expect([...done]).toEqual([]);
    expect(w).toHaveBeenCalled(); w.mockRestore();
  });
  it('review-all (no argument) imports every file and skips entries without photo', async () => {
    const { calls, bad } = mk(); const w = warn();
    await loadPhotoFish(undefined, { [key('x')]: bad('x', { anatomy: {} }), [key('y')]: bad('y'), [key('z')]: () => Promise.reject(new Error('n')) });
    expect(calls.sort()).toEqual(['x', 'y']); w.mockRestore();
  });
});
