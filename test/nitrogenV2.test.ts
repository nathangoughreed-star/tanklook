// @ts-nocheck (uses node:fs and process; the repo tsconfig has no node types).
// B-18 / R320 (lane NR1, 2026-12-08): the nitrogen reconciliation behind `?nitrogen` (setNitrogenV2). Default OFF.
//   1. flag-off parity: stocking numbers on every B-10 matrix fixture and a starter sweep equal test/fixtures/nitrogen/parity-off.json, which was recorded from the engine BEFORE this change.
//   2. waste curve: TAN over N fed at the cited points (0.2 g, 100 g, an oscar) and at every feeding level stays inside 0.6-0.95.
//   3. plant credit: scales with the item's size and the PAR it gets; a tank with no lamp credits nothing.
//   Modes (not run by default): NR1_PARITY=1 rewrites parity-off.json (run it on the OLD engine); NR1_DUMP=<dir> writes the before/after JSON for the report (scripts/nr1-report.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import * as N from '../src/scene/nitrogen';
import { setTraits } from '../src/scene/traitFit';
import { defaultSetup } from '../src/scene/defaults';
import { IN } from '../src/scene/physics';
import { starterAnimals } from '../src/scene/starter';
import { stockingOf } from '../src/scene/stocking';
import { styleGround } from '../src/scene/scapeground';
import { STYLES, isLandStyle, isReefy, makeItem } from '../src/scene/items';
import { getSpecies, SPECIES } from '../src/data/species';
import { metClass, tempFactor } from '../src/scene/stocking';
import { fixtureSetup, runFixture, NOW, type Fixture } from './fixtures/matrix/harness';
import { buildsFor, distinctBuilds, meetsNeeds } from '../src/scene/builds';
import { getTankModel } from '../src/data/tanks';

const set = (on: boolean | undefined) => (N as any).setNitrogenV2?.(on);
afterEach(() => set(undefined));
const FIXTURES: Fixture[] = JSON.parse(fs.readFileSync(path.resolve('test/fixtures/matrix/fixtures.json'), 'utf8')).fixtures;
const PARITY = path.resolve('test/fixtures/nitrogen/parity-off.json');
const g = (x: number) => Number(x.toPrecision(9));

/** The stocking numbers this change can move, for one setup. */
function numbers(S: any) {
  const s = stockingOf(S), n = s.nitrogen;
  return { percent: g(s.percent), load: g(s.loadPercent), filt: g(s.filtrationPercent), tan: g(n.tan), plantsGN: g(n.plants.gN), byPlants: g(n.byPlants), byBact: g(n.byBacteria), unproc: g(n.unprocessed), nitrate: g(n.nitrateMgNPerWeek), wc: g(n.waterChangePct), wcState: n.waterChange.state, free: g(n.plantFreeAmmoniaPercent) };
}
function starterSetups(): Array<{ key: string; S: any }> {
  const out: Array<{ key: string; S: any }> = [];
  for (const id of Object.keys(STYLES)) {
    if (isLandStyle(id as any)) continue;
    for (const dim of [[24, 12, 16], [36, 18, 18], [48, 13, 20], [72, 18, 22]]) for (const seed of [1, 2, 3, 5, 8]) {
      const s = defaultSetup(); s.tank = { ...s.tank, L: dim[0] * IN, D: dim[1] * IN, H: dim[2] * IN }; s.water.on = true; s.water.salt = isReefy(id as any); s.light = { ...s.light, type: 'led', tech: 'led-white', count: 1, watts: undefined }; // the lamp a build gives (scene/builds.ts)
      s.layout = { id: id as any, seed, dens: { hard: 2, plant: 2, animal: 4 } }; s.fish = []; styleGround(s);
      s.fish = starterAnimals(s, 1); if (!s.fish.length) continue;
      out.push({ key: `${id} ${dim.join('x')} s${seed}`, S: s });
    }
  }
  return out;
}
const collect = () => {
  const out: Record<string, any> = {};
  for (const fx of FIXTURES) out[`fx:${fx.id}`] = numbers(fixtureSetup(fx).S);
  for (const { key, S } of starterSetups()) out[`starter:${key}`] = numbers(S);
  return out;
};

if (process.env.NR1_PARITY === '1') {
  it('records parity-off.json (run on the engine before B-18)', () => { fs.mkdirSync(path.dirname(PARITY), { recursive: true }); fs.writeFileSync(PARITY, JSON.stringify(collect()) + '\n'); }, 300000);
} else if (process.env.NR1_DUMP) {
  // NR2: dump = REGENERATED builds (the generator picks its gear under each flag state) and FIXED gear (stock + gear chosen with the flag off, then evaluated under both).
  const TANK_FOR_DIM: Record<string, string> = { '24': 'g20h', '36': 'g40b', '48': 'g55', '72': 'g125' };
  const ext = (S: any) => { const n = stockingOf(S).nitrogen; return { ...numbers(S), filter: n.filter.label, filterKind: n.filter.kind, filterGDay: g(n.filter.gDay), filterMediaL: g(n.filter.mediaL), safeG: g(n.safeG) }; };
  /** a starter tank with the gear the generator picks for its animals in a catalogue tank of about that size (the 'balanced'-first build that meets its needs) */
  const withGear = (S: any, tankId: string) => {
    const counts = new Map<string, number>(); for (const f of S.fish) counts.set(f.species, (counts.get(f.species) ?? 0) + 1);
    const m = getTankModel(tankId); if (!m) return null;
    const bs = distinctBuilds(buildsFor([...counts].map(([species, n]) => ({ species, n })), m, NOW)), b = bs.filter(meetsNeeds)[0] ?? bs[0];
    if (!b) return null; const o = structuredClone(S); o.tech = structuredClone(b.setup.tech); return o;
  };
  it('dumps before/after JSON', () => {
    const dir = path.resolve(process.env.NR1_DUMP); fs.mkdirSync(dir, { recursive: true });
    const starters = starterSetups().map(({ key, S }) => ({ key, S, tankId: TANK_FOR_DIM[key.split(' ')[1].split('x')[0]] }));
    const fixedFx: Record<string, any> = {}, fixedSt: Record<string, any> = {};
    set(false);
    for (const fx of FIXTURES) fixedFx[fx.id] = fixtureSetup(fx).S;
    for (const st of starters) { const o = withGear(st.S, st.tankId); if (o) fixedSt[st.key] = o; }
    for (const [tag, on] of [['off', false], ['on', true]] as const) {
      set(on);
      const nums: Record<string, any> = {}, fixed: Record<string, any> = {};
      for (const fx of FIXTURES) nums[`fx:${fx.id}`] = ext(fixtureSetup(fx).S);
      for (const st of starters) { const o = withGear(st.S, st.tankId); if (o) nums[`starter:${st.key}`] = ext(o); }
      for (const [k, S] of Object.entries(fixedFx)) fixed[`fx:${k}`] = ext(S);
      for (const [k, S] of Object.entries(fixedSt)) fixed[`starter:${k}`] = ext(S);
      fs.writeFileSync(path.join(dir, `numbers-${tag}.json`), JSON.stringify(nums, null, 1) + '\n');
      fs.writeFileSync(path.join(dir, `fixed-${tag}.json`), JSON.stringify(fixed, null, 1) + '\n');
      const rows: Record<string, unknown> = {}; for (const fx of FIXTURES) rows[fx.id] = runFixture(fx);
      fs.writeFileSync(path.join(dir, `matrix-rows-${tag}.json`), JSON.stringify(rows, null, 1) + '\n');
    }
  }, 1800000);
} else {
  describe('B-18 nitrogen reconciliation (flag)', () => {
    it('is off by default', () => { expect(N.nitrogenV2()).toBe(false); });

    it('flag off: stocking numbers are identical to the recorded pre-change engine on every matrix fixture and starter', () => {
      set(false);
      setTraits(false); // R318: the recorded file predates the trait table; the starter generator picks its plants from the table when it is on, so this parity is checked on the off-ramp (nitrogen itself no longer reads the table)
      let got: any; try { got = collect(); } finally { setTraits(undefined); }
      const want = JSON.parse(fs.readFileSync(PARITY, 'utf8'));
      expect(Object.keys(got).length).toBeGreaterThan(300);
      expect(got).toEqual(want);
    }, 300000);

    const cases: Array<[string, number]> = [['0.2 g', 0.2], ['1 g', 1], ['5 g', 5], ['25 g', 25], ['100 g', 100], ['oscar 900 g', 900]];
    it('waste curve: TAN over N fed is inside 0.6-0.95 at every size and feeding level', () => {
      for (const [lab, w] of cases) for (const f of ['light', 'normal', 'heavy'] as const) {
        const nFed = N.FEED_N * (N.FEED_PCT[f] / 100) * w, r = N.tanFedModel(w, f) / nFed;
        expect(r, `${lab} ${f}`).toBeGreaterThanOrEqual(0.6 - 1e-12); expect(r, `${lab} ${f}`).toBeLessThanOrEqual(0.95 + 1e-12);
      }
    });
    it('waste curve at the cited points (normal feeding): old model vs feed-nitrogen model', () => {
      const old = (w: number) => (0.00035 * w ** 0.75 + 0.02 * 0.01 * w) / (N.FEED_N * 0.01 * w);
      const now = (w: number) => N.tanFedModel(w, 'normal') / (N.FEED_N * 0.01 * w);
      expect(old(0.2)).toBeGreaterThan(1.0); expect(now(0.2)).toBeLessThanOrEqual(0.95);   // a tiny fish no longer excretes more N than it was fed
      expect(old(100)).toBeLessThan(0.55); expect(now(100)).toBeGreaterThan(0.6);          // a 100 g fish was under 0.55 of the N fed
      expect(old(900)).toBeLessThan(0.45); expect(now(900)).toBeGreaterThan(0.6);          // an oscar well under half
      expect(now(0.2)).toBeGreaterThan(now(100)); expect(now(100)).toBeGreaterThan(now(900) - 1e-9); // smaller fish excrete the larger share
    });
    it('tanOf follows the model only with the flag on', () => {
      const sp = getSpecies('oscar') ?? getSpecies('neon');
      set(false); const off = N.tanOf(sp, 900, 'normal', 25, false);
      set(true); const on = N.tanOf(sp, 900, 'normal', 25, false);
      expect(on).toBeGreaterThan(off * 1.3); expect(on).toBeLessThan(off * 2.5);
    });

    const tankWith = (variant: string, size: number | undefined, watts: number | null) => {
      const S = defaultSetup(); S.tank = { ...S.tank, L: 600, D: 300, H: 360 }; S.fish = []; S.items = [];
      const it = makeItem(S.tank, variant, 1, 7, 300, 150); if (size) it.size = size; S.items.push(it);
      if (watts === 0) S.light = { ...S.light, type: 'flat' }; else if (watts) S.light = { ...S.light, type: 'led', watts };
      return S;
    };
    it('plant credit helpers: size grows the weight, light saturates, no light = none', () => {
      expect(N.sizeFactor(220, 220)).toBe(1); expect(N.sizeFactor(440, 220)).toBeCloseTo(2 ** 1.5, 9); expect(N.sizeFactor(880, 220)).toBeCloseTo(8, 9); expect(N.sizeFactor(5000, 220)).toBe(8);
      expect(N.lightShare(40)).toBeCloseTo(0.70, 2); expect(N.lightShare(0)).toBe(0); expect(N.lightShare(20)).toBeLessThan(N.lightShare(80)); expect(N.lightShare(1000)).toBeLessThan(1);
    });
    it('plant credit with the flag: a taller plant and a brighter lamp each take more; flag off ignores both', () => {
      set(true);
      const small = N.plantUptake(tankWith('stem', 110, 20)).gN, big = N.plantUptake(tankWith('stem', 440, 20)).gN;
      expect(big / small).toBeGreaterThan(5);
      const dim = N.plantUptake(tankWith('stem', 220, 8)).gN, bright = N.plantUptake(tankWith('stem', 220, 60)).gN;
      expect(bright).toBeGreaterThan(dim * 1.2);
      expect(N.plantUptake(tankWith('stem', 220, 0)).gN).toBe(0);                          // no lamp configured: not counted (a modeled default, not a claim of no uptake)
      set(false);
      expect(N.plantUptake(tankWith('stem', 440, 60)).gN).toBe(N.plantUptake(tankWith('stem', 110, 8)).gN); // the old credit: a fixed weight, a constant light
    });
    it('real tanOf path: TAN-N over N taken in stays inside 0.6-0.95 for every class x temperature x salinity x feeding (g N, g TAN-N a day)', () => {
      set(true);
      const byClass = new Map<string, any>(); for (const sp of SPECIES) if (!byClass.has(metClass(sp))) byClass.set(metClass(sp), sp);
      const salty = SPECIES.find(sp => sp.salt)!;
      expect(byClass.size).toBeGreaterThanOrEqual(6);
      let n = 0;
      for (const sp of [...byClass.values(), salty]) for (const t of [10, 18, 25, 28, 32]) for (const salt of [false, true]) for (const f of ['light', 'normal', 'heavy'] as const) for (const w of [0.2, 3, 40, 900]) {
        const tanN = N.tanOf(sp, w, f, t, salt), nIn = N.nIntakeOf(sp, w, f, t, salt), nominal = N.FEED_N * (N.FEED_PCT[f] / 100) * w, m = N.intakeMultiplier(sp, t, salt);
        const lab = `${sp.id} ${metClass(sp)} ${t}C salt=${salt} ${f} ${w}g`;
        expect(nIn, lab).toBeCloseTo(nominal * m, 12);
        expect(tanN / nIn, lab).toBeGreaterThanOrEqual(N.TAN_FRAC_MIN - 1e-12); expect(tanN / nIn, lab).toBeLessThanOrEqual(N.TAN_FRAC_MAX + 1e-12);
        n++;
      }
      expect(n).toBeGreaterThan(500);
      // the reviewer's case: a messy species at the reference temperature returns more than the nominal ration only through the exposed intake multiplier
      const messy = byClass.get('messy'); expect(N.intakeMultiplier(messy, 25, false)).toBe(tempFactor(25) * 1);
    });
    it('patch credit does not change when an unrelated plant is added; no lamp counts nothing', () => {
      set(true);
      const withPatch = (S: any) => { S.patches = [{ brush: 'plant:stem' }]; return S; };
      const empty = withPatch(tankWith('stem', 220, 20)); empty.items = [];
      const patchOnly = N.plantUptake(empty).gN; expect(patchOnly).toBeGreaterThan(0);
      for (const [v, sz, w] of [['anubias', 400, 60], ['stem', 110, 8]] as const) {
        const plantAlone = N.plantUptake(tankWith(v, sz, 20)).gN, both = N.plantUptake(withPatch(tankWith(v, sz, 20))).gN;
        expect(both - plantAlone, `${v} ${w}`).toBeCloseTo(patchOnly, 12);
      }
      const dark = withPatch(tankWith('stem', 220, 0)); dark.items = []; expect(N.plantUptake(dark).gN).toBe(0);
    });
    it('the plant tunables are named and read by the credit', () => {
      set(true);
      const old = { ...N.PLANT_TUNE }; try {
        const a = N.plantUptake(tankWith('stem', 330, 20)).gN; N.PLANT_TUNE.sizeExp = 3; const b = N.plantUptake(tankWith('stem', 330, 20)).gN; expect(b).toBeGreaterThan(a);
      } finally { Object.assign(N.PLANT_TUNE, old); }
    });
    it('an unlit tank reads ammonia = plant-free ammonia with the flag on', () => {
      set(true);
      const S = tankWith('stem', 220, 0); S.water.on = true; S.layout = { id: Object.keys(STYLES).find(k => !isLandStyle(k as any) && !isReefy(k as any) && k !== 'none') as any, seed: 1, dens: { hard: 1, plant: 1, animal: 3 } }; S.fish = starterAnimals(S, 1); expect(S.fish.length).toBeGreaterThan(0);
      const n = stockingOf(S).nitrogen; expect(n.ammoniaPercent).toBeCloseTo(n.plantFreeAmmoniaPercent, 9);
    });
  });
}
