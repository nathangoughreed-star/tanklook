// S243 step 1 (Nathan 2026-10-27): the stocking view-model. Five categories, each one level (Compatible / Caution / Problem / Not enough
// information), built from the engine's own reasons; no engine number changes. The fullness tile draws it first; the stocking screen
// and plan sheet follow in later steps. Design: research/audits/stocking-summary.md, prototype research/audits/s243/mock.js.
// Rules (Nathan): a check with no data for a species does not fire (counted in `noData`, a small line, not a warning);
// "Not enough information" only where a requirement truly cannot be assessed (care needs the tool cannot check, temperature with no range).
import { CARE } from '../data/care';
import { NITRATE_EVIDENCE, bettaEvidence } from '../data/evidenceNotes';
import { toUnits, fmtLenShort, fmtArea, fmtVol } from '../units';
import { needsOf } from '../data/careNeeds';
import { openTopProblem } from '../data/lidNeed';
import { grazerLevel, grazerShort } from '../data/grazers';
import { getSpecies, type Species } from '../data/species';
import { soldBySex } from '../data/soldSex';
import { showsSex } from '../data/dimorphism';
import { predationUnresearched, whysAnimal } from '../scene/animalfit';
import { volume } from '../scene/physics';
import { nitrogenV2, nitrateFailureText } from '../scene/nitrogen';
import { pairingIn } from '../scene/pairs';
import { IDEAL_MAX, isOver, countsAgainstWater, stockingMemo, type Stocking } from '../scene/stocking';
import { minDataOf, notesIn, reasonIn, recommendedOf, sameInPrint, tankMinimum, volCautionIn, type MinRow, type TankMinimum } from '../scene/tankMin';
import { MIN_SLACK_PCT } from '../scene/animalfit';
import { groupMinimum, stockingGroupMinimum } from '../scene/groupMin';
import { plural } from '../scene/stocking';
import { AIR } from '../data/climate';
import { itemLights } from '../scene/lightcheck';
import { outcomeOf, waterTempF } from '../scene/plantfit';
import { needOf, isLand, parRange } from '../scene/lightneeds';
import { isFloat } from '../art/plants';
import { atRiskPlant, eatersOf, eaterPhrase } from '../data/plantEaters';
import { LIBRARY } from '../scene/items';
import { rangeLine, sharedRange } from '../scene/temprange';
import { coverAdvice, crowdWarnings } from '../scene/territory';
import { isJudgment, ruleStatusOf, JUDGMENT } from '../data/ruleStatus';
import { lifeSupportOf, notChosenLine, type Missing, type SupportKind } from '../scene/lifeSupport';
import { needWarnOn, type NeedKind } from '../scene/needwarn';
import type { TankSetup, Units } from '../scene/types';
import { notesOf } from './stockPlanLogic';

/** `rec`: the "below recommended size" line, said under the bar only; the category summary (and so the suggester's welfare gate) leaves it out. */
export interface MinWarn { level: 'over' | 'near'; text: string; rec?: true; /** the species whose minimum it is (ruleStatus: a minimum that rests on judgment is capped at Caution) */ ids?: string[]; /** EV4: an estimated line (not a page's stated minimum) the tank misses by less than EST_RED_PCT: said as a Caution, never red */ soft?: true }
export type CatId = 'minimums' | 'social' | 'environment' | 'behaviour' | 'fullness';
export type CatLevel = 'ok' | 'caution' | 'problem' | 'unknown';
export interface CatItem { /** EV4: a plant's light / CO2 / fertiliser shortfall. It reads in the verdict, but it is not an animal welfare line: generators and the picker's welfare gate leave it out (a plant is fixed by gear or by a swap) */ plant?: true; /** HV: a judgment-only predation / aggression Problem kept red and tagged "our judgment" */ keptRed?: true; /** HV: was a Problem, capped to Caution because it rests on judgment */ capped?: true; /** QA34 ?needwarn: this line is something the tank lacks that the animals need (heater, filter, lid, cover): a warning in the Notes needs group, never a Problem */ need?: NeedKind; level: 'caution' | 'problem' | 'unknown'; text: string; /** a cross-link: the item is counted here, also relevant there */ also?: string; /** a load percent: the line is tinted along the gauge's green-amber-red scale */ pct?: number; /** R117: where the shell sends the user to fix it (a "Fix it" button): 'lid' = Tank > Lid and top, 'filter' = Equipment > Filter */ go?: 'lid' | 'filter' | 'heater'; /** HV: this line is a missing heater or filter (scene/lifeSupport.ts); a generated design supplies its own gear, so the suggester ignores it */ support?: SupportKind; /** HV: the species and rule fields behind a line (data/ruleStatus.ts); a Problem whose fields rest on judgment alone is capped at Caution and marked `judgment` */ basis?: { ids: string[]; fields: string[] }; judgment?: true; /** B-11: "predation not researched": a statement of missing data, not a finding. Only a screen reads it: the solver and the generators ignore it (demand/makefit.ts husbOf) */ notResearched?: true }
export interface Category { id: CatId; label: string; what: string; level: CatLevel; word: string; items: CatItem[]; /** the category's one-line answer (Tank minimums: the smallest tank holding every species' minimum group) */ answer?: string }
export interface StockSummary {
  cats: Category[];
  /** the worst of the five, for the minimized pill */
  worst: CatLevel; worstWord: string;
  /** HV: lines that could not be checked (a missing input). They never change `worst`; the pill says "· N not checked" beside it. */
  unchecked: number;
  /** HV: the heater / filter not chosen yet (scene/lifeSupport.ts): the plan sheet opens with it */
  missing: Missing[];
  /** species-checks that had no data and so did not fire (hardness range, tank minimum, ...) */
  noData: number;
  /** names of the species behind noData, for the tip */
  noDataFor: string[];
}

export const LEVEL_WORD: Record<CatLevel, string> = { ok: 'Compatible', caution: 'Caution', problem: 'Problem', unknown: 'Not checked' };
const RANK: Record<CatLevel, number> = { ok: 0, unknown: 1, caution: 2, problem: 3 };
const LABELS: Record<CatId, [string, string]> = {
  minimums: ['Tank minimums', 'the smallest tank each species is kept in, whatever the count'],
  social: ['Social needs', 'group size, sex ratio, pairs'],
  environment: ['Environment', 'temperature, pH, hardness, cover, food, care needs'],
  behaviour: ['Behavior', 'who eats, nips or fights whom'],
  fullness: ['Spatial fullness', 'how many fit comfortably'],
};

/** Which species' rule fields a pair reason rests on (reason texts as animalfit.ts words them; the other side's rule when the text starts "it ..."). Undefined = a physical fact (a dry enclosure) or no data field. */
/** What the generator and the suggester AVOID, as opposed to what the user SEES. The user sees the displayed severity: a judgment-only pH, GH or look-alike
 *  line is capped to Caution (HV, 2026-11-26) and reads Caution everywhere. A generator must still never propose that stock (relabelling a line must not make it
 *  start proposing a pH-mismatched tank), so it avoids a displayed Problem OR a line the audit capped from Problem. */
export const avoidedLine = (i: Pick<CatItem, 'level' | 'capped'>): boolean => i.level === 'problem' || !!i.capped;
/** Rule fields whose Problem stays red even when judgment-only (predation, aggression); the line is tagged instead. */
const KEEP_RED = ['prey', 'temper', 'nip', 'slow'];
export function pairBasis(t: string, s: string, o: string): CatItem['basis'] | undefined {
  const other = /^it /.test(t), owner = other ? o : s, both = [s, o];
  if (/eat (it|its small)|eat this one|eat small ones/.test(t)) return { ids: [owner], fields: ['prey'] };
  if (/harass/.test(t)) return { ids: both, fields: ['temper', 'nip', 'slow'] };
  if (/nip/.test(t)) return { ids: both, fields: ['nip', 'temper', 'feelers'] };
  if (/aggressive/.test(t)) return { ids: both, fields: ['temper'] };
  if (/one per tank/.test(t)) return { ids: [s], fields: ['solo'] };
  if (/look-alike/.test(t)) return { ids: [s], fields: ['fam'] };
  if (/species-only/.test(t)) return { ids: both, fields: ['alone'] };
  if (/^water chemistry|^prefers pH/.test(t)) return { ids: both, fields: ['ph', 'phOk'] };
  if (/^water hardness|^prefers GH/.test(t)) return { ids: both, fields: ['gh', 'ghOk'] };
  return undefined;
}
/** R311 (Nathan 2026-12-05): a predation line whose "it eats tankmates" fact is sourced (ruleStatus preyFlag) and whose only judgment is the
 *  size cut-off (prey.mm, an estimate) says so, instead of "our judgment: no source on file". Still red and still `keptRed`. */
export function preyEstimateTag(b: NonNullable<CatItem['basis']>): string | undefined {
  if (b.fields.length !== 1 || b.fields[0] !== 'prey') return undefined;
  const flag = ruleStatusOf(b.ids, ['preyFlag']);
  if (!flag || JUDGMENT.has(flag)) return undefined;
  // 'fish' only for a fish predator that takes fish (no category limit, or a fish category); crayfish, axolotl, herps, spiders: 'animals'
  const fish = b.ids.every(id => { const cats = CARE[id]?.prey?.cats; return !!getSpecies(id)?.cat.endsWith('-fish') && (!cats || cats.some(c => c.endsWith('-fish'))); });
  return ` (eats smaller ${fish ? 'fish' : 'animals'} (sourced); size cut-off is our estimate)`;
}
const levelOf = (items: CatItem[]): CatLevel => items.some(i => i.level === 'problem') ? 'problem' : items.some(i => i.level === 'caution') ? 'caution' : items.some(i => i.level === 'unknown' && !i.notResearched) ? 'unknown' : 'ok';  // B-11: a "not researched" note says what is missing; it never changes the category's word
export const worstOf = (ls: CatLevel[]): CatLevel => ls.reduce((a, b) => RANK[b] > RANK[a] ? b : a, 'ok' as CatLevel);

/** Air margin: a shared air band this wide or narrower (°C) is a narrow margin. Same width as the water's NARROW_C: the air bands are
 *  recorded to whole degrees too, and a lamp or a cold night moves the air at least as much as a heater moves water. */
export const NARROW_AIR_C = 0;
/** A shared humidity band this many points wide or narrower is a narrow margin (misting and ventilation hold it only loosely). */
export const NARROW_RH = 10;
type R2 = [number, number];
const meet = (list: R2[]): R2 | null => { const lo = Math.max(...list.map(r => r[0])), hi = Math.min(...list.map(r => r[1])); return hi < lo ? null : [lo, hi]; };
/** The land animals' shared air temperature and humidity, mirroring the water check (2026-10-28, lane E1): comfortable bands, no overlap or
 *  a single value = Caution, any real band green. Humidity is adjustable by misting, so with no shared comfortable band but a shared
 *  tolerable one it is a Caution, and a Problem only when even the tolerable bands do not meet. Animals with no recorded air band: unknown. */
function airChecks(land: Species[], add: (c: CatId, level: CatItem['level'], text: string) => void, us = false) {
  const F = (c: number) => us ? Math.round(c * 9 / 5 + 32) : c, U = us ? '°F' : '°C';
  if (!land.length) return;
  const rec = land.filter(x => AIR[x.id]), miss = land.filter(x => !AIR[x.id]);
  if (miss.length) add('environment', 'unknown', `No recorded air range for ${miss.map(x => x.name).join(', ')}`);
  if (rec.length < 2) return; // one animal always fits its own band; the tank's setting follows it
  const pair = (pick: (a: typeof AIR[string]) => R2, unit: string) => { const ps = rec.slice().sort((a, b) => pick(AIR[b.id])[0] - pick(AIR[a.id])[0]), hot = ps[0], cold = rec.slice().sort((a, b) => pick(AIR[a.id])[1] - pick(AIR[b.id])[1])[0]; const v = (x: number) => unit === '°C' ? F(x) : x, u = unit === '°C' ? U : unit; return `${hot.name} (${v(pick(AIR[hot.id])[0])}-${v(pick(AIR[hot.id])[1])} ${u}) and ${cold.name} (${v(pick(AIR[cold.id])[0])}-${v(pick(AIR[cold.id])[1])} ${u})`; };
  const t = meet(rec.map(x => AIR[x.id].c));
  if (!t) add('environment', 'problem', `Air temperature: no shared range. ${pair(a => a.c, '°C')} have none in common`);
  else if (t[0] === t[1]) add('environment', 'caution', `Air temperature: only one shared value (${F(t[0])} ${U}); no operating margin. ${pair(a => a.c, '°C')} meet there`);
  const h = meet(rec.map(x => AIR[x.id].rh));
  if (!h) {
    const tol = meet(rec.map(x => AIR[x.id].rhTol ?? [Math.max(0, AIR[x.id].rh[0] - 10), Math.min(100, AIR[x.id].rh[1] + 10)] as R2));
    add('environment', tol ? 'caution' : 'problem', `Humidity: no shared comfortable range. ${pair(a => a.rh, '%')} ${tol ? `only overlap in the tolerable ${tol[0]}-${tol[1]} %` : 'have none in common'}`);
  } else if (h[1] - h[0] <= NARROW_RH) add('environment', 'caution', `Humidity: shared range ${h[0]}-${h[1]} %, a narrow margin`);
}

/**
 * @param mins the tank-minimum lines (ui/fullnessTile.ts minWarnings), passed in so this file does not import the tile.
 */
export function stockSummary(S: TankSetup, r: Stocking, mins: MinWarn[], units: Units = 'cm'): StockSummary {
  const us = units === 'in', needWarn = needWarnOn();
  const by: Record<CatId, CatItem[]> = { minimums: [], social: [], environment: [], behaviour: [], fullness: [] };
  const add = (c: CatId, level: CatItem['level'], text: string, also?: string, pct?: number, go?: CatItem['go'], support?: SupportKind, basis?: CatItem['basis']) => {
    // HV: a judgment-only rule never renders red, EXCEPT predation and aggression (prey, temper, nip, slow): an animal that would be eaten or hurt is never
    // softened for lack of a source. Those stay red and carry an "our judgment" tag (coordinator 2026-11-26; Nathan decides each, see research/hv-pair-severity.md).
    const judg = !!basis && isJudgment(basis.ids, basis.fields), keep = judg && level === 'problem' && basis!.fields.some(f => KEEP_RED.includes(f));
    const lv: CatItem['level'] = level === 'problem' && judg && !keep ? 'caution' : level;
    if (keep) text += preyEstimateTag(basis!) ?? ' (our judgment: no source on file)';
    by[c].push({ level: lv, text, ...(also ? { also } : {}), ...(pct !== undefined ? { pct } : {}), ...(go ? { go } : {}), ...(support ? { support } : {}), ...(basis ? { basis } : {}), ...(judg ? { judgment: true as const } : {}), ...(keep ? { keptRed: true as const } : {}), ...(lv !== level ? { capped: true as const } : {}) });
  };
  const count = new Map<string, number>(), fem = new Map<string, number>();
  for (const f of S.fish) { const sp = getSpecies(f.species); if (!sp || !countsAgainstWater(sp)) continue; count.set(sp.id, (count.get(sp.id) ?? 0) + 1); if ((f.sex === 'f' || f.gender === 'f') && showsSex(sp.id)) fem.set(sp.id, (fem.get(sp.id) ?? 0) + 1); }
  const sp = [...count.keys()].map(id => getSpecies(id)!) as Species[];
  const noData = new Map<string, Set<string>>(); // species name -> checks that did not fire
  const none = (s: Species, check: string) => { if (!noData.has(s.name)) noData.set(s.name, new Set()); noData.get(s.name)!.add(check); };

  // (a) tank minimums: the species' own red line; a species with none on record simply has no check
  for (const w of mins) if (!w.rec) {
    add('minimums', w.level === 'over' && !w.soft ? 'problem' : 'caution', w.text + (w.soft ? SOFT_MIN_NOTE : ''), undefined, undefined, undefined, undefined, w.ids ? { ids: w.ids, fields: ['tankmin'] } : undefined);
    if (w.soft) by.minimums[by.minimums.length - 1].capped = true; // shown amber; a generator still avoids it (avoidedLine)
  }
  for (const s of sp) if (!groupMinimum(s)) none(s, 'tank minimum');

  // (b) social: group band, sex ratio, pairs
  for (const s of sp) {
    const n = count.get(s.id)!, f = fem.get(s.id) ?? 0, nt = notesOf({ id: s.id, n: n - f, f, pair: pairingIn(S, s.id) }, 'in');   // `n` counts everyone: notesOf wants the males apart from the females (AT1: it used to count the females twice)
    if (nt.band === 'avoid') add('social', 'caution', `${s.name}: ${nt.line.replace(/^Group size: /, `group of ${n}: `)}`);
    if (nt.ratio && /Your mix (has|is short)/.test(nt.ratio)) add('social', 'caution', `${s.name}: ${nt.ratio}`);
  }

  // (c) environment + (d) behaviour from the pairwise care gates, each pair said once (the engine states it from the acting side)
  const seen = new Set<string>();
  { const fresh = sp.filter(x => !x.salt), salt = sp.filter(x => x.salt); if (fresh.length && salt.length) add('environment', 'problem', `Fresh water and salt water animals cannot share a tank: ${fresh.map(x => x.name).join(', ')} with ${salt.map(x => x.name).join(', ')}`); }
  for (const s of sp) for (const o of sp) {
    if (o === s) continue;
    const ws = whysAnimal(s, Infinity, 3, [o]), blocked = ws.some(w => !w.concern && !w.temp);
    for (const w of ws) {
      if (w.concern && blocked) continue;
      const t = w.text.replace(/^compatibility: /, '');
      if (w.kind !== 'compat' || w.temp || /^it /.test(t) || (/^water (chemistry|hardness)/.test(t) && s.id > o.id)) continue;
      const key = `${s.id}|${o.id}|${t}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const env = /^water (chemistry|hardness)|dry enclosure/.test(t);
      add(env ? 'environment' : 'behaviour', w.concern ? 'caution' : 'problem', `${s.name} with ${o.name}: ${t.replace(/ \([^)]*\)$/, '')}`, undefined, undefined, undefined, undefined, pairBasis(t, s.id, o.id));
      if (w.edge) by[env ? 'environment' : 'behaviour'][by[env ? 'environment' : 'behaviour'].length - 1].capped = true;
    }
  }
  // B-11 (R313): predation silence is not a pass. Each predator-to-prey direction on its own: a species with no prey rule and no
  // `preyChecked` is named once, with the tankmates it is unresearched against (a checked partner does not make it safe).
  { const against = new Map<string, Species[]>();
    for (const s of sp) for (const o of sp) if (predationUnresearched(s, o).includes(s)) against.set(s.id, [...(against.get(s.id) ?? []), o]);
    for (const [id, os] of against) by.behaviour.push({ level: 'unknown', notResearched: true, text: `Predation not researched for ${getSpecies(id)!.name} (against ${os.map(o => o.name).join(', ')}): no data on whether it eats them, so no warning is not a pass` }); }
  // EV4 (R225): a one-per-tank species (betta: CARE solo, cited) counted with itself. The pair loop above skips a species against itself, so three bettas were only "expect fighting".
  for (const s of sp) { const sexAware = soldBySex(s.id), males = count.get(s.id)! - (sexAware ? fem.get(s.id) ?? 0 : 0);   // R413: a species not sold by sex has no male count to name
    if (CARE[s.id]?.solo && males > 1) add('behaviour', 'problem', sexAware ? `${males} male ${s.name} together: they fight, often to injury; keep one male per tank (set the sex of the ones that are female)${bettaEvidence(s.id) ? ` (${bettaEvidence(s.id)})` : ''}` : `${males} ${s.name} together: they fight, often to injury; keep one per tank${bettaEvidence(s.id) ? ` (${bettaEvidence(s.id)})` : ''}`, undefined, undefined, undefined, undefined, { ids: [s.id], fields: ['solo', 'temper'] }); }
  // Goldfish beside a betta: the engine named only the shared 75 F. The waste load and the harassment are judgment (no source on file), so Caution.
  if (count.has('goldfish') && count.has('betta')) add('behaviour', 'caution', `Fancy goldfish with Betta: goldfish make several times the waste of a betta-sized fish and eat fast enough to starve it at feeding, and the betta's long fins draw nipping: expect harassment (our judgment: no source on file)`);
  for (const s of sp) { const c = CARE[s.id]; if (c && !c.gh) none(s, 'hardness range'); }
  for (const t of crowdWarnings(S)) {
    if (/unpaired|not set|established/i.test(t)) add('social', 'caution', t.replace(/\.$/, ''));
    else add('behaviour', 'caution', t.replace(/\.$/, ''), /fight/.test(t) ? 'cover limits fighting: see Environment' : undefined);
  }
  // prose-only aggression (Nathan 2026-10-27, demasoni): a single-species tank of a temper-2 species cautions from the rating
  if (sp.length === 1 && CARE[sp[0].id]?.temper === 2 && count.get(sp[0].id)! > 1 && !by.behaviour.length) add('behaviour', 'caution', `${sp[0].name}: rated aggressive; expect dominance fights, give them a big tank with cover`);

  // temperature of the whole stocking (the tank's own temperature is set automatically: no unverified state)
  const land = [...new Set(S.fish.map(f => getSpecies(f.species)).filter((x): x is Species => !!x && (!countsAgainstWater(x) || (!S.water.on && x.habitat === 'both' && !!AIR[x.id]))))];
  const sh = sharedRange(sp);
  if (!sp.length && land.length) { /* terrarium: the air check below replaces the (empty) water one */ }
  else if (sh.state === 'none') add('environment', 'problem', rangeLine(sh, us));
  else if (sh.state === 'single') add('environment', 'caution', rangeLine(sh, us));
  else if (sh.state === 'unknown') add('environment', 'unknown', 'No recorded temperature range for some of these animals');
  airChecks(land, (c, l, t) => add(c, l, t, undefined, undefined, undefined, undefined, { ids: land.map(x => x.id), fields: ['air'] }), us);
  for (const t of coverAdvice(S)) { add('environment', 'caution', t.replace(/\.$/, ''), 'it also limits fighting: see Behavior'); if (needWarn) by.environment[by.environment.length - 1].need = 'cover'; }
  // the lid IS checked (lane LB1, data/lidNeed.ts): an open top with an animal that needs one is a Problem, named; the old "Lid:" lines are no longer "cannot check"
  const openTop = openTopProblem(S); if (openTop) add('environment', 'problem', openTop.text, undefined, undefined, 'lid');
  // QA34 ?needwarn (R360): a missing lid is a warning, never the red Problem. Capped like a judgment line, so a generator still avoids it (avoidedLine).
  if (openTop && needWarn) { const it = by.environment[by.environment.length - 1]; it.level = 'caution'; it.capped = true; it.need = 'lid'; }
  for (const s of sp) for (const n of needsOf(s.id)) if (n.status === 'unchecked' && !n.text.startsWith('Lid')) add('environment', 'unknown', `${s.name}: ${n.text} (the tool cannot check this)`);
  const litres = volume(S.tank).litres;
  for (const s of sp) {
    const g = grazerShort(s.id, count.get(s.id)!, litres);
    if (g) add('environment', grazerLevel(s.id, count.get(s.id)!, litres) === 'severe' ? 'problem' : 'caution', `${s.name}: ${g.replace(/^algae: /, 'food: ')}`);
  }

  // EV4 (R225): plants are part of the verdict. A plant whose light or CO2 / fertiliser need the tank does not meet is a Caution (scene/plantfit outcomeOf, the same
  // verdict the item panel and the Plants card read; sources are the needs in scene/lightneeds). Never red: a poor plant is not a welfare problem.
  { const lights = itemLights(S), feed = S.grow?.feed ?? 'low', bad = new Map<string, { n: number; why: string }>();
    for (const it of S.items) { if (it.kind !== 'plant') continue; const n = needOf(it.variant); if (!n || isLand(n) || isFloat(it.variant)) continue;
      // no light power set (the default flat light): the PAR is unknown, so only the CO2 / fertiliser need is judged, at the middle of the plant's own light range
      const l = lights?.get(it.id), par = l ? l.par : (([a, b]) => (a + b) / 2)(parRange(n)), oc = l ? l.outcome : outcomeOf(it.variant, par, feed, waterTempF(S));
      if (oc.state === 'struggle') { const g = bad.get(it.variant); if (g) g.n++; else bad.set(it.variant, { n: 1, why: oc.short || oc.text }); } }
    for (const [v, g] of bad) { add('environment', 'caution', `${g.n > 1 ? `${g.n} ` : ''}${LIBRARY[v]?.label ?? v}: ${g.why}`, 'plants: see the Plants card'); by.environment[by.environment.length - 1].plant = true; } }
  // B-12 (R314): ONE Plants advisory when an animal that eats or digs up plants (data/plantEaters.ts, a source per species) shares the tank with live plants it would take.
  // A Caution, never red (plants are not a welfare problem); anubias and Java fern tied to hardscape, floaters and artificial plants are the safe ones.
  { const eaters = S.water.on && !S.water.salt ? eatersOf(S.fish.map(f => f.species)) : [], risk = S.items.filter(it => it.kind === 'plant' && atRiskPlant(it.variant));
    if (eaters.length && risk.length) {
      const names = [...new Set(risk.map(it => LIBRARY[it.variant]?.label ?? it.variant))];
      add('environment', 'caution', `${eaterPhrase(eaters, id => getSpecies(id)?.name ?? id)}: ${names.join(', ')} will be eaten or uprooted. Anubias and Java fern tied to wood or rock, floating plants and artificial plants last`, 'plants: see the Plants card');
      by.environment[by.environment.length - 1].plant = true; } }
  // HV (Fable 2026-11-25): a heater or filter the animals need and the tank lacks is a Caution with a Fix it button, never green (scene/lifeSupport.ts, one function for every screen)
  const missing = lifeSupportOf(S, us);
  for (const m of missing) { add('environment', 'caution', m.text, undefined, undefined, m.go, m.kind); if (needWarn) by.environment[by.environment.length - 1].need = m.kind; }
  // Filtration bar shelved (Nathan 2026-10-30): no filtration percent is shown. The missing choice is still "Not enough information" (never green, B1 audit), the nitrate lines stay
  if (r.contributors.length) {
    const wc = r.nitrogen.waterChange.state;
    // EV4 (R225): the 40 ppm target is a hobby rule of thumb with no cited source for any species here, and it fired Problem on most heavily stocked tanks, so it is a Caution (capped: generators still avoid it)
    if (wc === 'failure') { add('environment', 'caution', `${nitrogenV2() ? nitrateFailureText(r.nitrogen.waterChange, S.water.tapNitrate) : 'Water changes cannot hold nitrate near 40 ppm for this stock'} (see the nitrate line). ${NITRATE_EVIDENCE}`); by.environment[by.environment.length - 1].capped = true; }
    else if (wc === 'high') add('environment', 'caution', `High water-change maintenance to hold nitrate near 40 ppm (see the nitrate line). ${NITRATE_EVIDENCE}`);
  }

  // (e) spatial fullness: room only (water column or floor), never filtration (Nathan 2026-10-27)
  if (r.contributors.length) {
    const p = r.spacePercent, where = r.spaceBy === 'floor' ? 'floor' : 'swimming room';
    if (isOver(p) && p < FULLNESS_RED) {
      // EV4 (R225): our room percent is a fitted estimate, and published stockings run +-40 % about it (research/expert-stockings.md: 10 of 37 lists read over 100 % at their own maximum). A quarter over is a Caution; red is kept for a gross overstock.
      add('fullness', 'caution', `${Math.round(p)}% of the ${where}: over full. Published stockings run this full, but there is no room to spare`, undefined, p);
      by.fullness[by.fullness.length - 1].capped = true;
    } else if (isOver(p)) add('fullness', 'problem', `${Number.isFinite(p) ? Math.round(p) : 'Over 999'}% of the ${where}: too many for this tank`, undefined, Number.isFinite(p) ? p : 999);
    else if (Math.round(p) >= FULLNESS_WARN) add('fullness', 'caution', `${Math.round(p)}% of the ${where}: nearly full`, undefined, p); // the bar beside it says the rest: 75-90 % is just past ideal, not worth a flag (Nathan 2026-10-27)
  }

  const gm = stockingGroupMinimum(sp.map(x => x.id)).tank;
  const answer = gm ? `Smallest tank for them: ${gm.tank} (${gm.dims} in, ${gm.gal} gal), set by ${gm.by} in a group of ${gm.n}` : undefined;
  const cats = (Object.keys(by) as CatId[]).map((id): Category => { const level = levelOf(by[id]); return { id, label: LABELS[id][0], what: LABELS[id][1], level, word: LEVEL_WORD[level], items: by[id], ...(id === 'minimums' && answer ? { answer } : {}) }; });
  // HV: "Not checked" is not a verdict: the pill is the worst of the checks that ran, with the count of unchecked ones beside it
  const worst = worstOf(cats.map(c => c.level === 'unknown' ? 'ok' : c.level)), unchecked = cats.reduce((n, c) => n + c.items.filter(i => i.level === 'unknown' && !i.notResearched).length, 0);
  return { cats, worst, worstWord: LEVEL_WORD[worst], unchecked, missing, noData: [...noData.values()].reduce((a, s) => a + s.size, 0), noDataFor: [...noData.keys()] };
}

/** mm in the scene's units: whole cm, or inches to a tenth. */
export { toUnits };
/** Tank-minimum lengths: a source's round metric size (150 cm) is 59.06 in; within 0.1 in of a whole inch (from 20 in up) it reads as that round US size, without changing the threshold. */
const fmtMinLen = (mm: number, units: Units) => units === 'in' && mm >= 508 && Math.abs(mm / 25.4 - Math.round(mm / 25.4)) < 0.1 ? `${Math.round(mm / 25.4)}"` : fmtLenShort(mm, units);
export const fmtOf = (units: Units) => ({ len: (mm: number) => fmtMinLen(mm, units), area: (cm2: number) => fmtArea(cm2, units), vol: (l: number) => fmtVol(l, units) });

/** EV4: is this red line an estimate the tank misses by less than EST_RED_PCT? A derived line is judged by the gallon figure it came from (the floor it names is the next catalogue tank up). */
function softMin(x: MinRow, litres: number): boolean {
  if (x.measure.mark !== 'derived (est)' && x.measure.mark !== 'sourced (est)') return false;
  const gal = x.measure.mark === 'derived (est)' ? minDataOf(x.id)?.vol?.gal : undefined;
  const pct = gal && litres > 0 ? 100 * gal * 3.785 / litres : x.pct; // the gallon figure alone: the floor it names is the next catalogue tank up
  return pct < EST_RED_PCT;
}

/**
 * The tank-minimum lines under the bar (Nathan 2026-10-21): a red line per species below its minimum (or that cannot be assessed),
 * naming the unmet measure, sourced or "estimated from a gallon figure"; a yellow line for advisories (deeper water than advised).
 * A yellow line too for a species below its recommended size (Nathan 2026-10-22, reversing "Bar back, keep lines": a yellow bar at
 * 66 % read as a contradiction with nothing under it to say why), one line per species with any advisory. Same 10 % slack as the
 * animal gate and the tank-fit engine (MIN_SLACK_PCT) on the red line.
 */
export function minWarnings(m: TankMinimum, units: Units): MinWarn[] {
  const f = fmtOf(units), name = (x: MinRow) => plural(x.n, x.name), out: MinWarn[] = [];
  for (const x of [...m.rows].sort((a, b) => b.pct - a.pct)) if (x.pct > MIN_SLACK_PCT) out.push({ level: 'over', text: `${name(x)}: ${reasonIn(x, f)}`, ids: [x.id], ...(softMin(x, m.litres) ? { soft: true as const } : {}) });
  for (const x of [...m.rows].sort((a, b) => b.comfortPct - a.comfortPct)) if (x.pct <= MIN_SLACK_PCT) {
    // R309: under two thirds of the sourced gallon figure the line is a Caution item (not `rec`), worded once: the volume note says it when it is the recommended line
    const rec = x.comfortPct > 100 && !sameInPrint(x.comfort, f), vc = volCautionIn(x, f), volRec = rec && x.comfort.limiting === 'water';
    const near = [...(rec ? [recommendedOf(x.comfort, f)] : []), ...(vc && !volRec ? [vc] : []), ...notesIn(x, f)];
    if (near.length) out.push({ level: 'near', text: `${name(x)}: ${near.join('; ')}`, ...(rec && !vc && !notesIn(x, f).length ? { rec: true as const } : {}), ...(vc ? { ids: [x.id] } : {}) });
  }
  return out;
}

/** The fullness line shows only from here up (the bar already shows the number; Nathan 2026-10-27). */
export const FULLNESS_WARN = 90;
/** EV4: the room percent at which "too many" turns red. From 100 to here it is a Caution (see the fullness check). */
export const FULLNESS_RED = 125;
/** EV4: an ESTIMATED tank minimum (derived from a gallon figure, or a page's footprint stated without conditions) is a red line only when the tank
 *  has less than half of what it asks (the figure's own rounding is a third: 10.8 gal reads as a 15 gal tank). Nearer than that it is a Caution. */
export const EST_RED_PCT = 200;
const SOFT_MIN_NOTE = ' (an estimate, not a published hard minimum: a caution)';
/** The text colour of a load percent on the gauge's own scale (style.css .gauge: amber at the midpoint of ideal..100, red at 100). */
export function gaugeText(pct: number): string {
  const t = Math.max(0, Math.min(1, (pct - (IDEAL_MAX + 100) / 2) / (100 - (IDEAL_MAX + 100) / 2))), a = [240, 178, 74], b = [255, 138, 122];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`;
}

/** The five-category summary as the tile draws it (S243 step 1): one chip per category, each expanding into its reasons. */
export function summaryHtml(sm: StockSummary, esc: (s: string) => string): string {
  const rows = sm.cats.map(c => `<details class="ftCat"${c.level === 'problem' ? ' open' : ''}><summary><span>${esc(c.label)}</span><span class="ftChip ftc-${c.level}">${esc(c.word)}</span></summary>`
    + `<div class="ftCatWhat">${esc(c.what)}</div>` + (c.answer ? `<div class="ftCatAns">${esc(c.answer)}</div>` : '') + (c.items.length ? `<ul>${c.items.map(i => `<li class="ftc-${i.level}"${i.pct !== undefined ? ` style="color:${gaugeText(i.pct)}"` : ''}>${esc(i.text)}${i.also ? ` <em>(${esc(i.also)})</em>` : ''}</li>`).join('')}</ul>` : '<ul><li class="ftc-ok">Nothing found against it.</li></ul>') + '</details>').join('');
  return `<div class="ftCats">${rows}${sm.noData ? `<div class="ftNoData" title="${esc(sm.noDataFor.join(', '))}">${sm.noData} check${sm.noData === 1 ? '' : 's'} had no data for this species</div>` : ''}</div>`;
}


/** The summary for a tank as it stands (the tile, the stocking screen and the plan sheet all read this one). */
export const summaryOf = (S: TankSetup, units: Units = 'cm'): StockSummary => stockSummary(S, stockingMemo(S), minWarnings(tankMinimum(S), units), units);

/** The same summary as plain lines (the plan sheet's .txt): headline, then one line per category with its reasons indented. */
export function summaryText(sm: StockSummary): string[] {
  const L = [`Stocking summary: ${sm.worstWord}${sm.unchecked ? ` · ${sm.unchecked} not checked` : ''}`];
  const nc = notChosenLine(sm.missing); if (nc) L.unshift(nc);
  for (const c of sm.cats) { L.push(`  ${c.label}: ${c.word}`); if (c.answer) L.push(`      ${c.answer}`); for (const i of c.items) L.push(`      ${i.text}${i.also ? ` (${i.also})` : ''}`); }
  if (sm.noData) L.push(`  ${sm.noData} check${sm.noData === 1 ? '' : 's'} had no data for this species`);
  return L;
}
