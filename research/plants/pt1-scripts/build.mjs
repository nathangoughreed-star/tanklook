// PT1 (B-20): build research/plants/trait-table-draft.json from the parsed source pages + hand judgments.
// Inputs: fg_parsed.json (Flowgrow), aq_parsed.json (Aquasabi), gd_parsed.json (Guidarium), mod/lightneeds.ts (current tables).
import fs from 'fs';
import { RESPONSE, NEEDS } from './mod/lightneeds.ts';
const W = 'C:/Users/nreed/Glass Box/.claude/worktrees/interesting-lichterman-5c57aa';
const fg = JSON.parse(fs.readFileSync('fg_parsed.json', 'utf8'));
const aq = JSON.parse(fs.readFileSync('aq_parsed.json', 'utf8'));
const gd = JSON.parse(fs.readFileSync('gd_parsed.json', 'utf8'));
const F = c => Math.round(c * 9 / 5 + 32);
const rng = (s, unit) => { if (!s) return null; const m = s.match(/([\d.]+)\s*to\s*([\d.]+)/); return m ? [+m[1], +m[2]] : null; };

// current hand-kept tables, copied (not imported, so the build has no src dependency beyond lightneeds)
const PLANT_DEPTH_IN = { sword: [2, 4], ozelot: [2, 4], crypt: [2, 3], balansae: [2, 3], sagittaria: [2, 3], lotus: [3, 4], stem: [1.5, 2.5], stemred: [1.5, 2.5], rotala: [1.5, 2.5], ludwigia: [1.5, 2.5], grass: [2, 3], carpet: [1.2, 1.75], hairgrass: [1.2, 1.75] };
const NITRO_CLASS = { fern: 'slow', anubias: 'slow', crypt: 'slow', buce: 'slow', balansae: 'slow', moss: 'slow', marimo: 'slow', lotus: 'slow', sagittaria: 'slow', sword: 'medium', ozelot: 'medium', grass: 'medium', hairgrass: 'medium', carpet: 'medium', stem: 'fast', stemred: 'fast', rotala: 'fast', ludwigia: 'fast', hornwort: 'fast', anacharis: 'fast', redroot: 'float', salvinia: 'float', frogbit: 'float', lettuce: 'float' };
const ART_SPEED = { fern: 'slow', sword: 'medium', carpet: 'medium', anubias: 'slow', grass: 'fast', stem: 'fast', stemred: 'medium', crypt: 'slow', buce: 'slow', rotala: 'fast', ludwigia: 'medium', balansae: 'medium', sagittaria: 'fast', ozelot: 'medium', moss: 'medium', marimo: 'slow', redroot: 'fast', salvinia: 'fast', frogbit: 'fast', lettuce: 'medium', lotus: 'fast', hornwort: 'fast', anacharis: 'fast', hairgrass: 'medium' };
const ROOT_FEEDERS = new Set(['sword', 'ozelot', 'crypt', 'balansae', 'lotus', 'sagittaria', 'grass', 'hairgrass', 'carpet']);
const CL1 = { anubias: 1, sword: 1, rotala: 1, carpet: 3, marimo: 1, moss: 1, hairgrass: 2, frogbit: 1, crypt: 1, stemred: 2, fern: 1, grass: 1, stem: 1, buce: 1, ludwigia: 1, balansae: 1, ozelot: 1, sagittaria: 1, redroot: 1, salvinia: 1, lettuce: 1, lotus: 1, hornwort: 1, anacharis: 1 };

const SEACHEM_VAL = 'https://seachem.zendesk.com/hc/en-us/articles/115000426233';
const SEACHEM_ANA = 'https://seachem.zendesk.com/hc/en-us/articles/115000426133';
const SEACHEM_EXCEL = 'https://www.seachem.com/flourish-excel.php';
const ACOOP_ROOT = 'https://www.aquariumcoop.com/blogs/aquarium/root-tabs';
const ACOOP_HORN = 'https://www.aquariumcoop.com/blogs/aquarium/hornwort-care';
const ACOOP_LOTUS = 'https://www.aquariumcoop.com/blogs/aquarium/tiger-lotus-care';
const ACOOP_FERN = 'https://www.aquariumcoop.com/blogs/aquarium/java-fern-care';
const FKW_LETTUCE = 'https://www.fishkeepingworld.com/water-lettuce/';
const NORA_HCO3 = 'https://nora.nerc.ac.uk/id/eprint/516882/';
const PEDERSEN = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3659369/';
const AQ = { anubias: 'Anubias-barteri-var-nana_1', fern: 'Microsorum-pteropus_1', moss: 'Taxiphyllum-barbieri-Java-moss', ozelot: 'Echinodorus-Ozelot_1', sagittaria: 'Sagittaria-subulata_1', lotus: 'Nymphaea-lotus_1', anacharis: 'Egeria-densa_1', ludwigia: 'Ludwigia-repens_1', redroot: 'Phyllanthus-fluitans_1', grass: 'Vallisneria-spiralis_1', crypt: 'Cryptocoryne-wendtii-Green_1', balansae: 'Cryptocoryne-crispatula-var-balansae_1', stem: 'Hygrophila-polysperma_1', rotala: 'Rotala-rotundifolia_1', stemred: 'Alternanthera-reineckii-Mini_1', carpet: 'Micranthemum-tweediei-Montecarlo-3_1', hairgrass: 'Eleocharis-acicularis_1', frogbit: 'Limnobium-laevigatum_1', marimo: 'Aegagropila-linnaei_1', buce: 'Bucephalandra-sp-Kedagang_1' };
const aqKey = k => k === 'carpet' ? 'montecarlo' : k;
const aqUrl = k => AQ[k] ? 'https://www.aquasabi.de/' + AQ[k] : null;

// species each generic library key stands for, and its pages
const SP = {
  anubias: { sp: 'Anubias barteri var. nana', fg: 'anubias-barteri-var-nana', fgFile: 'anubias', gd: 'anubias-barteri' },
  fern: { sp: 'Microsorum (Leptochilus) pteropus', fg: 'microsorum-pteropus', gd: 'java-fern' },
  buce: { sp: 'Bucephalandra sp. (Kedagang as the reference form)', fg: 'bucephalandra-sp-kedagang', gd: null },
  moss: { sp: 'Taxiphyllum barbieri', fg: 'taxiphyllum-barbieri', gd: 'java-moss' },
  marimo: { sp: 'Aegagropila linnaei', fg: 'aegagropila-linnaei', gd: 'marimo-moss-ball' },
  crypt: { sp: 'Cryptocoryne wendtii', fg: 'cryptocoryne-wendtii-green-gecko', gd: null },
  balansae: { sp: 'Cryptocoryne crispatula var. balansae', fg: 'cryptocoryne-crispatula-var-balansae', gd: 'balansae' },
  sword: { sp: "Echinodorus grisebachii 'Bleherae' (Amazon sword)", fg: 'echinodorus-grisebachii-bleherae', gd: 'amazon-sword', gd2: 'broadleaf-sword' },
  ozelot: { sp: "Echinodorus 'Ozelot'", fg: 'echinodorus-ozelot', gd: null },
  grass: { sp: 'Vallisneria spiralis', fg: 'vallisneria-spiralis', gd: null },
  sagittaria: { sp: 'Sagittaria subulata', fg: 'sagittaria-subulata', gd: 'dwarf-sagittaria' },
  lotus: { sp: "Nymphaea lotus 'Red' (tiger lotus)", fg: 'nymphaea-lotus-rot', gd: 'tiger-lotus' },
  hornwort: { sp: 'Ceratophyllum demersum', fg: 'ceratophyllum-demersum', gd: 'hornwort' },
  anacharis: { sp: 'Egeria densa', fg: 'egeria-densa', gd: 'anacharis' },
  stem: { sp: 'Hygrophila polysperma (plain green stem; Bacopa has no page)', fg: 'hygrophila-polysperma', gd: 'water-wisteria' },
  stemred: { sp: "Alternanthera reineckii (Rotala macrandra, Ludwigia 'Super Red' are lumped in)", fg: 'alternanthera-reineckii-kleines-papageienblatt', gd: null },
  ludwigia: { sp: 'Ludwigia repens', fg: 'ludwigia-repens', gd: 'creeping-ludwigia' },
  rotala: { sp: 'Rotala rotundifolia', fg: 'rotala-rotundifolia', gd: 'dwarf-rotala' },
  carpet: { sp: "Micranthemum tweediei 'Monte Carlo' (Nathan 2026-10-14: Monte Carlo stays the carpet; HC 'Cuba' kept as the reference for the current numbers)", fg: 'micranthemum-tweediei', fgAlt: 'hemianthus-callitrichoides-cuba', gd: 'monte-carlo' },
  hairgrass: { sp: 'Eleocharis acicularis', fg: 'eleocharis-acicularis', gd: 'dwarf-hairgrass' },
  redroot: { sp: 'Phyllanthus fluitans', fg: 'phyllanthus-fluitans', gd: 'red-root-floater' },
  salvinia: { sp: 'Salvinia minima (matrix); only S. molesta pages found', fg: 'salvinia-molesta', gd: 'giant-salvinia' },
  frogbit: { sp: 'Limnobium laevigatum', fg: 'limnobium-laevigatum', gd: 'amazon-frogbit' },
  lettuce: { sp: 'Pistia stratiotes', fg: 'pistia-stratiotes', gd: null },
};
const fgOf = k => fg[SP[k].fgFile ?? SP[k].fg];
const fgUrl = k => 'https://www.flowgrow.de/db/aquaticplants/' + SP[k].fg;
const gdOf = k => SP[k].gd ? gd[SP[k].gd] : null;

// ---- hand judgments, each with the URLs it rests on ----
// root feeding: re-sourced for L5 H2. No page read says a plant declines without tabs; they say substrate feeding helps.
const ROOT = {
  sword: ['helps', 'large', 'Guidarium: "root feeder", "high nutrient demand", "root tabs or an enriched bed matter more than frequent water-column dosing"; Aquarium Co-Op: swords "greatly benefit", may need several tabs. No page says it declines without them.', [gd['amazon-sword'].url, ACOOP_ROOT]],
  ozelot: ['helps', 'large', 'Flowgrow: "a nutrient-rich substrate and additional fertilisation benefit it"; Aquasabi: "prefers nutrient-rich bottom"; Aquasabi staff answer: substrate fertilisation "doesn\'t seem to be absolutely necessary".', [fgUrl('ozelot'), aqUrl('ozelot')]],
  lotus: ['helps', 'large', 'Aquasabi: "Nutrient-rich substrate is very beneficial"; Guidarium: root feeder, high demand; Aquarium Co-Op: feed Easy Root Tabs once established.', [aqUrl('lotus'), gd['tiger-lotus'].url, ACOOP_LOTUS]],
  crypt: ['helps', 'small', 'Aquarium Co-Op: crypts "tend to feed from the substrate and will greatly benefit from root tabs". Aquasabi wendtii page: grows splendidly "with CO2 and fertilization"; no page says it declines without tabs.', [ACOOP_ROOT, aqUrl('crypt')]],
  balansae: ['helps', 'small', 'Flowgrow/Aquasabi: grows well "when continually supplied with sufficient nutrients via the water or the substrate"; Aquasabi: substrate feeding "promotes growth" (not necessary). Guidarium: root feeder, moderate demand.', [fgUrl('balansae'), aqUrl('balansae'), gd['balansae'].url]],
  grass: ['helps', 'small', 'Aquarium Co-Op: plants that produce runners "tend to feed from the substrate and will greatly benefit". No page read says vallisneria declines without tabs (Flowgrow page is a stub).', [ACOOP_ROOT, aqUrl('grass')]],
  sagittaria: ['helps', 'small', 'Flowgrow/Aquasabi: "A substrate rich in nutrients OR water with a high concentration of nitrate, phosphate, potassium, iron..." gives strongest growth, so either route works. Guidarium: root feeder, moderate.', [fgUrl('sagittaria'), aqUrl('sagittaria'), gd['dwarf-sagittaria'].url]],
  hairgrass: ['helps', 'small', 'Aquasabi: a nutrient-rich substrate "promotes the growth" (like CO2, "not a must"); Guidarium: root feeder, moderate demand.', [aqUrl('hairgrass'), gd['dwarf-hairgrass'].url]],
  carpet: ['helps', 'small', "Guidarium Monte Carlo: nutrient-rich substrate preferred, mixed feeder; Aquasabi Monte Carlo staff answer: soil substrate and balanced nutrients promote growth.", [gd['monte-carlo'].url, aqUrl('carpet')]],
  stem: ['helps', 'small', 'Guidarium (water wisteria stand-in): inert substrate is fine, mixed feeder. PG1 found the small root gain unsupported; kept as helps-small, weak.', [gd['water-wisteria'].url]],
  ludwigia: ['helps', 'small', 'Guidarium: inert substrate is fine, mixed feeder.', [gd['creeping-ludwigia'].url]],
  rotala: ['helps', 'small', 'Guidarium: inert substrate is fine, mixed feeder.', [gd['dwarf-rotala'].url]],
  stemred: ['helps', 'small', 'Aquasabi: needs "a complete supply of macro and micronutrients" (water or substrate not split).', [aqUrl('stemred')]],
};
const NO_ROOT_EPI = ['anubias', 'fern', 'buce', 'moss'], FLOATERS = ['redroot', 'salvinia', 'frogbit', 'lettuce'];

const CO2 = { // [need, gain, why, urls]
  anubias: ['helps', 'small', 'Flowgrow: grows with or without CO2, may be beneficial; Aquasabi CO2: No; Guidarium: no added CO2 needed.'],
  fern: ['helps', 'small', 'Aquasabi: "does not require the addition of fertiliser or CO2"; Guidarium: none needed.'],
  buce: ['helps', 'small', 'Aquasabi: "not very demanding", best "with... a good supply of CO2"; Aquasabi CO2: No.'],
  moss: ['helps', 'small', 'Aquasabi CO2: No; Guidarium: none needed. Mosses cannot use bicarbonate (Pedersen 2013), so dissolved CO2 is their only carbon.'],
  marimo: ['none', null, 'Aquasabi CO2: No; Guidarium: none needed.'],
  crypt: ['helps', 'small', 'Aquasabi CO2: No, grows splendidly with CO2.'],
  balansae: ['helps', 'small', 'Aquasabi: CO2 "not absolutely necessary, but promotes growth".'],
  sword: ['helps', 'small', 'Guidarium: "usually grows well without added CO2".'],
  ozelot: ['helps', 'small', 'Aquasabi CO2: No; Aquasabi staff: CO2 "very beneficial".'],
  grass: ['helps', 'small', 'Aquasabi CO2: No.'],
  sagittaria: ['helps', 'small', 'Aquasabi CO2: No; Guidarium: none needed.'],
  lotus: ['helps', 'small', 'Aquasabi CO2: Yes; Guidarium: added CO2 helps. Aquasabi "Yes" also appears on red root floaters, so it reads as "recommended", not "required".'],
  hornwort: ['none', null, 'Flowgrow: "does not require additional CO2, however, it enhances growth"; Guidarium: none needed.'],
  anacharis: ['helps', 'small', 'Aquasabi CO2: No; Guidarium: none needed.'],
  stem: ['helps', 'small', 'Aquasabi CO2: No; Guidarium (wisteria): none needed.'],
  ludwigia: ['helps', 'small', 'Aquasabi CO2: No; Guidarium: added CO2 helps.'],
  rotala: ['helps', 'small', 'Aquasabi CO2: No; Guidarium: added CO2 helps.'],
  stemred: ['helps', 'large', 'Aquasabi: grows best with "CO2 supplementation", CO2: Yes; Flowgrow: "rather high demands and needs lots of light". No page read says required: the current "needed" is not supported by these pages (R. macrandra, also lumped in here, does need it per PG1).'],
  carpet: ['helps', 'large', "Monte Carlo: Aquasabi CO2: Yes, difficulty medium; Guidarium: added CO2 helps. HC 'Cuba' (the current numbers): Aquasabi CO2 Yes, difficult; Flowgrow light high, difficult."],
  hairgrass: ['helps', 'small', 'Aquasabi: "The addition of CO2 is not a must"; Guidarium: CO2 recommended.'],
  redroot: ['none', null, 'Floater: takes CO2 from the air. Guidarium: none needed (Aquasabi says Yes; see lotus note).'],
  salvinia: ['none', null, 'Floater. Guidarium: none needed.'],
  frogbit: ['none', null, 'Floater. Flowgrow: "CO2 injection furthers growth"; Guidarium: none needed.'],
  lettuce: ['none', null, 'Floater. Flowgrow/FKW: no CO2 statement; air carbon.'],
};
const CARBON = { // [value, status, why, urls]
  hornwort: ['carbonate', 'partial', 'Flowgrow: "grows fast in soft to very hard water". Ceratophyllum demersum as a bicarbonate user appears only in a search-result summary (Brix et al. invasive-macrophyte study), not opened.', [fgUrl('hornwort')]],
  anacharis: ['carbonate', 'sourced', 'NORA abstract (30-macrophyte survey): Egeria densa among species with HCO3- use and diel acid fluctuation.', [NORA_HCO3]],
  grass: ['carbonate', 'partial', 'Same survey lists Vallisneria spinulosa (not V. spiralis) with diel acid fluctuation; species-level HCO3- use for V. spiralis not found.', [NORA_HCO3]],
};
// liquid carbon sensitivity: 'none' | 'caution' | 'harmed'
const LIQC = {
  grass: ['caution', 'sourced', 'Seachem lab test: "Large doses... can sometimes cause some melting"; "damage is temporary"; "Vals normally tolerate the regular maintenance dose". A caution, not a hide.', [SEACHEM_VAL, SEACHEM_EXCEL]],
  anacharis: ['caution', 'sourced', 'Seachem: "Anacharis is a particularly sensitive species... It is also sensitive to Flourish Excel"; dose every other day rather than daily. Missing from both current tables.', [SEACHEM_ANA, SEACHEM_EXCEL]],
  hornwort: ['caution', 'single-source', 'Aquarium Co-Op: sheds needles with "dosing of certain chemicals like liquid carbon". Seachem says nothing about hornwort. One source: keep as a caution.', [ACOOP_HORN]],
  marimo: ['none', 'sourced', 'Seachem: "the majority of the feedback we have gotten is that Flourish Excel has no negative effect on marimo balls"; start small.', [SEACHEM_EXCEL]],
};
// sourced light words + what they say about the bright end
const BRIGHT_NOTE = {
  anubias: 'Flowgrow: grows under very low and strong light; spot algae under strong light, reduced by phosphate/iron or shade. A caution about algae, not a struggle.',
  fern: 'Aquasabi: grows well under stronger and weaker light. Aquarium Co-Op: "At the very high end range of light, you can actually burn or melt it."',
  marimo: 'Flowgrow: light low to high. "Browns in strong light" rests on CL1 pages (Wikipedia, Petco), not re-opened here.',
  stemred: 'Flowgrow: under weak lighting the lower leaves die off; strong light turns it red.',
  lettuce: 'Fishkeeping World: yellow or brown leaves mean too much direct light; low to moderate light suffices (Flowgrow).',
};

const W2N = w => w == null ? null : /very fast|fast/i.test(w) ? 'fast' : /medium|moderate/i.test(w) ? 'medium' : /slow/i.test(w) ? 'slow' : null;
const field = (value, status, sources = [], note) => ({ value, status, sources, ...(note ? { note } : {}) });
const nul = (reason, proposed) => ({ value: null, status: 'unsourced', reason, ...(proposed !== undefined ? { proposed } : {}) });

const rows = [];
for (const id of Object.keys(RESPONSE)) {
  const s = SP[id], f = fgOf(id), a = aq[aqKey(id)], g = gdOf(id), r = RESPONSE[id], n = NEEDS[id];
  const urls = { flowgrow: fgUrl(id), aquasabi: a ? aqUrl(id) : null, guidarium: g?.url ?? null };
  if (s.fgAlt) urls.flowgrowAlt = 'https://www.flowgrow.de/db/aquaticplants/' + s.fgAlt;
  if (s.gd2) urls.guidarium2 = gd[s.gd2].url;
  const fAlt = s.fgAlt ? fg[s.fgAlt] : null;
  const floater = FLOATERS.includes(id);

  // light words
  const lightWords = { flowgrow: f.light, aquasabi: a?.block?.Light ?? null, guidarium: g?.Light ?? null, ...(fAlt ? { flowgrowHC: fAlt.light } : {}) };
  const parReason = 'no page read gives PAR (Flowgrow, Aquasabi and Guidarium give words only); proposed = current RESPONSE estimate';
  // temperature: Flowgrow primary; Guidarium the independent second (Aquasabi tables copy Flowgrow)
  let tolC = rng(f.temp_tol), optC = rng(f.temp_opt), tSrc = [urls.flowgrow], tNote = [];
  const gW = g?.water;
  if (!tolC && gW) { tolC = gW.tC; tSrc = [g.url]; tNote.push('Flowgrow page has no temperature; Guidarium "comfort" range used'); }
  if (!tolC && fAlt) { tolC = rng(fAlt.temp_tol); }
  const second = [];
  if (gW) second.push({ src: g.url, rangeF: gW.tC.map(F), kind: 'comfort range' });
  if (id === 'hornwort') second.push({ src: ACOOP_HORN, rangeF: [50, 85], kind: 'lives in' });
  if (id === 'lettuce') second.push({ src: FKW_LETTUCE, rangeF: [72, 86], kind: 'best' });
  if (id === 'stemred') second.push({ src: aqUrl('stemred'), rangeF: [72, 82], kind: 'grows best (Aquasabi prose)' });
  const tempStatus = tolC && second.length ? 'sourced' : tolC ? 'single-source' : 'unsourced';
  const temp = tolC ? field({ toleranceF: tolC.map(F), optimumF: optC ? optC.map(F) : null }, tempStatus, [...new Set([...tSrc, ...second.map(x => x.src)])], [...tNote, second.length ? 'second source: ' + second.map(x => `${x.rangeF[0]}-${x.rangeF[1]} F (${x.kind})`).join('; ') : 'no independent second temperature source read'].join('. ')) : nul('no temperature on any page read');
  // pH, KH
  const ph = rng(f.ph) ?? (fAlt ? null : null), kh = rng(f.kh);
  const pHf = ph ? field(ph, gW ? 'sourced' : 'single-source', [urls.flowgrow, ...(gW ? [g.url] : [])], gW ? `Guidarium pH ${gW.pH[0]}-${gW.pH[1]}` : undefined)
    : gW ? field(gW.pH, 'single-source', [g.url], 'Flowgrow page has no pH') : nul('no pH on any page read');
  const KHf = kh ? field(kh, 'single-source', [urls.flowgrow], 'KH only on Flowgrow (Aquasabi copies it; Guidarium gives GH, not KH)' + (gW ? `; Guidarium GH ${gW.dGH[0]}-${gW.dGH[1]} dGH` : '')) : nul('no KH on any page read' + (gW ? `; Guidarium gives GH ${gW.dGH[0]}-${gW.dGH[1]} only` : ''));
  // growth
  const gw = { flowgrow: f.growth, aquasabi: a?.block?.Growth ?? null, guidarium: g?.['Growth Rate'] ?? null };
  const cls = floater ? 'float' : W2N(f.growth);
  const growth = field(cls, Object.values(gw).filter(Boolean).length >= 2 ? 'sourced' : 'single-source', [urls.flowgrow, urls.aquasabi, urls.guidarium].filter(Boolean), `words: ${JSON.stringify(gw)}; current art=${ART_SPEED[id]}, nitrogen=${NITRO_CLASS[id]}`);
  // difficulty
  const dw = { flowgrow: f.difficulty, aquasabi: a?.block?.Difficulty ?? null, guidarium: g?.Difficulty ?? null };
  const difficulty = field(CL1[id], 'sourced', [urls.flowgrow, urls.aquasabi, urls.guidarium].filter(Boolean), `CL1 level kept (its own 2-4 pages in research/sourcing/cl1); words read here: ${JSON.stringify(dw)}`);
  // substrate
  const sub = floater ? 'floating' : NO_ROOT_EPI.includes(id) ? 'tied' : id === 'hornwort' ? 'floating' : id === 'marimo' ? 'loose' : (id === 'hairgrass' || id === 'carpet') ? 'fine' : 'any';
  const subNote = { hairgrass: 'Aquasabi: "best supported in a fine-grained substrate such as sand and aquasoil powder"', carpet: 'Guidarium Monte Carlo: nutrient-rich substrate preferred; Aquasabi: soil substrate promotes growth', hornwort: 'Flowgrow: "completely rootless", floating or anchored', anacharis: 'Flowgrow: grows floating or anchored in the substrate', marimo: 'sits loose on the bottom (library hint)' }[id];
  const substrate = field(sub, 'sourced', [urls.flowgrow, urls.aquasabi, urls.guidarium].filter(Boolean), subNote ?? (g?.Substrate ? `Guidarium: ${g.Substrate}` : undefined));
  // root feeding
  let root;
  if (ROOT[id]) root = field({ need: ROOT[id][0], gain: ROOT[id][1] }, ROOT[id][3].length >= 2 ? 'sourced' : 'single-source', ROOT[id][3], ROOT[id][2]);
  else if (NO_ROOT_EPI.includes(id) || floater || id === 'hornwort' || id === 'marimo') root = field({ need: 'none', gain: null }, 'sourced', [ACOOP_ROOT, urls.guidarium].filter(Boolean), 'Aquarium Co-Op: mosses, floaters, anubias and java fern "typically do not use root tabs as much"' + (g?.['Feeding Strategy'] ? `; Guidarium: ${g['Feeding Strategy']}` : ''));
  else root = field({ need: 'none', gain: null }, 'single-source', [urls.guidarium].filter(Boolean), `Guidarium: ${g?.['Feeding Strategy']} (anacharis grows floating or anchored)`);
  // CO2, carbon, liquid carbon
  const c = CO2[id];
  const co2 = field({ need: c[0], gain: c[1] }, 'sourced', [urls.flowgrow, urls.aquasabi, urls.guidarium].filter(Boolean), c[2]);
  const carbonDefault = floater ? ['air', 'sourced', 'floater: emersed leaves take CO2 from the air', [urls.flowgrow]] : NO_ROOT_EPI.includes(id) && id !== 'anubias' && id !== 'buce' ? ['co2', 'sourced', 'mosses and ferns cannot use bicarbonate (Pedersen et al. 2013)', [PEDERSEN]] : null;
  const cb = CARBON[id] ?? carbonDefault;
  const carbon = cb ? field(cb[0], cb[1], cb[3], cb[2]) : nul('no page read says whether this species uses bicarbonate (about half of tested freshwater angiosperms do, Pedersen 2013)', r.carbon);
  const lq = LIQC[id];
  const liquidCarbon = lq ? field(lq[0], lq[1], lq[3], lq[2]) : nul('no page read mentions liquid carbon for this plant', 'none');
  // light thresholds (all unsourced as numbers)
  const light = {
    words: field(lightWords, 'sourced', [urls.flowgrow, urls.aquasabi, urls.guidarium, urls.flowgrowAlt].filter(Boolean)),
    floorPar: nul(parReason, r.floor), thrivePar: nul(parReason, r.thrive),
    algaeOverPar: nul(parReason + (BRIGHT_NOTE[id] ? '. ' + BRIGHT_NOTE[id] : ''), r.algaeOver ?? null),
    ...(BRIGHT_NOTE[id] ? { brightNote: BRIGHT_NOTE[id] } : {}),
  };
  const depth = PLANT_DEPTH_IN[id] ? nul('no page read gives a planting depth; proposed = PLANT_DEPTH (substrateTraits.ts), inches [min, recommended]', PLANT_DEPTH_IN[id]) : field(null, 'not-applicable', [], 'epiphyte, floater or loose: no substrate depth');
  const liquid = nul('liquid-fert column not re-sourced in PT1 (PG1 values and URLs in research/sourcing/pg1 stand)', r.liquid);
  if (id === 'redroot') Object.assign(liquid, { value: 'needed', status: 'sourced', sources: [urls.flowgrow, urls.aquasabi], note: 'Flowgrow: "needs ample macro- and micronutrients for healthy growth"; Aquasabi: not difficult "good lighting and nutrient-rich water provided"' });

  const height = f.height ? f.height : null;
  const allUrls = [...new Set(Object.values(urls).filter(Boolean))];
  rows.push({
    id, label: null, species: s.sp, sourcesRead: allUrls,
    light, co2, carbon, liquidFerts: liquid, liquidCarbon, root, substrate, temperature: temp, pH: pHf, kh: KHf,
    growthClass: growth, rootingDepthIn: depth, difficulty,
    extras: { heightFlowgrow: height, usageFlowgrow: f.usage, current: { needs: n, response: r, nitrogenClass: NITRO_CLASS[id], artSpeed: ART_SPEED[id], rootFeederNitrogen: ROOT_FEEDERS.has(id), plantDepthIn: PLANT_DEPTH_IN[id] ?? null, cl1: CL1[id] } },
  });
}
// sourcesRead = every URL any field rests on
const walk = (o, acc) => { if (Array.isArray(o)) o.forEach(x => walk(x, acc)); else if (o && typeof o === 'object') { if (Array.isArray(o.sources)) o.sources.forEach(u => u && acc.add(u)); for (const [k, v] of Object.entries(o)) if (k !== 'extras') walk(v, acc); } return acc; };
for (const r of rows) r.sourcesRead = [...walk({ ...r, sourcesRead: [] }, new Set(r.sourcesRead))];
// labels from items.ts
const itemsSrc = fs.readFileSync(W + '/src/scene/items.ts', 'utf8');
for (const r of rows) { const m = itemsSrc.match(new RegExp(`\\n\\s+${r.id}: \\{ kind: 'plant', label: (['"])(.*?)\\1`)); r.label = m ? m[2] : null; }

// coverage
const FIELDS = ['co2', 'carbon', 'liquidCarbon', 'root', 'substrate', 'temperature', 'pH', 'kh', 'growthClass', 'difficulty'];
const cov = rows.map(r => {
  const st = FIELDS.map(k => r[k].status), two = st.filter(x => x === 'sourced' || x === 'not-applicable').length, nulls = st.filter(x => x === 'unsourced').length;
  return { id: r.id, sourcesRead: r.sourcesRead.length, twoSourced: two, single: st.filter(x => x === 'single-source' || x === 'partial').length, nulls };
});
const out = {
  meta: {
    lane: 'PT1 (R308, B-20), research and schema stage only', date: '2026-12-05', baseCommit: '06c2dc354',
    note: 'Draft data for the unified plant trait table. NOT wired to src/. Every field is {value, status, sources, note} or {value:null, status:"unsourced", reason, proposed}. status: sourced = two or more pages read agree or the field is a direct quote; single-source = one page; partial = the source covers a related species or only part of the claim; unsourced = null, with the current code value under proposed. PAR numbers are unsourced for every plant: no page read gives PAR.',
    temperatureUnits: 'deg F (converted from Flowgrow deg C, rounded)', depthUnits: 'inches', khUnits: 'dKH',
    sourceWeights: 'Flowgrow = hobby grower database (primary for ranges); Aquasabi = seller, its botanical table is copied from Flowgrow (so not an independent second source for temperature, pH or KH), its "Aquarium Plant Characteristics" box and prose are its own; Guidarium = editorial hobby site with templated profiles (low weight, used as the independent second source for temperature and pH); Seachem = manufacturer FAQ (direct on liquid carbon); Aquarium Co-Op = seller blog; NORA = peer-reviewed abstract.',
    blocked: 'Tropica (tropica.com) answers automated requests with a bot check, so no Tropica page was read in PT1; fishkeepingworld returned 403 for most pages.',
  },
  coverage: cov,
  plants: rows,
};
fs.mkdirSync(W + '/research/plants', { recursive: true });
fs.writeFileSync(W + '/research/plants/trait-table-draft.json', JSON.stringify(out, null, 1) + '\n');
console.log('rows', rows.length);
for (const c of cov) console.log(c.id.padEnd(11), 'pages', c.sourcesRead, 'two+', c.twoSourced, 'single', c.single, 'null', c.nulls);
// temperature checks
const t = rows.map(r => ({ id: r.id, tol: r.temperature.value?.toleranceF, opt: r.temperature.value?.optimumF }));
console.log('86F out of tolerance:', t.filter(x => x.tol && x.tol[1] < 86).map(x => `${x.id}(${x.tol[1]})`).join(' '));
console.log('82F out of tolerance:', t.filter(x => x.tol && x.tol[1] < 82).map(x => `${x.id}(${x.tol[1]})`).join(' '));
console.log('61F out of tolerance:', t.filter(x => x.tol && x.tol[0] > 61).map(x => `${x.id}(${x.tol[0]})`).join(' '));
console.log('pH 8 out:', rows.filter(r => r.pH.value && r.pH.value[1] < 8).map(r => r.id + '(' + r.pH.value[1] + ')').join(' '));
console.log('pH 5.5 out:', rows.filter(r => r.pH.value && r.pH.value[0] > 5.5).map(r => r.id + '(' + r.pH.value[0] + ')').join(' '));
console.log('growth:', rows.map(r => `${r.id}:${r.growthClass.value}/art ${ART_SPEED[r.id]}/N ${NITRO_CLASS[r.id]}`).join('  '));
