// QA40 (R373) step 3: the System Evaluation view-model: areas ordered by worst severity, each issue with the one-click fix the old surfaces already offer for it.
// Pure; the screen (shell/systemEval.tsx) only draws this. Grey tips are never counted and never removable (Nathan 12-13).
import { AREAS, type Area, type Evaluation, type Issue, type Severity } from '../../scene/issues/model';
import type { ChecksModel } from './checks';
import type { FixPlan } from './noteFixes';

export const AREA_TITLE: Record<Area, string> = { animals: 'Animals', plants: 'Plants', equipment: 'Equipment', tank: 'Tank', water: 'Water', care: 'Care', climate: 'Climate' };
export const AREA_ABOUT: Record<Area, string> = {
  animals: 'compatibility, group and sex, behavior', plants: 'health, light, CO2, fertiliser, substrate, cover', equipment: 'filter, heater, lid, light, air',
  tank: 'size, stocking, weight', water: 'temperature, chemistry, nitrate, maintenance', care: 'your own limits and basics', climate: 'heat, humidity, UVB',
};
const rk = { red: 0, yellow: 1, grey: 2 } as const;

/** the fix the old drawers already show for this issue (Habitat row fix, Notes row fix, or the Notes group fix of the same kind), if any */
export function fixOf(i: Issue, m: ChecksModel): FixPlan | undefined {
  for (const p of i.legacy) {
    if (p.surface === 'habitat') { const f = m.habitat.cats.find(c => c.label === p.cat)?.items.find(t => t.text === p.text)?.fix; if (f) return f; }
    if (p.surface === 'notes') {
      const f = m.notes.rowFixes[p.text]; if (f) return f;
      const id = m.notes.groups.flatMap(g => g.items).find(t => t.text === p.text)?.id;   // R373: the Notes group buttons (deepen the bed, the temperature fixes) cover rows by note id
      const g = id ? m.notes.fixes.find(x => x.ids.includes(id)) : undefined; if (g) return g;
    }
    if (p.surface === 'habitat-warning') { const f = m.habitat.warnings.find(w => w.text === p.text)?.fix; if (f) return f; }
  }
  if (/of substrate (to root|to dig)|needs at least [0-9.]+ in of substrate/.test(i.message)) { const f = m.notes.fixes.find(x => x.kind === 'deepen'); if (f) return f; }
  const kind = /\.(lid|heater|filter)$/.exec(i.id.replace(/#\d+$/, ''))?.[1];
  return kind ? m.notes.fixes.find(f => f.kind === kind) : undefined;
}

/** the full wording and the changes that would clear it: the Habitat row's own `text` and `how` when it has one, else the cleaned message */
export function whyOf(i: Issue, m: ChecksModel): { text: string; how: string[] } | undefined {
  for (const p of i.legacy) if (p.surface === 'habitat') { const it = m.habitat.cats.find(c => c.label === p.cat)?.items.find(t => t.text === p.text); if (it) return { text: cleanMessage(it.text), how: it.how }; }
  const text = cleanMessage(i.message);
  return text && text !== shortOf(i, m) ? { text, how: [] } : undefined;
}

/** why a yellow has no button: what the person does instead (R367: every yellow has a fix or says why not) */
export function noFixReason(i: Issue): string {
  const s = i.message.toLowerCase();
  if (/male|female|group|school|pair/.test(s)) return 'Needs your choice: set the sex of the ones you have, or add the right mix, in Animals';
  if (/light|co2|fertili/.test(s)) return 'Change it on the Plants card (light, CO2 or fertiliser)';
  if (/eat|uproot|nip/.test(s)) return 'Needs your choice: swap the plants or the animals';
  if (/nitrate|water change/.test(s)) return 'Maintenance: it is cleared by more or bigger water changes';
  if (/bed is up to/.test(s)) return 'Needs your choice: make the bed shallower in Hardscape (or add rooted plants or Malaysian trumpet snails)';
  if (/sharp|sand or smooth/.test(s)) return 'Needs your choice: switch the bed to sand or smooth fine gravel in Hardscape';
  if (/stand is rated/.test(s)) return 'No listed stand is rated for this tank: pick a larger tank stand, or choose Generic, in Tank';
  if (/substrate/.test(s)) return 'Change the substrate in Hardscape';
  return 'Needs your choice: change it in its own section';
}

export interface AreaView { area: Area; title: string; about: string; worst: Severity | 'ok'; red: number; yellow: number; grey: number; issues: (Issue & { fix?: FixPlan; /** R367: a yellow with no one-click fix says why (never silent) */ noFix?: string; /** the full line and what would change it, behind "Why" */ why?: { text: string; how: string[] } })[] }
export interface SystemView { verdict: string; red: number; yellow: number; tips: number; areas: AreaView[] }

export function systemView(ev: Evaluation, m: ChecksModel): SystemView {
  const areas: AreaView[] = AREAS.map(area => {
    const issues = ev.byArea[area].map(i => { const fix = fixOf(i, m), why = whyOf(i, m); return { ...i, ...(why ? { why } : {}), ...(fix ? { fix } : i.severity === 'yellow' ? { noFix: noFixReason(i) } : {}) }; });
    const c = ev.counts.perArea[area];
    return { area, title: AREA_TITLE[area], about: AREA_ABOUT[area], worst: c.red ? 'red' as const : c.yellow ? 'yellow' as const : c.grey ? 'grey' as const : 'ok' as const, ...c, issues };
  });
  const order = (a: AreaView) => a.worst === 'ok' ? 3 : rk[a.worst];
  areas.sort((a, b) => order(a) - order(b) || AREAS.indexOf(a.area) - AREAS.indexOf(b.area));
  const { red, yellow, grey } = ev.counts;
  const verdict = red ? `${red} of your choices clash${yellow ? `; ${yellow} more thing${yellow === 1 ? '' : 's'} would complete this tank` : ''}.`
    : yellow ? `No red: nothing you chose clashes. ${yellow} thing${yellow === 1 ? '' : 's'} would complete this tank.` : 'All clear: nothing to fix.';
  return { verdict, red, yellow, tips: grey, areas };
}

// ---- QA40 (Nathan 12-15): short lines, and what a fix costs before it is confirmed ----
import type { TankSetup } from '../../scene/types';
import type { UserProfile } from '../../demand/types';
import { demandFor } from './checks';
import { cleanMessage, needKeyOf } from '../../scene/issues/merge';

/** the one plain line for a card: the Habitat row's own short form when it has one, else the first clause of the message */
export function shortOf(i: Issue, m: ChecksModel): string {
  const need = needKeyOf(i), n = /about (\d+) plants/.exec(i.message)?.[1];
  if (need === 'lid') return 'Needs a lid: the top is open';
  if (need === 'heater') return 'Needs a heater: the water would run cold';
  if (need === 'filter') return 'Needs a filter';
  if (need === 'cover') return n ? `Needs more plants for cover (about ${n})` : 'Needs more cover';
  for (const p of i.legacy) {
    if (p.surface === 'habitat') { const s = m.habitat.cats.find(c => c.label === p.cat)?.items.find(t => t.text === p.text)?.short; if (s) return cleanMessage(s); }
    if (p.surface === 'habitat-warning') { const s = m.habitat.warnings.find(w => w.text === p.text)?.short; if (s) return cleanMessage(s); }
  }
  const first = cleanMessage(i.message).split(/(?<=[.;])\s|: | so /)[0];
  return first.length > 110 ? first.slice(0, 107) + '...' : first;
}

export interface Consequence { setup: number; upkeep: number; minutes: number; known: boolean }
/** setup cost, monthly upkeep and weekly time a fix adds, from a dry run on a copy (the same demand engine the Cost drawer reads). Prices are guesses unless overridden. */
export function consequenceOf(S: TankSetup, p: FixPlan, P: UserProfile, active: number): Consequence {
  try {
    const before = demandFor(S, active, P).totals, T = structuredClone(S); p.apply(T);
    const after = demandFor(T, active, P).totals;
    return { setup: after.setupUsd - before.setupUsd, upkeep: after.upkeepUsdMo - before.upkeepUsdMo, minutes: after.minPerWeek - before.minPerWeek, known: true };
  } catch { return { setup: 0, upkeep: 0, minutes: 0, known: false }; }
}
export const sumConsequences = (cs: Consequence[]): Consequence => ({ setup: cs.reduce((s, c) => s + c.setup, 0), upkeep: cs.reduce((s, c) => s + c.upkeep, 0), minutes: cs.reduce((s, c) => s + c.minutes, 0), known: cs.every(c => c.known) });

/** several fixes applied as ONE undo step (the App applies a plan inside one store update) */
export function combinePlans(plans: FixPlan[]): FixPlan {
  return { kind: plans[0].kind, label: `Fix ${plans.length} things`, what: plans.map(p => p.label).join(', '), count: plans.reduce((s, p) => s + p.count, 0), ids: plans.flatMap(p => p.ids), describe: plans.map(p => p.describe).join(' '), apply: t => { for (const p of plans) p.apply(t); } };
}
/** the distinct fixes for a set of issues (two cards can offer the same fix) */
export function fixesOfIssues(issues: AreaView['issues']): FixPlan[] {
  const seen = new Set<string>(), out: FixPlan[] = [];
  for (const i of issues) if (i.fix) { const k = `${i.fix.kind}|${i.fix.label}|${i.fix.describe}`; if (!seen.has(k)) { seen.add(k); out.push(i.fix); } }
  return out;
}
