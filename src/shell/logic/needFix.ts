// QA38 (Nathan 2026-12-13, R367): "for every warning or need, remember we want a button to add it right there. So like clicking the fix it button would add the
// plants recommended." One place that answers: for a warning row (Habitat check, Notes), is there ONE click that ADDS something and clears it, and what exactly?
// Every plan is a FixPlan (shell/logic/noteFixes.ts) the drawers already know how to draw and App.tsx onFix applies as ONE undo step (store.editTank).
// Nothing here is new machinery: plants and caves go in through scene/itemEdit addItem (the same function the Add buttons call, so prices, the cost drawer
// and undo behave the same), the heater / filter are lifeFix.ts's plans, the lid is lidTemp.ts's lidFix, more of a group is stockEdit.applyCount (the + button).
// Every plan is proved on a dry run on a copy: it is only offered when the row's own check no longer fires after it (and nothing new turns red for the group fix).
import { addItem } from '../../scene/itemEdit';
import { LIBRARY, MAX_ITEMS, nextItemId, variantInScope } from '../../scene/items';
import { coverNeeds, type CoverNeed } from '../../scene/territory';
import { FIT_PAR, fits } from '../../scene/plantfit';
import { lightOutCached, wattsOf } from '../../scene/lightout';
import { applyCount, planCount, rowCount, isSalt } from '../../scene/stockEdit';
import { isOver, stockingOf } from '../../scene/stocking';
import { lifeSupportOf } from '../../scene/lifeSupport';
import { openTopProblem } from '../../data/lidNeed';
import { getSpecies } from '../../data/species';
import { CARE } from '../../data/care';
import { notesOf } from '../../ui/stockPlanLogic';
import { startGroup } from '../../ui/pickerStrict';
import { lifeFixPlans } from './lifeFix';
import { lidFix, type PriceOf } from './lidTemp';
import type { FixPlan } from './noteFixes';
import type { TankSetup, Units } from '../../scene/types';

const usd = (v: number) => '$' + Math.round(v).toLocaleString('en-US');
/** " (about $39)" from a priced dry run; '' when unknown or free. */
const about = (price: PriceOf | undefined, before: TankSetup, after: TankSetup): string => {
  if (!price) return '';
  try { const d = price(after) - price(before); return d >= 0.5 ? ` (about +${usd(d)} to set up)` : ''; } catch { return ''; }
};
const words = (parts: [number, string][]) => parts.map(([n, s]) => `${n} ${s}`).join(', ');

// ---------------------------------------------------------------------------------------------------------------- plants for cover
/** Plants that read as dense cover and are easy to keep, in the order they are mixed in (a tall back, a middle, a low front, a fast stem). A curated order,
 *  not a planting algorithm: the tank's own light and care (scene/plantfit.ts `fits`, the picker's rule) take out the ones it cannot grow. */
export const COVER_PLANTS = ['stem', 'crypt', 'sword', 'anubias', 'grass', 'fern', 'ozelot', 'ludwigia', 'balansae', 'rotala', 'sagittaria', 'hornwort', 'anacharis'] as const;

/** The kinds of live plant that suit this tank: fresh water only here (a reef has no plant for cover in the catalogue), the light and care the tank has now. */
export function coverPlantsFor(S: TankSetup): string[] {
  if (!S.water.on || isSalt(S)) return [];
  const par = wattsOf(S) > 0 ? lightOutCached(S)?.mean ?? FIT_PAR.fresh.low : FIT_PAR.fresh.low;   // no light chosen yet: the low-light plants, which any light grows
  return COVER_PLANTS.filter(v => LIBRARY[v] && variantInScope(v) && fits(v, par, S.grow.feed));
}

/** The kinds and counts the plant fix adds for `n` plants, cycling the suitable kinds so the cover is a mix. */
export function plantMix(variants: string[], n: number): [string, number][] {
  const use = variants.slice(0, Math.min(variants.length, 6)), by = new Map<string, number>();
  for (let k = 0; k < n; k++) by.set(use[k % use.length], (by.get(use[k % use.length]) ?? 0) + 1);
  return [...by];
}
const SEED0 = 4242;

function plantsPlan(S: TankSetup, need: CoverNeed, price?: PriceOf): FixPlan | undefined {
  const n = need.want - need.have, kinds = coverPlantsFor(S);
  if (n < 1 || !kinds.length || S.items.length + n > MAX_ITEMS) return undefined;
  const mix = plantMix(kinds, n);
  const apply = (t: TankSetup) => { let k = 0; for (const [v, c] of mix) for (let i = 0; i < c; i++) addItem(t, v, nextItemId(t), SEED0 + 131 * k++); };
  const copy = structuredClone(S); apply(copy);
  if (coverNeeds(copy).some(x => x.id === need.id && x.need === 'plants')) return undefined;
  const what = `Add ${n} plant${n === 1 ? '' : 's'}`, names = words(mix.map(([v, c]) => [c, c === 1 ? LIBRARY[v].label : LIBRARY[v].label.replace(/s?$/, 's')]));
  return {
    kind: 'plants', label: what, what, count: 1, ids: [`cover:plants:${need.id}`],
    describe: `Plants the tank up to the ${need.want} plants ${need.name} want for cover: ${names}, chosen to suit this tank's light and care and placed in open spots (the same plants the Plants menu adds)${about(price, S, copy)}. They count in the cost and time estimate; move or remove any of them in Plants. Ctrl+Z undoes it.`,
    apply,
  };
}

// ---------------------------------------------------------------------------------------------------------------- a cave
function cavePlan(S: TankSetup, need: CoverNeed, price?: PriceOf): FixPlan | undefined {
  const v = isSalt(S) ? 'arch' : 'coconut';
  if (!LIBRARY[v] || !variantInScope(v) || S.items.length >= MAX_ITEMS) return undefined;
  const apply = (t: TankSetup) => { addItem(t, v, nextItemId(t), SEED0 + 7); };
  const copy = structuredClone(S); apply(copy);
  if (coverNeeds(copy).some(x => x.id === need.id && x.need === 'cave')) return undefined;
  const label = LIBRARY[v].label.toLowerCase(), what = `Add a ${label}`;
  return {
    kind: 'cave', label: what, what, count: 1, ids: [`cover:cave:${need.id}`],
    describe: `Adds one ${label} in an open spot: the hiding place and spawning cave ${need.name} ${/s$/i.test(need.name) ? 'want' : 'wants'}${about(price, S, copy)}. Move it or pick another in Hardscape › Caves. Ctrl+Z undoes it.`,
    apply,
  };
}

// ---------------------------------------------------------------------------------------------------------------- more of a group
export interface GroupNeed { id: string; name: string; have: number; want: number; /** the Habitat / Notes line starts with this */ prefix: string }
/** A species kept below the group its sources advise: the count the normal Add button would have started it at (ui/pickerStrict startGroup). Sexed, pairing, solo and
 *  fighting species have no plain "more of them" (the mix or the pair is the point), so they are not listed. */
export function groupNeeds(S: TankSetup): GroupNeed[] {
  const out: GroupNeed[] = [];
  for (const id of new Set(S.fish.map(f => f.species))) {
    const sp = getSpecies(id), c = CARE[id];
    if (!sp || sp.female || sp.pair || c?.solo || c?.sexed || c?.territory) continue;
    const have = rowCount(S, sp), g = startGroup(sp);
    if (g.f || g.total <= have) continue;
    if (notesOf({ id, n: have, f: 0 }, 'in').band !== 'avoid') continue;
    out.push({ id, name: sp.name, have, want: g.total, prefix: `${sp.name}: group of ${have}` });
  }
  return out;
}
function groupPlan(S: TankSetup, need: GroupNeed, price?: PriceOf): FixPlan | undefined {
  const sp = getSpecies(need.id)!, add = need.want - need.have;
  if (planCount(S, sp, () => need.want).kind !== 'ok') return undefined;
  const apply = (t: TankSetup) => applyCount(t, sp, () => need.want, undefined, { first: t.fish.reduce((m, f) => Math.max(m, f.id), 0) + 1, seed: SEED0 + 99, pct: 100 });
  const copy = structuredClone(S); apply(copy);
  if (rowCount(copy, sp) !== need.want || notesOf({ id: need.id, n: need.want, f: 0 }, 'in').band === 'avoid' || isOver(stockingOf(copy).spacePercent)) return undefined;
  const what = `Add ${add} more ${sp.name}`;
  return {
    kind: 'group', label: what, what, count: 1, ids: [`group:${need.id}`],
    describe: `Raises the ${sp.name} from ${need.have} to ${need.want}, the group they are normally started at (the same as the + button), placed with the ones you have${about(price, S, copy)}. More animals use more of the room and filter: check the Room bar after. Ctrl+Z undoes it.`,
    apply,
  };
}

// ---------------------------------------------------------------------------------------------------------------- the lookup the drawers use
/** The fix for one warning row, by the row's text; undefined when no single click adds what it wants. Built once per tank (each plan is a dry run). */
export type RowFix = (text: string, id?: string) => FixPlan | undefined;
const norm = (t: string) => t.replace(/\.$/, '');
export function rowFixesOf(S: TankSetup, units: Units = 'in', price?: PriceOf): RowFix {
  const byText = new Map<string, FixPlan>(), prefixes: [string, FixPlan][] = [];
  if (!S.fish.length || !S.water.on) return () => undefined;
  const life = lifeFixPlans(S, units);
  for (const m of lifeSupportOf(S, units === 'in')) { const p = life[m.kind]; if (p) byText.set(norm(m.text), p); }
  const lid = openTopProblem(S); if (lid) { const f = lidFix(S, price); if (f) byText.set(norm(lid.text), { kind: 'lid', label: f.what, what: f.what, count: 1, ids: ['lid:open'], describe: f.describe, apply: f.apply }); }
  const seen = new Set<string>();   // the same plants clear every plant row: one plan per row text, built from that row's own numbers
  for (const n of coverNeeds(S)) { const p = n.need === 'plants' ? plantsPlan(S, n, price) : cavePlan(S, n, price); if (p && !seen.has(n.text)) { seen.add(n.text); byText.set(norm(n.text), p); } }
  for (const g of groupNeeds(S)) { const p = groupPlan(S, g, price); if (p) prefixes.push([g.prefix, p]); }
  return (text, id) => byText.get(norm(text)) ?? prefixes.find(([p]) => text.startsWith(p))?.[1]
    ?? (id && /^temp:(hold:noheater|target)$/.test(id) && /heater/i.test(text) ? life.heater : undefined);
}
