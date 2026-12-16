// @ts-nocheck (uses node:fs; the repo tsconfig has no node types).
// B-18 / R320 (lane NR3, 2026-12-09): the nitrogen model says what it assumes. Flag stays OFF by default.
//   1. intake is a reference estimate and the multiplier cancels: flag-on TAN = the NR1 formula (fed model x multiplier).
//   2. flag-on nitrate copy separates source nitrate vs schedule limit and names an assumed zero; flag-off copy is byte-identical to before.
//   3. fixed-gear cases (comets-2, discus-86, oscar-20l) are pinned in test/fixtures/nitrogen/fixed-gear.json.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import * as N from '../src/scene/nitrogen';
import { stockingOf, stockingMemo } from '../src/scene/stocking';
import { stockSummary } from '../src/ui/stockSummary';
import { tileState } from '../src/ui/fullnessTile';
import { SPECIES } from '../src/data/species';
import { fixtureSetup, type Fixture } from './fixtures/matrix/harness';
import { FORMULAS } from '../src/data/provenance';
import { setTraits } from '../src/scene/traitFit';
setTraits(false); // R318 (2026-12-15): the nitrogen model's plant growth classes come from the trait table when it is on (sword medium -> fast, ...); this file pins the OLD classes, so it stays on the ?traits=0 off-ramp until the nitrogen numbers are re-derived from the table

const set = (on: boolean | undefined) => (N as any).setNitrogenV2?.(on);
afterEach(() => set(undefined));
const FIXTURES: Fixture[] = JSON.parse(fs.readFileSync(path.resolve('test/fixtures/matrix/fixtures.json'), 'utf8')).fixtures;
const fx = (id: string) => FIXTURES.find(f => f.id === id)!;
const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);
const envText = (S: any) => { const r = stockingMemo(S); return stockSummary(S, r, tileState(S, r, 'in').mins).cats.find(c => c.id === 'environment')!.items.map(i => i.text).join(' | '); };
const OLD_OFF = 'Water changes cannot hold nitrate near 40 ppm for this stock';

describe('B-18 labels: intake is a reference estimate, the multiplier cancels', () => {
  it('flag-on TAN equals fed-model TAN x intake multiplier (identical to NR1 for the same inputs)', () => {
    set(true);
    for (const sp of SPECIES.slice(0, 40)) for (const t of [12, 25, 30]) for (const salt of [false, true]) for (const f of ['light', 'normal', 'heavy'] as const) for (const w of [0.3, 8, 300]) {
      near(N.tanOf(sp, w, f, t, salt) / (N.tanFedModel(w, f) * N.intakeMultiplier(sp, t, salt)), 1);
    }
  });
  it('the intake note says reference / estimated intake and that TAN is unchanged; provenance carries it', () => {
    expect(N.INTAKE_NOTE).toMatch(/reference/i); expect(N.INTAKE_NOTE).toMatch(/estimated intake/i); expect(N.INTAKE_NOTE).toMatch(/cancel/i);
    expect(JSON.stringify(FORMULAS)).toContain('estimated intake');
  });
  it('PAR 20 is a fallback assumption, not a lower bound', () => {
    expect(N.PATCH_PAR_NOTE).toMatch(/fallback/i); expect(N.PATCH_PAR_NOTE).toMatch(/not a (guaranteed )?lower bound/i); expect(N.PATCH_PAR_NOTE).toMatch(/shaded/i);
  });
});

describe('B-18 labels: nitrate failure copy', () => {
  const failing = () => fixtureSetup(fx('oscar-20l')).S;
  it('flag on, no tap nitrate entered: names an assumed zero and the schedule limit, never "you entered"', () => {
    set(true); const S = failing(); expect(S.water.tapNitrate).toBeUndefined();
    const t = envText(S); expect(t).toMatch(/assumed source-water nitrate of 0 ppm/); expect(t).toMatch(/none entered/); expect(t).toMatch(/weekly schedule/); expect(t).not.toMatch(/you entered/);
    expect(stockingOf(S).nitrogen.waterChange.why).toBe('too-much');
  });
  it('flag on, moderate tap nitrate entered: shows the entered value as the source, still a schedule limit', () => {
    set(true); const S = failing(); S.water.tapNitrate = 20;
    const t = envText(S); expect(t).toMatch(/source-water nitrate you entered \(20 ppm/); expect(t).toMatch(/weekly schedule/); expect(t).not.toMatch(/assumed/);
  });
  it('flag on, source nitrate at the target: the reason is the source water, not the schedule', () => {
    set(true); const S = failing(); S.water.tapNitrate = 45;
    expect(stockingOf(S).nitrogen.waterChange.why).toBe('tap');
    const t = envText(S); expect(t).toMatch(/source-water nitrate you entered \(45 ppm/); expect(t).toMatch(/no water change/); expect(t).not.toMatch(/weekly schedule/);
  });
  it('flag off: the copy is the old text exactly, with or without a tap value', () => {
    set(false); for (const tap of [undefined, 20, 45]) { const S = failing(); if (tap) S.water.tapNitrate = tap; const t = envText(S); expect(t).toContain(OLD_OFF + ' (see the nitrate line).'); expect(t).not.toMatch(/modeled|assumed|source-water/); }
  });
});

describe('B-18 stable fixed-gear fixtures (stock and gear chosen flag-off, evaluated under both)', () => {
  const F = JSON.parse(fs.readFileSync(path.resolve('test/fixtures/nitrogen/fixed-gear.json'), 'utf8')).cases;
  const nums = (S: any) => { const s = stockingOf(S), n = s.nitrogen; return { filt: s.filtrationPercent, load: s.loadPercent, tan: n.tan, filterGDay: n.filter.gDay, wcState: n.waterChange.state }; };
  for (const id of Object.keys(F)) for (const tag of ['off', 'on'] as const) it(`${id} flag ${tag}`, () => {
    set(false); const S = fixtureSetup(fx(id)).S; set(tag === 'on'); const got = nums(S), want = F[id][tag];
    for (const k of ['filt', 'load', 'tan', 'filterGDay']) near(got[k], want[k]); expect(got.wcState).toBe(want.wcState);
  });
  it('same gear: flag on never changes filter capacity; all three rise over 100 percent, as the review found', () => {
    for (const id of Object.keys(F)) near(F[id].on.filterGDay, F[id].off.filterGDay);
    expect(F['comets-2'].on.filt).toBeGreaterThan(120); expect(F['discus-86'].on.filt).toBeGreaterThan(100); expect(F['oscar-20l'].on.filt).toBeGreaterThan(100);
  });
});
