// @ts-nocheck (uses node:fs and process; the repo tsconfig has no node types).
// NM1 (R351 Sprint 2, 2026-12-11): paired fixed-gear / regenerated fixtures for the nitrogen model (B-18, behind ?nitrogen) on the consequential cases
// (small community, heavily planted, big fish / high bioload), pinned so later model changes show up. Read-only over src/: NO model behavior changes here.
//   FIXED gear     = the build the generator picks with the flag OFF, evaluated under flag off and on (what NR2 called "fixed").
//   REGENERATED    = the generator run again under each flag state (what the app would hand over).
// The model's outputs are mass flows: g N a day, filter percent of the safe load, mg N/L a week, weekly water-change percent. It has NO nitrite and NO ppm TAN
// concentration (the in-tank state is a steady-state schedule, not a trajectory); see research/chatgpt/NM1-nitrogen-model-writeup-2026-12-11.md.
// Modes (not run by default): NM1_PIN=1 rewrites test/fixtures/nitrogen/paired-pins.json; NM1_DUMP=<dir> also writes pairs + sensitivity tables as JSON.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import * as N from '../src/scene/nitrogen';
import { stockingOf, stockingMemo, capacityOf, massG, countsAgainstWater } from '../src/scene/stocking';
import { assumedFilter, sumpLitres } from '../src/scene/tech';
import { getSpecies } from '../src/data/species';
import { stockSummary } from '../src/ui/stockSummary';
import { tileState } from '../src/ui/fullnessTile';
import { fixtureSetup, type Fixture } from './fixtures/matrix/harness';
import { defaultSetup } from '../src/scene/defaults';
import { IN } from '../src/scene/physics';
import LISTS from '../research/expert-stockings.json';
import { setTraits } from '../src/scene/traitFit';
setTraits(false); // R318 (2026-12-15): the nitrogen model's plant growth classes come from the trait table when it is on (sword medium -> fast, ...); this file pins the OLD classes, so it stays on the ?traits=0 off-ramp until the nitrogen numbers are re-derived from the table

const set = (on: boolean | undefined) => (N as any).setNitrogenV2?.(on);
const TUNE0 = { ...N.PLANT_TUNE };
afterEach(() => { set(undefined); Object.assign(N.PLANT_TUNE, TUNE0); });
const CASES: Array<Fixture & { label: string }> = JSON.parse(fs.readFileSync(path.resolve('test/fixtures/nitrogen/paired-cases.json'), 'utf8')).cases;
const PINS = path.resolve('test/fixtures/nitrogen/paired-pins.json');
const r = (x: number, d = 4) => Number.isFinite(x) ? Number(x.toFixed(d)) : x === Infinity ? 'Infinity' : x;
const NO3_PER_N = 1 / N.NO3_TO_N; // ppm as NO3 per mg N/L: 4.43

/** Everything the model says about one setup, units in the keys. */
function outputs(S: any) {
  const st = stockingOf(S), n = st.nitrogen, cap = st.capacity, memo = stockingMemo(S);
  const env = stockSummary(S, memo, tileState(S, memo, 'in').mins).cats.find(c => c.id === 'environment')?.items.map(i => i.text).filter(t => /nitrate/i.test(t)) ?? [];
  return {
    tankGal: r(cap.litres / 3.785, 1), tempF: r(cap.tempC * 9 / 5 + 32, 1), animals: S.fish.length, plantItems: n.plants.count,
    filter: n.filter.label, filterKind: n.filter.kind, filterMediaL: r(n.filter.mediaL, 3),
    tan_gN_day: r(n.tan), filterCap_gTAN_day: r(n.filterG), safeLoad_gTAN_day: r(n.safeG),
    plantUptake_gN_day: r(n.plants.gN), byPlants_gN_day: r(n.byPlants), byBacteria_gN_day: r(n.byBacteria), unprocessed_gN_day: r(n.unprocessed),
    filterBar_pct: r(n.ammoniaPercent, 2), filterBarNoPlants_pct: r(n.plantFreeAmmoniaPercent, 2),
    nitrateRise_mgN_L_week: r(n.nitrateMgNPerWeek, 3), nitrateRise_ppmNO3_week: r(n.nitrateMgNPerWeek * NO3_PER_N, 2),
    waterChange_state: n.waterChange.state, waterChange_uncapped_pct_week: r(n.waterChange.uncappedPct, 1), waterChange_changes_per_week: n.waterChange.changes, waterChange_per_change_pct: r(n.waterChange.perChangePct, 1),
    split_pct: { plants: r(n.split.plants * 100, 1), waterChanges: r(n.split.waterChanges * 100, 1), unprocessed: r(n.split.unprocessed * 100, 1) },
    nitrateWarnings: env,
  };
}
/** The paired table for one case: {fixed: {off, on}, regenerated: {off, on}}. */
function pair(fx: Fixture) {
  set(false); const S0 = fixtureSetup(fx).S; // gear as the generator picks it with the flag off
  const fixedOff = outputs(S0); set(true); const fixedOn = outputs(S0);
  set(false); const Roff = outputs(fixtureSetup(fx).S);
  set(true); const Ron = outputs(fixtureSetup(fx).S);
  set(undefined);
  return { fixed: { off: fixedOff, on: fixedOn }, regenerated: { off: Roff, on: Ron } };
}

// ---- sensitivity: S.feeding, PLANT_TUNE and tapNitrate go through the real code; the module-private constants use a replica of nitrogenBudget's arithmetic ----
interface Knobs { tan?: number; temp?: number; filterK?: number; plantK?: number; share?: number }
/** nitrogenBudget's mass balance with scale factors on TAN, filter capacity, plant uptake and the plant share cap. Equals the real function at the identity (asserted below). */
function replica(S: any, k: Knobs = {}) {
  const cap = capacityOf(S), n0 = stockingOf(S).nitrogen, litres = cap.litres + sumpLitres(S), salt = !!(S.water.on && S.water.salt);
  const temp = cap.tempC + (k.temp ?? 0);
  let tan = 0; for (const f of S.fish) { const sp = getSpecies(f.species); if (sp && countsAgainstWater(sp)) tan += N.tanOf(sp, massG(sp.id, f.tl ?? sp.tl), N.feedingOf(S), temp, salt); }
  tan *= k.tan ?? 1;
  const filter = N.filterCapacity(S, litres, temp, assumedFilter(S)), gDay = filter.gDay * (k.filterK ?? 1), plantsGN = n0.plants.gN * (k.plantK ?? 1);
  const share = k.share ?? (filter.kind === 'none' ? N.PLANT_SHARE_FILTERLESS : N.PLANT_SHARE_MAX);
  const byPlants = Math.min(tan * share, plantsGN), after = tan - byPlants, spare = plantsGN - byPlants, safeG = gDay * 0.7;
  const byBact = Math.min(after, gDay), ammonia = safeG > 0 ? after / safeG * 100 : after > 0 ? Infinity : 0;
  const fromNitrate = Math.min(spare, byBact), room = spare - fromNitrate, fOpt = n0.fert.option, fertG = n0.fert.gN, fertToPlants = Math.min(room, fertG);
  const nitrateG = (byBact - fromNitrate) + (fOpt === 'ei' ? 0 : fertG - fertToPlants), rise = litres > 0 ? nitrateG * 7 * 1000 / litres : 0;
  const wc = N.waterChangeState(rise, N.tapNitrateMgN(S));
  return { tan, ammonia, rise, wcPct: wc.uncappedPct, state: wc.state };
}

function sensitivity() {
  const out: Record<string, any> = {};
  for (const fx of CASES) {
    set(true); const S = fixtureSetup(fx).S, base = replica(S);
    const row = (input: string, change: string, q: { ammonia: number; rise: number; wcPct: number; tan: number }) => ({ input, change, tan_gN_day: r(q.tan), filterBar_pct: r(q.ammonia, 1), nitrate_mgN_L_week: r(q.rise, 3), waterChange_pct_week: r(q.wcPct, 1) });
    const rows: any[] = [row('baseline (flag on, regenerated gear)', '-', base)];
    const knobs: Array<[string, Array<[string, Knobs]>]> = [
      ['animal TAN (coefficients, documented +-40 %)', [['x0.6', { tan: 0.6 }], ['x1.4', { tan: 1.4 }]]],
      ['temperature', [['-3 C (-5.4 F)', { temp: -3 }], ['+3 C (+5.4 F)', { temp: 3 }]]],
      ['filter bacteria capacity (rate per litre of media: low confidence)', [['x0.5', { filterK: 0.5 }], ['x1.5', { filterK: 1.5 }]]],
      ['plant uptake (rates extrapolated from one study)', [['x0.25', { plantK: 0.25 }], ['x0.5', { plantK: 0.5 }], ['x1.5', { plantK: 1.5 }]]],
      ["plant share cap of the day's TAN (a 60 % guess)", [['40 %', { share: 0.4 }], ['80 %', { share: 0.8 }]]],
    ];
    for (const [nm, ks] of knobs) for (const [lab, k] of ks) rows.push(row(nm, lab, replica(S, k)));
    for (const f of ['light', 'heavy']) { const T = structuredClone(S); T.feeding = f; rows.push(row('feeding level (S.feeding)', f === 'light' ? 'light (0.5 %/day)' : 'heavy (2 %/day)', replica(T))); }
    for (const [lab, p] of [['parHalf 10', { parHalf: 10 }], ['parHalf 30', { parHalf: 30 }], ['sizeExp 1.0', { sizeExp: 1 }], ['sizeExp 2.0', { sizeExp: 2 }]] as const) { Object.assign(N.PLANT_TUNE, p); rows.push(row('PLANT_TUNE (uncalibrated heuristics)', lab, replica(S))); Object.assign(N.PLANT_TUNE, TUNE0); }
    for (const t of [0, 20, 40]) { const T = structuredClone(S); T.water.tapNitrate = t; rows.push(row('source-water nitrate (ppm as NO3)', `${t} ppm`, replica(T))); }
    out[fx.id] = rows;
  }
  set(undefined);
  return out;
}

/** The 37 published stockings (research/expert-stockings.json) at their published maximum, default filter, flag off vs on: a SCREEN for surprises, not a calibration. */
function screen37() {
  const STD: Array<[number, number[]]> = [[5, [16, 8, 10]], [10, [20, 10, 12]], [15, [24, 12, 12]], [20, [24, 12, 16]], [29, [30, 12, 18]], [30, [36, 12, 16]], [40, [36, 18, 16]], [55, [48, 13, 21]], [75, [48, 18, 21]], [90, [48, 18, 24]], [125, [72, 18, 21]]];
  const rows: any[] = [];
  for (const l of LISTS as any[]) {
    const d = l.dims_in ?? STD.reduce((b, x) => Math.abs(x[0] - l.gal) < Math.abs(b[0] - l.gal) ? x : b)[1];
    const mk = () => { const s = defaultSetup(); s.tank = { ...s.tank, L: d[0] * IN, D: d[1] * IN, H: d[2] * IN }; s.water.on = true; s.water.level = 1; s.water.salt = l.salt;
      s.fish = l.stock.flatMap(([id, , max]: any) => Array.from({ length: max }, () => id)).map((species: string, i: number) => ({ id: i + 1, species, x: 0, y: 0, depth: 0, yaw: 0, pitch: 0, roll: 0, bend: 0 })); return s; };
    const one = (on: boolean) => { set(on); const q = stockingOf(mk()), n = q.nitrogen; return { tan: r(n.tan), bar: r(n.ammoniaPercent, 1), nitrate_mgN_L_week: r(n.nitrateMgNPerWeek, 2), wcPct: r(n.waterChange.uncappedPct, 1), state: n.waterChange.state, space: r(q.spacePercent, 0) }; };
    const off = one(false), on = one(true); set(undefined);
    const flags: string[] = []; // what would be surprising to a reader of a published list
    if (on.bar > 100 && !(off.bar > 100)) flags.push('filter bar crosses 100 % with the flag on');
    if (on.state !== off.state) flags.push(`water-change state ${off.state} -> ${on.state}`);
    if (on.state === 'failure') flags.push('nitrate failure on a published list');
    const ratio = off.tan > 0 ? on.tan / off.tan : 1; if (ratio > 1.5 || ratio < 0.7) flags.push(`TAN x${ratio.toFixed(2)}`);
    rows.push({ list: l.name, gal: l.gal, off, on, tanRatio: r(ratio, 2), flags });
  }
  return rows;
}

describe('NM1 numerically verified: the code computes what its equations say', () => {
  it('TAN is conserved (plants + bacteria + unprocessed = TAN) and the water change is rise / (9 mg N/L - source nitrate), flag on and off, every case, both gear states', () => {
    for (const on of [false, true]) { set(on); for (const fx of CASES) {
      const n = stockingOf(fixtureSetup(fx).S).nitrogen, tap = n.waterChange.tapMgN;
      expect(n.byPlants + n.byBacteria + n.unprocessed, `${fx.id} ${on}`).toBeCloseTo(n.tan, 12);
      expect(n.ammoniaPercent, fx.id).toBeCloseTo((n.tan - n.byPlants) / (n.filterG * 0.7) * 100, 9);
      expect(n.waterChange.uncappedPct, fx.id).toBeCloseTo(n.nitrateMgNPerWeek / (N.NITRATE_TARGET_N - tap) * 100, 9);
      expect(n.split.plants + n.split.waterChanges + n.split.unprocessed, fx.id).toBeCloseTo(1, 9);
    } }
  }, 120000);
  it('flag-on TAN over estimated N intake sits inside 0.60-0.95 for the oscar and discus cases (the mass-balance band, NR2)', () => {
    set(true);
    for (const id of ['oscar-75', 'discus-75']) { const S = fixtureSetup(CASES.find(c => c.id === id)!).S; for (const f of S.fish) { const sp = getSpecies(f.species)!, w = massG(sp.id, f.tl ?? sp.tl);
      const x = N.tanOf(sp, w, 'normal', 25, false) / N.nIntakeOf(sp, w, 'normal', 25, false); expect(x, `${id} ${sp.id}`).toBeGreaterThanOrEqual(0.6 - 1e-9); expect(x).toBeLessThanOrEqual(0.95 + 1e-9); } }
  });
});

describe('NM1 harness checks', () => {
  it('the replica of the mass balance equals nitrogenBudget at the identity, flag on and off, every case', () => {
    for (const on of [false, true]) { set(on); for (const fx of CASES) {
      const S = fixtureSetup(fx).S, n = stockingOf(S).nitrogen, q = replica(S);
      expect(q.tan, fx.id).toBeCloseTo(n.tan, 9); expect(q.ammonia, fx.id).toBeCloseTo(n.ammoniaPercent, 6); expect(q.rise, fx.id).toBeCloseTo(n.nitrateMgNPerWeek, 9);
    } }
  }, 120000);
});

if (process.env.NM1_PIN === '1' || process.env.NM1_DUMP) {
  it('records the pairs (+ pairs and sensitivity JSON when NM1_DUMP is set)', () => {
    const pins: Record<string, any> = {}; for (const fx of CASES) pins[fx.id] = pair(fx);
    if (process.env.NM1_PIN === '1') fs.writeFileSync(PINS, JSON.stringify(pins, null, 1) + '\n');
    if (process.env.NM1_DUMP) { const dir = path.resolve(process.env.NM1_DUMP); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'paired.json'), JSON.stringify(pins, null, 1) + '\n'); fs.writeFileSync(path.join(dir, 'sensitivity.json'), JSON.stringify(sensitivity(), null, 1) + '\n'); fs.writeFileSync(path.join(dir, 'screen37.json'), JSON.stringify(screen37(), null, 1) + '\n'); }
  }, 600000);
} else {
  describe('NM1 paired nitrogen fixtures (fixed gear vs regenerated, flag off vs on)', () => {
    const want = JSON.parse(fs.readFileSync(PINS, 'utf8'));
    for (const fx of CASES) it(`${fx.id}: pinned outputs`, () => { expect(pair(fx)).toEqual(want[fx.id]); }, 120000);
    it('the pins cover every case', () => { expect(Object.keys(want).sort()).toEqual(CASES.map(c => c.id).sort()); });
  });
}
