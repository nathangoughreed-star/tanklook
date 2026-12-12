// QA33 part 2 (R358, Nathan 12-12 "your recs, based on research where applicable"): the three NM1 owner items, ALL inside ?nitrogen (default OFF stays byte-identical).
//   (1) plant uptake rates stay as coded (0.001 / 0.003 / 0.006): a recorded conservative haircut of the research table (provenance + comment). No numeric change.
//   (2) an overloaded filter (bar over 100 %) adds a caveat to the water-change copy: unprocessed ammonia is shown separately, not counted in the nitrate figure.
//   (3) source nitrate at or above the target for a stock whose rise is 0 is its own "source-limited" state: never "failure", never Infinity, in the model, the copy and the summary.
import { afterEach, describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import * as N from '../src/scene/nitrogen';
import { stockingOf, stockingMemo, waterChangeFraction } from '../src/scene/stocking';
import { summaryOf } from '../src/ui/stockSummary';
import { nitrogenRows, waterChangeText } from '../src/ui/fullnessTile';
import { FORMULAS } from '../src/data/provenance';
import type { TankSetup } from '../src/scene/types';

const set = (on: boolean | undefined) => N.setNitrogenV2(on);
afterEach(() => set(undefined));
const ex = (name: string): TankSetup => { const sc = parseScene(JSON.parse(SCENES[name])).scene; return structuredClone(sc.tanks[sc.active]); };
/** iwagumi: planted, 36 animals, the modeled nitrate rise is exactly 0 (the plants take it all) on both the old and the B-18 path. */
const zeroRise = (tap?: number) => { const S = ex('iwagumi'); if (tap !== undefined) S.water.tapNitrate = tap; return S; };
const envLines = (S: TankSetup) => summaryOf(S, 'in').cats.find(c => c.id === 'environment')!.items.map(i => i.text).join(' | ');

describe('(3) source-limited: tap nitrate at or above the target, stock adds no nitrate', () => {
  it('flag on, direct: rise 0 + tap at the target is source-limited, finite, not a failure', () => {
    set(true);
    for (const tap of [N.NITRATE_TARGET_N, 12, 50]) {
      const w = N.waterChangeState(0, tap);
      expect(w.state).toBe('source-limited'); expect(Number.isFinite(w.uncappedPct)).toBe(true); expect(w.uncappedPct).toBe(0); expect(w.why).toBeUndefined(); expect(w.tapMgN).toBe(tap);
    }
  });
  it('flag on: a stock that DOES add nitrate keeps failure with a tap at or above the target; below the target nothing changes', () => {
    set(true);
    const f = N.waterChangeState(0.9, N.NITRATE_TARGET_N); expect(f.state).toBe('failure'); expect(f.why).toBe('tap'); expect(f.uncappedPct).toBe(Infinity);
    expect(N.waterChangeState(0, 4.5)).toMatchObject({ state: 'routine', uncappedPct: 0 });
  });
  it('flag off: exactly the old result (failure, tap, Infinity) even for a zero rise', () => {
    set(false);
    const w = N.waterChangeState(0, N.NITRATE_TARGET_N); expect(w.state).toBe('failure'); expect(w.why).toBe('tap'); expect(w.uncappedPct).toBe(Infinity);
  });
  it('through the engine (iwagumi + 40 ppm tap): flag on is source-limited with a finite percent and the routine schedule; flag off keeps failure', () => {
    set(true); const on = stockingOf(zeroRise(40)).nitrogen;
    expect(on.nitrateMgNPerWeek).toBe(0); expect(on.waterChange.state).toBe('source-limited'); expect(Number.isFinite(on.waterChange.uncappedPct)).toBe(true); expect(on.waterChangePct).toBe(0);
    expect(waterChangeFraction(zeroRise(40))).toBeGreaterThanOrEqual(0.1);   // the routine floor, a real number
    set(false); const off = stockingOf(zeroRise(40)).nitrogen; expect(off.waterChange.state).toBe('failure'); expect(off.waterChange.uncappedPct).toBe(Infinity);
  });
  it('the copy: honest source-limited wording, no "cannot be met", no Infinity, no "over 999"', () => {
    set(true); const t = waterChangeText(stockingOf(zeroRise(40)).nitrogen);
    const all = `${t.value} ${t.note}`;
    expect(all).toMatch(/your tap water is already at or above the target; this stock adds no nitrate/i);
    expect(all).not.toMatch(/cannot be met|failure|Infinity|over 999|more than two/i);
    expect(nitrogenRows(stockingOf(zeroRise(40)).nitrogen).at(-1)!.value).toBe(t.value);
  });
  it('the summary: no nitrate caution for a source-limited stock (flag on); flag off still cautions', () => {
    set(true); expect(envLines(zeroRise(40))).not.toMatch(/nitrate/i);
    set(false); // 41 ppm: a fresh memo key (stockingMemo has no flag in its key; the flag is fixed per page load, only tests flip it)
     expect(envLines(zeroRise(41))).toMatch(/cannot hold nitrate near 40 ppm/);
  });
});

describe('(2) overloaded filter: the water-change copy says unprocessed ammonia is separate', () => {
  const CAVEAT = /unprocessed ammonia is shown separately and is not counted in the water-change figure/i;
  const budget = (tan: number) => { const S = ex('planted'); return N.nitrogenBudget(S, 40, 25, tan); };
  it('flag on and the filter bar over 100 %: every water-change line carries the caveat', () => {
    set(true);
    const over = { ...budget(0.2), ammoniaPercent: 140 };
    for (const wc of [N.waterChangeState(0.9, 0), N.waterChangeState(0, 0), N.waterChangeState(5.4, 0), N.waterChangeState(10, 0), N.waterChangeState(0.9, 9), N.waterChangeState(0, 9)]) {
      const t = waterChangeText({ ...over, waterChange: wc }); expect(t.note, `${wc.state}`).toMatch(CAVEAT);
    }
  });
  it('flag on, bar at or under 100 %: no caveat', () => {
    set(true); const n = budget(0.0005); expect(n.ammoniaPercent).toBeLessThanOrEqual(100);
    expect(waterChangeText(n).note).not.toMatch(CAVEAT); expect(waterChangeText({ ...n, ammoniaPercent: 100 }).note).not.toMatch(CAVEAT);
  });
  it('flag off: the copy is unchanged even over 100 %', () => {
    set(false); expect(waterChangeText({ ...budget(0.2), ammoniaPercent: 140 }).note).not.toMatch(CAVEAT);
  });
  it('a real overloaded tank (tiny filter, many animals) gets it end to end', () => {
    set(true); const S = ex('reef'); const n = stockingMemo(S).nitrogen;
    const t = waterChangeText({ ...n, ammoniaPercent: 150 }); expect(t.note).toMatch(CAVEAT);
  });
});

describe('(1) plant rates: the coded haircut is recorded, not changed', () => {
  const row = FORMULAS.find(f => f.file === 'src/scene/nitrogen.ts' && f.symbols.includes('RATE_100G'))!;
  it('the provenance row calls it a deliberate, uncalibrated, conservative haircut and lists the research values', () => {
    const t = `${row.why} ${(row as { says?: string }).says ?? ''}`;
    expect(t).toMatch(/deliberate conservative haircut/i); expect(t).toMatch(/uncalibrated/i); expect(t).toMatch(/less plant credit/i);
    expect(t).toMatch(/0\.0014/); expect(t).toMatch(/0\.006/); expect(t).toMatch(/0\.012/); expect(t).toMatch(/0\.7x/); expect(t).toMatch(/0\.5x/);
    expect(t).toMatch(/die-off 0\.3 vs 0\.2-0\.4/); expect(t).toMatch(/CO2 1\.3 vs 1\.5/);
  });
  it('the numbers did not move: one 40 g fast stem plant uses 0.006 g N per 100 g a day (x light 0.7, x CO2, less 30 % die-off)', () => {
    const S = ex('iwagumi'); const base = S.items.find(i => i.kind === 'plant')!;
    S.items = [{ ...base, variant: 'stem' }]; S.patches = [];
    const p = N.plantUptake(S); expect(p.count).toBe(1);
    expect(p.gN).toBeCloseTo((40 / 100) * 0.006 * p.light * p.co2 * (1 - 0.3), 9);
  });
});
