// @ts-nocheck (uses node:fs; the repo tsconfig has no node types).
// CH2 (Sprint 2, R351 block 1): independent challenge of other lanes' claims, written from the source alone.
// `it.fails` = the CORRECT behavior a user would expect; it fails today, so main stays green. When a fix lands, vitest flips it red and the marker is removed.
// Plain `it` = a claim the source confirms (pinned so a later change is noticed).
import { describe, expect, it, afterEach } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Store } from '../src/scene/store';
import { applyProposal, deltaBetween, type Proposal } from '../src/scene/proposal';
import { chooseCommercial } from '../src/shell/logic/tank';
import { TANK_MODELS } from '../src/data/tanks';
import { useItem, setOwned } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS } from '../src/data/gearCatalog';
import { gearItemOf, keepGear } from '../src/scene/gearOwn';
import { filterUnits, techOf, withChoice } from '../src/scene/tech';
import { defaultSetup } from '../src/scene/defaults';
import { IN } from '../src/scene/physics';
import { nitrogenBudget, plantUptake, setNitrogenV2 } from '../src/scene/nitrogen';
import { stockingOf } from '../src/scene/stocking';
import { planOf } from '../src/scene/plan';
import { applyOwned, emptyOwned, syncEquipment } from '../src/ui/ownedGear';
import { emptyBrief } from '../src/ui/setupBrief';
import type { Item, TankSetup } from '../src/scene/types';
import { setTraits } from '../src/scene/traitFit';
setTraits(false); // R318 (2026-12-15): the nitrogen model's plant growth classes come from the trait table when it is on (sword medium -> fast, ...); this file pins the OLD classes, so it stays on the ?traits=0 off-ramp until the nitrogen numbers are re-derived from the table

const fA = FILTER_PRODUCTS[0].id, fB = FILTER_PRODUCTS[1].id;
const flex9 = () => TANK_MODELS.find(m => m.id === 'n_flex_9gal')!;
const gear = (S: TankSetup) => S.brief?.project?.gear;
const src = (p: string) => readFileSync(p, 'utf8');

/** The assistant's set_tank_preset path (execute.ts): draft the kit tank with chooseCommercial, turn it into a delta, applyProposal. */
function kitSwap(st: Store) {
  const draft = structuredClone(st.tank); chooseCommercial(draft, { m: flex9() } as never);
  const p: Proposal = { baseRev: st.rev, scope: ['tank', 'gear', 'plants', 'hardscape', 'animals'] as never, delta: deltaBetween(st.tank, draft), summary: 'kit swap' };
  return applyProposal(st, p);
}

describe('A1 / A2: kit swap through applyProposal (assistant execute path; Discover cannot reach it)', () => {
  it('A1: after the swap gear.filter.use names the filter the design really has', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); });
    expect(kitSwap(st).ok).toBe(true);
    expect(st.tank.integrated?.kit).toBe('fluval-flex-9');
    expect(gear(st.tank)?.filter?.use).toBe(gearItemOf(st.tank, 'filter'));   // today: 'aquaclear-20' vs 'generic' (the kit's filter)
  });
  it('A2: a filter locked as "Must use" is not replaced by a kit swap', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); keepGear(s, 'filter', fA); });
    const r = kitSwap(st);
    expect(r.ok).toBe(false);   // today ok:true, the kit's filter replaces the locked one, the lock list still names fA
  });
  it('A1 pin: the swap is accepted today (ok) and the kit adopts its own filter unit', () => {
    const st = new Store(); st.edit(s => { useItem(s, 'filter', fA); });
    expect(kitSwap(st).ok).toBe(true);
    expect(filterUnits(techOf(st.tank))[0].kit).toBe(true);
  });
});

describe('A3: Guided "What you have" sheet vs the gear model', () => {
  const sheet = (st: Store, filter: string) => {
    const o = emptyOwned(); o.on.add('filter'); o.filterKind = filterUnits(techOf(st.tank))[0]?.kind ?? 'hob'; o.filter = filter;
    st.edit(S => { applyOwned(S, o); S.brief = syncEquipment(S.brief ?? emptyBrief(), o); });
  };
  it('a product the sheet marks owned is mirrored into brief.project.gear (syncEquipment -> setEquipment -> reconcileGear), so the next tap keeps the flag', () => {
    const st = new Store(); st.edit(s => { useItem(s, 'filter', fA); });
    sheet(st, fB);
    expect(gear(st.tank)?.filter?.use).toBe(fB); expect(gear(st.tank)?.filter?.owned).toContain(fB);
    st.edit(s => { setOwned(s, 'filter', fA, true); });
    expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
  });
  it('a generic ("Not sure") owned filter keeps its owned flag after an unrelated "I have this" tap in that category', () => {
    const st = new Store();
    sheet(st, 'generic');
    expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
    st.edit(s => { setOwned(s, 'filter', fB, true); });
    expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);   // today cleared: the model's in-use item is 'care', the unit is 'generic', syncOwnedFlag sees no match
  });
});

describe('A4: printed plan rows vs total', () => {
  it('rows use mean3(setup), the total uses setupOf (x priceLevel); planSheet prints the difference as a note, so it is disclosed, not hidden', () => {
    const S = new Store().tank; S.water.on = true;
    S.fish = ['neon', 'neon', 'neon', 'neon', 'neon', 'neon'].map((species, i) => ({ id: i + 1, species, x: 0, y: 0, depth: 0, yaw: 0, pitch: 0, roll: 0, bend: 0 }));
    const p = planOf(S, undefined, Date.UTC(2026, 11, 11)), sum = p.rows.reduce((t, r) => t + r.usd, 0);
    expect(p.setupUsd).toBeGreaterThan(sum);
    expect(p.setupUsd / sum).toBeLessThan(1.15);   // a store-price spread of a few percent, not a missing line
    expect(src('src/ui/planSheet.ts')).toMatch(/adds about .* to these listed prices: prices vary between stores/);
  });
});

describe('A5 / A6: reading the source', () => {
  it('A5: execute.ts:88 writes a scratch clone; the real write is applyProposal (which reconciles gear)', () => {
    const s = src('src/assistant/execute.ts');
    expect(s).toMatch(/const next = structuredClone\(store\.scene\); next\.tanks\[next\.active\] = draft;/);
    expect(s).toMatch(/applyProposal\(store, proposal\)/);
    expect(src('src/scene/proposal.ts')).toMatch(/reconcileGearAfterApply\(store\.tank, c\.after\)/);
  });
  it('A6: nothing in src imports ui/panels (attachPanels is dead); store.saveLocal has one other caller, shell/autosave', () => {
    const files: string[] = []; const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(n)) files.push(p); } };
    walk('src');
    const importers = files.filter(f => /from\s+['"][^'"]*\/panels['"]|import\(['"][^'"]*\/panels['"]\)/.test(src(f)));
    expect(importers).toEqual([]);
    expect(files.filter(f => /\.saveLocal\(/.test(src(f)) && !f.endsWith('panels.ts')).map(f => f.replace(/\\/g, '/'))).toEqual(['src/shell/autosave.ts']);
  });
});

describe('N: nitrogen model (flag ?nitrogen = setNitrogenV2)', () => {
  afterEach(() => setNitrogenV2(undefined));
  const bare = (L: number, D: number, H: number, stock: string[], lvl = 1): TankSetup => {
    const s = defaultSetup(); s.tank = { ...s.tank, L: L * IN, D: D * IN, H: H * IN }; s.water.on = true; s.water.level = lvl; s.water.salt = false;
    s.items = s.items.filter(i => i.kind !== 'plant'); s.patches = [];
    s.fish = stock.map((species, i) => ({ id: i + 1, species, x: 0, y: 0, depth: 0, yaw: 0, pitch: 0, roll: 0, bend: 0 }));
    return s;
  };
  const withF = (s: TankSetup, f: string): TankSetup => ({ ...s, tech: withChoice(s, 'filter', f) });
  const run = (on: boolean, mk: () => TankSetup) => { setNitrogenV2(on); const r = stockingOf(mk()); return { tan: r.nitrogen.tan, pct: r.filtrationPercent, n: r.nitrogen }; };
  const plant = (variant: string, i: number) => ({ id: 100 + i, kind: 'plant', variant, seed: i, x: 0, depth: 0, lift: 0, yaw: 0, size: 1 }) as unknown as Item;

  it('N1: TAN +53% oscar, about +34% discus in a 78.6-gal tank; a small-fish 19-gal community goes DOWN (-21%), not +1%', () => {
    const O = () => bare(48, 18, 21, ['oscar']), D = () => bare(48, 18, 21, Array(5).fill('discus')), C = () => bare(24, 12, 17, [...Array(8).fill('neon'), 'cory', 'cory'], 0.9);
    const r = (mk: () => TankSetup) => run(true, mk).tan / run(false, mk).tan;
    expect(r(O)).toBeCloseTo(1.533, 2); expect(r(D)).toBeGreaterThan(1.3); expect(r(D)).toBeLessThan(1.4); expect(r(C)).toBeLessThan(0.9);
  });
  it('N2: flag on, fixed gear: oscar passes 100% on a hang-on filter (107%) but not on the canister (93%); 5-6 discus stay under 100% on either; a sump is far under', () => {
    const O = (f: string) => withF(bare(48, 18, 21, ['oscar']), f), D = (f: string) => withF(bare(48, 18, 21, Array(6).fill('discus')), f);
    expect(run(true, () => O('hob')).pct).toBeGreaterThan(100); expect(run(true, () => O('canister')).pct).toBeLessThan(100); expect(run(true, () => O('sump')).pct).toBeLessThan(40);
    expect(run(true, () => D('hob')).pct).toBeLessThan(80); expect(run(false, () => O('hob')).pct).toBeLessThan(75);
  });
  it('N3: nitrate rise = max(0, TAN - plant uptake): exactly 0 once plants take at least the TAN (flag off, 3 stems, 8 neon)', () => {
    setNitrogenV2(false);
    const mk = (n: number) => { const s = bare(36, 18, 16, Array(8).fill('neon')); s.light = { ...s.light, type: 'led', tech: 'led-white', count: 1, watts: 30 } as never; s.items = Array.from({ length: n }, (_, i) => plant('stem', i)); return stockingOf(s).nitrogen; };
    const a = mk(2), b = mk(3);
    expect(a.plants.gN).toBeLessThan(a.tan); expect(a.nitrateMgNPerWeek).toBeGreaterThan(0);
    expect(b.plants.gN).toBeGreaterThanOrEqual(b.tan); expect(b.nitrateMgNPerWeek).toBe(0);
  });
  it('N4: the Nitrogen result has no nitrite and no TAN-in-ppm field (tan is g N a day)', () => {
    const n = nitrogenBudget(bare(48, 18, 21, ['oscar']), 300, 25, 0.2);
    expect(Object.keys(n).filter(k => /nitrite|ppm|no2/i.test(k))).toEqual([]);
    expect(src('src/scene/nitrogen.ts')).not.toMatch(/nitrite/i);
  });
  it('N5: coded uptake per 100 g fresh weight is 0.001 / 0.003 / 0.006 (research table: 0.0014 / 0.006 / 0.012); the validation note records why', () => {
    setNitrogenV2(false);
    const one = (variant: string) => { const s = bare(48, 18, 21, ['danio']); s.light = { ...s.light, type: 'led', tech: 'led-white', count: 1, watts: 30 } as never; s.items = [plant(variant, 1)]; return plantUptake(s).gN; };
    const k = (1 - 0.3) * 0.7;   // die-off return and the lit-tank share
    expect(one('stem') / k / 0.4).toBeCloseTo(0.006, 5);     // fast, 40 g
    expect(one('sword') / k / 0.8 / 0.5).toBeCloseTo(0.003, 5);   // medium, 80 g, root feeder counts half
    expect(src('research/filtration/research-plant-validation.md')).toMatch(/medium 0\.003/);
  });
  it('N6: with the same animals a WEAKER filter predicts LESS nitrate (unprocessed TAN is not counted)', () => {
    const mk = (f: string) => withF(bare(48, 18, 21, ['oscar', 'oscar', 'oscar']), f);   // beyond the filter's full capacity (not just the 70 % safe line), so TAN goes unprocessed
    const hob = run(false, () => mk('hob')), sump = run(false, () => mk('sump'));
    expect(hob.pct).toBeGreaterThan(100); expect(hob.n.unprocessed).toBeGreaterThan(0);
    expect(hob.n.nitrateMgNPerWeek).toBeLessThan(sump.n.nitrateMgNPerWeek);
  });
  it('N7: only nitrateFailureText is gated on the flag among the UI strings; the "±40 %" caveat is ungated; but the numbers in every line move with the flag', () => {
    expect(src('src/ui/stockSummary.ts').match(/nitrogenV2\(\)/g)?.length).toBe(1);
    expect(src('src/ui/fullnessTile.ts')).not.toMatch(/nitrogenV2/);
    expect(src('src/ui/fullnessTile.ts')).toMatch(/animals ±40 %/);
    expect(run(true, () => bare(48, 18, 21, ['oscar'])).pct).not.toBe(run(false, () => bare(48, 18, 21, ['oscar'])).pct);
  });
});
