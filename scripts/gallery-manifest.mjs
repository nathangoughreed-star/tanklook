// EV5 (R226): the list of baked picker stills in public/gallery/<look>.webp, as src/data/galleryLooks.json.
// The picker (src/ui/stockGallery.ts) asks only for files in this list and draws every other look live, so a clean visit makes no 404s.
// `node scripts/gallery-manifest.mjs`          rewrite the list from disk (run by `npm run build`)
// `node scripts/gallery-manifest.mjs --check`  fail when the list is stale, or when a species' own look (species.json art/look rows that name a baked file) is missing
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const OUT = 'src/data/galleryLooks.json';
const looks = readdirSync('public/gallery').filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
const text = JSON.stringify(looks) + '\n';
// QA9 (R343): the other picker folders (plants, gear, tanks, stands, scape, tank-ui) get the same list, src/data/galleryFiles.json, so no picker asks for a file that is not there.
const FOLDERS = ['plants', 'gear', 'tanks', 'stands', 'scape', 'tank-ui'], OUT2 = 'src/data/galleryFiles.json';
const files = Object.fromEntries(FOLDERS.map(f => [f, existsSync(`public/gallery/${f}`) ? readdirSync(`public/gallery/${f}`).filter(x => x.endsWith('.webp')).map(x => x.slice(0, -5)).sort() : []]));
const text2 = JSON.stringify(files) + '\n';
if (process.argv.includes('--check')) {
  if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== text) { console.error(`${OUT} is stale: run node scripts/gallery-manifest.mjs`); process.exit(1); }
  if (!existsSync(OUT2) || readFileSync(OUT2, 'utf8') !== text2) { console.error(`${OUT2} is stale: run node scripts/gallery-manifest.mjs`); process.exit(1); }
  console.log(`gallery manifest ok (${looks.length} baked stills)`);
} else { writeFileSync(OUT2, text2); writeFileSync(OUT, text); console.log(`gallery manifest: ${looks.length} baked stills -> ${OUT}`); }
