// R267 Stage 0: writes the FROZEN saved-tank corpus in test/fixtures/r267/ that gates every stage of "delete the pre-build-B fish models"
// (research/design/R267-delete-old-models.md). Run it ONCE; the files are committed and test/r267-oldIds.test.ts never regenerates them, so a
// later change to species.json can not quietly change what the test loads. Re-run only to ADD ids or variants (never to drop one), and say why in the commit.
//   node scripts/r267-corpus.mjs
// Format: the real scene file (version 9, same shape the app saves), cut from src/examples/ss2-clownnano.json, with `fish` replaced.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const OUT = path.join(root, 'test/fixtures/r267');
fs.mkdirSync(OUT, { recursive: true });
const J = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const species = J('src/data/species.json').species, forms = J('src/data/forms.json').species;
const template = J('src/examples/ss2-clownnano.json');

const tank = fish => {
  const s = structuredClone(template);
  s.tanks[0].fish = fish; s.tanks[0].items = [];
  return s;
};
let nextId = 1;
const fishOf = (id, extra = {}) => ({ id: nextId++, species: id, x: 150 + (nextId % 40) * 6, y: 120 + (nextId % 17) * 8, depth: 100 + (nextId % 11) * 9, yaw: (nextId * 37) % 180 - 90, pitch: 0, roll: 0, bend: 0, ...extra });
const write = (name, scene) => { fs.writeFileSync(path.join(OUT, name), JSON.stringify(scene) + '\n'); return scene; };
const link = scene => '#tank=' + zlib.deflateSync(Buffer.from(JSON.stringify(scene))).toString('base64url');

const links = {};
const add = (name, scene) => { write(name + '.json', scene); links[name] = link(scene); };

// 1. every species id that has ever been in species.json (no id was ever removed: checked over all 145 revisions on 2026-12-16): 124 fish,
//    43 non-fish and the bare build-B review looks (angelb, bluetangd, ...), one animal each.
add('species-all', tank(species.map(r => fishOf(r.id))));

// 2. variants: a female of every species that has a female look, every albino, every colour form and every fin form.
const variants = [];
for (const r of species) {
  if (r.female) variants.push(fishOf(r.id, { sex: 'f' }));
  if (typeof r.albino === 'string') variants.push(fishOf(r.id, { albino: true }));
}
for (const [id, v] of Object.entries(forms)) {
  for (const c of v.colour ?? []) variants.push(fishOf(id, { form: c.id }));
  for (const f of v.fin ?? []) variants.push(fishOf(id, { finForm: f.id }));
}
add('variants', tank(variants));

// 3. the R388 file's animals (60 gal saltwater breeder, flame angel + copperband) and the two fish whose go-live rows were lost.
add('r388-flameangel-copperband', tank(['flameangel', 'copperband', 'bumblebeegoby'].map(id => fishOf(id))));

// 4. ids that exist only as build-B review looks and as alternates a stage deletes (saved under ?photoart): they must keep loading (alias).
add('dogfood-review-looks', tank(['bluetangb', 'bluetangc', 'bluetangd', 'cardinalb', 'cardinalc', 'royalgrammac', 'angelb', 'discusc'].filter(id => species.some(r => r.id === id)).map(id => fishOf(id))));

// 5. a legacy file (v1 Phase 1 prototype shape: flat tankA + fish, no tanks array), with a few of the oldest species.
const legacy = { version: 1, tankA: { L: 24, H: 16, D: 12 }, render: { glass: '1', edge: 'soft' }, fish: ['neon', 'guppy', 'angel', 'bronzecory'].map(id => fishOf(id)) };
write('legacy-v1.json', legacy); links['legacy-v1'] = link(legacy);

fs.writeFileSync(path.join(OUT, 'share-links.json'), JSON.stringify(links, null, 1) + '\n');
console.log(`r267 corpus: ${species.length} ids, ${variants.length} variants, ${Object.keys(links).length} files + share links -> ${path.relative(root, OUT)}`);
