// EV5 (R226): the list of baked picker stills in public/gallery/<look>.webp, as src/data/galleryLooks.json.
// The picker (src/ui/stockGallery.ts) asks only for files in this list and draws every other look live, so a clean visit makes no 404s.
// `node scripts/gallery-manifest.mjs`          rewrite the list from disk (run by `npm run build`)
// `node scripts/gallery-manifest.mjs --check`  fail when the list is stale, or when a species' own look (species.json art/look rows that name a baked file) is missing
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const OUT = 'src/data/galleryLooks.json';
const looks = readdirSync('public/gallery').filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
const text = JSON.stringify(looks) + '\n';
if (process.argv.includes('--check')) {
  if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== text) { console.error(`${OUT} is stale: run node scripts/gallery-manifest.mjs`); process.exit(1); }
  console.log(`gallery manifest ok (${looks.length} baked stills)`);
} else { writeFileSync(OUT, text); console.log(`gallery manifest: ${looks.length} baked stills -> ${OUT}`); }
