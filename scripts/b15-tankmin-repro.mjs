// B15 (lane TW1, R306): reproduce the tank-minimum cases end to end over the REAL engine modules, and measure what a width floor
// and a volume Caution would change. Investigation only: nothing in src/ is changed; the hypothetical rules live in this script.
// Run from the repo root:  node scripts/b15-tankmin-repro.mjs
// Needs rolldown (scripts/lib/bundle-src.mjs finds it in ./node_modules, GB_NODE_MODULES, or the shared checkout's node_modules).
// Writes research/sprint-2026-12-04/data/B15/*.json and prints a short summary.
import fs from 'node:fs'; import { execSync } from 'node:child_process';
import { load } from './lib/bundle-src.mjs';

const m = await load('scripts/lib/b15-entry.ts');
const OUT = 'research/sprint-2026-12-04/data/B15';
fs.mkdirSync(OUT, { recursive: true });
const IN = 25.4, GAL = 3.785, SLACK = m.MIN_SLACK_PCT / 100; // every red line's 10 % slack (need / have <= 1/0.9)
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, inch = mm => r1(mm / IN);
const sha = (() => { try { return execSync('git rev-parse HEAD').toString().trim(); } catch { return 'unknown'; } })();

const AQ = m.SPECIES.filter(s => m.countsAgainstWater(s));
const AQ_TANKS = m.TANK_MODELS.filter(t => !t.terrarium);
const CAND = m.catalogueSizes(false).map(c => c.m);
const sp = id => m.getSpecies(id);

// ---------- body plans (explicit lists, so a reader can audit every assignment) ----------
const EEL = new Set(['kuhli', 'snowflakemoray', 'bichir', 'bambooshark']); // flexible elongate bodies that bend or coil to turn
const KNIFE = new Set(['clownknife', 'elephantnose']); // elongate, fairly stiff, swim backwards on a long median fin: reverse instead of turning (an open question, not exempted by turnclear.ts)
const BENTHIC = new Set(['bronzecory', 'pepperedcory', 'pandacory', 'sterbai', 'saltpepper', 'falsejulii', 'pygmycory', 'pleco', 'bristlenose', 'clownpleco', 'oto',
  'yoyoloach', 'clownloach', 'hillstream', 'dwarfchainloach', 'syno', 'bumblebeegoby', 'watchman', 'bicolorblenny', 'lawnmowerblenny', 'tailspotblenny', 'mandarin',
  'sae', 'rainbowshark', 'redtailshark', 'orchiddottyback', 'royalgramma']);
const DEEP = new Set(['angel', 'discus', 'yellowtang', 'bluetang', 'koletang', 'powderbluetang', 'nasotang', 'foxface', 'copperband', 'flameangel', 'coralbeauty', 'banggai',
  'pajamacardinal', 'silverdollar', 'gourami', 'threespot', 'dwarfgourami', 'honeygourami', 'betta', 'goldfish', 'boxfish', 'domino', 'tigerbarb', 'blackskirt', 'gbr',
  'cockatoo', 'bolivianram', 'firefish', 'hatchet', 'mystery']);
function bodyPlan(s) {
  if (/invert/.test(s.cat)) return 'invertebrate';
  if (s.cat === 'amphibian') return s.id === 'axolotl' ? 'axolotl' : 'amphibian';
  if (s.cat === 'reptile') return /turtle|terrapin|slider|cooter/i.test(s.name) ? 'turtle' : 'reptile';
  if (EEL.has(s.id)) return 'eel/elongate (bends)';
  if (KNIFE.has(s.id)) return 'knifefish (reverses)';
  if (BENTHIC.has(s.id)) return 'bottom/flat';
  if (DEEP.has(s.id)) return 'deep-bodied';
  return 'fusiform cruiser';
}

// ---------- the gate, geometry only (the minimum, length and depth fails tankfit reads; no Space or filtration) ----------
function gate(s, g) {
  const row = m.speciesMinimum(s, g, undefined, true);
  const lengthShort = row.minLengthMm / Math.max(1, g.lengthMm) > SLACK;
  const depth = g.depthMm ?? 0.9 * (g.heightMm ?? 0);
  const tooDeep = depth > row.maxDepthMm;
  return { ok: row.assessed && row.pct <= m.MIN_SLACK_PCT && !lengthShort && !tooDeep, row, lengthShort, tooDeep };
}
// the hypothetical width floor: front-to-back width >= k x adult length, with or without the red lines' 10 % slack
const widthOk = (s, widthMm, k, slack) => widthMm * (slack ? SLACK : 1) >= k * s.tl;
const floorApplies = (s, plan) => !m.turnExempt(s) && !['invertebrate', 'eel/elongate (bends)'].includes(plan);

// setups per tank model, built once (gear chosen for a neon: the geometry does not depend on the animal)
const setupCache = new Map();
const geomOf = t => { if (!setupCache.has(t.id)) setupCache.set(t.id, m.geometryOf(m.gearedSetup(t, [{ species: 'neon', n: 1 }], 'balanced'))); return setupCache.get(t.id); };
const tankRow = (t, s) => { const g = geomOf(t); return { id: t.id, name: t.name, ratedGal: t.ratedGal, outerIn: [inch(t.outer.L), inch(t.outer.D), inch(t.outer.H)], widthIn: inch(g.widthMm), lengthIn: inch(g.lengthMm), fullGal: r1((g.tankLitres ?? g.litres) / GAL), ...(s ? { widthOverLen: r2(g.widthMm / s.tl) } : {}) }; };

// ---------- the sourced minimum ----------
function sourced(s) {
  const d = m.minDataOf(s.id), care = m.careOf(s.id);
  const line = l => l && { Lin: inch(l.L), ...(l.W ? { Win: inch(l.W) } : {}), ...(l.areaCm2 ? { areaSqIn: Math.round(l.areaCm2 / 6.4516) } : {}), mark: l.mark, site: l.site, states: l.states };
  return { volGal: d?.vol?.gal, volSite: d?.vol?.site, volMark: d?.vol?.mark, volGate: !!d?.volGate, red: line(d?.red), green: line(d?.green), careMinGal: care?.minL ? r1(care.minL / GAL) : undefined };
}

// ---------- the verdict surface (shell Habitat check, the same function the app draws) ----------
function verdict(animals, tank) {
  const S = m.gearedSetup(tank, animals, 'balanced'), hv = m.habitatView(S, 'in');
  const minBar = hv.bars.find(b => b.key === 'min'), cat = l => hv.cats.find(c => c.label === l);
  const sizeWarn = hv.warnings.map(w => w.text);
  const tm = cat('Tank minimums'), sf = cat('Spatial fullness'), env = cat('Environment');
  return {
    pill: hv.pill.word, pillTone: hv.pill.tone,
    tankMinimums: tm ? { word: tm.word, items: tm.items.map(i => i.text) } : null,
    minBar: minBar ? { text: minBar.bar.text, level: minBar.bar.level, pct: Math.round(minBar.bar.pct) } : null,
    sizeWarnings: sizeWarn,
    spatial: sf ? { word: sf.word, items: sf.items.map(i => i.text) } : null,
    otherProblems: hv.cats.filter(c => c.tone === 'bad' && c.label !== 'Tank minimums').map(c => `${c.label}: ${c.items.map(i => i.text).join(' | ')}`),
    environmentWord: env?.word,
  };
}

// ---------- the generator: which archetypes put a species in which of the tanks they try ----------
// pool.ts tanksFor (no wants): the archetype's minTank, then the catalogue sizes nearest SIZE_MULTIPLES x it; stockTier draws from rosterPlan(a, tank, 2..4).
const ARCH = m.ARCHETYPES.filter(a => (a.resolvesTo ?? a.env) === 'aquarium' && a.water !== 'brackish');
const gen = new Map(); // species -> [{ archetype, tank, gal, kinds }]
for (const a of ARCH) {
  const min = m.minTank(a), all = CAND.filter(t => t.ratedGal >= min.ratedGal);
  const near = k => all.reduce((b, t) => Math.abs(t.ratedGal - min.ratedGal * k) < Math.abs(b.ratedGal - min.ratedGal * k) ? t : b, all[0]);
  const tried = [...new Set([min, ...m.SIZE_MULTIPLES.map(near)])];
  for (const t of tried) for (const kinds of [2, 3, 4]) {
    let plan; try { plan = m.rosterPlan(a, t, kinds); } catch { continue; }
    for (const r of plan.roster) {
      const list = gen.get(r.species) ?? []; if (!list.some(x => x.archetype === a.id && x.tank === t.name)) list.push({ archetype: a.id, tank: t.name, gal: t.ratedGal, n: r.n, kinds }); gen.set(r.species, list);
    }
  }
}
const genOf = (id, tank) => { const l = (gen.get(id) ?? []).sort((x, y) => x.gal - y.gal); return { archetypes: [...new Set(l.map(x => x.archetype))], smallestTank: l[0] ? `${l[0].tank} (${l[0].archetype}, n ${l[0].n})` : null, smallestGal: l[0]?.gal ?? null, proposesPlannerTank: tank ? l.some(x => x.tank === tank.name) : false }; };

// ---------- 1. the cases end to end ----------
function smallest(animals) {
  const f = m.tankFor(animals);
  return f ? { fit: f, passes: !f.fails.length } : undefined;
}
function caseRow(id, n) {
  const s = sp(id), animals = [{ species: id, n }], sm = smallest(animals);
  if (!s || !sm) return { id, n, error: 'no species or no answer' };
  const t = sm.fit.tank, src = sourced(s), rated = t.ratedGal, full = sm.fit.litres / GAL;
  return {
    id, name: s.name, n, tlIn: inch(s.tl), bodyPlan: bodyPlan(s),
    smallestTank: { ...tankRow(t, s), passes: sm.passes, fails: sm.fit.fails, cramped: sm.fit.cramped, spacePct: Math.round(sm.fit.spacePct), minPct: Math.round(sm.fit.minPct) },
    sourced: src, ratioRatedToSourced: src.volGal ? r2(rated / src.volGal) : null, ratioFullToSourced: src.volGal ? r2(full / src.volGal) : null,
    ratioRatedToCare: src.careMinGal ? r2(rated / src.careMinGal) : null,
    verdict: verdict(animals, t), generator: genOf(id, t),
  };
}
const HEAD = [['axolotl', 1], ['comet', 2], ['yellowtang', 1], ['oscar', 1]];
const L2TABLE = [['mandarin', 1], ['livingstonii', 1], ['boxfish', 1], ['bluetang', 1], ['syno', 3], ['angel', 1], ['clownloach', 5], ['arowana', 1]];
const headline = HEAD.map(([id, n]) => caseRow(id, n)), l2table = L2TABLE.map(([id, n]) => caseRow(id, n));

// every aquatic species, one animal: the planner's answer against the sourced gallon figure (L2's method)
const all = AQ.map(s => caseRow(s.id, 1));
const withVol = all.filter(r => r.sourced?.volGal);
const under = (k, key) => withVol.filter(r => r[key] !== null && r[key] < k).map(r => r.id);
const L2_15 = { rated: under(0.67, 'ratioRatedToSourced'), full: under(0.67, 'ratioFullToSourced'), rated09: under(0.9, 'ratioRatedToSourced') };

// ---------- 2. width floor evidence ----------
const SHAPES = { // hypothetical shapes the decisions talk about, built as Geometry (inches -> mm); geometry-only gate
  'tray 36x20 in, 2 in water (Nathan 10-20: kuhli)': { L: 36, W: 20, H: 4, d: 2 },
  'long shallow 60x6 in, 12 in tall (Decision 3)': { L: 60, W: 6, H: 12 },
  'long 48x12x12 in': { L: 48, W: 12, H: 12 },
  '30x12x12 in (Decision 3)': { L: 30, W: 12, H: 12 },
  '18 in cube': { L: 18, W: 18, H: 18 },
};
const shapeGeom = ({ L, W, H, d }) => { const area = L * W * 6.4516, depth = (d ?? 0.9 * H) * IN; return { litres: area * depth / 10 / 1000, areaCm2: area, lengthMm: L * IN, widthMm: W * IN, heightMm: H * IN, depthMm: depth, tankLitres: area * H * IN / 10 / 1000 }; };
const width = AQ.map(s => {
  const plan = bodyPlan(s);
  // narrowest catalogue model (all 132 aquarium models, any shape) the full fit passes for one animal
  const passing = AQ_TANKS.filter(t => { const f = m.fitIn([{ species: s.id, n: 1 }], t); return f && !f.fails.length; }).map(t => ({ t, g: geomOf(t) }));
  const narrow = passing.sort((a, b) => a.g.widthMm - b.g.widthMm || a.t.ratedGal - b.t.ratedGal)[0];
  const sm = all.find(r => r.id === s.id)?.smallestTank;
  const src = sourced(s), srcW = [src.red?.Win, src.green?.Win].filter(Boolean);
  const shapes = Object.fromEntries(Object.entries(SHAPES).map(([k, v]) => { const g = shapeGeom(v), gt = gate(s, g); return [k, { gate: gt.ok, w10: widthOk(s, g.widthMm, 1, false), w10s: widthOk(s, g.widthMm, 1, true), w15: widthOk(s, g.widthMm, 1.5, false) }]; }));
  return {
    id: s.id, name: s.name, cat: s.cat, zone: m.zoneOf(s), bodyPlan: plan, aspect: r2(s.aspect ?? 0), tlIn: inch(s.tl), turnExempt: m.turnExempt(s), floorApplies: floorApplies(s, plan),
    smallestTank: sm ? { name: sm.name, widthIn: sm.widthIn, widthOverLen: sm.widthOverLen, passes: sm.passes } : null,
    narrowestPassing: narrow ? { name: narrow.t.name, shape: narrow.t.shape ?? 'rect', widthIn: inch(narrow.g.widthMm), widthOverLen: r2(narrow.g.widthMm / s.tl) } : null,
    passingCount: passing.length,
    sourcedWidthsIn: srcW, sourcedWidthOverLen: srcW.length ? r2(Math.min(...srcW) * IN / s.tl) : null,
    shapes,
  };
});
// what each floor variant would change: the smallest passing catalogue tank (tankFor semantics: CANDIDATES by volume, full fit) once the floor is added
function withFloor(id, n, k, slack) {
  const s = sp(id), plan = bodyPlan(s);
  const opts = m.tankOptions([{ species: id, n }]).filter(o => !o.fails.length);
  const ok = floorApplies(s, plan) ? opts.filter(o => widthOk(s, geomOf(o.tank).widthMm, k, slack)) : opts;
  return ok[0] ? { name: ok[0].tank.name, ratedGal: ok[0].tank.ratedGal, widthIn: inch(geomOf(ok[0].tank).widthMm) } : null;
}
const VARIANTS = [['1.0x strict', 1, false], ['1.0x with 10% slack', 1, true], ['1.5x strict (TURN_K)', 1.5, false]];
const floorEffect = AQ.map(s => {
  const base = all.find(r => r.id === s.id)?.smallestTank;
  const v = Object.fromEntries(VARIANTS.map(([k, kk, sl]) => { const w = withFloor(s.id, 1, kk, sl); return [k, w ? { ...w, moved: !!base?.passes && w.name !== base.name } : { name: null, moved: !!base?.passes }]; }));
  return { id: s.id, name: s.name, bodyPlan: bodyPlan(s), tlIn: inch(s.tl), floorApplies: floorApplies(s, bodyPlan(s)), base: base?.name, basePasses: !!base?.passes, baseWidthIn: base?.widthIn, variants: v };
});

// ---------- 3. volume Caution at 0.67x ----------
const cautionAt = (rows, key) => rows.filter(r => r.sourced?.volGal && r[key] !== null && r[key] < 0.67);
const after = id => { const w = floorEffect.find(f => f.id === id)?.variants['1.0x with 10% slack']; return w?.name ? CAND.find(t => t.name === w.name) : undefined; };
const caution = {
  atPlannerTank_rated: cautionAt(all, 'ratioRatedToSourced').map(r => ({ id: r.id, name: r.name, tank: r.smallestTank.name, ratedGal: r.smallestTank.ratedGal, volGal: r.sourced.volGal, ratio: r.ratioRatedToSourced, site: r.sourced.volSite })),
  atPlannerTank_full: cautionAt(all, 'ratioFullToSourced').map(r => r.id),
  afterWidthFloor_rated: withVol.map(r => { const t = after(r.id); return t ? { id: r.id, tank: t.name, ratio: r2(t.ratedGal / r.sourced.volGal) } : null; }).filter(x => x && x.ratio < 0.67),
};
// the same at each species' group minimum (groupMin.ts), the stocking a person actually plans: one ember tetra alone is not a plan
const atGroup = withVol.map(r => { const n = m.groupMinimum(r.id)?.n ?? 1; if (n <= 1) return { id: r.id, n, tank: r.smallestTank.name, ratio: r.ratioRatedToSourced };
  const f = m.tankFor([{ species: r.id, n }]); return { id: r.id, n, tank: f?.tank.name, passes: !f?.fails.length, ratio: f ? r2(f.tank.ratedGal / r.sourced.volGal) : null }; });
caution.atGroupMinimum = atGroup.filter(x => x.ratio !== null && x.ratio < 0.67);
// geometry-right but gallon-short: tanks that meet the species' sourced red AND green geometry (the source's own footprint) yet sit under 0.67x its gallon figure
const geomRightGalShort = withVol.flatMap(r => {
  const s = sp(r.id), d = m.minDataOf(s.id), l = d?.green ?? d?.red; if (!l) return [];
  const meets = g => g.lengthMm * SLACK >= l.L && (!l.W || g.widthMm * SLACK >= l.W) && (!l.areaCm2 || g.areaCm2 * SLACK >= l.areaCm2);
  return CAND.filter(t => { const g = geomOf(t); return gate(s, g).ok && meets(g) && t.ratedGal < 0.67 * r.sourced.volGal; })
    .slice(0, 1).map(t => ({ id: r.id, tank: t.name, ratedGal: t.ratedGal, volGal: r.sourced.volGal, footprint: `${inch(l.L)}${l.W ? ' x ' + inch(l.W) : ''} in (${l.site}, ${l.mark})` }));
});
// the axolotl with the width its own red-line page states (Axolotl.org: "50 cm long x 25 cm wide x 25 cm tall" for the accepted minimum), held with the usual slack
const axoW = 250, axoWidth = CAND.map(t => ({ name: t.name, ratedGal: t.ratedGal, widthIn: inch(geomOf(t).widthMm), passesNow: !m.fitIn([{ species: 'axolotl', n: 1 }], t).fails.length, passesSourcedWidth: geomOf(t).widthMm * SLACK >= axoW, passes10x: geomOf(t).widthMm * SLACK >= sp('axolotl').tl }))
  .filter(x => x.ratedGal <= 40);

// ---------- validation: geometry-only gate agrees with fitIn's minimum / length / depth fails ----------
let agree = 0, disagree = [];
for (const s of AQ) for (const t of CAND) {
  const f = m.fitIn([{ species: s.id, n: 1 }], t), gfail = f.fails.some(x => x === 'minimum' || x === 'length' || x === 'depth'), g = gate(s, geomOf(t));
  if (g.ok === !gfail) agree++; else if (disagree.length < 20) disagree.push(`${s.id}@${t.name}`);
}

const meta = { lane: 'TW1 / B-15 / R306', script: 'scripts/b15-tankmin-repro.mjs', commit: sha, ran: new Date().toISOString(), node: process.version,
  species: { aquatic: AQ.length, withSourcedGallons: withVol.length }, tanks: { catalogueCandidates: CAND.length, aquariumModels: AQ_TANKS.length },
  generatorArchetypes: ARCH.length, gateValidation: { agree, disagree } };
const w = (f, o) => fs.writeFileSync(`${OUT}/${f}`, JSON.stringify(o, null, 1) + '\n');
w('meta.json', meta); w('cases.json', { headline, l2table }); w('all-species.json', all); w('width-evidence.json', width); w('width-floor-effect.json', floorEffect);
w('volume-caution.json', { L2_15, caution, geomRightGalShort }); w('axolotl-width.json', axoWidth);
w('generator.json', Object.fromEntries([...gen.entries()].sort()));

// ---------- summary ----------
const line = r => `${r.name} x${r.n}: ${r.smallestTank.name} (${r.smallestTank.outerIn.join('x')} in, width ${r.smallestTank.widthIn} in = ${r.smallestTank.widthOverLen}x body) passes=${r.smallestTank.passes} cramped=${r.smallestTank.cramped} | sourced ${r.sourced.volGal ?? '-'} gal (${r.sourced.volSite ?? ''}) ratio ${r.ratioRatedToSourced} | pill ${r.verdict.pill}; minBar "${r.verdict.minBar?.text}"; TankMin ${r.verdict.tankMinimums?.word}; warn ${r.verdict.sizeWarnings.length} | gen ${r.generator.smallestTank ?? 'never'}`;
console.log('commit', sha, 'gate validation', agree, 'agree,', disagree.length, 'disagree', disagree.slice(0, 5));
[...headline, ...l2table].forEach(r => console.log(line(r)));
console.log('under 0.67x (rated):', L2_15.rated.length, L2_15.rated.join(' '));
console.log('under 0.67x (full):', L2_15.full.length, '| under 0.9x (rated):', L2_15.rated09.length);
for (const [k] of VARIANTS) console.log(k, 'moves', floorEffect.filter(f => f.variants[k].moved).map(f => `${f.id}:${f.base}->${f.variants[k].name}`).join(' '));
console.log('caution at group min', caution.atGroupMinimum.length, caution.atGroupMinimum.map(x => `${x.id}x${x.n}@${x.tank}:${x.ratio}`).join(' '));
console.log('caution after floor', caution.afterWidthFloor_rated.length, caution.afterWidthFloor_rated.map(x => x.id).join(' '));
console.log('axolotl', axoWidth.map(x => `${x.name}:${x.widthIn}in now=${x.passesNow} src25cm=${x.passesSourcedWidth} 1.0x=${x.passes10x}`).join(' | '));
console.log('geometry-right gallon-short', geomRightGalShort.length, geomRightGalShort.map(x => `${x.id}@${x.tank}`).join(' '));
