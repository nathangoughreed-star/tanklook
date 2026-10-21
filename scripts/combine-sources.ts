// Source combining (lane SB2, 2026-10-21; design agreed with Nathan in chat S168): instead of one page per value, every opened page
// whose quote the verifier found feeds the measure it actually states (a gallon figure sets litres, a base sets tank length and floor
// area, never the other way round), weighted by the kind of site, one site counted once. Numbers combine by weighted median (robust to
// one odd page), ranges end by end, words by weighted vote. Where a tank-size field's claims are more than TIER_RATIO apart, the low
// cluster is the `floor` and the high one the `comfort` (tankMin.ts TIERS). Our current number never votes; it only shows how far the
// result moves. Deterministic: no fetches, no model calls. `GEN_COMBINE=1 npx vitest run test/combine-sources.test.ts` writes
// research/sourcing/combined.md (only the values that would change, plus the parse failures) and combined.json (every field).
import sourcesJson from '../src/data/sources.json';
import speciesJson from '../src/data/species.json';
import { CARE } from '../src/data/care';
import { AIR } from '../src/data/climate';
import { TIERS } from '../src/scene/tankMin';
// @ts-expect-error node only (no node types in this project)
const { readFileSync, readdirSync } = await import('node:fs');

// ---- Weights (Nathan can change these) ---------------------------------------------------------------------------------------------
/** Weight per sources.json `kind`. Care sheets are `consensus`; a host missing from the registry counts as a care sheet (listed in the report). */
export const KIND_WEIGHT: Record<string, number> = { primary: 1, reference: 1, consensus: 0.7, retailer: 0.5, tool: 0.5, internal: 0.5 };
/** A genus-wide or generic page (its own text or the batch note says so) counts this fraction of its site's weight. */
export const GENERIC_FACTOR = 0.5;
/** Tank-minimum pages the research marked low credibility (MX rule, decisions.md: "low-credibility gallon pages never set a line"). */
export const LOW_CREDIBILITY_FACTOR = 0;
/** Only quotes the verifier found count. */
export const COUNTED_CHECKS = new Set(['exact', 'compact']);
/** Claims of a tank-size field more than this far apart split into a floor and a comfort tier. */
export const TIER_RATIO = 1.5;
/** A standard length (no tail) is about this much shorter than total length for most small fish (brief-care-tl.md). */
export const SL_TO_TL = 1.2;
export const GAL_L = 3.785;
// --------------------------------------------------------------------------------------------------------------------------------------

export type Kind = 'length' | 'range' | 'volume' | 'count' | 'care' | 'temper' | 'tankLength' | 'tankArea';
/** Which fields are combined, their kind and the precision they are stored at. */
export const FIELDS: Record<string, { kind: Kind; round: number; unit: string }> = {
  tl: { kind: 'length', round: 1, unit: 'mm' }, 'female.tl': { kind: 'length', round: 1, unit: 'mm' },
  ph: { kind: 'range', round: 0.1, unit: '' }, temp: { kind: 'range', round: 1, unit: 'C' }, tol: { kind: 'range', round: 1, unit: 'C' },
  'air.c': { kind: 'range', round: 1, unit: 'C' }, 'air.tol': { kind: 'range', round: 1, unit: 'C' }, 'air.warm': { kind: 'range', round: 1, unit: 'C' },
  'air.rh': { kind: 'range', round: 1, unit: '%' }, 'air.rhTol': { kind: 'range', round: 1, unit: '%' },
  minL: { kind: 'volume', round: 1, unit: 'L' }, minLengthMm: { kind: 'tankLength', round: 10, unit: 'mm' }, minAreaCm2: { kind: 'tankArea', round: 10, unit: 'cm2' },
  group: { kind: 'count', round: 1, unit: '' }, max: { kind: 'count', round: 1, unit: '' },
  care: { kind: 'care', round: 1, unit: '' }, temper: { kind: 'temper', round: 1, unit: '' },
};
const TANK_FIELDS = new Set(['minL', 'minLengthMm', 'minAreaCm2']);

// ---- Parsing: one page's `states` into claims, each in the unit the page gives ----------------------------------------------------
export interface Claim { field: string; lo: number; hi: number; /** how the page's words became this number */ how: string }
const N = '(\\d+(?:\\.\\d+)?)', RANGE = `${N}(?:\\s*(?:-|–|to)\\s*${N})?`;
const first = (s: string) => s.split(';')[0];
const r = (re: string, s: string) => new RegExp(re, 'i').exec(s);
const LEN_MM: Record<string, number> = { mm: 1, cm: 10, in: 25.4, '"': 25.4, ft: 304.8, m: 1000 };

/** "3.0 cm SL max", "females up to 2 1/8 in (54 mm)", "7.0 cm SL female (about 84 mm TL)": the largest length, in TL mm. */
export function parseLength(states: string): { mm: number; how: string } | null {
  if (/DLS|leg ?span|diameter/i.test(states)) return null;   // a tarantula's leg span is not its body length
  const s = states.split(';').find(x => /total length/i.test(x) && /\d/.test(x)) ?? first(states);   // a snout-vent figure is not total length
  for (const u of ['mm', 'cm', 'in']) {
    const m = r(`${RANGE}\\s*${u === 'in' ? '(?:inch(?:es)?|in)' : u}\\b\\s*(SL|TL)?`, s);
    if (!m) continue;
    const v = Number(m[2] ?? m[1]) * LEN_MM[u];
    return m[3]?.toUpperCase() === 'SL' ? { mm: v * SL_TO_TL, how: `${Math.round(v)} mm SL x ${SL_TO_TL}` } : { mm: v, how: `${Math.round(v)} mm` };
  }
  return null;
}

/** pH, deg C (F converted; a C figure in the text wins) or % RH. A single figure sets both ends unless the words say which. */
export function parseRange(states: string, unit: string): { lo?: number; hi?: number; how: string } | null {
  const s = first(states);
  let m: RegExpExecArray | null, conv = (x: number) => x, how = '';
  if (unit === '%') m = r(`${RANGE}\\s*%`, s);
  else if (unit === 'C') {
    m = r(`${RANGE}\\s*°?\\s*C\\b`, s);
    if (!m) { m = r(`${RANGE}\\s*°?\\s*F\\b`, s); conv = x => (x - 32) / 1.8; how = 'F -> C'; }
  } else m = r(`(?:pH\\s*)?${RANGE}`, s);
  if (!m) return null;
  const a = conv(Number(m[1])), b = m[2] !== undefined ? conv(Number(m[2])) : undefined;
  if (b !== undefined) return { lo: Math.min(a, b), hi: Math.max(a, b), how };
  if (/not below|down to|at least|minimum|\bmin\b|above/i.test(s)) return { lo: a, how: `${how} low end only`.trim() };
  if (/not above|under|below|max|up to/i.test(s)) return { hi: a, how: `${how} high end only`.trim() };
  return { lo: a, hi: a, how };
}

/** A tank: litres only where the page itself gives a volume (gal x 3.785, or litres); a base L x W gives length and floor area; a full L x W x H all three. */
export function parseTank(states: string, quote: string): { L?: number; lengthMm?: number; areaCm2?: number; how: string } | null {
  const out: { L?: number; lengthMm?: number; areaCm2?: number; how: string } = { how: '' };
  const d = r(`${N}\\s*(cm|in|"|ft)?\\s*[x×∗*]\\s*${N}\\s*(cm|in|"|ft)?(?:\\s*[x×∗*]\\s*${N}\\s*(cm|in|"|ft)?)?`, states);
  if (d) {
    const u = (d[6] ?? d[4] ?? d[2] ?? (/\bin\b|"/.test(states) ? 'in' : 'cm')) as string, k = LEN_MM[u] / 10;   // cm per unit
    const len = Number(d[1]) * k, wid = Number(d[3]) * k, hgt = d[5] ? Number(d[5]) * k : 0;
    out.lengthMm = Math.max(len, wid) * 10; out.areaCm2 = len * wid;
    if (hgt) { out.L = len * wid * hgt / 1000; out.how = 'L x W x H'; } else out.how = 'base';
  }
  if (out.L === undefined) {
    const g = r(`${N}(?:\\s*(?:-|–)\\s*${N})?\\+?\\s*(?:US\\s*)?gal`, states), l = r(`${N}\\s*(?:L|litres?|liters?)\\b`, states);
    if (g && /gal|"/i.test(quote)) { out.L = Number(g[1]) * GAL_L; out.how = (out.how ? out.how + ' + ' : '') + `${g[1]} gal x ${GAL_L}`; }
    else if (l && /\d\s*(?:L\b|litre|liter)/i.test(quote)) { out.L = Number(l[1]); out.how = (out.how ? out.how + ' + ' : '') + `${l[1]} L`; }
  }
  return out.L === undefined && out.lengthMm === undefined ? null : out;
}

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20 };
/** "at least 8-10", "six or more", "pair allowed", "one dwarf angel per tank": the least number the page asks for (or allows, for `max`). */
export function parseCount(states: string, field: string): number | null {
  const s = first(states).toLowerCase();
  if (field === 'group' && /ideal|prefer/.test(s) && !/least|min/.test(s)) return null;   // a preference, not the least group
  if (field === 'max') {
    if (/pair/.test(s)) return 2;
    if (/one\b.*per tank|only one|singly|alone|single/.test(s)) return 1;
  }
  const m = /(\d+)/.exec(s);
  if (m) return Number(m[1]);
  for (const [w, n] of Object.entries(WORDS)) if (new RegExp(`\\b${w}\\b`).test(s)) return n;
  return /pair/.test(s) ? 2 : null;
}

/** Care level 1 beginner / 2 intermediate / 3 expert; "easy to moderate" splits its vote. */
export function parseCare(states: string): { votes: [number, number][]; how: string } | null {
  const s = first(states).toLowerCase();
  if (/(easy|beginner)\s*(to|\/|-)\s*(moderate|medium|intermediate)/.test(s)) return { votes: [[1, 0.5], [2, 0.5]], how: 'between 1 and 2' };
  if (/(moderate|medium|intermediate)\s*(to|\/|-)\s*(difficult|hard|challenging|advanced|expert)/.test(s)) return { votes: [[2, 0.5], [3, 0.5]], how: 'between 2 and 3' };
  if (/difficult|expert|advanced|challenging|\bhard\b/.test(s)) return { votes: [[3, 1]], how: '' };
  if (/moderate|medium|intermediate|not for beginners/.test(s)) return { votes: [[2, 1]], how: '' };
  if (/easy|easiest|beginner|first-time|hardy|low-maintenance/.test(s)) return { votes: [[1, 1]], how: '' };
  return null;
}

/** Temperament 0 peaceful / 1 territorial or pushy / 2 aggressive. */
export function parseTemper(states: string): number | null {
  // the scale is about tankmates: clauses about its own kind belong to the solo / fam fields, a comparison is not a level
  const s = first(states).toLowerCase().split(/,| but | though | except /).filter(c => !/own (kind|species)|conspecific|other (fe)?males|each other|more aggressive than/.test(c)).join(',');
  if (/non-aggressive|not aggressive/.test(s)) return 0;
  if (/semi-aggressive|can be aggressive|aggressive to(wards)? (its )?own|own species/.test(s)) return 1;
  if (/aggressi|bull(y|ies)|predatory/.test(s)) return 2;
  if (/territorial|pushy|boisterous|vigorous|belligerent|nipp|fin.?(nip|bit)|hierarch/.test(s)) return 1;
  if (/peaceful|calm|docile|gentle|mild-mannered|slow-moving/.test(s)) return 0;
  return null;
}

// ---- Loading the opened pages ----------------------------------------------------------------------------------------------------
interface Src { url: string; site: string; states: string; quote: string; value?: unknown; unit?: string; kind?: string; credibility?: string }
interface Field { ours?: unknown; verdict: string; sources?: Src[]; note?: string; decision?: string }
interface Batch { batch: string; species: Record<string, { fields: Record<string, Field> }> }
interface Check { id: string; field: string; url: string; result: string }
type Registry = Record<string, { kind: string }>;
const REG = (sourcesJson as unknown as { sources?: Registry } & Registry).sources ?? (sourcesJson as unknown as Registry);
/** The page's host as provenance.ts names it (ca.aquariumsource.com = aquariumsource.com; x.co.uk keeps 3 labels). */
export const host = (url: string) => { const h = new URL(url).hostname.split('.'); return h.slice(/^(co|com|org|net|ac)$/.test(h[h.length - 2]) && h.length > 2 ? -3 : -2).join('.'); };

/** One page's claim on one species field, with its weight. */
export interface Page { id: string; field: string; site: string; url: string; batch: string; states: string; weight: number; generic: boolean; value: number | [number, number][]; lo?: number; hi?: number; how: string }
export interface Failure { id: string; field: string; site: string; batch: string; states: string; why: string }
export interface Loaded { pages: Page[]; failures: Failure[]; skipped: { field: string; n: number }[]; unregistered: string[]; decided: Map<string, string> }

const GENERIC = /generic|genus|general [a-z ]*(guide|sheet|page)|not species.specific|related species/i;
const isGeneric = (s: Src, note = '') => GENERIC.test(s.states) || note.split(/(?<=\.)\s/).some(sent => GENERIC.test(sent) && sent.toLowerCase().includes(s.site.toLowerCase()));

/** Tank-minimum batches (lane MX) give a structured value and unit: turn them into the same claims. */
function mxClaim(f: string, s: Src): { field: string; L?: number; lengthMm?: number; areaCm2?: number; how: string } | null {
  const u = s.unit ?? '', v = s.value;
  if (f === 'volume' && (u === 'gal' || u === 'L')) { const x = Array.isArray(v) ? Number(v[0]) : Number(v); return { field: 'minL', L: u === 'gal' ? x * GAL_L : x, how: u === 'gal' ? `${x} gal x ${GAL_L}` : `${x} L` }; }
  if (f === 'footprint' && Array.isArray(v) && LEN_MM[u]) { const a = Number(v[0]) * LEN_MM[u] / 10, b = Number(v[1]) * LEN_MM[u] / 10; return { field: 'tank', lengthMm: Math.max(a, b) * 10, areaCm2: a * b, how: 'base' }; }
  if (f === 'length' && typeof v === 'number' && LEN_MM[u]) return { field: 'tank', lengthMm: v * LEN_MM[u], how: 'length' };
  return null;
}

export function loadPages(dir = 'research/sourcing'): Loaded {
  const files = [...readdirSync(dir).filter((f: string) => /^(A\d|R\d|pilot-01)\.json$/.test(f)).map((f: string) => `${dir}/${f}`),
    ...readdirSync(`${dir}/tank-minimum`).filter((f: string) => /^M\d\.json$/.test(f)).map((f: string) => `${dir}/tank-minimum/${f}`)] as string[];
  const pages: Page[] = [], failures: Failure[] = [], skippedN: Record<string, number> = {}, unreg = new Set<string>(), decided = new Map<string, string>();
  for (const file of files) {
    const b = JSON.parse(readFileSync(file, 'utf8')) as Batch, name = file.replace(`${dir}/`, '');
    const checks = JSON.parse(readFileSync(file.replace(/\.json$/, '.verify.json'), 'utf8')) as Check[];
    const ok = (id: string, f: string, url: string) => checks.some(c => c.id === id && c.field === f && c.url === url && COUNTED_CHECKS.has(c.result));
    const mx = name.startsWith('tank-minimum/');
    for (const [id, sp] of Object.entries(b.species)) for (const [f, fv] of Object.entries(sp.fields)) {
      if (fv.decision) decided.set(`${id}.${f}`, fv.decision);
      if (!mx && !FIELDS[f]) { skippedN[f] = (skippedN[f] ?? 0) + (fv.sources?.length ?? 0); continue; }
      for (const s of fv.sources ?? []) {
        if (!ok(id, f, s.url)) continue;
        const site = host(s.url), kind = REG[site]?.kind;
        if (!kind) unreg.add(site);
        const generic = isGeneric(s, fv.note);
        let weight = (KIND_WEIGHT[kind ?? 'consensus'] ?? 0.7) * (generic ? GENERIC_FACTOR : 1);
        if (mx && s.credibility === 'low') weight *= LOW_CREDIBILITY_FACTOR;
        if (weight <= 0) continue;
        const base = { id, site, url: s.url, batch: name, states: s.states, weight, generic };
        const fail = (why: string) => failures.push({ id, field: f, site, batch: name, states: s.states, why });
        const tank = (t: { L?: number; lengthMm?: number; areaCm2?: number; how: string }) => {
          if (t.L !== undefined) pages.push({ ...base, field: 'minL', value: t.L, how: t.how });
          if (t.lengthMm !== undefined) pages.push({ ...base, field: 'minLengthMm', value: t.lengthMm, how: t.how });
          if (t.areaCm2 !== undefined) pages.push({ ...base, field: 'minAreaCm2', value: t.areaCm2, how: t.how });
        };
        if (mx) {
          if (!['volume', 'footprint', 'length'].includes(f)) continue;   // heights and depths: MM's depth field, not combined here
          const c = mxClaim(f, s);
          if (c) tank(c); else fail(`unit '${s.unit}' is not a tank size`);
          continue;
        }
        const k = FIELDS[f].kind;
        if (k === 'length') { const p = parseLength(s.states); if (p) pages.push({ ...base, field: f, value: p.mm, how: p.how }); else fail('no length with a unit'); }
        else if (k === 'range') { const p = parseRange(s.states, FIELDS[f].unit); if (p) pages.push({ ...base, field: f, value: 0, lo: p.lo, hi: p.hi, how: p.how }); else fail(`no ${FIELDS[f].unit || 'pH'} range`); }
        else if (k === 'volume') { const p = parseTank(s.states, s.quote); if (p) tank(p); else fail('no gallons, litres or dimensions'); }
        else if (k === 'count') { const p = parseCount(s.states, f); if (p !== null) pages.push({ ...base, field: f, value: p, how: '' }); else fail(/ideal|prefer/i.test(s.states) ? 'a preference, not the least group' : 'no number'); }
        else if (k === 'care') { const p = parseCare(s.states); if (p) pages.push({ ...base, field: f, value: p.votes, how: p.how }); else fail('no care word'); }
        else if (k === 'temper') { const p = parseTemper(s.states); if (p !== null) pages.push({ ...base, field: f, value: p, how: '' }); else fail('no temperament word'); }
      }
    }
  }
  return { pages, failures, skipped: Object.entries(skippedN).map(([field, n]) => ({ field, n })).sort((a, b) => b.n - a.n), unregistered: [...unreg].sort(), decided };
}

// ---- Combining ----------------------------------------------------------------------------------------------------------------
/** Weighted median: the value where half the weight lies on each side (exactly half: the midpoint of the two). */
export function weightedMedian(xs: { v: number; w: number }[]): number {
  const a = xs.filter(x => x.w > 0).sort((p, q) => p.v - q.v), total = a.reduce((s, x) => s + x.w, 0);
  let cum = 0;
  for (let i = 0; i < a.length; i++) {
    cum += a[i].w;
    if (Math.abs(cum - total / 2) < 1e-9 && i + 1 < a.length) return (a[i].v + a[i + 1].v) / 2;
    if (cum > total / 2) return a[i].v;
  }
  return a[a.length - 1]?.v ?? NaN;
}

/** One site counts once: its pages' values collapse to their median, at the site's largest weight. */
function bySite(ps: Page[], val: (p: Page) => number | undefined) {
  const m = new Map<string, { v: number[]; w: number; generic: boolean }>();
  for (const p of ps) { const v = val(p); if (v === undefined) continue; const e = m.get(p.site) ?? { v: [], w: 0, generic: true }; e.v.push(v); e.w = Math.max(e.w, p.weight); e.generic &&= p.generic; m.set(p.site, e); }
  return [...m].map(([site, e]) => ({ site, v: weightedMedian(e.v.map(v => ({ v, w: 1 }))), w: e.w, generic: e.generic }));
}

export interface Combined {
  id: string; field: string; ours: unknown; combined: number | [number, number] | null;
  /** tank-size fields only: the low and high cluster when the claims are more than TIER_RATIO apart */
  floor?: number; comfort?: number; oursComfort?: number;
  sites: { site: string; v: number | string; w: number; generic: boolean }[]; status: 'derived' | 'researched'; spread: string; note: string;
}
const roundTo = (x: number, step: number) => Number((Math.round(x / step) * step).toFixed(step < 1 ? 1 : 0));
const fmt = (x: number, step: number) => (step < 1 ? roundTo(x, step).toFixed(1) : String(roundTo(x, step)));

/** Split sorted values at their widest ratio gap when the extremes are more than TIER_RATIO apart. */
export function tiers(xs: { v: number; w: number }[]): { floor: number; comfort: number } | null {
  const a = [...xs].sort((p, q) => p.v - q.v);
  if (a.length < 2 || a[a.length - 1].v / a[0].v <= TIER_RATIO) return null;
  let cut = 1, best = 0;
  for (let i = 1; i < a.length; i++) { const g = a[i].v / a[i - 1].v; if (g > best) { best = g; cut = i; } }
  return { floor: weightedMedian(a.slice(0, cut)), comfort: weightedMedian(a.slice(cut)) };
}

export function oursOf(id: string, field: string): unknown {
  const sp = (speciesJson as unknown as { species: { id: string; tl: number; female?: { tl?: number } }[] }).species.find(s => s.id === id);
  if (field === 'tl') return sp?.tl;
  if (field === 'female.tl') return sp?.female?.tl;
  if (field.startsWith('air.')) return (AIR[id] as unknown as Record<string, unknown> | undefined)?.[field.slice(4)];
  return (CARE[id] as unknown as Record<string, unknown> | undefined)?.[field];
}

export function combine(L: Loaded): Combined[] {
  const groups = new Map<string, Page[]>();
  for (const p of L.pages) { const k = `${p.id}|${p.field}`; groups.set(k, [...(groups.get(k) ?? []), p]); }
  const out: Combined[] = [];
  for (const [k, ps] of groups) {
    const [id, field] = k.split('|'), F = FIELDS[field], ours = oursOf(id, field);
    const note: string[] = [];
    if (L.decided.has(`${id}.${field}`)) note.push(`decided before: ${L.decided.get(`${id}.${field}`)}`);
    let combined: Combined['combined'] = null, sites: Combined['sites'] = [], spread = '', floor: number | undefined, comfort: number | undefined, oursComfort: number | undefined;
    if (F.kind === 'care' || F.kind === 'temper') {
      const tally = new Map<number, number>(), seen = new Map<string, { w: number; votes: [number, number][] }>();
      for (const p of ps) { const votes = F.kind === 'care' ? p.value as [number, number][] : [[p.value as number, 1]] as [number, number][]; const e = seen.get(p.site); if (!e || p.weight > e.w) seen.set(p.site, { w: p.weight, votes }); }
      for (const [site, e] of seen) { for (const [lvl, share] of e.votes) tally.set(lvl, (tally.get(lvl) ?? 0) + e.w * share); sites.push({ site, v: e.votes.map(v => v[0]).join('/'), w: e.w, generic: false }); }
      const ranked = [...tally].sort((a, b) => b[1] - a[1]);
      if (ranked.length > 1 && Math.abs(ranked[0][1] - ranked[1][1]) < 1e-9) { note.push(`tie ${ranked.map(([l, w]) => `${l}: ${w.toFixed(2)}`).join(', ')}, not changed`); combined = null; }
      else combined = ranked[0][0];
      spread = ranked.map(([l, w]) => `${l}: ${w.toFixed(2)}`).join(', ');
    } else if (F.kind === 'range') {
      const lo = bySite(ps, p => p.lo), hi = bySite(ps, p => p.hi);
      const oursR = Array.isArray(ours) ? ours as number[] : undefined;
      const l = lo.length ? roundTo(weightedMedian(lo), F.round) : oursR?.[0], h = hi.length ? roundTo(weightedMedian(hi), F.round) : oursR?.[1];
      if (!lo.length || !hi.length) note.push(`only the ${lo.length ? 'low' : 'high'} end is stated; the other end stays ours`);
      combined = l !== undefined && h !== undefined ? [l, h] : null;
      const sitesAll = new Map<string, Combined['sites'][number]>();
      for (const s of lo) sitesAll.set(s.site, { site: s.site, v: `${fmt(s.v, F.round)}-`, w: s.w, generic: s.generic });
      for (const s of hi) { const e = sitesAll.get(s.site); sitesAll.set(s.site, { site: s.site, v: `${e ? e.v : '-'}${fmt(s.v, F.round)}`, w: s.w, generic: s.generic }); }
      sites = [...sitesAll.values()];
      spread = `lo ${lo.map(s => fmt(s.v, F.round)).join(' / ') || '-'}, hi ${hi.map(s => fmt(s.v, F.round)).join(' / ') || '-'}`;
    } else {
      const xs = bySite(ps, p => p.value as number);
      sites = xs.map(s => ({ site: s.site, v: fmt(s.v, F.round), w: s.w, generic: s.generic }));
      combined = roundTo(weightedMedian(xs), F.round);
      spread = `${fmt(Math.min(...xs.map(s => s.v)), F.round)}-${fmt(Math.max(...xs.map(s => s.v)), F.round)}`;
      if (TANK_FIELDS.has(field)) {
        const t = tiers(xs);
        if (t) { floor = roundTo(t.floor, F.round); comfort = roundTo(t.comfort, F.round); combined = floor; }
        const tier = TIERS[id];
        oursComfort = field === 'minL' ? tier?.comfort?.litres : field === 'minLengthMm' ? tier?.comfort?.lengthMm : undefined;
      }
    }
    if (ps.some(p => p.how.includes('SL'))) note.push(`SL x ${SL_TO_TL} = TL`);
    out.push({ id, field, ours, combined, floor, comfort, oursComfort, sites, status: sites.length >= 2 ? 'derived' : 'researched', spread, note: note.join('; ') });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id) || a.field.localeCompare(b.field));
}

/** Would applying this change the data? Tiers count when the comfort differs from ours (TIERS or, absent, the one value). */
export function changes(c: Combined): boolean {
  if (c.combined === null) return false;
  if (TANK_FIELDS.has(c.field) && c.ours === undefined && c.field === 'minAreaCm2') return false;   // floor area is derived from litres today; listed separately
  if (JSON.stringify(c.combined) !== JSON.stringify(c.ours)) return true;
  return c.comfort !== undefined && c.comfort !== (c.oursComfort ?? c.ours);
}

// ---- Report ---------------------------------------------------------------------------------------------------------------------
const show = (v: unknown, field: string) => v === undefined || v === null ? '-' : Array.isArray(v) ? v.map(x => fmt(Number(x), FIELDS[field].round)).join('-') : fmt(Number(v), FIELDS[field].round);
const moved = (c: Combined) => typeof c.combined === 'number' && typeof c.ours === 'number' && c.ours && FIELDS[c.field].kind !== 'care' && FIELDS[c.field].kind !== 'temper' ? ` (${c.combined >= c.ours ? '+' : ''}${Math.round((c.combined / c.ours - 1) * 100)} %)` : '';
const siteList = (c: Combined) => c.sites.map(s => `${s.site} ${s.v} (w ${s.w}${s.generic ? ', generic' : ''})`).join('; ');
const OPEN = ['harlequin.minL', 'syno.minL', 'mandarin.max', 'discus.temp', 'comet.temp', 'comet.tol', 'axolotl.temp'];

export function report(L: Loaded, all: Combined[]): string {
  const ch = all.filter(changes), tank = ch.filter(c => TANK_FIELDS.has(c.field)), rest = ch.filter(c => !TANK_FIELDS.has(c.field));
  const row = (c: Combined) => `| ${c.id}.${c.field} | ${show(c.ours, c.field)}${c.oursComfort !== undefined ? ` (comfort ${show(c.oursComfort, c.field)})` : ''} -> **${show(c.combined, c.field)}**${moved(c)} | ${c.comfort !== undefined ? `floor ${show(c.floor, c.field)} / comfort ${show(c.comfort, c.field)}` : '-'} | ${c.status} | ${siteList(c)} | ${c.spread} | ${c.note} |`;
  const head = '| field | ours -> combined | tier | status | sources (value, weight) | spread | note |\n|---|---|---|---|---|---|---|';
  const area = all.filter(c => c.field === 'minAreaCm2' && c.ours === undefined);
  const lines = [
    '# Combined sources (generated)', '',
    `Generated by scripts/combine-sources.ts (\`GEN_COMBINE=1 npx vitest run test/combine-sources.test.ts\`). Weights: ${Object.entries(KIND_WEIGHT).map(([k, w]) => `${k} ${w}`).join(', ')}; generic page x ${GENERIC_FACTOR}; one site once; only quotes the verifier found (${[...COUNTED_CHECKS].join(' / ')}). Weighted median for numbers, ranges end by end, words by weighted vote; tank sizes more than ${TIER_RATIO}x apart split into floor / comfort. SL x ${SL_TO_TL} = TL. Our number never votes.`, '',
    `Fields combined: ${all.length} (${all.filter(c => c.status === 'derived').length} from 2+ sites, ${all.filter(c => c.status === 'researched').length} from one). Would change: **${ch.length}** (${rest.length} care / size / water, ${tank.length} tank size). Claims counted: ${L.pages.length}; parse failures: ${L.failures.length}.`, '',
    '## The 7 open disagreements (decisions.md R3 / R4)', '',
    head, ...OPEN.map(k => { const c = all.find(x => `${x.id}.${x.field}` === k); return c ? row(c) : `| ${k} | not combined (no counted page) | | | | | |`; }), '',
    `## Would change: care, size, water, air (${rest.length})`, '', head, ...rest.map(row), '',
    `## Would change: tank size (${tank.length}; held until lane MM lands, owns tankMin.ts)`, '',
    'Note: decisions.md MX1-MX9 (Nathan 2026-10-21) set tank geometry by a different rule (red = lowest well-supported, green = strictest credible, never averaged). These rows are what the weighted median gives; which rule wins is Nathan\'s call.', '',
    head, ...tank.map(row), '',
    `## Floor area stated where we derive it from litres (${area.length}, information only)`, '',
    area.map(c => `${c.id} ${show(c.combined, c.field)} cm2${c.comfort !== undefined ? ` (comfort ${show(c.comfort, c.field)})` : ''}`).join('; '), '',
    `## Parse failures (${L.failures.length}; not guessed)`, '',
    '| species.field | site | batch | states | why |\n|---|---|---|---|---|',
    ...L.failures.map(f => `| ${f.id}.${f.field} | ${f.site} | ${f.batch} | ${f.states.replace(/\|/g, '/')} | ${f.why} |`), '',
    '## Not combined', '',
    `Behaviour fields (text, not a number or a level): ${L.skipped.map(s => `${s.field} ${s.n}`).join(', ')}.`,
    `Hosts not in sources.json (weighted as care sheets): ${L.unregistered.join(', ') || 'none'}.`,
    `Pages weighted as generic: ${[...new Set(L.pages.filter(p => p.generic).map(p => `${p.id}.${p.field} ${p.site}`))].join('; ') || 'none'}.`, '',
  ];
  return lines.join('\n');
}
