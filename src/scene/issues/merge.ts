// QA40 (R373) step 2: from the step-1 list to the System Evaluation list: severity from the one table, repeated wording cleaned, and same-need issues merged
// into one issue that names everyone it concerns (cover said once per species -> once; heater / lid / filter said by two engines -> once).
import type { Scene } from '../types';
import { getSpecies } from '../../data/species';
import { AREAS, type Area, type Evaluation, type Issue } from './model';
import { severityOf } from './severity';

/** "Betta bettas jump" -> "Bettas jump": a species name pasted twice (C11) */
export const cleanMessage = (s: string): string => s.replace(/\b(\w+(?: \w+)?) \1s\b/gi, (_m, a: string) => `${a}s`).replace(/\.$/, '');

/** the need a line is about, when it is one of the equipment/plant needs that engines word separately (C1, C4, C7, C10) */
export function needKeyOf(i: Issue): string | undefined {
  const id = i.id.replace(/^notes\./, ''), s = i.message.toLowerCase();
  if (/\bneeds? a lid\b|open top|^lid:|^need:lid|^lid:open/.test(`${s}`) || /^(lid:open|need:lid|need\.lid)/.test(id)) return 'lid';
  if (/^heater not chosen|^heater:|add a heater|water temperature:.*heater/.test(s) || /heater|^temp:(hold:noheater|target)/.test(id)) return 'heater';
  if (/^filter not chosen|^filter:/.test(s) || /^need[:.]filter|^equipment\.filter/.test(id)) return 'filter';
  if (/plant densely|dense(ly)? planting|^cover:|cave or arch|add a cave/.test(s) || /^need[:.]cover/.test(id)) return 'cover';
  return undefined;
}

const speciesNames = (S: Scene['tanks'][number]) => [...new Set(S.fish.map(f => getSpecies(f.species)?.name).filter((x): x is string => !!x))];

export function systemEvaluation(ev: Evaluation, scene: Scene, active: number): Evaluation {
  const S = scene.tanks[active] ?? scene.tanks[0], names = speciesNames(S);
  const whoOf = (m: string) => names.filter(n => m.toLowerCase().includes(n.toLowerCase()));
  const labels = ev.meta.cats.map(c => `${c.label}: `), stripCat = (m: string) => { const l = labels.find(x => m.startsWith(x)); return l ? m.slice(l.length) : m; };
  const all = new Set(ev.issues.map(i => cleanMessage(i.message)));
  const stripAny = (m: string) => { const x = /^[A-Z][A-Za-z ]{3,22}: /.exec(m); return x && all.has(cleanMessage(m.slice(x[0].length))) ? m.slice(x[0].length) : m; };
  const climate = !S.water.on;
  const out: Issue[] = [], by = new Map<string, Issue>();
  for (const i0 of ev.issues) {
    const i: Issue = { ...i0, message: cleanMessage(stripAny(stripCat(i0.message))), area: climate && (i0.area === 'water' || /too dim|too bright|\buvb\b|humid|basking|too (hot|cold|warm)/i.test(i0.message)) ? 'climate' : i0.area, severity: severityOf(i0), provisional: false, who: whoOf(i0.message), legacy: [...i0.legacy] };
    const k = needKeyOf(i);
    const predation = /^predation not researched/i.test(i.message);
    if (predation) i.message = 'Predation not researched between some of these animals';
    const key = predation ? 'pred' : k ? `need:${k}` : `m:${i.message.toLowerCase().replace(/[.;,]?\s*not checked: the tool cannot.*$/, '').replace(/\s*\(?the tool cannot check this\)?\.?$/, '')}`;
    const have = by.get(key);
    if (!have) { by.set(key, i); out.push(i); if (k) { i.id = `${i.area}.${k}`; } continue; }
    have.who = [...new Set([...(have.who ?? []), ...(i.who ?? [])])]; have.legacy.push(...i.legacy);
    if (i.severity === 'red') have.severity = 'red';
    // a merged need keeps the shorter wording that does not name one species only
    if (k && (i.who?.length ?? 0) > (have.who?.length ?? 0) - (i.who?.length ?? 0) && i.message.length < have.message.length && !i.who?.length) have.message = i.message;
  }
  const rk = { red: 0, yellow: 1, grey: 2 } as const;
  const issues = out.map((i, n) => ({ i, n })).sort((a, b) => rk[a.i.severity] - rk[b.i.severity] || AREAS.indexOf(a.i.area) - AREAS.indexOf(b.i.area) || a.n - b.n).map(x => x.i);
  const ids = new Map<string, number>(); for (const i of issues) { const n = ids.get(i.id) ?? 0; ids.set(i.id, n + 1); if (n) i.id = `${i.id}#${n + 1}`; }
  const byArea = Object.fromEntries(AREAS.map(a => [a, [] as Issue[]])) as Record<Area, Issue[]>;
  const perArea = Object.fromEntries(AREAS.map(a => [a, { red: 0, yellow: 0, grey: 0 }])) as Evaluation['counts']['perArea'];
  const counts = { red: 0, yellow: 0, grey: 0 };
  for (const i of issues) { byArea[i.area].push(i); perArea[i.area][i.severity]++; counts[i.severity]++; }
  return { ...ev, issues, byArea, counts: { ...counts, perArea } };
}
