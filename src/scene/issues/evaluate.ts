// QA40 (R373) step 1: evaluateTank, the ONE pure, deterministic evaluation. It calls today's engines (checksModel, reportOf, lifeSupportOf, missingNeedsOf) and
// normalises their output into Issues, merging identical text across surfaces. It does not redo their maths. Projections (below) rebuild each old surface
// from the list: the parity test proves they equal today's output exactly.
import type { Scene } from '../types';
import type { UserProfile } from '../../demand/types';
import { checksModel } from '../../shell/logic/checks';
import { reportOf } from '../../ui/report';
import { lifeSupportOf } from '../lifeSupport';
import { missingNeedsOf } from '../needwarn';
import { AREAS, type Area, type Evaluation, type Issue, type Placement, type Severity } from './model';

export interface EvalCtx { units: 'in' | 'cm'; P: UserProfile; now?: number; /** the report builds its own warnings FROM this list, so it must not be read back into it */ skipReport?: boolean }

const sevOfTone = (t: string): Severity => t === 'bad' || t === 'problem' ? 'red' : t === 'warn' || t === 'caution' ? 'yellow' : 'grey';

/** provisional area by what the old surface said (step 2 replaces this with the real table) */
export function areaOf(text: string, id = '', cat = ''): { area: Area; topic: string } {
  const s = `${id} ${cat} ${text}`.toLowerCase();
  if (/\b\d+ animals together\b|\bkept \d+ male|\bgroup\b/.test(s) && !/need:|lid|heater|filter/.test(id)) return { area: 'animals', topic: 'group' };
  if (/^(limit|brief|hard|target)|budget|monthly|your limit/.test(id) || /^your limits/.test(cat)) return { area: 'care', topic: 'limits' };
  if (/\bplants?\b|\bcover\b|\blight\b|co2|fertili|substrate/.test(s) && !/\b(lid|heater|filter)\b/.test(id) && !/\bkept \d+ male|\bgroup\b/.test(s)) return { area: 'plants', topic: /cover|dense/.test(s) ? 'cover' : /substrate/.test(s) ? 'substrate' : 'health' };
  if (/\b(lid|heater|filter|chiller)\b|open top|cabinet|\bair\b/.test(s)) return { area: 'equipment', topic: /\blid\b|open top/.test(s) ? 'lid' : /\b(heater|chiller)\b/.test(s) ? 'heater' : 'filter' };
  if (/nitrate|water change|ph\b|hardness|temperature|humidity/.test(s)) return { area: 'water', topic: /nitrate|water change/.test(s) ? 'nitrate' : 'chemistry' };
  if (/room|floor|tank minimum|stand|weight|glass|full/.test(s) || /^tank minimums|^spatial/.test(cat.toLowerCase())) return { area: 'tank', topic: 'size' };
  return { area: 'animals', topic: /group|male|female|pair|school/.test(s) ? 'group' : 'compatibility' };
}

const emptyAreas = <T,>(f: () => T) => Object.fromEntries(AREAS.map(a => [a, f()])) as Record<Area, T>;

export function evaluateTank(scene: Scene, active: number, ctx: EvalCtx): Evaluation {
  const S = scene.tanks[active] ?? scene.tanks[0], us = ctx.units === 'in';
  const m = checksModel(S, active, ctx.units, ctx.P);
  const byKey = new Map<string, Issue>(), order: Issue[] = [];
  const put = (key: string, mk: () => Omit<Issue, 'legacy'>, p: Placement) => {
    let i = byKey.get(key);
    if (!i) { i = { ...mk(), legacy: [] }; byKey.set(key, i); order.push(i); }
    i.legacy.push(p);
    // the worst provisional severity wins when two surfaces disagree (a contradiction step 2 resolves; it is pinned in the parity test)
    const rank = { red: 0, yellow: 1, grey: 2 } as const, mine = mk().severity;
    if (rank[mine] < rank[i.severity]) i.severity = mine;
  };
  // habitat topics
  m.habitat.cats.forEach(c => c.items.forEach((it, n) => {
    const a = areaOf(it.text, '', c.label);
    put(`t:${it.text}`, () => ({ id: `habitat.${c.label}.${n}`, ...a, severity: sevOfTone(c.tone), provisional: true, message: it.text }), { surface: 'habitat', cat: c.label, pos: n, tone: c.tone, text: it.text });
  }));
  // tank-minimum / compat / stand warnings above the meters
  m.habitat.warnings.forEach((w, n) => put(`t:${w.text}`, () => ({ id: `habitat.warning.${n}`, ...areaOf(w.text), severity: sevOfTone(w.tone), provisional: true, message: w.text }), { surface: 'habitat-warning', pos: n, tone: w.tone, text: w.text }));
  // notes groups
  let np = 0;
  m.notes.groups.forEach(g => g.items.forEach(it => {
    const a = areaOf(it.text, it.id, g.title), sev: Severity = g.title === 'Welfare and physical limits' || g.title === 'Your limits' ? 'red' : 'yellow';
    put(`t:${it.text}`, () => ({ id: `notes.${it.id}`, ...a, severity: sev, provisional: true, message: it.text }), { surface: 'notes', group: g.title, pos: np++, id: it.id, text: it.text });
  }));
  // report
  const rep = ctx.skipReport ? { warnings: [] as { level: string; text: string }[] } : reportOf(scene, active, ctx.P, ctx.now ?? Date.now());
  rep.warnings.forEach((w, n) => {
    const lab = m.habitat.cats.find(c => w.text.startsWith(`${c.label}: `));
    const key = byKey.has(`t:${w.text}`) || !lab ? `t:${w.text}` : `t:${w.text.slice(lab.label.length + 2)}`;
    put(key, () => ({ id: `report.${n}`, ...areaOf(w.text), severity: sevOfTone(w.level), provisional: true, message: w.text }), { surface: 'report', pos: n, level: w.level, text: w.text });
  });
  // life support and add-time needs (the engines' own lists, verbatim)
  lifeSupportOf(S, us).forEach((x, n) => put(`s:${x.kind}`, () => ({ id: `equipment.${x.kind}.missing`, area: 'equipment', topic: x.kind, severity: 'yellow', provisional: true, message: x.text }), { surface: 'support', pos: n, raw: x }));
  missingNeedsOf(S, us).forEach((x, n) => put(`n:${x.kind}:${x.text}`, () => ({ id: `need.${x.kind}`, ...areaOf(x.text, `need:${x.kind}`), severity: 'yellow', provisional: true, message: x.text }), { surface: 'need', pos: n, raw: x }));

  // stable order: red, yellow, grey; then area order; then first-seen (source order is deterministic)
  const rk = { red: 0, yellow: 1, grey: 2 } as const;
  const issues = order.map((i, k) => ({ i, k })).sort((a, b) => rk[a.i.severity] - rk[b.i.severity] || AREAS.indexOf(a.i.area) - AREAS.indexOf(b.i.area) || a.k - b.k).map(x => x.i);
  const seenId = new Map<string, number>();   // two issues can share a base id (one cover need per species): number the repeats so ids stay unique and stable
  for (const i of order) { const n = seenId.get(i.id) ?? 0; seenId.set(i.id, n + 1); if (n) i.id = `${i.id}#${n + 1}`; }
  const byArea = emptyAreas<Issue[]>(() => []), perArea = emptyAreas(() => ({ red: 0, yellow: 0, grey: 0 }));
  const counts = { red: 0, yellow: 0, grey: 0 };
  for (const i of issues) { byArea[i.area].push(i); perArea[i.area][i.severity]++; counts[i.severity]++; }
  return {
    issues, byArea, counts: { ...counts, perArea },
    meta: { cats: m.habitat.cats.map(c => ({ label: c.label, word: c.word, tone: c.tone })), notes: { count: m.notes.count, tone: m.notes.tone, info: m.notes.info, groupOrder: m.notes.groups.map(g => g.title) }, habitatPill: m.habitat.pill },
  };
}

// ---- projections: each old surface rebuilt from the list (step 1's parity proof) ----
const placed = <T extends Placement['surface']>(ev: Evaluation, s: T) => ev.issues.flatMap(i => i.legacy.filter((p): p is Extract<Placement, { surface: T }> => p.surface === s));
export const projectHabitatCats = (ev: Evaluation) => ev.meta.cats.map(c => ({ label: c.label, items: placed(ev, 'habitat').filter(p => p.cat === c.label).sort((a, b) => a.pos - b.pos).map(p => ({ text: p.text, tone: p.tone })) }));
export const projectHabitatWarnings = (ev: Evaluation) => placed(ev, 'habitat-warning').sort((a, b) => a.pos - b.pos).map(p => ({ tone: p.tone, text: p.text }));
export const projectNotes = (ev: Evaluation) => ev.meta.notes.groupOrder.map(title => ({ title, items: placed(ev, 'notes').filter(p => p.group === title).sort((a, b) => a.pos - b.pos).map(p => ({ id: p.id, text: p.text })) }));
export const projectReport = (ev: Evaluation) => placed(ev, 'report').sort((a, b) => a.pos - b.pos).map(p => ({ level: p.level, text: p.text }));
export const projectSupport = (ev: Evaluation) => placed(ev, 'support').sort((a, b) => a.pos - b.pos).map(p => p.raw);
export const projectNeeds = (ev: Evaluation) => placed(ev, 'need').sort((a, b) => a.pos - b.pos).map(p => p.raw);
