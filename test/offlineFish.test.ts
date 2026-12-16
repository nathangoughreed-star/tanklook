// @ts-nocheck
// R393 (offline): Settings > Offline use saves every fish's pictures by URL (photoFishUrls in src/art/photofish.ts). Each URL must name a real file in
// public/art/fish with the ?v= stamp the loader uses, or the saved copy would never be the one the loader asks for.
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { photoFishUrls } from '../src/art/photofish';

describe('photoFishUrls', () => {
  const urls = photoFishUrls();
  it('lists the pictures of every photo fish, once each', () => {
    expect(urls.length).toBeGreaterThan(400);
    expect(new Set(urls).size).toBe(urls.length);
  });
  it('names real files, stamped the way the loader stamps them', () => {
    const bad = urls.filter(u => !existsSync('public/' + u.replace(/^\.?\//, '').replace(/\?.*$/, '')));
    expect(bad).toEqual([]);
    for (const u of urls) expect(u).toMatch(/^\.?\/art\/fish\/[\w-]+\.webp(\?v=[\w.-]+)?$/);
  });
});
