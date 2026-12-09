// QA10 (R344, QA-004): the supporting-equipment lines of a Discover preview, one per component, "before -> after", derived from the FINAL confined proposal
// (`after` = previewProposal: what Apply will actually write). Unchanged gear gets no line. Each new part carries its status: Must use / yours / to buy (existing BuyLine costs).
import type { TankSetup } from '../../scene/types';
import { techOf, optionDef, TECH_ROWS, type FilterUnit, type HeaterUnit } from '../../scene/tech';
import { filterProduct, heaterProduct, lightProduct } from '../../data/gearCatalog';
import type { BuyLine } from '../../scene/equipPlan';
import { wattsOf } from '../../scene/lightout';

export interface GearLine { verb: 'add' | 'remove' | 'change'; text: string }
export interface GearFacts { toBuy?: BuyLine[]; mustUse?: string[] }

const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const none = (s?: string) => !s || s === 'none';
const tally = (names: string[]) => { const m = new Map<string, number>(); for (const n of names) m.set(n, (m.get(n) ?? 0) + 1); return [...m].map(([n, k]) => k > 1 ? `${k} x ${n}` : n); };

const brandModel = (p: { brand: string; model: string }) => p.model.toLowerCase().startsWith(p.brand.toLowerCase()) ? p.model : `${p.brand} ${p.model}`;
const lightName = (S: TankSetup) => { const l = S.light, p = lightProduct(l.product); return p ? brandModel(p) : l.type === 'flat' ? 'no light (room light only)' : `${l.count > 1 ? l.count + ' x ' : ''}${l.type} light, ${Math.round(wattsOf(S))} W`; };   // QA15: 'flat' is the fixture that means no lamp (0 W is right, the word was misleading); other fixtures show their real draw, typical when unset
const filterName = (u: FilterUnit) => { const p = filterProduct(u.product); return p ? brandModel(p) : (l => /filter/i.test(l) ? l : `${l} filter`)(optionDef('filter', u.kind)?.label ?? u.kind); };
const heaterName = (u: HeaterUnit) => { const p = heaterProduct(u.product); return p ? brandModel(p) : u.w ? `${Math.round(u.w)} W heater` : 'Heater'; };

function filtersOf(S: TankSetup): FilterUnit[] {
  const t = techOf(S); if (t.filters?.length) return t.filters;
  return none(t.rows.filter) ? [] : [{ kind: t.rows.filter, ...(t.filterProduct ? { product: t.filterProduct } : {}), ...(t.filterModel ? { model: t.filterModel } : {}) }];
}
function heatersOf(S: TankSetup): HeaterUnit[] {
  const t = techOf(S); if (t.heaters?.length) return t.heaters;
  return none(t.rows.heater) ? [] : [{ ...(t.heaterProduct ? { product: t.heaterProduct } : {}), ...(t.heaterW ? { w: t.heaterW } : {}) }];
}

/** "Must use, yours, about $120 to buy": what the person needs to know about a part Apply puts in. */
function status(key: string, owned: boolean | undefined, f: GearFacts): string {
  const bits: string[] = [];
  if (f.mustUse?.includes(key)) bits.push('Must use');
  if (owned) bits.push('you have it');
  const b = (f.toBuy ?? []).filter(l => l.key === key && l.usd > 0).reduce((s, l) => s + l.usd, 0);
  if (b > 0) bits.push(`to buy, about ${usd(b)}`);
  return bits.length ? ` (${bits.join(', ')})` : '';
}

/** One component whose parts are named: pair removed with added ("A -> B"), else say what was added or removed. */
function listDiff<T>(label: string, key: string, a: T[], b: T[], name: (u: T) => string, own: (u: T) => boolean | undefined, f: GearFacts): GearLine[] {
  const left = a.map(name), added: T[] = [];
  for (const u of b) { const i = left.indexOf(name(u)); if (i >= 0) left.splice(i, 1); else added.push(u); }
  const removed = left, out: GearLine[] = [];
  const addTxt = (us: T[]) => tally(us.map(name)).join(', ') + status(key, us.some(own) || undefined, f);
  if (removed.length && added.length) out.push({ verb: 'change', text: `${label}: ${tally(removed).join(', ')} -> ${addTxt(added)}` });
  else if (added.length) out.push({ verb: 'add', text: `${label}: adds ${addTxt(added)}` });
  else if (removed.length) out.push({ verb: 'remove', text: `${label}: removes ${tally(removed).join(', ')}` });
  return out;
}

/** The per-component lines for `before` -> `after` (both whole tanks; `after` is the confined result). Bounded: one line per changed component. */
export function gearLines(before: TankSetup, after: TankSetup, facts: GearFacts = {}): GearLine[] {
  const out: GearLine[] = [];
  // light
  const lj = (S: TankSetup) => JSON.stringify(S.light);
  if (lj(before) !== lj(after)) {
    const a = lightName(before), b = lightName(after);
    out.push(a === b ? { verb: 'change', text: `Light: ${b} settings adjusted${status('light', after.light.owned, facts)}` } : { verb: 'change', text: `Light: ${a} -> ${b}${status('light', after.light.owned, facts)}` });
  }
  // filters and heaters (named parts)
  out.push(...listDiff('Filter', 'filter', filtersOf(before), filtersOf(after), filterName, u => u.owned, facts));
  out.push(...listDiff('Heater', 'heater', heatersOf(before), heatersOf(after), heaterName, u => u.owned, facts));
  // every other tech row (CO2, fertilizer, skimmer ...): the option label, before -> after
  const ta = techOf(before), tb = techOf(after);
  for (const row of Object.keys({ ...ta.rows, ...tb.rows })) {
    if (row === 'filter' || row === 'heater') continue;
    const x = ta.rows[row] ?? 'none', y = tb.rows[row] ?? 'none'; if (x === y) continue;
    const lbl = (o: string) => optionDef(row, o)?.label ?? o, name = TECH_ROWS.find(r => r.id === row)?.label ?? row;
    out.push({ verb: none(x) ? 'add' : none(y) ? 'remove' : 'change', text: `${name}: ${lbl(x)} -> ${lbl(y)}${none(y) ? '' : status(row, undefined, facts)}` });
  }
  // products picked for those rows (skimmer, CO2 ...) when only the product changed
  const pa = JSON.stringify(ta.products ?? {}), pb = JSON.stringify(tb.products ?? {});
  if (pa !== pb && !out.some(l => /CO2|skimmer/i.test(l.text))) out.push({ verb: 'change', text: 'Equipment products: ' + Object.values(tb.products ?? {}).join(', ') });
  // plant feed on a tank without the tech rows
  if (before.grow?.feed !== after.grow?.feed && !out.some(l => /CO2|fertil/i.test(l.text))) out.push({ verb: 'change', text: `Plant feed: ${before.grow?.feed ?? 'low'} -> ${after.grow?.feed ?? 'low'}${status(after.grow?.feed === 'co2' ? 'co2' : 'ferts', undefined, facts)}` });
  if (before.lid !== after.lid || before.lidProduct !== after.lidProduct) out.push({ verb: 'change', text: `Lid: ${before.lid ?? 'none'} -> ${after.lid ?? 'none'}${status('lid', undefined, facts)}` });
  if (JSON.stringify(before.product) !== JSON.stringify(after.product) || JSON.stringify(before.integrated) !== JSON.stringify(after.integrated)) out.push({ verb: 'change', text: `Tank product: ${before.product?.model ?? 'none'} -> ${after.product?.model ?? 'none'}` });
  if (JSON.stringify(before.stand) !== JSON.stringify(after.stand)) out.push({ verb: 'change', text: 'Stand: settings changed' + status('stand', undefined, facts) });
  if (before.feeding !== after.feeding) out.push({ verb: 'change', text: `Feeding: ${before.feeding ?? 'normal'} -> ${after.feeding ?? 'normal'}` });
  return out;
}
