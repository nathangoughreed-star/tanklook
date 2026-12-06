// R309 (Nathan 2026-12-05, "Approve all three"; lane TW1): remove every AVERAGED figure from src/data/tankmin.json (decisions.md MX2 / MX9:
// "red = lowest well-supported, never averaged; the advisory volume = the lowest well-supported gallon figure"), and restore the width
// Axolotl.org states. One-off; kept as the record of each pick. Usage: node scripts/r309-deaverage.mjs, ONCE (it appends to each row's `why`; already applied in the commit that added it).
//
// The figures are the ones the onboarding lanes (SO1-SO3, R150, R202, R204) recorded in each row's `why`; no page was re-read here.
// How "lowest well-supported" is applied (not "lowest published", Decision 1):
//   - counted: every adult minimum a lane recorded from a page it opened; a page that gives two figures counts at its own lower one;
//   - not counted: search-result snippets, juvenile figures, single-fish figures for a species kept in groups;
//   - well-supported = the lowest figure at least two counted pages accept (a page stating Y accepts any tank of Y or more), i.e. the
//     second-lowest counted figure; with one counted page, that page. A single page below all the others sets nothing on its own.
//   - red (where the old red came from the averaged gallons) = that figure's catalogue tank, derived (est), as tank-min-sources.mjs does;
//   - green = the strictest counted figure's catalogue tank, when it is a bigger tank than the red one (MX2: "stricter credible = green");
//   - vol (the advisory gallon figure, and R309's 0.67x Caution) = the well-supported figure.
import fs from 'node:fs';

const FILE = 'src/data/tankmin.json';
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
// one-shot: it rewrites `why` from the averaged rows; run it only on the pre-R309 file (git show 994def70e:src/data/tankmin.json)
if (Object.values(data.species).some(v => /R309 \(2026-12-05\) de-averaged/.test(v.why ?? ''))) { console.error('r309-deaverage: already applied'); process.exit(1); }
const tanks = JSON.parse(fs.readFileSync('src/data/tanks.json', 'utf8'));
const REF = (Array.isArray(tanks) ? tanks : tanks.tanks).filter(t => /^g\d/.test(t.id) && t.shape === 'rect');
function refTank(gal) { // tank-min-sources.mjs refTank: the smallest catalogue tank of at least that rated volume, long over high, inner = outer - 2 glass
  const near = REF.filter(t => t.ratedGal >= gal - 0.05).sort((a, b) => a.ratedGal - b.ratedGal), same = near.filter(t => t.ratedGal === near[0].ratedGal);
  const t = (same.length > 1 ? same.find(x => !/high/.test(x.name)) : undefined) ?? same[0], g = 2 * t.glassMm;
  return { id: t.id, name: t.name, L: Math.round(t.outer.L - g), W: Math.round(t.outer.D - g) };
}

// [site, gal, counted?, note]; url = the row's existing url unless given
const F = (site, gal, ok = true, note) => ({ site, gal, ok, note });
const ROWS = {
  tailspotblenny: [F('LiveAquaria', 10), F('Quality Marine', 10), F('SaltwaterFish', 10), F('a care guide', 8), F('Fantasea Aquariums', 15), F('Aquarium Domain', 20)],
  yellowtailblue: [F('LiveAquaria', 30), F('Wikipedia', 30), F('SaltwaterFish', 30), F('Reefs.com', 30), F('Animal-World', 20)],
  domino: [F('LiveAquaria', 30, false, 'search snippet'), F('That Pet Place', 30), F('SaltwaterFish', 30), F('Aquatic Community', 30), F('Aquarium Source', 55)],
  flamehawk: [F('SaltwaterFish', 30), F('Salt Water Aquarium Blog', 40), F('Top Shelf Aquatics', 40)],
  copperband: [F('Wikipedia', 75), F('SaltwaterFish guide', 75), F('Salt Water Aquarium Blog', 75), F('Aquarium Source', 100), F('SaltwaterFish product page', 70), F("LiveAquaria Diver's Den", 125, false, 'search snippet')],
  snowflakemoray: [F('Wikipedia', 45), F('SaltwaterFish', 62.5), F('TFH', 85), F('That Pet Place', 55), F('Freshmarine', 50), F('Build Your Aquarium', 75)],
  nasotang: [F('SaltwaterFish', 180), F('saltwateraquarium.com', 180), F('Top Shelf Aquatics', 250), F('reefapp.net', 237), F('gensou.sg', 240), F('TFH', 137.5)],
  powderbluetang: [F('SaltwaterFish', 120), F('Top Shelf Aquatics', 180), F('reefbuilders.com', 125), F('Reef Chasers', 125), F('Quality Marine', 125), F('TFH', 100), F('gensou.sg', 180)],
  pajamacardinal: [F('LiveAquaria (group)', 30), F('LiveAquaria (single)', 20, false, 'one fish of a shoaling species'), F('Petco', 30), F('ORA', 20), F('Reefapp', 26), F('a care guide', 30)],
  orchiddottyback: [F('LiveAquaria', 30), F('Bulk Reef Supply', 20), F('Reefs.com', 50), F('Microcosm', 10)],
  lawnmowerblenny: [F('retail pages (low end)', 30), F('several guides', 40), F('single-fish high end', 55)],
  flameangel: [F('LiveAquaria', 70), F('Fish Laboratory', 70), F('SaltwaterFish (table 30+, text 50)', 30), F('That Pet Place', 45), F('a guide (220 L)', 58)],
  foxface: [F('SaltwaterFish (juvenile)', 40, false, 'juvenile'), F('guides', 75), F('guides', 100), F('LiveAquaria', 125)],
  koletang: [F('Aquarium Domain', 65), F('LiveAquaria', 70), F('Reefs.com', 70), F('SaltwaterFish', 120)],
  bichir: [F('Furry Critter', 55), F('Aquarium Source', 90), F('That Pet Place', 120), F('Seriously Fish', 143), F('Practical Fishkeeping', 180)],
  bambooshark: [F('Wikipedia', 180), F('That Pet Place', 200), F('SaltwaterFish', 300)],
  congotetra: [F('Seriously Fish', 29), F('Aquarium Source', 30), F('That Pet Place', 30), F('Live Fish Direct', 40), F('Aquariadise', 40)],
  denison: [F('Seriously Fish', 64), F('Aquarium Source', 55), F('Fishkeeping World', 55), F('Aquariadise', 55)],
  frontosa: [F('Seriously Fish', 228), F('Fishkeeping World (3+ adults)', 125), F('Aquariadise (4-6)', 125), F('That Pet Place', 150)],
  jackdempsey: [F('Seriously Fish', 64), F('Aquarium Source', 55), F('Aquariadise', 50), F('Fishkeeping World', 80), F('LiveAquaria', 55), F('That Pet Place', 75)],
  paradisefish: [F('Seriously Fish', 19), F('Aquarium Source', 20), F('FishLab', 20)],
  greenspotpuffer: [F('Seriously Fish', 29), F('Pufferfish Enthusiasts Worldwide', 53)],
  bumblebeegoby: [F('Seriously Fish', 11), F('Aquarium Source', 10)],
  scarletbadis: [F('Seriously Fish', 11), F('Aquarium Source', 10), F('Fishkeeping World', 10)],
  serpae: [F('Seriously Fish', 19), F('Aquarium Source', 20), F('Fishkeeping World', 20)],
  silverdollar: [F('Seriously Fish', 69), F('Aquarium Source (5)', 75), F('Fishkeeping World (5)', 75)],
  agassizii: [F('Seriously Fish', 14), F('Aquarium Co-Op', 20), F('aqua-fish', 20)],
  blackneon: [F('Seriously Fish', 19), F('Aquarium Source', 20), F('Aquarium Co-Op (six fish)', 10)],
  bleedingheart: [F('Seriously Fish', 21), F('Aquarium Source', 20), F('Fishkeeping World', 20)],
  dwarfchainloach: [F('Seriously Fish', 19), F('Aquarium Co-Op', 20), F('Aquarium Source (small group)', 30)],
  bluedamsel: [F('Aquarium Source (20-30)', 20), F('Quality Marine', 30), F('SaltwaterFish', 30), F('Reefapp (100 L)', 26)],
  boxfish: [F('ReefBuilders', 125), F('SaltwaterFish', 180), F('Reefapp (800 L)', 211), F('Quality Marine', 250), F('Top Shelf', 250)],
  elephantnose: [F('Seriously Fish', 64), F('Aquarium Source (text 50, FAQ 75)', 50), F('Fishkeeping World', 50), F('TankFlare', 75, false, 'search snippet'), F('Guidarium (200 L)', 52.8, false, 'search snippet'), F('That Pet Place', 120)],
  bicolorblenny: [F('Top Shelf', 30), F('Saltwater Aquarium Blog', 30), F('Quality Marine', 30), F('Microcosm', 20, false, 'search snippet'), F('CBA Aquatics', 20, false, 'search snippet')],
  arowana: [F('Petco', 250, false, 'search snippet'), F('Fish Tank Advisor', 250), F('Fishkeeping World', 300), F('That Pet Place', 150), F('Chewy', 200, false, 'search snippet')],
};
const list = fs => fs.map(f => `${f.site} ${f.gal} gal${f.ok ? '' : ` (not counted: ${f.note})`}`).join('; ');
function pick(fs) {
  const ok = fs.filter(f => f.ok), g = ok.map(f => f.gal).sort((a, b) => a - b), first = v => ok.find(f => f.gal === v); // ties: the first page listed
  return { ws: first(g.length > 1 ? g[1] : g[0]), strict: first(g[g.length - 1]), counted: ok.length };
}
// A url is kept only where it is the named site's own page: the averaged rows carried one page's url for the whole mean, and a de-averaged
// figure from another site must not link to it (those pages' urls were not recorded: the figure keeps its site name only).
const ALIAS = { fishkeeper: 'practicalfishkeeping' };
const slug = x => x.toLowerCase().replace(/[^a-z0-9]/g, '');
const urlFor = (site, url) => { if (!url) return undefined; const h = new URL(url).hostname.replace(/^(www|m)\./, '').split('.')[0].replace(/-/g, ''); return slug(site).includes(ALIAS[h] ?? h) ? url : undefined; };
const withUrl = (o, url) => { const u = urlFor(o.site, url); if (u) o.url = u; else delete o.url; return o; };
const RULE = 'the lowest figure two counted pages accept (R309: never averaged)';
const out = [];
for (const [id, fs] of Object.entries(ROWS)) {
  const row = data.species[id]; if (!row) throw new Error(`no row ${id}`);
  const { ws, strict, counted } = pick(fs), url = row.vol?.url ?? row.red?.url;
  const before = { red: row.red && `${row.red.L}x${row.red.W ?? ''} ${row.red.site}`, vol: row.vol?.gal };
  row.vol = withUrl({ gal: ws.gal, mark: 'derived (est)', est: true, site: ws.site }, url);
  const derivedRed = row.red?.from === 'volume';
  if (derivedRed) {
    const t = refTank(ws.gal), s = refTank(strict.gal);
    row.red = withUrl({ L: t.L, W: t.W, mark: 'derived (est)', est: true, site: ws.site, states: `${ws.gal} gal -> ${t.name}`, from: 'volume', ref: t.id }, url);
    if (s.id !== t.id && s.L * s.W > t.L * t.W) row.green = withUrl({ L: s.L, W: s.W, mark: 'derived (est)', est: true, site: strict.site, states: `${strict.gal} gal -> ${s.name}`, from: 'volume', ref: s.id }, url);
    else delete row.green;
  }
  // the advisory-only rows keep their stated geometry (red / green as they are); only the gallon figure changes
  row.why = `R309 (2026-12-05) de-averaged: ${RULE}, ${ws.site} ${ws.gal} gal, from ${counted} counted figures (${list(fs)})${derivedRed ? `; the footprint is that figure's catalogue tank${row.green ? `, the Recommended mark the strictest figure's (${strict.site} ${strict.gal} gal)` : ''}` : '; the footprint is the stated base, unchanged'}. Before: ${row.why}`;
  out.push({ id, before });
}

// geometry that was averaged: each page's own base, the lower one red, the stricter green (MX2)
{ const r = data.species.bichir; const url = r.red.url;
  r.red = { L: 1500, W: 600, mark: 'sourced', site: 'Seriously Fish', url, states: '150 x 60 x 60 cm', from: 'footprint' };
  r.green = { L: 1829, W: 610, mark: 'sourced (est)', est: true, site: 'Practical Fishkeeping', url: 'https://www.fishkeeper.co.uk/', states: 'at least 6 x 2 x 2 ft (page url not recorded by R150; the site)', from: 'footprint' };
  r.why += ' Footprint de-averaged (R309): red = Seriously Fish 150 x 60 cm, green = Practical Fishkeeping 6 x 2 ft (was the two averaged).'; }
{ const r = data.species.frontosa, t = refTank(125); const url = r.red.url;
  r.green = { L: 2400, W: 600, mark: 'sourced', site: 'Seriously Fish', url, states: '240 x 60 x 60 cm (about 864 litres, 228 US gal), for a group', from: 'footprint' };
  r.red = { L: t.L, W: t.W, mark: 'derived (est)', est: true, site: 'Fishkeeping World (3+ adults)', states: `125 gal -> ${t.name} (Fishkeeping World 125 gal for 3+ adults; Aquariadise 125-150 gal for 4-6)`, from: 'volume', ref: t.id };
  r.why += ` Footprint de-averaged (R309): red = the 125 gal two pages give for a group (${t.name}), green = Seriously Fish 240 x 60 cm (was the two averaged).`; }
{ const r = data.species.greenspotpuffer; const url = r.red.url;
  r.red = { L: 1200, W: 300, mark: 'sourced', site: 'Seriously Fish', url, states: '120 x 30 cm (about 108 litres, 29 US gal)', from: 'footprint' };
  r.green = { L: 1200, W: 350, mark: 'sourced (est)', est: true, site: 'Pufferfish Enthusiasts Worldwide', url: 'https://pufferfishenthusiastsworldwide.com/', states: '120 x 35 x 50 cm for one adult (about 200 litres, 53 gal; page url not recorded by SO1; the site)', from: 'footprint' };
  r.why += ' Footprint de-averaged (R309): red = Seriously Fish 120 x 30 cm, green = Pufferfish Enthusiasts Worldwide 120 x 35 cm (was the two widths averaged).'; }
// the arowana keeps the gallon figure's catalogue tank as its footprint: Seriously Fish states only a length ("at least 2 m long",
// https://www.seriouslyfish.com/species/osteoglossum-bicirrhosum/) and no width, and a red line needs both (species onboarding).
{ const r = data.species.arowana;
  r.why += ' Seriously Fish states only a length, at least 2 m, with no width, so the footprint stays the gallon figure\'s tank; the R309 width floor (one adult length front to back) is what binds this fish.'; }

// the axolotl: Axolotl.org's accepted minimum is "a 45 cm long aquarium (US 10 gallons) for one adult ... 50 cm long x 25 cm wide x 25 cm tall"
{ const r = data.species.axolotl;
  r.red = { L: 450, W: 250, mark: 'sourced', site: 'Axolotl.org', url: 'https://www.axolotl.org/housing.htm', states: '45 cm long (US 10 gal: 50 x 25 x 25 cm) for one adult', from: 'footprint' };
  if (!/R309/.test(r.why)) r.why += '; R309 (2026-12-05): the 25 cm width the same page states is held too (it had been dropped)'; }

for (const o of out) { const r = data.species[o.id], g = x => x && `${x.L}x${x.W ?? ''} ${x.site}`; o.after = { red: g(r.red), green: g(r.green), vol: r.vol.gal }; }
const left = Object.entries(data.species).filter(([, v]) => /averaged (retail|care)|the mean of|bases averaged|widths averaged|, averaged/i.test(JSON.stringify({ ...v, why: '' }))).map(([k]) => k);
fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + '\n');
fs.writeFileSync('research/sprint-2026-12-04/data/B15/r309-deaverage.json', JSON.stringify(out, null, 1) + '\n');
console.log(out.map(o => `${o.id}: vol ${o.before.vol} -> ${o.after.vol}${o.after.red !== o.before.red ? `; red ${o.before.red} -> ${o.after.red}` : ''}${o.after.green ? `; green ${o.after.green}` : ''}`).join('\n'));
console.log('rows still carrying an averaged value (outside why):', left.length, left.join(' '));
