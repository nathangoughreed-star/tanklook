// QA9 (R343, DQA-02 item 5, remaining folders): every /gallery/<folder>/<stem>.webp the pickers ask for is either a file on disk or is not requested at all.
// The pickers used to request every stem and let the 404 trigger the drawn fallback (~100+ console 404s per visit); they now ask src/shell/logic/gallery.ts (hasStill),
// whose list (src/data/galleryFiles.json) is rewritten from public/gallery by scripts/gallery-manifest.mjs (run by `npm run build`).
// GALLERY_AUDIT=<file> writes the referenced-but-missing stems per folder (the static audit).
import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { LIBRARY } from '../src/scene/items';
import { allArt } from '../src/shell/logic/gearArt';
import { HOOD_PRODUCTS } from '../src/data/hoods';
import { STAND_PRODUCTS } from '../src/data/stands';
import { TANK_MODELS } from '../src/data/tanks';
import { tileOf } from '../src/shell/logic/tankFilter';
import { dockGroups, type DockOpt } from '../src/ui/tankDockLogic';
import { SITS_TILES, BG_TILES } from '../src/shell/logic/tankTiles';
import { scapeTiles, SCAPE_TABS } from '../src/shell/logic/workspace';
import { hasStill, galleryFolders } from '../src/shell/logic/gallery';
import files from '../src/data/galleryFiles.json';

// @ts-expect-error node only (no node types in this project)
const fs = await import('node:fs');
const existsSync = (f: string): boolean => fs.existsSync(new URL(`../${f}`, import.meta.url)), writeFileSync = (f: string, t: string): void => fs.writeFileSync(new URL(`../${f}`, import.meta.url), t);
const disk = (f: string) => new Set((fs.readdirSync(new URL(`../public/gallery/${f}`, import.meta.url)) as string[]).filter((x: string) => x.endsWith('.webp')).map((x: string) => x.slice(0, -5)));
const AUDIT = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.GALLERY_AUDIT;
const refs = (): Record<string, string[]> => {
  const sc = parseScene(JSON.parse(SCENES[Object.keys(SCENES)[0]])).scene, S = sc.tanks[sc.active];
  const tanks = new Set<string>();
  for (const kind of ['freshwater', 'saltwater', 'terrarium', 'vivarium'] as const) for (const g of dockGroups(kind)) for (const b of g.bands) for (const o of b.opts) { try { tanks.add(tileOf(o as DockOpt).key); } catch { /* no picture */ } }
  const scape = new Set<string>();
  for (const salt of [false, true]) for (const t of SCAPE_TABS) for (const g of scapeTiles({ ...S, water: { ...S.water, salt } } as typeof S, t.id, '').groups) for (const x of g.tiles) scape.add(decodeURIComponent(x.img.split('/').pop()!.replace(/\.webp$/, '')));
  void TANK_MODELS;
  return {
    plants: Object.entries(LIBRARY).filter(([, v]) => v.kind === 'plant' || v.kind === 'artificial').map(([id]) => id),
    gear: [...new Set([...allArt().keys(), ...HOOD_PRODUCTS.map(h => h.id), 'generic-co2', 'generic-skimmer'])],
    stands: STAND_PRODUCTS.map(p => p.id),
    tanks: [...tanks],
    'tank-ui': [...SITS_TILES.map(t => t.img), ...BG_TILES.map(t => t.img)],
    scape: [...scape],
  };
};

describe('QA9 gallery references vs files', () => {
  const R = refs();
  it('the manifest equals the disk, folder by folder', () => {
    for (const f of galleryFolders) expect([...(files as Record<string, string[]>)[f]].sort(), f).toEqual([...disk(f)].sort());
  });
  it('hasStill is true exactly for the files on disk', () => {
    for (const f of galleryFolders) for (const s of R[f] ?? []) expect(hasStill(f, s), `${f}/${s}`).toBe(existsSync(`public/gallery/${f}/${s}.webp`));
    expect(hasStill('plants', 'no-such-plant-xyz')).toBe(false); expect(hasStill('nofolder', 'x')).toBe(false);
  });
  it('audit: referenced-but-missing per folder', () => {
    const miss = Object.fromEntries(galleryFolders.map(f => [f, (R[f] ?? []).filter(s => !existsSync(`public/gallery/${f}/${s}.webp`))]));
    if (AUDIT) writeFileSync(AUDIT, JSON.stringify({ refs: Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v.length])), missing: Object.fromEntries(Object.entries(miss).map(([k, v]) => [k, v])) }, null, 1));
    expect(true).toBe(true);
  });
});
