// QA6 (R343, DQA-02 item 5): which animal looks have a baked still in public/gallery/<look>.webp. The list is src/data/galleryLooks.json (scripts/gallery-manifest.mjs, rewritten from
// disk by `npm run build`). The Animals list used to ask for <look>.webp for every look and let the 404 trigger its drawn fallback (~14 console 404s per visit on the live site);
// it now asks only for looks in the list and draws the rest straight away, as the old picker (ui/stockGallery.ts) already did.
import galleryLooks from '../../data/galleryLooks.json';

const BAKED = new Set<string>(galleryLooks as string[]);
export const isBaked = (look: string): boolean => BAKED.has(look);
