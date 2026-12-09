// QA6 (R343, DQA-02 item 5): which animal looks have a baked still in public/gallery/<look>.webp. The list is src/data/galleryLooks.json (scripts/gallery-manifest.mjs, rewritten from
// disk by `npm run build`). The Animals list used to ask for <look>.webp for every look and let the 404 trigger its drawn fallback (~14 console 404s per visit on the live site);
// it now asks only for looks in the list and draws the rest straight away, as the old picker (ui/stockGallery.ts) already did.
import galleryLooks from '../../data/galleryLooks.json';

const BAKED = new Set<string>(galleryLooks as string[]);
export const isBaked = (look: string): boolean => BAKED.has(look);

// QA9 (R343): the same for the other picker folders. src/data/galleryFiles.json (scripts/gallery-manifest.mjs, rewritten from disk by `npm run build`) lists the baked stills per folder;
// a picker asks for <folder>/<stem>.webp only when it is listed and draws its fallback straight away otherwise (no 404 per tile).
import galleryFiles from '../../data/galleryFiles.json';

export const galleryFolders = ['plants', 'gear', 'tanks', 'stands', 'scape', 'tank-ui'] as const;
const FILES: Record<string, Set<string>> = Object.fromEntries(Object.entries(galleryFiles as Record<string, string[]>).map(([k, v]) => [k, new Set(v)]));
export const hasStill = (folder: string, stem: string): boolean => FILES[folder]?.has(stem) ?? false;
