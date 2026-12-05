// Classify the 216 disagreeing cells by cause and attach the sourced verdict. Writes research/plants/disagreements-216.json and a markdown table.
import fs from 'fs';
const W = 'C:/Users/nreed/Glass Box/.claude/worktrees/interesting-lichterman-5c57aa';
const cells = JSON.parse(fs.readFileSync('cells216.json', 'utf8'));
const cause = c => {
  if (c.gateState === 'struggles' && c.gateWhy.some(x => x.includes('root tabs'))) return 'root';
  if (c.gateState === 'struggles' && c.gateWhy.some(x => x.includes('liquid'))) return 'liquid';
  if (c.gateState === 'algae') return 'algae';
  if (c.gateState === 'harmed') return 'harm';
  if (c.liveWhy?.includes('too bright')) return 'bright';
  if (c.liveWhy?.includes('needs ') && c.liveWhy.includes('PAR')) return 'dim';
  if (c.liveWhy?.startsWith('care level')) return 'care';
  return 'other';
};
// verdict per (cause, plant): who the sources back: 'live' | 'gate' | 'neither' | 'inconclusive', plus the reason
const LOWHIGH = ['anubias', 'fern', 'buce', 'moss', 'crypt', 'balansae', 'sagittaria', 'stem', 'marimo'];
const V = {
  root: p => ['live', `no page read says ${p} declines without root tabs; they say substrate feeding helps (${['sword', 'ozelot', 'lotus'].includes(p) ? 'a large gain: show "grows slower and plainer without tabs"' : 'a small gain'}). Fits, with a note.`],
  liquid: () => ['gate', 'Flowgrow: "needs ample macro- and micronutrients for healthy growth"; Aquasabi: "nutrient-rich water provided".'],
  algae: p => p === 'marimo' ? ['live', 'marimo is itself an alga; Flowgrow light "low to high"; no source for an algae-on-leaves state at 40-50 PAR.']
    : ['neither', `algae on slow leaves in bright light without CO2 is real (Flowgrow anubias: spot algae under strong light, cut by phosphate/iron or shade) but no page gives a PAR, and it is a caution, not a reason to hide the plant. Live "fits" is closer; the unified table should show it as a caution.`],
  harm: () => ['inconclusive', 'Flowgrow: marimo light "low to high"; "browns in strong light" rests on CL1 pages (Wikipedia, Petco) not re-opened. Make it a caution, not "harmed".'],
  bright: p => p === 'fern' ? ['gate', 'Flowgrow/Aquasabi: fern grows under strong light (low to high). Aquarium Co-Op: "at the very high end range of light, you can actually burn or melt it", so keep a caution at the top end.']
    : ['gate', `${LOWHIGH.includes(p) ? 'Flowgrow: light "low to high"' : 'Flowgrow: light "medium to high"'}; no page read says ${p} struggles in strong light with CO2. Plainer or fits, not "too bright".`],
  dim: (p, par) => {
    if (p === 'stem') return ['gate', 'Hygrophila polysperma: Flowgrow light "low to high", Aquasabi light "Low". Fits at 15-25 PAR.'];
    if (p === 'sagittaria') return ['gate', 'Flowgrow "low to high", Aquasabi "Low", Guidarium "Low".'];
    if (p === 'carpet') return ['gate', 'Monte Carlo (the library carpet, Nathan 2026-10-14): Aquasabi light "Medium", Guidarium "Moderate"; 40 PAR is inside the Medium tier. Against HC Cuba (Flowgrow and Aquasabi "High") live would be right.'];
    if (p === 'grass') return ['live', 'Flowgrow "medium to high", Aquasabi "Medium": 10 PAR is below any reading of medium.'];
    return ['inconclusive', `words only (Flowgrow "${{ sword: 'medium to high', ozelot: 'medium to high', lotus: 'medium to high', ludwigia: 'medium to high', rotala: 'medium to high', hairgrass: 'medium to high' }[p] ?? '?'}"); no PAR. The floor sits between the two tables' numbers.`];
  },
  care: (p, par) => p === 'rotala' ? ['gate', 'Rotala rotundifolia: Flowgrow "easy", Aquasabi CO2 "No", difficulty "Easy", Guidarium "Beginner", inert substrate fine: regular ferts are not required to grow.']
    : ['inconclusive', 'Monte Carlo: Aquasabi CO2 "Yes" (which it also says for floaters), Guidarium "Added CO2 helps", Flowgrow difficulty "easy". HC Cuba: CO2 Yes, "difficult". Depends on the species decision; with Monte Carlo, "helps, large gain" (gate).'],
};
const rows = cells.map(c => { const k = cause(c); const [side, why] = V[k](c.plant, c.par); return { ...c, cause: k, sourcesBack: side, why }; });
fs.writeFileSync(W + '/research/plants/disagreements-216.json', JSON.stringify({ meta: { lane: 'PT1', date: '2026-12-05', method: '24 aquatic plants x PAR [10,15,20,25,30,40,50,65,80,100,150] x care low/ferts/co2 (ferts and co2 = liquid ferts + root tabs on; co2 = injected), substrate sand. live = fits(whyNot) on NEEDS/MIN_PAR; gate = gateFits(plantFit) on RESPONSE. Reproduces L5 2.3 exactly (216 of 792).', baseCommit: '06c2dc354' }, cells: rows }, null, 0) + '\n');
// summary
const by = {}; for (const r of rows) { const k = r.cause; by[k] ??= { n: 0, back: {}, plants: {} }; by[k].n++; by[k].back[r.sourcesBack] = (by[k].back[r.sourcesBack] ?? 0) + 1; by[k].plants[r.plant] = (by[k].plants[r.plant] ?? 0) + 1; }
console.log(JSON.stringify(by, null, 1));
const tot = {}; for (const r of rows) tot[r.sourcesBack] = (tot[r.sourcesBack] ?? 0) + 1; console.log(tot);
// per-plant-cause table for the doc
const g = {}; for (const r of rows) { const k = r.plant + '|' + r.cause; (g[k] ??= { plant: r.plant, cause: r.cause, cells: [], back: r.sourcesBack, why: r.why }).cells.push(`${r.care}@${r.par}`); }
fs.writeFileSync('groups-verdict.json', JSON.stringify(Object.values(g), null, 1));
