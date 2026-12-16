// The Tech menu (lane TM step 4, 2026-10-19): the owner picks the tank's tech level, Walstad to high-tech planted / SPS
// reef. A presets ladder, then one row per choice (filtration, heating, CO2, ferts, ... salt gear); each option shows its
// expected setup $, $/month (consumables + power at the profile's rate), minutes a week and what it buys, all for THIS
// tank (scene/tech.ts). Hovering or focusing an option previews the change in the four demand numbers. The Lighting
// section sits inside the Tech section (index.html), unchanged. grow.feed follows the CO2 + ferts rows; the Plant care
// slider / Feeding select set those rows back (sync below).
// Heating and Filtration (Nathan 2026-10-20) list the units the tank has, one card each (its name first; a bundle's own
// with its price crossed out), and an Add button: a heater (generic, its watts editable, or any catalogued one), a filter
// (its type, then generic or a catalogued one of that type). Removing the last shows "No heater" / "None (Walstad)".
import { withRoomTempC } from '../scene/brief';
import { genericModelFilterName, genericFilterName, genericHeaterName, genericLightName } from '../scene/genericName';
import { standMisfit } from '../scene/standspace';
import { FACTORS, demandOf } from '../demand/engine';
import { pinnedKit } from '../demand/pinned';
import { gearSwapsFor, swapText } from '../demand/swaps';
import { mean3 as mean } from '../demand/range';
import { defaultProfile, type UserProfile } from '../demand/types';
import { FEED_NAMES, GROW_RATE } from '../scene/growtime';
import type { Store } from '../scene/store';
import {
  ROOM_C, applyPreset, canisterOf, deliveredFlow, feedFor, feedOf, filterFor, filterUnits, heatLoss, offerChiller,
  optionCost, optionDef, presetsFor, pumpFor, REEF_FLOW_X, reefFeedOf, rowsFor, singleFilter, stockCapacity, techOf, tempEvidence, unitCosts, walstadGaps, withChoice,
  reefChecks, rowProduct, sumpLitres, sumpName, sumpOf, SUMP_FILL, sumpDrainDown, sumpTooSmall, type FilterUnit, type SumpSize, type OptionCost, type TechSetup,
} from '../scene/tech';
import { FILTER_PRODUCTS, HEATER_PRODUCTS, hoseLabel, inlineFor, inlineKinds, reefOptionProducts, lightsFor, productName, pumpRatedFor, pumpsFor, type FilterProduct, type HeaterProduct, type LightProduct, type PumpProduct, type ReefProduct } from '../data/gearCatalog';
import { lightProductNote, productOn } from '../scene/lightproduct';
import { TECHS, fixtureOf, lightOutCached, wattsOf } from '../scene/lightout';
import { integratedKit, lockNote, locksOf } from '../scene/integrated';
import { unholdBtn } from './tankPick';
import { type FilterKind } from '../demand/gear';
import { gearCard, defaultTab, ownItemOf, flowText, galText, lenText, wattText, type GearCardSpec, type GearSwapRow, type GearSlider, type GearStat, type GearTab } from './gearCard';
import { GEAR_LIMITS } from '../scene/gearSpec';
import { genericPanel, genericSet } from './genericGearCard';
import { asLibraryGroups, lightGroups, ratedGroups, type GearGroup } from './gearGroups';
import { volume } from '../scene/physics';
import { cToF, fToC, toUnitsTenth } from '../units';
import * as TE from '../scene/techEdit';
import { commitTech, withTech, nextHeaterW, filterModels } from '../scene/techEdit';
import type { TankSetup } from '../scene/types';
import { getSpecies } from '../data/species';
import { holdCheck, measuredCheck, operatingCheck, sharedRange } from '../scene/temprange';
import type { TankModel } from '../data/tanks';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const usd = (v: number) => v >= 100 ? `$${Math.round(v / 5) * 5}` : v >= 10 ? `$${Math.round(v)}` : `$${v.toFixed(v < 1 ? 2 : 1)}`;
const REEF_NAME: Record<string, string> = { low: 'soft corals and mushrooms', ferts: 'up to LPS', co2: 'up to SPS and clams' };
const toF = cToF, fromF = fToC;
const KIND_NAME: Record<string, string> = { sponge: 'sponge filter', internal: 'internal filter', hob: 'hang-on-back filter', canister: 'canister filter', sump: 'sump' };
const BUNDLE_PARTS = ['tank', 'stand', 'lid', 'light', 'filter', 'heater'];
type UnitRow = 'heater' | 'filter';

interface Totals { setup: number; upkeep: number; minutes: number; risk: number }

export function attachTechMenu(store: Store, mount: HTMLElement, o: { profile: () => UserProfile | undefined; /** lane SU: opens the tank-size picker for the sump */ pickSump?: (done: (m: TankModel) => void) => void; /** lane EQ1: opens the My equipment menu at an item ('heater', 'filter', 'light') */ openEquipment?: (item: string) => void }) {
  let open: string | null = null, base: Totals | null = null, baseKey = '';
  /** the Add picker open under Heating / Filtration (for filters: the type picked, then generic or a product) */
  let adding: { row: UnitRow; kind?: string } | null = null;
  /** gear card (lane GM2): the tab the owner opened per card key ('heater|0'). "I own one" (lane GM6) is saved on the unit itself (owned / paidUsd). */
  const tabs = new Map<string, GearTab>();
  /** the ownership of the piece at a card key ('heater|0', 'filter|1', 'light|0'), as the card shows it */
  const ownOf = (key: string): { owned: boolean; paidUsd?: number } => {
    const [row, n] = key.split('|'), S = store.tank;
    const u: { owned?: boolean; paidUsd?: number } | undefined = row === 'light' ? S.light : row === 'heater' ? heatLoss(S, techOf(S)).units[+n] : filterUnits(techOf(S))[+n];
    return { owned: !!u?.owned, ...(u?.owned && u.paidUsd !== undefined ? { paidUsd: u.paidUsd } : {}) };
  };
  const P = () => o.profile() ?? defaultProfile();
  const kwhUsd = () => P().kwhUsd ?? (FACTORS.kwhUsd.lo + FACTORS.kwhUsd.mode + FACTORS.kwhUsd.hi) / 3;
  const fahr = () => store.scene.units === 'in';
  const totals = (S: TankSetup): Totals => { const t = demandOf(S, P(), { kit: pinnedKit(S, store.scene.active, P()) }).totals; return { setup: t.setupUsd, upkeep: t.upkeepUsdMo, minutes: t.minPerWeek, risk: t.risk }; };
  const baseOf = (S: TankSetup) => {
    const k = JSON.stringify([S.tech, S.tank, S.fish.length, S.items.length, S.grow.feed, S.lid, S.water, P()]);
    if (k !== baseKey || !base) { base = totals(withTech(S, techOf(S))); baseKey = k; }
    return base;
  };

  const edit = (fn: (s: TankSetup) => TechSetup) => store.edit(s => commitTech(s, fn)); // lane GV9: rows never touched stay inferred (scene/techEdit.ts)

  // the Plant care slider and the Feeding select write grow.feed: carry it into the CO2 + ferts rows (one source of truth)
  store.subscribe(kind => {
    if (kind === 'view') return;
    const S = store.tank;
    if (S.tech && S.water.on && feedFor(S) !== S.grow.feed)
      queueMicrotask(() => { const s = store.tank; if (s.tech && s.water.on && feedFor(s) !== s.grow.feed) store.edit(x => TE.syncFeed(x), { history: false }); });
    render(); renderLight();
  });
  /** One expected value per figure (Nathan 2026-10-19: no ranges or percentiles shown): the mean of each lo / mode / hi. */
  const range = (c: OptionCost, covered = 0) => {
    const setup = mean(c.setup), mo = mean(c.monthlyUsd), min = mean(c.minutes);
    const set = covered > 0.5 ? `<s title="In the bundle's price">${usd(covered)}</s>${setup - covered > 0.5 ? ` + <b>${usd(setup - covered)}</b>` : ''}` : `<b>${setup <= 0.5 ? '$0' : usd(setup)}</b>`;
    return `<span class="tcost">${set}${c.est ? '<i title="A first guess: no store price researched yet">est</i>' : ''} · ${mo > 0.005 ? usd(mo) + '/mo' : '$0/mo'}${c.kwhMo > 0.05 ? ` <span class="tk">(${c.kwhMo.toFixed(c.kwhMo < 10 ? 1 : 0)} kWh)</span>` : ''} · ${Math.abs(min) < 0.05 ? '0' : (min > 0 ? '' : '−') + Math.abs(min).toFixed(Math.abs(min) < 10 ? 1 : 0)} min/wk</span>`;
  };

  /** "What you get": chips computed from the model for this option on this tank. */
  const chips = (S: TankSetup, row: string, opt: string, c: OptionCost): string => {
    const out: string[] = [], t = withChoice(S, row, opt), def = optionDef(row, opt), chip = (cls: string, txt: string, tip = '') => out.push(`<span class="tchip ${cls}"${tip ? ` title="${esc(tip)}"` : ''}>${esc(txt)}</span>`);
    if (row === 'filter') {
      if (c.turnover !== undefined) chip(c.turnover >= 4 ? 'good' : 'warn', `${c.turnover.toFixed(1)}× / hour`, 'Water through the filter each hour, as a multiple of the tank volume: 4-10× is the usual aim');
      const cap = stockCapacity(S, t);
      chip(cap >= 1 ? 'good' : cap >= 0.8 ? '' : 'warn', `Stocking ${Math.round(cap * 100)} %`, 'How much of a normal stocking this filtration carries (AqAdvisor\'s figure assumes a matched filter)');
    }
    if (row === 'flow' && c.turnover !== undefined) chip(c.turnover >= REEF_FLOW_X.sps ? 'good' : c.turnover >= REEF_FLOW_X.lps ? '' : 'warn', `${c.turnover.toFixed(c.turnover < 10 ? 1 : 0)}× / hour`, `The picked pump's rated flow each hour, as a multiple of the tank volume: about ${REEF_FLOW_X.lps}× holds soft corals and LPS, ${REEF_FLOW_X.sps}× SPS (a rule of thumb; the Corals chip follows it)`);
    if (row === 'co2' || row === 'ferts') {
      const f = feedOf(t);
      chip(f === 'co2' ? 'good' : f === 'ferts' ? '' : 'mute', `Growth: ${FEED_NAMES[f]} (fast growers ×${GROW_RATE[f].fast})`, 'How fast the plants grow with this feeding: stem plants and grass gain most, anubias and ferns hardly notice');
    }
    if (row === 'skimmer' || row === 'flow' || row === 'dosing') {
      const f = reefFeedOf(t, 'low', volume(S.tank).gallons);
      chip(f === 'co2' ? 'good' : f === 'ferts' ? '' : 'mute', `Corals: ${REEF_NAME[f]}`, 'The corals this gear keeps: the lowest of skimmer, water movement and calcium / alkalinity dosing sets it (light still has to match)');
    }
    if (row === 'heater' && opt === 'none') {
      // no heater: the water is modelled from the room (temprange.ts operatingCheck, the plan sheet's own check), never passed on an assumed room
      const ev = tempEvidence({ ...S, tech: { ...t, rows: { ...t.rows, heater: 'none' } } }, false, fahr()), shared = sharedRange([...new Set(S.fish.map(f => f.species))].map(getSpecies).filter((x): x is NonNullable<typeof x> => !!x));
      const k = ev && shared.range && ev.target === undefined ? operatingCheck(shared, ev) : null;
      if (k?.state === 'outside' || k?.state === 'conditional') chip('warn', `${k.state === 'conditional' ? 'If the room is ' : ''}${room(t)} room: outside the shared range${k.state === 'conditional' ? ' (assumed)' : ' (estimate)'}`, k.text);
      else if (k?.state === 'inside') chip('good', `In range at the ${room(t)} room (estimate)`, k.text);
      else if (k) chip('mute', 'Enter the room temperature to check', k.text);
    }
    if (row === 'heater' && opt !== 'none') { const h = heatLoss(S, t); if (h.n) chip('', `${h.n > 1 ? h.n + ' × ' : ''}${h.heater.watts} W, on ${Math.round(h.duty * 100)} % of the time`, `The tank loses about ${Math.round(h.lossW)} W at ${tempTxt(h.targetC)} in a ${tempTxt(h.roomC)} room; sized for a night ${3} °C colder`); }
    if ((def?.risk ?? 0) >= 0.25) chip('warn', 'Harder +', def?.note ?? ''); // small risks (a HOB's 0.1) are not worth a flag
    else if ((def?.risk ?? 0) <= -0.15) chip('good', 'Risk −', def?.note ?? '');
    return out.join('');
  };
  const tempTxt = (c: number) => fahr() ? `${toF(c)} °F` : `${c} °C`;
  const room = (t: TechSetup) => tempTxt(t.roomC ?? ROOM_C);

  // ---- heaters and filters as units
  /** Each unit of `row`: is its price in the pinned bundle's? (the bundle's own unit; all of them when none is flagged) */
  const inBundle = (S: TankSetup, t: TechSetup, row: UnitRow): boolean[] => {
    const us: { kit?: boolean }[] = row === 'heater' ? heatLoss(S, t).units : filterUnits(t), k = pinnedKit(S, store.scene.active, P());
    if (!k || !(k.includes ?? BUNDLE_PARTS).includes(row)) return us.map(() => false);
    const flagged = us.some(u => u.kit);
    return us.map(u => flagged ? !!u.kit : true);
  };
  /** The setup $ of `row` the bundle's price covers. */
  const coveredOf = (S: TankSetup, t: TechSetup, row: string): number => {
    if (row !== 'heater' && row !== 'filter') return 0;
    const k = inBundle(S, t, row);
    if (!k.some(Boolean)) return 0;
    return unitCosts(S, row, { tech: t, kwhUsd: kwhUsd() }).reduce((a, c, i) => a + (k[i] ? mean(c.setup) : 0), 0);
  };
  const filterLabel = (S: TankSetup, u: FilterUnit) => {
    if (u.kind === 'sump') return `Sump · ${sumpTitle(sumpOf(S, true)!)}`;
    const kind = optionDef('filter', u.kind)?.kind;
    if (!kind) return optionDef('filter', u.kind)?.label ?? u.kind;
    const f = filterFor(S, kind, u.model, u.product), n = f.n > 1 ? ` × ${f.n}` : '';
    return f.product ? `${productName(f.product)}${f.product.gph ? ` · ${f.product.gph} gph` : ''}${n}` : `${genericFilterName(S, u)} · ${f.model.gph} gph${f.n > 1 ? ' each' : ''}`;
  };
  /** What a tech-changing button does to the tank's tech ('|'-separated: verb, row or kind, index or product). */
  const candidate = (act: string, S: TankSetup): TechSetup | undefined => {
    const [a, b, c] = act.split('|');
    if (a === 'del') return b === 'heater' ? TE.removeHeater(S, +c) : TE.removeFilter(S, +c);
    if (a === 'addh') return TE.addHeater(S, b || undefined);
    if (a === 'addi') return TE.addReturnInline(S, b);
    if (a === 'deli') return TE.removeReturnInline(S, b);
    if (a === 'addf') return TE.addFilter(S, b, c || undefined);
    if (a === 'sump' && b === 'add') return TE.addSump(S);
    if (a === 'sump' && b === 'del') return TE.removeSump(S);
    if (a === 'fm') return TE.setFilterModel(S, +b, c);
    return undefined;
  };
  const card = (name: string, c: OptionCost | undefined, kit: boolean, del: string, body = '') =>
    `<div class="tunit${kit ? ' kit' : ''}"><div class="tuh"><span class="tun">${name}</span>${del ? `<button type="button" class="tux" data-act="${del}" title="Remove it" aria-label="Remove">×</button>` : ''}</div>`
    + (c ? `<div class="tuc">${range(c, kit ? mean(c.setup) : 0)}${kit ? '<span class="tkit" title="Came with the bundle the tank was started from: its price is in the bundle\'s">in the bundle</span>' : ''}</div>` : '') + body + '</div>';
  const prodBtn = (act: string, label: string, priceUsd?: number, tip = '') => `<button type="button" data-act="${esc(act)}"${tip ? ` title="${esc(tip)}"` : ''}>${esc(label)}${priceUsd ? `<span class="tpp">$${Math.round(priceUsd)}</span>` : ''}</button>`;
  const heaterBtn = (h: HeaterProduct) => prodBtn(`addh|${h.id}`, productName(h), h.priceUsd, `${h.watts} W · ${h.lengthMm} mm long`);
  const heaterOrder = (a: HeaterProduct, b: HeaterProduct) => a.watts - b.watts || productName(a).localeCompare(productName(b));
  const filterOrder = (a: FilterProduct, b: FilterProduct) => (a.gph ?? 0) - (b.gph ?? 0) || productName(a).localeCompare(productName(b));
  /** The add pickers' product buttons, a labelled row per rated range: the ranges that hold this tank open, the rest folded away (none hidden). */
  const pickGroups = <T,>(groups: GearGroup<T>[], btn: (p: T) => string, noun: string): string => {
    const rows = (gs: GearGroup<T>[]) => gs.map(g => `<div class="hint">${esc(g.label)}</div><div class="tstep">${g.items.map(btn).join('')}</div>`).join('');
    const on = groups.filter(g => g.fits), off = groups.filter(g => !g.fits), n = off.reduce((a, g) => a + g.items.length, 0);
    return rows(on) + (off.length ? `<details><summary>${on.length ? `${n} more ${noun}, rated for other tank sizes` : `All ${n} ${noun}`}</summary>${rows(off)}</details>` : '');
  };
  const filterBtn = (p: FilterProduct) => prodBtn(`addf|${p.kind}|${p.id}`, `${productName(p)}${p.gph ? ` · ${p.gph} gph` : ''}`, p.priceUsd, `${p.galMin ?? '?'}-${p.galMax ?? '?'} gal`);

  /** A pump product picker (lane GP) for a gear part (airpump, powerhead, wavemaker): generic by default; a chosen product's price, watts and
   *  flow replace the generic part's, and what the listing rates it for is checked against this tank. */
  const pumpPicker = (S: TankSetup, t: TechSetup, gear: string, label = 'Product'): string => {
    const gal = volume(S.tank).gallons, cur = pumpFor(t, gear), list = pumpsFor(gear, gal), ok = list.filter(p => pumpRatedFor(p, gal) !== false), no = list.filter(p => pumpRatedFor(p, gal) === false);
    const opt = (p: PumpProduct) => `<option value="${p.id}"${p === cur ? ' selected' : ''}>${esc(`${productName(p)} · ${p.watts} W${p.gph ? ` · ${p.gph} gph` : p.airGph ? ` · ${p.airGph} gph of air` : ''} · ${usd(p.priceUsd)}`)}</option>`;
    let html = `<div class="trow2" style="display:block"><label for="pp-${gear}" style="display:block;margin:.4em 0 .15em" title="A real pump from the catalogue (Amazon best sellers, read 2026-10-27): its listed price and watts are used instead of the generic part's. Generic: the sized default">${esc(label)}</label><select id="pp-${gear}" data-pump="${gear}" style="width:100%;max-width:100%;min-width:0"><option value="">Generic (sized to the tank)</option>${ok.length ? `<optgroup label="Rated for this tank, or no range listed">${ok.map(opt).join('')}</optgroup>` : ''}${no.length ? `<optgroup label="Rated for other tank sizes">${no.map(opt).join('')}</optgroup>` : ''}</select></div>`;
    if (cur) {
      const chips: string[] = [], chip = (cls: string, txt: string, tip = '') => chips.push(`<span class="tchip ${cls}"${tip ? ` title="${esc(tip)}"` : ''}>${esc(txt)}</span>`);
      const rated = pumpRatedFor(cur, gal);
      if (rated !== undefined) chip(rated ? 'good' : 'warn', `Rated ${cur.galMin ?? 0}-${cur.galMax ?? '∞'} gal`, `The listing's tank range; this tank holds ${Math.round(gal)} gal`);
      if (cur.gph) chip('', `${cur.gph} gph`, 'Rated flow from the listing');
      if (cur.outlets) chip('', `${cur.outlets} outlet${cur.outlets > 1 ? 's' : ''}`);
      if (cur.depthIn !== undefined) { const water = S.tank.H * S.water.level / 25.4; chip(water > cur.depthIn ? 'warn' : '', `Water depth to ${cur.depthIn} in`, `The listing's depth rating; this tank's water is about ${Math.round(water)} in deep`); }
      if (cur.dB) chip('', `up to ${cur.dB} dB`, 'The loudest figure the listing gives');
      if (cur.controller) chip('good', 'Wave controller');
      html += `<div class="tchips">${chips.join('')}</div>`;
    }
    return html;
  };

  // ---- the gear card (lane GM2): Generic | Library | I own one on each heater, filter and light
  const us = () => fahr();
  const priceTxt = (v?: number) => v ? usd(v) : '';
  const pop = (p?: { evidence: string; seen: string }) => p ? [`${p.evidence} (seen ${p.seen})`] : [];
  /** The swaps shown on a heater or filter card's Library tab (computed only while that tab is open: each one prices a whole scene). */
  const swapsOf = (row: 'heater' | 'filter', i: number): GearSwapRow[] | undefined => tabs.get(`${row}|${i}`) !== 'library' ? undefined
    : gearSwapsFor(store.tank, P(), row, i, { kit: pinnedKit(store.tank, store.scene.active, P()) }, 4).map(w => ({ id: w.toId, name: w.name, change: swapText(w), welfare: w.welfare }));
  const heaterSpec = (i: number, watts: number, productId?: string): GearCardSpec => {
    const key = `heater|${i}`, prod = HEATER_PRODUCTS.find(p => p.id === productId);
    const opt = (p: HeaterProduct) => ({ id: p.id, label: `${productName(p)} · ${p.watts} W${p.priceUsd ? ` · ${usd(p.priceUsd)}` : ''}` });
    const lim = GEAR_LIMITS.heater!.watts!;
    const stats: GearStat[] = prod ? [
      { label: 'Power', value: wattText(prod.watts), est: prod.est?.includes('watts') },
      { label: 'Length', value: lenText(prod.lengthMm, us()), est: prod.est?.includes('lengthMm') },
      ...(prod.galMin || prod.galMax ? [{ label: 'Rated for', value: `${galText(prod.galMin ?? 0, us())}-${prod.galMax ? galText(prod.galMax, us()) : 'up'}` }] : []),
      ...(prod.priceUsd ? [{ label: 'Price', value: priceTxt(prod.priceUsd) }] : []),
    ] : [];
    return {
      key, type: 'heater', tab: defaultTab(!!prod, tabs.get(key)), product: !!prod, ...ownOf(key),
      sliders: [{ stat: 'watts', label: 'Power', min: lim[0], max: lim[1], step: 5, value: watts, show: wattText(watts), unit: ' W', typed: { min: 5, max: 2000 }, tip: 'The heater makes up the heat the tank loses; its length follows its watts' }],
      genericNote: 'A generic heater: its length follows its watts. The check above says whether it holds the tank on a cold night.',
      library: { groups: asLibraryGroups(ratedGroups(HEATER_PRODUCTS, volume(store.tank.tank).gallons, heaterOrder), opt), current: prod?.id, stats, notes: prod ? pop(prod.popularity) : [], link: prod?.url, swaps: swapsOf('heater', i) },
    };
  };
  const filterSpec = (S: TankSetup, i: number, u: FilterUnit): GearCardSpec => {
    const key = `filter|${i}`, kind = optionDef('filter', u.kind)?.kind, prod = FILTER_PRODUCTS.find(p => p.id === u.product && p.kind === u.kind), gal = volume(S.tank).gallons;
    const pool = kind ? filterModels(kind) : [], f = kind ? filterFor(S, kind, u.model, u.product) : undefined, idx = f ? Math.max(0, pool.findIndex(m => m.id === f.model.id)) : 0;
    const opt = (p: FilterProduct) => ({ id: p.id, label: `${productName(p)}${p.gph ? ` · ${flowText(p.gph, us())}` : ''}${p.priceUsd ? ` · ${usd(p.priceUsd)}` : ''}` });
    const labels = pool.map(m => flowText(m.gph, us()));
    const sliders: GearSlider[] = pool.length > 1 ? [{ stat: 'model', label: 'Flow', min: 0, max: pool.length - 1, step: 1, value: idx, show: labels[idx], labels, tip: 'Generic filters come in set sizes: slide to the next size up or down' }] : [];
    const stats: GearStat[] = prod ? [
      ...(prod.gph ? [{ label: 'Flow', value: flowText(prod.gph, us()) }] : []),
      ...(prod.galMin || prod.galMax ? [{ label: 'Rated for', value: `${galText(prod.galMin ?? 0, us())}-${prod.galMax ? galText(prod.galMax, us()) : 'up'}` }] : []),
      ...(prod.watts ? [{ label: 'Power', value: wattText(prod.watts) }] : []),
      ...(prod.priceUsd ? [{ label: 'Price', value: priceTxt(prod.priceUsd) }] : []),
    ] : [];
    return {
      key, type: 'filter', tab: defaultTab(!!prod, tabs.get(key)), product: !!prod, ...ownOf(key), sliders,
      genericNote: pool.length > 1 ? undefined : 'One generic size for this kind.',
      library: { groups: asLibraryGroups(ratedGroups(FILTER_PRODUCTS.filter(p => p.kind === u.kind), gal, filterOrder), opt), current: prod?.id, stats, notes: prod ? pop(prod.popularity) : [], link: prod?.url, swaps: swapsOf('filter', i) },
    };
  };
  /** The light's card: Library = the catalogued lights that fit the length (the select that was here), Generic = its watts. */
  const lightSpec = (S: TankSetup, fits: LightProduct[], cur: LightProduct | undefined, extra: string[]): GearCardSpec => {
    const key = 'light|0', l = S.light, fx = fixtureOf(l), lim = GEAR_LIMITS.light!.watts!, W = wattsOf(S);
    const list = cur && !fits.includes(cur) ? [cur, ...fits] : fits;
    const stats: GearStat[] = cur ? [
      { label: 'Power', value: wattText(cur.watts), est: cur.est?.includes('watts') },
      { label: 'PAR', value: cur.par ? `${cur.par}` : 'not published', est: !cur.par },
      ...(cur.kelvin ? [{ label: 'Colour', value: `${cur.kelvin} K` }] : []),
      { label: 'Size', value: `${lenText(cur.lengthMm, us())} long`, est: ['lengthMm', 'widthMm', 'heightMm'].some(f => cur.est?.includes(f)) },
      ...(cur.priceUsd ? [{ label: 'Price', value: priceTxt(cur.priceUsd) }] : []),
    ] : [];
    const sliders: GearSlider[] = fx === 'flat' || fx === 'tube' || fx === 'pendant' || fx === 'bulb' ? [] : [{ stat: 'watts', label: 'Total power', min: lim[0], max: lim[1], step: 1, value: Math.round(W), show: wattText(W), unit: ' W', typed: { min: 1, max: 1000 }, tip: 'The power of all the lights over the tank together' }];
    return {
      key, type: 'light', tab: defaultTab(!!cur, tabs.get(key)), product: !!cur, ...ownOf(key), sliders,
      genericNote: sliders.length ? 'A generic light: more fixture controls (type, lamp, height, beam) are below.' : 'The power of this fixture is set by its lamps: see the controls below.',
      library: { groups: asLibraryGroups(lightGroups(list), p => ({ id: p.id, label: `${productName(p)} · ${p.watts} W${p.est?.includes('watts') ? ' (est.)' : ''}${p.priceUsd ? ` · ${usd(p.priceUsd)}` : ''}` })), current: cur?.id, stats, notes: [...extra, ...(cur ? pop(cur.popularity) : [])], link: cur?.url },
    };
  };
  /** After a unit of `row` is removed, its later cards' tabs move up one (the owned marks travel with the units). */
  const shiftCards = (row: string, gone: number) => {
    const at = (k: string) => { const [r, n] = k.split('|'); return r === row ? +n : -1; };
    for (const [k, v] of [...tabs]) { const n = at(k); if (n < 0) continue; tabs.delete(k); if (n > gone) tabs.set(`${row}|${n - 1}`, v); }
  };

  /** Heating, opened: a card per heater, or "No heater", and the Add picker. */
  const heaterBody = (S: TankSetup, t: TechSetup, cur: string, c: OptionCost): string => {
    const h = heatLoss(S, t), costs = unitCosts(S, 'heater', { tech: t, kwhUsd: kwhUsd() }), kit = inBundle(S, t, 'heater');
    let html = '<div class="tunits">';
    if (!h.n) html += card('No heater', undefined, false, '', `<span class="tchips">${chips(S, 'heater', 'none', c)}</span>`);
    const nSp = TE.heatSpecialCount(S, t);
    h.units.forEach((u, i) => {
      // a heater built into the filter, or an in-line one on the canister's return (lane IL1): the tank's heater, not a separate one to add or remove here
      if (u.builtIn) { html += card(`Built into ${esc(productName(u.builtIn))}`, undefined, false, '', `<span class="tchips"><span class="tchip good" title="The filter's own heater counts as the tank's heater: no separate heater is added and its price is in the filter's.">${u.watts} W, ${u.builtIn.heater!.minF}-${u.builtIn.heater!.maxF} °F thermostat</span><span class="tchip mute">no separate heater</span></span>`); return; }
      if (u.inline) { html += card(esc(productName(u.inline)), costs[i], false, `deli|${u.inline.id}`, `<span class="tchips"><span class="tchip mute">In-line on the canister's return · ${hoseLabel(canisterOf(S, t)?.hoseIn ?? 0.5)} hose</span><span class="tchip">${u.watts} W</span></span>`); return; }
      const name = u.product ? esc(productName(u.product)) : esc(genericHeaterName(u.watts)), j = i - nSp;
      html += card(name, costs[i], kit[i], `del|heater|${j}`, gearCard(heaterSpec(j, u.watts, u.product?.id)));
    });
    html += '</div>';
    if (h.n) {
      const out: string[] = [];
      out.push(`<span class="tchip${h.totalW < h.needW ? ' warn' : ''}" title="${esc(`The tank loses about ${Math.round(h.lossW)} W at ${tempTxt(h.targetC)} in a ${tempTxt(h.roomC)} room; a cold night (3 °C colder) needs about ${Math.round(h.needW)} W`)}">${h.totalW} W${h.n > 1 ? ' in all' : ''}, on ${Math.round(h.duty * 100)} % of the time</span>`);
      if (h.totalW < h.needW) out.push(`<span class="tchip warn">Short of the ${Math.round(h.needW)} W a cold night needs</span>`);
      const def = optionDef('heater', cur);
      if ((def?.risk ?? 0) >= 0.25) out.push(`<span class="tchip warn" title="${esc(def?.note ?? '')}">Harder +</span>`);
      html += `<span class="tchips">${out.join('')}</span>`;
    }
    if (adding?.row !== 'heater') return html + `<button type="button" class="tadd" data-act="adding|heater">+ Add ${h.n ? 'another' : 'a'} heater</button>`;
    const more = Math.max(h.needW - h.totalW, 0), g = nextHeaterW(S, t), groups = ratedGroups(HEATER_PRODUCTS, volume(S.tank).gallons, heaterOrder);
    html += `<div class="tpick"><div class="hint">${!h.n ? `The tank needs about ${Math.round(h.needW)} W.` : more > 0.5 ? `About ${Math.round(more)} W more for a cold night.` : 'These cover a cold night: another one is a backup.'}</div>`;
    html += `<div class="tstep">${prodBtn('addh|', `Generic ${g} W heater`, undefined, 'A generic heater: set its watts once added')}</div>${pickGroups(groups, heaterBtn, 'heaters')}`;
    return html + '<button type="button" class="tcancel" data-act="adding">Cancel</button></div>';
  };

  /** The canister's return hose (lane IL1): what sits on it in flow order, the flow it takes, and the Add picker (only what fits the hose). */
  const inlineSection = (S: TankSetup, t: TechSetup): string => {
    const d = deliveredFlow(S, t); if (!d) return '';
    let html = `<div class="tinline"><div class="hint">On the return hose (${hoseLabel(d.hoseIn)}), in flow order: heater, CO2 diffuser or reactor.</div>`;
    if (d.items.length) {
      html += '<div class="tunits">' + d.items.map(p => `<div class="tunit"><div class="tuh"><span class="tun">${esc(productName(p))}</span><button type="button" class="tux" data-act="deli|${p.id}" title="Remove it" aria-label="Remove">×</button></div><div class="tuc">${p.priceUsd ? `$${Math.round(p.priceUsd)}${p.est?.includes('priceUsd') ? ' (est.)' : ''}` : ''}</div><span class="tchips"><span class="tchip mute">${inlineKinds[p.kind]}</span><span class="tchip" title="${esc(p.est?.includes('flowLossPct') ? 'An estimate: the maker gives no figure' : 'From the maker')}">−${p.flowLossPct}% flow${p.est?.includes('flowLossPct') ? ' (est.)' : ''}</span><span class="tchip ${p.mistVisible ? 'good' : 'mute'}">${p.kind === 'heater' ? 'out of sight' : p.mistVisible ? 'mist visible in the tank' : 'no bubbles in the tank'}</span>${p.minFlowGph > d.delivered ? `<span class="tchip warn">needs ${p.minFlowGph}+ gph; the canister gives ${Math.round(d.delivered)}</span>` : ''}</span></div>`).join('') + '</div>';
      html += `<span class="tchips"><span class="tchip" title="The canister's rated flow less what the in-line gear takes">${Math.round(d.delivered)} of ${Math.round(d.rated)} gph delivered</span></span>`;
    }
    if (adding?.row === 'filter' && adding.kind === 'inline') {
      const on = new Set(d.items.map(p => p.id)), list = inlineFor(d.hoseIn).filter(p => !on.has(p.id));
      html += '<div class="tpick">';
      for (const k of ['heater', 'diffuser', 'reactor'] as const) {
        const ps = list.filter(p => p.kind === k); if (!ps.length) continue;
        html += `<div class="hint">${inlineKinds[k]}${k === 'heater' ? ' (counts as the tank\'s heater)' : ' (replaces the CO2 kit\'s in-tank diffuser; the regulator and cylinder stay)'}</div><div class="tstep">${ps.map(p => prodBtn(`addi|${p.id}`, `${productName(p)}${p.watts ? ` · ${p.watts} W` : ''}`, p.priceUsd, `${hoseLabel(d.hoseIn)} hose · −${p.flowLossPct}% flow${p.mistVisible ? ' · visible mist' : ''}`)).join('')}</div>`;
      }
      if (!list.length) html += '<div class="hint">Nothing more fits this canister\'s hose.</div>';
      return html + '<button type="button" class="tcancel" data-act="adding">Cancel</button></div></div>';
    }
    return html + `<button type="button" class="tadd" data-act="adding|filter|inline">+ Add in-line gear on the return</button></div>`;
  };

  /** Filtration, opened: a card per filter, or "None (Walstad)", and the Add picker (type, then generic or a product). */
  const filterBody = (S: TankSetup, t: TechSetup, cur: string, c: OptionCost, rowDef: { options: { id: string; label: string }[] }): string => {
    const us = filterUnits(t), costs = unitCosts(S, 'filter', { tech: t, kwhUsd: kwhUsd() }), kit = inBundle(S, t, 'filter');
    let html = '<div class="tunits">';
    if (!us.length) html += card(t.filterless ? 'No filter (Walstad style): needs dense plants, a light stock and some water movement' : 'None (Walstad)', undefined, false, '', `<span class="tchips">${chips(S, 'filter', 'none', c)}</span>`);
    us.forEach((u, i) => {
      
      const turn = costs[i].turnover;
      const body = `<span class="tchips"><span class="tchip mute">${esc(optionDef('filter', u.kind)?.label ?? u.kind)}</span>${turn !== undefined && us.length > 1 ? `<span class="tchip">${turn.toFixed(1)}× / hour</span>` : ''}</span>${u.kind !== 'sump' ? gearCard(filterSpec(S, i, u)) : ''}${u === canisterOf(S, t)?.unit ? inlineSection(S, t) : ''}`;
      html += card(esc(filterLabel(S, u)), costs[i], kit[i], `del|filter|${i}`, body);
    });
    html += '</div>';
    if (us.length) html += `<span class="tchips">${chips(S, 'filter', cur, c)}</span>`;
    if (adding?.row !== 'filter') return html + `<button type="button" class="tadd" data-act="adding|filter">+ Add ${us.length ? 'more ' : ''}filtration</button>`;
    if (adding.kind === 'inline') return html; // the in-line picker is in the canister's card (lane IL1)
    html += '<div class="tpick">';
    if (!adding.kind) {
      html += '<div class="hint">What kind?</div>';
      for (const op of rowDef.options) {
        if (op.id === 'none') continue;
        const oc = optionCost(S, 'filter', op.id, { tech: singleFilter(t, { kind: op.id }), kwhUsd: kwhUsd() });
        html += `<button type="button" class="topt" data-act="${op.id === 'sump' ? 'sump|add' : `adding|filter|${op.id}`}"><span class="tol">${esc(op.label)}</span>${range(oc)}</button>`;
      }
      return html + '<button type="button" class="tcancel" data-act="adding">Cancel</button></div>';
    }
    const k = adding.kind, gal = volume(S.tank).gallons, groups = ratedGroups(FILTER_PRODUCTS.filter(p => p.kind === k), gal, filterOrder);
    const gen = filterFor(S, optionDef('filter', k)!.kind as FilterKind);
    html += `<div class="hint">${esc(optionDef('filter', k)?.label ?? k)}: generic, or one we have modelled</div>`;
    html += `<div class="tstep">${prodBtn(`addf|${k}|`, `${genericModelFilterName(gen.model, gal)} · ${gen.model.gph} gph${gen.n > 1 ? ` × ${gen.n}` : ''}`, undefined, 'Sized for this tank; step it smaller or larger once added')}</div>${pickGroups(groups, filterBtn, `${KIND_NAME[k]}s`)}`;
    return html + '<button type="button" class="tcancel" data-act="adding|filter">Back</button></div>';
  };

  // ---- the sump (lane SU, Nathan 2026-10-22): a second tank under the display, sized from the tank presets or a custom size
  const lenIn = (mm: number) => `${toUnitsTenth(mm, fahr() ? 'in' : 'cm')}`;
  /** "20 gal high tank, 39 L of water"; a custom size in the viewer's units. */
  const sumpTitle = (z: SumpSize) => z.model ? sumpName(z) : `${lenIn(z.L)} × ${lenIn(z.D)} × ${lenIn(z.H)} ${fahr() ? 'in' : 'cm'} tank, ${Math.round(z.L * z.D * z.H / 1e6 * SUMP_FILL)} L of water`;
  const sumpRow = (S: TankSetup, t: TechSetup): string => {
    const z = sumpOf(S), miss = z ? standMisfit(S, z) : [], isOpen = open === 'sump', c = z ? optionCost(S, 'filter', 'sump', { tech: singleFilter(t, { kind: 'sump' }), kwhUsd: kwhUsd() }) : undefined;
    let html = `<div class="trow${isOpen ? ' open' : ''}" data-row="sump"><button type="button" class="thead" aria-expanded="${isOpen}"><span class="tlab">Sump</span><span class="tcur">${z ? esc(sumpTitle(z)) : 'None'}${miss.length ? ' <b class="bad">Won’t fit in the stand</b>' : ''}</span>${c ? '<span class="tcost" title="The sump tank, its plumbing and the return pump are priced in the Filtration row">in Filtration</span>' : ''}</button>`;
    if (!isOpen) return html + '</div>';
    html += '<div class="topts">';
    
    if (!z) return html + `<div class="hint">A second tank in the stand: the display drains into it and a return pump sends the water back. It hides the heater and skimmer and adds its water to the system.</div><button type="button" class="tadd" data-act="sump|add">+ Add a sump</button></div></div>`;
    const u = fahr() ? 'in' : 'cm', water = sumpLitres(S);
    const size = ['L', 'D', 'H'].map(k => `<input type="number" data-sz="${k}" min="1" step="${fahr() ? 0.5 : 1}" value="${lenIn(z[k as 'L' | 'D' | 'H'])}" aria-label="${{ L: 'Length', D: 'Depth', H: 'Height' }[k]}" title="${{ L: 'Length', D: 'Depth (front to back)', H: 'Height' }[k]}">`).join(' × ');
    const body = `<div class="tsz" title="Inside size; type to make it a custom size">${z.model ? 'Inside' : 'Custom, inside'} ${size} ${u}</div>`
      + `<span class="tchips"><span class="tchip good" title="${esc(`Its water dilutes the waste with the display's (run ${Math.round(SUMP_FILL * 100)} % full: the rest is room for what drains down when the pump stops). It adds no swimming room.`)}">+${Math.round(water)} L of water</span></span>`
      + `<div class="tstep"><button type="button" data-act="sump|pick">Pick a size…</button></div>`;
    // lane SF (Nathan 2026-10-26): a sump that does not fit inside the stand says so (and is not drawn under the tank)
    if (miss.length) {
      const u = fahr() ? ' in' : ' cm', both = (k: 'size' | 'room') => miss.map(x => `${lenIn(x[k])}${u} ${x.side}`).join(' and ');
      html += `<div class="hint bad"><b>Won’t fit in the stand: this sump is ${both('size')}; the ${S.stand.style === 'cabinet' || S.stand.style === 'custom' ? 'cabinet' : 'stand'} is ${both('room')} inside.</b> Pick a smaller sump, or a longer stand. The sump is not drawn under the tank until it fits.</div>`;
    }
    // lane SF: no fixed minimum; a sump that cannot hold what drains down when the power goes says so
    if (sumpTooSmall(S)) { const v = (l: number) => fahr() ? `${(l / 3.785).toFixed(1)} gal` : `${l.toFixed(1)} L`, room = z.L * z.D * z.H / 1e6 * (1 - SUMP_FILL);
      html += `<div class="hint warn">Too small: when the power goes, about ${v(sumpDrainDown(S))} drains down from the display and this sump has room for ${v(room)}. Pick a bigger sump.</div>`; }
    html += `<div class="tunits">${card(esc(sumpTitle(z)), c, false, 'sump|del', body)}</div><div class="hint">Sump tank, plumbing and return pump: part of the Filtration total above, not added again.</div>`;
    return html + `<div class="hint">${esc(optionDef('filter', 'sump')?.note ?? '')}</div></div></div>`;
  };

  // ---- reef / planted gear (lane GX, 2026-10-27): a real skimmer, UV, CO2 kit, ATO or chiller picked from the catalogue
  /** One product's specs as read from its listing, and what was not readable. */
  const specText = (p: ReefProduct): string => {
    const q = p as ReefProduct & Record<string, unknown>, bits: string[] = [];
    if (q.kind) bits.push(String(q.kind === 'hob' ? 'hang-on' : q.kind === 'sump' ? 'in-sump' : q.kind === 'surface' ? 'surface skimmer' : q.kind));
    if (q.hp) bits.push(`${q.hp} HP`);
    if (q.ratedGal) bits.push(`rated ${q.ratedGal} gal`);
    if (q.galMin || q.galMax) bits.push(`for ${q.galMin ?? 0}-${q.galMax ?? '?'} gal`);
    if (q.gph) bits.push(`${q.gph} gph`);
    if (p.watts !== undefined) bits.push(`${p.watts} W${p.est?.includes('watts') ? ' (pump only)' : ''}`);
    if (q.sensors) bits.push(`${q.sensors} sensors`);
    if (q.pump) bits.push(String(q.pump));
    if (q.coolF) bits.push(`cools ${(q.coolF as number[]).join('-')} °F`);
    if (q.dropF) bits.push(`drops ${([] as number[]).concat(q.dropF as number | number[]).join('-')} °F`);
    if (q.cartridgeG) bits.push(`${q.cartridgeG} g cartridge, up to ${q.lastsDays} days`);
    if (q.stages) bits.push(`${q.stages}-stage`);
    return bits.join(' · ');
  };
  const reefPicker = (S: TankSetup, t: TechSetup, row: string, opt: string): string => {
    const list = reefOptionProducts(row, opt);
    if (!list.length) return '';
    const cur = rowProduct(t, row, opt), label = (p: ReefProduct) => `${productName(p)}${p.priceUsd ? ` · ${usd(p.priceUsd)}` : ''}`;
    let h = `<div class="row"><label for="rp-${row}" title="A real product from the catalogue (Amazon listings read 2026-10-27): its price, watts and size checks replace the generic part's">Product</label><select id="rp-${row}" class="span2" data-prod="${row}"><option value="">Generic</option>${list.map(p => `<option value="${p.id}"${p === cur ? ' selected' : ''}>${esc(label(p))}</option>`).join('')}</select></div>`;
    if (!cur) return h;
    const chk = reefChecks(S, t).filter(c => c.row === row).map(c => `<span class="tchip ${c.level === 'warn' ? 'warn' : 'mute'}">${esc(c.text)}</span>`).join('');
    return h + `<div class="tunit"><div class="tuh"><span class="tun">${esc(productName(cur))}</span></div><div class="hint">${esc(specText(cur))}${cur.note ? `. ${esc(cur.note)}` : ''}</div>`
      + (cur.needSpec?.length ? `<div class="hint">Not stated on the listing: ${esc(cur.needSpec.join(', '))}.</div>` : '')
      + (chk ? `<span class="tchips">${chk}</span>` : '')
      + (cur.popularity ? `<div class="hint">${esc(cur.popularity.evidence)} (seen ${esc(cur.popularity.seen)})</div>` : '')
      + `<div class="hint"><a href="${esc(cur.url)}" target="_blank" rel="noopener">Listing</a></div></div>`;
  };

  const delta = (d: Totals, b: Totals) => {
    const part = (v: number, f: (x: number) => string, cut: number) => Math.abs(v) < cut ? '<span class="tz">±0</span>' : `<span class="${v > 0 ? 'tup' : 'tdn'}">${v > 0 ? '+' : '−'}${f(Math.abs(v))}</span>`;
    return `Setup ${part(d.setup - b.setup, usd, 1)} · Monthly ${part(d.upkeep - b.upkeep, v => usd(v), 0.05)} · Time ${part(d.minutes - b.minutes, v => `${v.toFixed(v < 10 ? 1 : 0)} min/wk`, 0.05)} · Difficulty ${part(d.risk - b.risk, v => v.toFixed(1), 0.05)}`;
  };

  /** The wet tank's head: presets, room temperature, heat loss and the warnings. */
  const wetHead = (S: TankSetup, t: TechSetup) => {
    const presets = presetsFor(S), h = heatLoss(S, t);
    const shownPreset = S.tech ? (t.preset ?? 'custom') : '';
    let html = `<div class="tpre" role="group" aria-label="Tech presets">${presets.map(p => `<button type="button" data-pre="${p.id}" class="${shownPreset === p.id ? 'on' : ''}">${esc(p.label)}</button>`).join('')}<span class="tcustom">${shownPreset === 'custom' ? 'Custom' : !S.tech ? 'Not set: the usual gear for this tank' : ''}</span></div>`;
    html += `<div class="trow2"><label for="tRoom" title="Where the tank stands: the heater makes up the difference to the tank temperature, and with no heater the water follows the room">Room temperature</label><input id="tRoom" type="number" step="${fahr() ? 1 : 0.5}" value="${fahr() ? toF(t.roomC ?? ROOM_C) : t.roomC ?? ROOM_C}"><span>${fahr() ? '°F' : '°C'}</span></div>`;
    const tv = (c?: number) => c === undefined ? '' : String(fahr() ? toF(c) : c);
    html += `<div class="trow2"><label for="tTarget" title="The water temperature this tank is meant to run at, whatever holds it (heater, cooling or the room). Checked against the shared range of its animals; empty = not set">Target water temperature</label><input id="tTarget" type="number" step="${fahr() ? 1 : 0.5}" placeholder="not set" value="${tv(t.targetC)}"><span>${fahr() ? '°F' : '°C'}</span></div>`;
    html += `<div class="trow2"><label for="tMeasured" title="An existing tank: the water temperature you measured. Checked as it is; empty = none">Measured water temperature</label><input id="tMeasured" type="number" step="${fahr() ? 1 : 0.5}" placeholder="optional" value="${tv(t.measuredC)}"><span>${fahr() ? '°F' : '°C'}</span></div>`;
    html += `<div class="hint">Tank ${tempTxt(h.targetC)} (${t.targetC !== undefined ? 'your target' : 'what its animals agree on; set a target above'}). ${h.lossW > 0.5 ? `It loses about ${Math.round(h.lossW)} W through ${(h.wallM2 + h.floorM2).toFixed(2)} m² of glass and ${h.surfaceM2.toFixed(2)} m² of ${S.lid === 'open' ? 'open ' : ''}water surface${sumpOf(S) ? ' (the sump included)' : ''}.` : h.coolW > 0.5 ? `The room is warmer than the tank: ${Math.round(h.coolW)} W to take out.` : 'The room holds it there: no heat needed.'}</div>`;
    const warn: string[] = [];
    if (t.rows.filter === 'none' || shownPreset === 'walstad') warn.push(...walstadGaps(S));
    // the same temperature checks as the plan sheet (temprange.ts): the target or the modelled unheated water, holding it, a measurement
    const shared = sharedRange([...new Set(S.fish.map(f => f.species))].map(getSpecies).filter((x): x is NonNullable<typeof x> => !!x)), ev = tempEvidence(S, undefined, fahr());
    if (ev && shared.range) for (const k of [operatingCheck(shared, ev), holdCheck(ev), measuredCheck(shared, ev)]) if (k && (k.state === 'outside' || k.state === 'conditional')) warn.push(`${k.text}.`);
    if (offerChiller(S) && t.rows.chiller !== 'chiller') warn.push(`The room (${room(t)}) is warmer than the tank should be (${tempTxt(h.targetC)}): a chiller, or a cooler room.`);
    for (const c of reefChecks(S, t)) if (c.level === 'warn') warn.push(c.text);
    if (t.rows.co2 === 'pressurized' && t.rows.air === 'airstone') warn.push('An airstone running by day blows off the injected CO2: put it on a timer for the night.');
    if (warn.length) html += `<div class="hint why">${warn.map(esc).join('<br>')}</div>`;
    return html;
  };

  function render() {
    const S = store.tank, t = techOf(S), rows = rowsFor(S);
    const dry = !S.water.on;
    let html = '';
    // a dry tank: one gear model (S240, 2026-10-26): these rows are what the totals price and what is drawn, whichever path made the tank
    if (dry) html += '<div class="hint">A terrarium: heat, thermostat, UVB, gauge, misting and a timer. Each is priced in the totals and drawn on the tank. Drag a lamp or the mister anywhere on the top while this menu is open.</div>';
    else html += wetHead(S, t);
    const all = rows.map(r => optionCost(S, r.id, t.rows[r.id] ?? 'none', { tech: t, kwhUsd: kwhUsd() })), sum = (f: (c: OptionCost) => { lo: number; mode: number; hi: number }) => all.reduce((a, c) => ({ lo: a.lo + f(c).lo, mode: a.mode + f(c).mode, hi: a.hi + f(c).hi }), { lo: 0, mode: 0, hi: 0 });
    html += `<div class="ttot"><span>All this gear</span>${range({ ...all[0], setup: sum(c => c.setup), monthlyUsd: sum(c => c.monthlyUsd), minutes: sum(c => c.minutes), kwhMo: all.reduce((a, c) => a + c.kwhMo, 0), est: all.some(c => c.est) }, dry ? 0 : coveredOf(S, t, 'heater') + coveredOf(S, t, 'filter'))}</div>`;
    html += `<div class="tprev" aria-live="polite"></div>`;
    for (const r of rows) {
      if (r.id === 'chiller' && !offerChiller(S) && t.rows.chiller !== 'chiller') continue;
      if (r.qol && !rows.some(x => x.qol && x.id !== r.id && rows.indexOf(x) < rows.indexOf(r))) html += '<div class="hint" style="margin-top:.6em"><b>Quality of life</b>: gear that takes chores off your hands, for a price.</div>';
      const cur = t.rows[r.id] ?? 'none', def = optionDef(r.id, cur), c = optionCost(S, r.id, cur, { tech: t, kwhUsd: kwhUsd() });
      let name = def?.label ?? cur;
      if (r.id === 'filter' && cur === 'none' && t.filterless) name = 'No filter (Walstad style)';
      // heaters and filters: the units by name (Nathan 2026-10-20: "Top Fin Submersible Heater 50 W" readily seen)
      if (r.id === 'heater' && cur !== 'none') name = heatLoss(S, t).units.map(u => u.product ? productName(u.product) : genericHeaterName(u.watts)).join(' + ');
      if (r.id === 'filter' && cur !== 'none') name = filterUnits(t).map(u => filterLabel(S, u)).join(' + ');
      { const rp = rowProduct(t, r.id, cur); if (rp) name = productName(rp); }
      html += `<div class="trow${open === r.id ? ' open' : ''}" data-row="${r.id}"><button type="button" class="thead" aria-expanded="${open === r.id}"><span class="tlab">${esc(r.label)}</span><span class="tcur">${esc(name)}</span>${range(c, coveredOf(S, t, r.id))}</button>`;
      // an integrated kit's own filter (or heater): shown, not opened (scene/integrated.ts)
      if ((r.id === 'filter' && locksOf(S)?.filter) || (r.id === 'heater' && locksOf(S)?.heater)) { html += `<div class="hint">${esc(lockNote(S, r.id))}${unholdBtn(r.id)}</div></div>`; continue; }
      if (open === r.id && (r.id === 'heater' || r.id === 'filter')) {
        html += `<div class="topts">${r.id === 'heater' ? heaterBody(S, t, cur, c) : filterBody(S, t, cur, c, r)}${def?.note ? `<div class="hint">${esc(def.note)}</div>` : ''}${r.id === 'filter' && filterUnits(t).some(u => u.kind === 'sponge') ? pumpPicker(S, t, 'airpump', 'Air pump for the sponge') : ''}</div></div>`;
        if (r.id === 'filter') html += sumpRow(S, t);
        continue;
      }
      if (open === r.id) {
        html += '<div class="topts">';
        for (const op of r.options) {
          const oc = optionCost(S, r.id, op.id, { tech: t, kwhUsd: kwhUsd() });
          html += `<button type="button" class="topt${op.id === cur ? ' on' : ''}" data-opt="${op.id}" aria-pressed="${op.id === cur}"${op.note ? ` title="${esc(op.note)}"` : ''}><span class="tol">${esc(op.label)}</span>${range(oc)}<span class="tchips">${chips(S, r.id, op.id, oc)}</span></button>`;
        }
        html += reefPicker(S, t, r.id, cur) + genericPanel(r.id, cur);
        if (def?.note) html += `<div class="hint">${esc(def.note)}</div>`;
        const pg = r.id === 'air' ? 'airpump' : r.id === 'flow' ? def?.parts[0] : undefined;
        if (pg && cur !== 'none') html += pumpPicker(S, t, pg, r.id === 'air' ? 'Air pump' : pg === 'wavemaker' ? 'Wavemaker' : 'Powerhead');
        html += '</div>';
      }
      html += '</div>';
      if (r.id === 'filter') html += sumpRow(S, t);
    }
    mount.innerHTML = html;
  }

  const prev = () => mount.querySelector<HTMLElement>('.tprev');
  const preview = (row: string | undefined, opt: string | undefined) => {
    const el = prev(); if (!el) return;
    const S = store.tank;
    if (!row || !opt) { el.innerHTML = ''; return; }
    const b = baseOf(S), d = totals(withTech(S, withChoice(S, row, opt)));
    el.innerHTML = `<div><b>If picked:</b> ${delta(d, b)}</div>`;
  };
  const techPreview = (tech: TechSetup) => { const el = prev(); if (el) el.innerHTML = `<div><b>If picked:</b> ${delta(totals(withTech(store.tank, tech)), baseOf(store.tank))}</div>`; };
  const presetPreview = (id: string | undefined) => {
    const el = prev(); if (!el) return;
    const S = store.tank;
    if (!id) { el.innerHTML = ''; return; }
    el.innerHTML = `<div><b>${esc(presetsFor(S).find(p => p.id === id)?.label ?? id)}:</b> ${delta(totals(withTech(S, applyPreset(S, id))), baseOf(S))}</div>`;
  };
  const optOf = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-opt]');
  const preOf = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-pre]');
  const actOf = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  const over = (e: Event) => {
    const op = optOf(e), pre = preOf(e), act = actOf(e), cand = act && candidate(act.dataset.act!, store.tank);
    if (cand) techPreview(cand);
    else if (op) preview(op.closest<HTMLElement>('[data-row]')?.dataset.row, op.dataset.opt);
    else if (pre) presetPreview(pre.dataset.pre);
  };
  const out = (e: Event) => { if (optOf(e) || preOf(e) || actOf(e)) preview(undefined, undefined); };
  mount.addEventListener('mouseover', over); mount.addEventListener('focusin', over);
  mount.addEventListener('mouseout', out); mount.addEventListener('focusout', out);
  mount.addEventListener('click', e => {
    const el = e.target as HTMLElement, rowEl = el.closest<HTMLElement>('[data-row]'), row = rowEl?.dataset.row;
    const pre = el.closest<HTMLElement>('[data-pre]');
    if (pre) { edit(s => TE.pickPreset(s, pre.dataset.pre!)); return; }
    const lk = locksOf(store.tank);
    if (el.closest('.thead') && row && ((row === 'filter' && lk?.filter) || (row === 'heater' && lk?.heater))) return;
    if (el.closest('.thead') && row) { open = open === row ? null : row; adding = null; render(); return; }
    const gt = el.closest<HTMLElement>('[data-gc-tab]')?.dataset.gcTab;
    if (gt) { const cut = gt.lastIndexOf('|'); tabs.set(gt.slice(0, cut), gt.slice(cut + 1) as GearTab); render(); lightKey = ''; renderLight(); return; }
    const ownOpen = el.closest<HTMLElement>('[data-gc-own-open]')?.dataset.gcOwnOpen;
    if (ownOpen) { o.openEquipment?.(ownItemOf(ownOpen)); return; }
    const swap = el.closest<HTMLElement>('[data-gc-swap]')?.dataset.gcSwap;
    if (swap) { const cut = swap.lastIndexOf('|'); pickProduct(swap.slice(0, cut), swap.slice(cut + 1)); return; }
    const tune = el.closest<HTMLElement>('[data-gc-tune]')?.dataset.gcTune;
    if (tune) { tuneAsGeneric(tune); return; }
    const act = el.closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act) {
      const [a, b, c] = act.split('|');
      if (a === 'del') shiftCards(b, +c);
      if (a === 'adding') { adding = b ? { row: b as UnitRow, ...(c ? { kind: c } : {}) } : null; render(); return; }
      if (a === 'addh' || a === 'addf') adding = null;
      if (a === 'sump' && b === 'pick') { o.pickSump?.(m => edit(s => TE.pickSump(s, m))); return; }
      if (a === 'sump' && b === 'add') { open = 'sump'; adding = null; }
      if (candidate(act, store.tank)) edit(s => candidate(act, s)!);
      return;
    }
    const op = el.closest<HTMLElement>('[data-opt]');
    if (op && row) { edit(s => TE.pickRowOption(s, row, op.dataset.opt!)); return; }
  });
  /** A library product chosen for the piece at card `key` (the select, or a swap button): its owned mark stays. */
  const pickProduct = (key: string, id: string) => {
    const [row, n] = key.split('|'), i = +n;
    tabs.set(key, 'library');
    if (row === 'heater') edit(s => TE.pickHeaterProduct(s, i, id));
    else if (row === 'filter') edit(s => TE.pickFilterProduct(s, i, id));
    else if (row === 'light') { lightKey = ''; store.edit(s => TE.pickLightProduct(s, id)); }
  };
  /** A gear card control changed (heater, filter or light): true when it was one. */
  const gearChange = (el: HTMLInputElement): boolean => {
    if (el.dataset.gcPick !== undefined) { if (el.value) pickProduct(el.dataset.gcPick, el.value); return true; } // a library product; empty = no change
    if (el.dataset.gc !== undefined) { // a slider or number box (generic stats)
      const [row, n] = el.dataset.gc.split('|'), i = +n, v = +el.value, stat = el.dataset.gcStat;
      if (el.value === '' || !isFinite(v)) return true;
      if (genericSet(el.dataset.gc, stat!, v)) { render(); return true; }
      if (row === 'heater' && stat === 'watts') edit(s => TE.setHeaterWatts(s, i, v));
      else if (row === 'filter' && stat === 'model') edit(s => TE.setFilterSize(s, i, v));
      else if (row === 'light' && stat === 'watts') { lightKey = ''; store.edit(s => TE.setLightWatts(s, v)); }
      return true;
    }
    return false;
  };
  /** "Tune as generic...": a library product becomes a generic with its numbers (the product name is dropped). */
  const tuneAsGeneric = (key: string) => {
    const [row, n] = key.split('|'), i = +n;
    tabs.set(key, 'generic');
    if (row === 'heater') edit(s => TE.tuneHeater(s, i));
    else if (row === 'filter') edit(s => TE.tuneFilter(s, i));
    else if (row === 'light') { store.edit(s => TE.tuneLight(s)); lightKey = ''; }
    render(); renderLight();
  };
  const slideLabel = (e: Event) => { // a gear card slider: the label follows the thumb; the edit lands on release (change)
    const el = e.target as HTMLInputElement;
    if (el.dataset.gc === undefined || el.type !== 'range') return;
    const val = el.parentElement?.querySelector('.gc-val'), labels = el.dataset.gcLabels ? JSON.parse(el.dataset.gcLabels) as string[] : undefined;
    if (val) val.textContent = labels ? labels[+el.value] : `${el.value}${el.dataset.gcUnit ?? ''}`;
  };
  mount.addEventListener('input', slideLabel);
  mount.addEventListener('change', e => {
    const el = e.target as HTMLInputElement;
    if (gearChange(el)) return;
    if (el.dataset.pump) { // a pump product (or generic: empty)
      const gear = el.dataset.pump, id = (el as unknown as HTMLSelectElement).value;
      edit(s => TE.setPump(s, gear, id));
      return;
    }
    if (el.dataset.prod) { // a catalogue product for a reef / planted row (lane GX); empty = the generic part
      const row = el.dataset.prod, id = el.value;
      edit(s => TE.setRowProduct(s, row, id));
      return;
    }
    if (el.dataset.hw !== undefined) { // a generic heater's watts
      const i = +el.dataset.hw, w = Math.round(+el.value);
      if (el.value !== '' && isFinite(w)) edit(s => TE.setHeaterWatts(s, i, w));
      return;
    }
    if (el.dataset.sz) { // a custom sump size, in the viewer's units
      const v = +el.value, k = el.dataset.sz as 'L' | 'D' | 'H';
      if (el.value !== '' && isFinite(v) && v > 0) edit(s => TE.setSumpSide(s, k, v, fahr() ? 'in' : 'cm'));
      return;
    }
    if ((el.id === 'tTarget' || el.id === 'tMeasured') && (el.value === '' || isFinite(+el.value))) { // empty clears it
      const key = el.id === 'tTarget' ? 'targetC' : 'measuredC';
      edit(s => TE.setWaterTemp(s, key, el.value, fahr(), fromF));
      return;
    }
    if (el.id !== 'tRoom' || !isFinite(+el.value) || el.value === '') return;
    const c = Math.min(40, Math.max(0, fahr() ? fromF(+el.value) : +el.value));
    // P5: the room is stored once, in the brief; any old tech.roomC of this tank goes with it
    store.edit(s => { s.brief = withRoomTempC(s.brief, c); if (s.tech?.roomC !== undefined) { const { roomC: _r, ...rest } = s.tech; s.tech = rest; } });
  });
  // ---- Lighting (2026-10-20, Nathan: the best-selling lights modelled as the real products): a catalogued light that fits
  // the tank's length (its brackets' range), or the generic fixture set by the controls below. A product sets the fixture,
  // its lamp and its watts; with no PAR published the light model's estimate from those watts stands, and the card says so.
  const lightMount = document.getElementById('lProduct');
  const MOUNT_NAME: Record<LightProduct['mount'], string> = {
    bar: 'slim bar on extendable brackets resting on the rim', 'rim-legs': 'slab on two clip legs on the rim',
    gooseneck: 'disc on a gooseneck clamp', submersible: 'submersible stick on suction cups', lid: 'low-profile bar lying on the glass lid',
    hanging: 'compact fixture on a rim arm or hanging kit',
  };
  let lightKey = '';
  function renderLight() {
    if (!lightMount) return;
    const S = store.tank, l = S.light, cur = productOn(l), inch = (mm: number) => Math.round(mm / 25.4), o = cur ? lightOutCached(S) : null;
    const kitLight = locksOf(S)?.light ? integratedKit(S) : undefined;
    const key = JSON.stringify([S.lid, S.tank.L, cur?.id, o && Math.round(o.mean), store.scene.units, kitLight?.id, l.watts, l.type, l.tech, tabs.get('light|0'), JSON.stringify(ownOf('light|0'))]);
    if (key === lightKey) return;
    lightKey = key;
    if (kitLight) { // an integrated kit has its own light: no catalogue to pick from
      const t = TECHS[l.tech ?? kitLight.light.tech];
      lightMount.innerHTML = `<div class="tunit"><div class="tuh"><span class="tun">${esc(kitLight.name)}: its own light</span></div><div class="hint">${l.watts ?? kitLight.light.watts ?? '?'} W ${esc(t?.label ?? 'LED')}${kitLight.light.spec === 'published' ? '' : ' (from the listing)'}. ${esc(lockNote(S, 'light'))}${unholdBtn('light')}</div></div>`;
      return;
    }
    if (S.lid === 'hood') { lightMount.innerHTML = '<div class="hint">The hood holds its own lamps: take the hood off (Lid) to fit one of the catalogued lights.</div>'; return; }
    const fits = lightsFor(S.tank.L), notes: string[] = [];
    if (!fits.length) notes.push(`No catalogued light fits a ${Math.round(S.tank.L)} mm (${inch(S.tank.L)} in) long tank: the generic fixture below.`);
    if (cur) {
      const sz = ['lengthMm', 'widthMm', 'heightMm'].some(f => cur.est?.includes(f)) ? ' (size estimated)' : '';
      const fit = cur.mount === 'bar' || cur.mount === 'rim-legs' ? `, fits ${inch(cur.fitMinMm)}-${inch(cur.fitMaxMm)} in tanks` : '';
      const par = o ? ` About ${Math.round(o.mean)} PAR on the substrate here (${cur.par ? 'scaled to the published figure' : 'estimated'}).` : '';
      notes.push(`${cur.lengthMm} × ${cur.widthMm} × ${cur.heightMm} mm ${MOUNT_NAME[cur.mount]}${fit}${sz}. ${lightProductNote(cur)}${par}`);
      if (cur.controller) notes.push(`Controller: ${cur.controller}`);
    }
    lightMount.innerHTML = `<div class="tunit"><div class="tuh"><span class="tun">${esc(cur ? productName(cur) : genericLightName(S))}</span></div>${gearCard(lightSpec(S, fits, cur, notes))}</div>`;
  }
  lightMount?.addEventListener('change', e => { gearChange(e.target as HTMLInputElement); });
  lightMount?.addEventListener('input', slideLabel);
  lightMount?.addEventListener('click', e => {
    const el = e.target as HTMLElement, gt = el.closest<HTMLElement>('[data-gc-tab]')?.dataset.gcTab, tune = el.closest<HTMLElement>('[data-gc-tune]')?.dataset.gcTune, ownOpen = el.closest<HTMLElement>('[data-gc-own-open]')?.dataset.gcOwnOpen;
    if (ownOpen) o.openEquipment?.(ownItemOf(ownOpen));
    else if (gt) { const cut = gt.lastIndexOf('|'); tabs.set(gt.slice(0, cut), gt.slice(cut + 1) as GearTab); lightKey = ''; renderLight(); }
    else if (tune) tuneAsGeneric(tune);
  });
  render(); renderLight();
  return { render };
}
