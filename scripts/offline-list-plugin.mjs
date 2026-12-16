// Offline list (R393, 2026-12-16): build step that writes dist/offline-list.json, the files public/sw.js saves on a visit so the whole app
// opens with no connection, not only the screens the person happened to open. Two parts:
//   code  every JS / CSS / small picture file the APP reaches (the entry plus every lazy chunk behind it); the review page's own chunks are left out
//   pics  the pictures that are plain files in public/ (the baked species / gear / plant / tank stills, the backdrops, the start pictures)
// Fish art (public/art/fish, about 25 MB) is not in the list: the page adds those URLs itself (photoFishUrls in src/art/photofish.ts) when the person chooses to save; `mb` counts them.
// Nothing here downloads by itself: src/shell/offlineSave.ts asks the person first.
// model-sheets/ and review-live/ are the review page's, never the app's.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const PICS = ['icons', 'gallery', 'art/bg', 'art/plants', 'art/quick', 'art/start'];   // folders under public/
const walk = (root, rel) => {
  const dir = join(root, rel);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(n => statSync(join(dir, n)).isDirectory() ? walk(root, rel + '/' + n) : /\.(webp|png|jpe?g|svg)$/i.test(n) ? [rel + '/' + n] : []);
};

export const offlineList = () => ({
  name: 'offline-list', apply: 'build',
  generateBundle(_, bundle) {
    // everything reachable from the app entry (index.html's script), through static and dynamic imports
    const entry = Object.values(bundle).find(c => c.type === 'chunk' && c.isEntry && c.facadeModuleId && /[\\/]index\.html$/.test(c.facadeModuleId)) ?? Object.values(bundle).find(c => c.type === 'chunk' && c.isEntry && c.name === 'main');
    if (!entry) { this.warn('offline-list: no app entry found; offline-list.json not written'); return; }
    const seen = new Set(), code = new Set(), queue = [entry.fileName];
    while (queue.length) {
      const f = queue.pop();
      if (seen.has(f)) continue; seen.add(f);
      const c = bundle[f]; if (!c) continue;
      code.add(f);
      if (c.type === 'chunk') {
        queue.push(...c.imports, ...c.dynamicImports);
        for (const x of c.viteMetadata?.importedCss ?? []) code.add(x);
        for (const x of c.viteMetadata?.importedAssets ?? []) code.add(x);
      }
    }
    const pics = PICS.flatMap(p => walk('public', p)).sort();
    // download size the person is told before choosing (gzip for code, file size for pictures, plus every fish picture the Settings / first-visit save fetches)
    let bytes = 0;
    for (const f of code) { const c = bundle[f]; bytes += c.type === 'chunk' ? gzipSync(c.code).length : Buffer.byteLength(c.source); }
    for (const f of pics) bytes += statSync(join('public', f)).size;
    for (const n of existsSync('public/art/fish') ? readdirSync('public/art/fish') : []) if (n.endsWith('.webp')) bytes += statSync(join('public/art/fish', n)).size;
    this.emitFile({ type: 'asset', fileName: 'offline-list.json', source: JSON.stringify({ code: [...code].sort(), pics, mb: Math.round(bytes / 1048576) }) });
  },
});
