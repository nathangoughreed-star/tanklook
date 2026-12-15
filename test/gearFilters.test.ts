// Lane TG step 3: real filters (and the heaters retail kits ship) from data/gear-catalog.json: drawn at their own size and
// colours, picked in the Tech menu, matched to the bundles that ship them, and priced from their listing.
import { describe, expect, it } from 'vitest';
import { FILTER_PRODUCTS, HEATER_PRODUCTS, filterByName, filterProduct, filtersNear, heaterForBundle, listedPrice } from '../src/data/gearCatalog';
import { DEALS, dealAsKit } from '../src/data/deals';
import { sceneFromDeal } from '../src/demand/dealscene';
import { demandOf } from '../src/demand/engine';
import { defaultProfile } from '../src/demand/types';
import { SCENES } from '../src/examples/scenes';
import { gearPicks } from '../src/render/gear3d';
import { GEAR, applyPreset, filterFor, optionCost, parseTech, techOf, withChoice } from '../src/scene/tech';
import { parseScene } from '../src/scene/validate';
import { filterModelPrice } from '../src/demand/pricecurves';

const tankOf = (id: string) => parseScene(JSON.parse(SCENES[id])).scene.tanks[0];
const HEX = /^#[0-9a-f]{6}$/i;

describe('filter catalogue', () => {
  it('every filter has a kind, a body size, a source and a body colour read from a photo', () => {
    expect(FILTER_PRODUCTS.length).toBeGreaterThan(40);
    for (const kind of ['hob', 'canister', 'internal', 'sponge']) expect(FILTER_PRODUCTS.some(f => f.kind === kind), kind).toBe(true);
    for (const f of FILTER_PRODUCTS) {
      expect(f.bodyMm.w * f.bodyMm.d * f.bodyMm.h, f.id).toBeGreaterThan(0);
      expect(f.url, f.id).toMatch(/^https?:\/\//);
      expect(f.colors.body.hex, f.id).toMatch(HEX);
      expect(f.colors.photo, f.id).toMatch(/^https?:\/\//);
    }
    expect(new Set(FILTER_PRODUCTS.map(f => f.id)).size).toBe(FILTER_PRODUCTS.length);
  });
  it('offers products of the kind rated for about this tank, and finds the one a listing names', () => {
    const near = filtersNear('hob', 20);
    expect(near.length).toBeGreaterThan(3);
    expect(near.every(f => f.kind === 'hob' && (f.galMax ?? 99) >= 10)).toBe(true);
    expect(filterByName('AquaClear 20', 'hob')?.id).toBe('aquaclear-20');
    expect(filterByName('Top Fin internal filter', 'internal', 20)?.id).toBe('topfin-if20');
    expect(filterByName('integrated filter', 'internal')).toBeUndefined();
    expect(heaterForBundle('PetSmart Top Fin Bow Front 36', 200)?.id).toBe('topfin-200');
  });
});

describe('a picked filter', () => {
  const S = tankOf('planted'), t = { ...applyPreset(S, 'midplanted') };
  const hob = FILTER_PRODUCTS.find(f => f.kind === t.rows.filter && listedPrice(f))!;
  const T = { ...t, filterProduct: hob.id };
  it('is kept on reload; dropped when unknown or when the filter row changes', () => {
    expect(parseTech(T)?.filterProduct).toBe(hob.id);
    expect(parseTech({ ...T, filterProduct: 'no-such' })?.filterProduct).toBeUndefined();
    expect(withChoice({ ...S, tech: T }, 'filter', 'sponge').filterProduct).toBeUndefined();
  });
  it('sets the flow, is drawn, and its listed price replaces the class price', () => {
    const f = filterFor({ ...S, tech: T }, hob.kind, undefined, hob.id);
    expect(f.product?.id).toBe(hob.id); expect(f.gph).toBe((hob.gph ?? f.model.gph) * f.n);
    expect(gearPicks({ ...S, tech: T }).find(p => p.row === 'filter')?.product).toBe(hob.id);
    const c = optionCost({ ...S, tech: T }, 'filter', hob.kind, { tech: T });
    expect(c.setup.mode).toBeCloseTo(listedPrice(hob)! * f.n, 6);
    // an estimated price is not used: the class price stays
    const guess = FILTER_PRODUCTS.find(f => f.kind === hob.kind && f.priceUsd && !listedPrice(f));
    if (guess) {
      const TG = { ...t, filterProduct: guess.id }, g = filterFor({ ...S, tech: TG }, guess.kind, undefined, guess.id), cg = optionCost({ ...S, tech: TG }, 'filter', guess.kind, { tech: TG });
      expect(cg.setup.mode / g.n).toBeCloseTo(filterModelPrice(g.model)!.mode * (GEAR.filter.modelPriceK?.[g.model.id] ?? 1), 6);
    }
  });
  it('a picked heater with a listed price is priced from it', () => {
    const hp = HEATER_PRODUCTS.find(h => listedPrice(h))!, TH = { ...t, rows: { ...t.rows, heater: 'one' }, heaterProduct: hp.id };
    expect(optionCost({ ...S, tech: TH }, 'heater', 'one', { tech: TH }).setup.mode).toBeCloseTo(listedPrice(hp)!, 6);
  });
});

describe('the examples (no product picked) do not move', () => {
  // Price sweep 2026-11-16: re-pinned at now = 2026-11-16. At the old clock the planted 45 gal tank's Petco sale ($75, list $150, re-checked 2026-11-16) read as not yet live (+$66.10 setup); at a fixed clock the sweep's new prices move no example. Every move here is the clock (price-age widening): setup -$0.20 (iwagumi) to +$1.82 (reef+tech), upkeep within $0.05/mo.
  // PS1 2026-11-02: re-pinned at now = 2026-11-02 (sale pages checked after the old clock read as not live) and with the price sweep: only arid and python moved from it (90 gal tank $349 -> $279.20, -$73.29 setup), every other change is the clock (price-age widening)
  // recorded on origin/main before lane TG step 3 (2026-10-19): as saved, and with their tech made explicit; upkeep and minutes re-blessed 2026-10-21 (lane MW: water changes from the nitrogen budget, new feeding / glass / plant rows); terrarium risk 4.294 -> 4.373 re-blessed 2026-10-26 (lane S231: its light now clears the dome lamp); all four re-blessed 2026-10-21 (lane CB: combined sources moved adult sizes, group minimums and tank minimums); all four re-blessed 2026-10-21 (lane CB: combined sources moved adult sizes, group minimums and tank minimums); reef rows re-blessed 2026-10-22 (lane SN: the turbo snail mass now from Turbo cornutus, its 2 turbos make a little more waste); reef and paludarium risk re-blessed 2026-10-22 (temp-tiers: pairs sharing under 2 °C are a narrow margin now, not a compatibility flag, so their species lose the animal-warning risk points); reef and clownnano +tech re-blessed 2026-10-23 (lane SF: no sump in their filter, so the inferred skimmer is the hang-on one)
  // 2026-10-27 (Nathan: a dry tank's lamps count in the totals): arid +$132 setup +$10.81/mo (dome + UVB); python +$172 (+ its mesh lid) +$10.81/mo;
  // terrarium risk back to 4.294: its tree frogs (warm spot from 28 C) no longer infer a dome (BASK_C 29), so S231 no longer raises their light
  // S240 (2026-10-26, one gear model for a dry tank): the Tech rows are the only dry gear in the totals; before, a dry tank was priced twice (the LT dry:* rows AND the Tech rows), so arid and python drop $131 setup and $10.81 / month; terrarium (tree frogs) takes their dome back from the animals' needs (DRY_NEEDS), so the light is raised again: risk 4.373, upkeep $32.73 (the replacement bulb and tube priced by their own rows)
  // S240b (2026-10-26, Nathan "rec"): a terrarium's stand is its own reptile-stand row (gear:terrarium-stand-48x24, $200 for 48 x 24, scaled by footprint), not the aquarium stand rule by gallons: terrarium +$10.36, rainforest -$37.27, arid -$27.85, python -$27.85 setup
  // Paludarium, terrarium, rainforest and arid re-blessed 2026-10-26 (starter tanks pass their animal checks: one gecko each, three toads with white clouds, a 30 in corner tank for three tree frogs)
  // Stands + PL2 2026-11-16 (C26, clock 2026-11-16): planted +$29.73 and blackwater +$29.72 from SP1 (the real $180 Seapora Roman stand replaces the gallon rule), clownnano +$34.7 from PL1 round 2 (Seapora Empress 24 x 12 stand, TPP $129.99); iwagumi -0.04, betta +0.07, paludarium -0.43 from PL2 refitting the generic gear price curves. Upkeep, minutes and risk unchanged.

  // Price sweep 2026-11-23 (merged 2026-11-26, cac03ff0): clock moved to 2026-11-23, because the sweep re-checked the Petco sales that day and at the old clock the planted 45 gal tank's $75 sale read as not yet live (+$66.14). At the new clock every move is price-age widening: setup -$0.20 (iwagumi) to +$1.82 (reef+tech), upkeep within $0.05/mo; minutes and risk unchanged.
  // FD 2026-11-27: the planted example became the catalog 40 gal breeder (g40b, 902.4 x 445.2 x 400.4 mm, was 914.4 x 457.2 x 406.4): only planted and planted+tech re-pinned on main's numbers.
  // EV1 2026-11-30 (R222): re-pinned on main + CI1 fb45b4c3. Main's own moves (11-30 price sweep, LM1 LED bar risk) are CI1's: iwagumi [1399.306, 35.872, 53.943, 6.696], clownnano setup 1629.971. EV1's example fixes sit on top: lids (reef glass, paludarium mesh, betta glass), +3 otocinclus (iwagumi) and +3 otocinclus +2 amano (planted), betta bowl 15% larger, blackwater ram dropped, clownnano royal gramma + hermit crabs dropped. The iwagumi row's EV1 part is the +3 otocinclus only.
  // EV4 2026-11-30 (R225): re-pinned planted, iwagumi, betta, paludarium, blackwater: the plant check wants plants that fit, so planted + iwagumi run CO2 + ferts (feed 'co2': setup +$198-199, upkeep +$10, minutes +24-28) and every example's light got an explicit wattage that suits its plants (risk and upkeep move with it); betta carpet -> moss, paludarium stem -> sword.
  // QA24: sized skimmer (was flat in-sump row): reef 3673.971 -> 3664.219, clownnano 1606.355 -> 1456.816 (setup only; the skimmer line is the only item that moved)
  // B-20 default flip 2026-12-06 (R314, D4): the unified plant table is the default, so the plants' sourced difficulty (1-3) drives the plant risk term: carpet 2->1, Vallisneria and sword 1->0, hairgrass 2->1. Risk fell for planted 7.246->6.374, iwagumi 5.774->5.019, paludarium 2.699->1.986, terrarium 3.077->1.917, arid 2.842->2.166, blackwater 2.984->2.647; the planted example's carpet no longer reads as a CO2-required plant, so its upkeep and minutes moved by a hair (65.802->65.863, 80.618->81.134), betta by -0.003 and -0.02. Setup unchanged. Old numbers stay under ?traits=0 (test/needs.test.ts etc. are pinned to it).
  const LOCK: Record<string, number[]> = {"planted":[1524.609,65.863,81.134,6.374],"planted+tech":[1549.68,72.255,82.911,6.784],"iwagumi":[1620.933,48.179,82.916,5.019],"iwagumi+tech":[1646.004,45.764,83.998,5.582],"betta":[226.282,7.983,33.939,3.75],"betta+tech":[226.282,5.709,33.457,3.995],"paludarium":[1252.655,35.998,50.382,1.986],"paludarium+tech":[1222.204,27.294,51.665,2.3],"terrarium":[1895.176,35.085,17.43,1.917],"terrarium+tech":[1895.176,35.085,17.43,1.917],"reef":[3664.219,178.672,89.573,6.451],"reef+tech":[3483.378,162.2,98.631,6.624],"rainforest":[1092.852,26.089,30.904,1.73],"rainforest+tech":[1092.852,26.089,30.904,1.73],"arid":[1195.872,24.758,13.569,2.166],"arid+tech":[1195.872,24.758,13.569,2.166],"python":[1465.626,25.464,21.769,1.813],"python+tech":[1465.626,25.464,21.769,1.813],"blackwater":[1225.314,46.653,43.194,2.647],"blackwater+tech":[1225.314,45.912,44.429,2.935],"clownnano":[1456.816,92.427,75.718,5.891],"clownnano+tech":[1385.306,76.371,80.682,6.052]};
  it('setup, upkeep, minutes and risk are unchanged for all 11 examples', () => {
    expect(Object.keys(SCENES).length).toBe(11);
    for (const id of Object.keys(SCENES)) {
      const S = tankOf(id);
      for (const [k, T] of [['', S], ['+tech', { ...S, tech: S.water.on ? techOf(S) : undefined }]] as const) {
        const x = demandOf(T, defaultProfile(), { now: Date.parse('2026-11-23') }).totals;
        expect([x.setupUsd, x.upkeepUsdMo, x.minPerWeek, x.risk].map(v => Math.round(v * 1000) / 1000), id + k).toEqual(LOCK[id + k]);
      }
    }
  });
});

describe('bundles draw their exact gear', () => {
  it('a bundle naming a catalogued filter or brand heater opens with that product', () => {
    let filters = 0, heaters = 0;
    for (const d of DEALS) {
      const S = sceneFromDeal(d)?.tanks[0]; if (!S?.tech) continue;
      const k = dealAsKit(d), fp = k.filter && filterByName(`${k.filter.name ?? ''} ${k.filter.rating ?? ''}`, k.filter.kind);
      const own = S.tech.filters?.[0]?.product; // the bundle's own units (2026-10-20: heaters / filters are lists)
      if (fp) { expect(own, d.id).toBeDefined(); expect(filterProduct(own)?.brand, d.id).toBe(fp.brand); filters++; }
      if (S.tech.heaters?.[0]?.product) heaters++;
    }
    expect(filters).toBeGreaterThanOrEqual(20); expect(heaters).toBeGreaterThanOrEqual(12);
  });
});
