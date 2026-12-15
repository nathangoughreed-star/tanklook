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
    if (p.surface === 'notes') { const f = m.notes.rowFixes[p.text]; if (f) return f; }
  }
  const kind = /\.(lid|heater|filter)$/.exec(i.id.replace(/#\d+$/, ''))?.[1];
  return kind ? m.notes.fixes.find(f => f.kind === kind) : undefined;
}

export interface AreaView { area: Area; title: string; about: string; worst: Severity | 'ok'; red: number; yellow: number; grey: number; issues: (Issue & { fix?: FixPlan })[] }
export interface SystemView { verdict: string; red: number; yellow: number; tips: number; areas: AreaView[] }

export function systemView(ev: Evaluation, m: ChecksModel): SystemView {
  const areas: AreaView[] = AREAS.map(area => {
    const issues = ev.byArea[area].map(i => ({ ...i, ...(fixOf(i, m) ? { fix: fixOf(i, m) } : {}) }));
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
