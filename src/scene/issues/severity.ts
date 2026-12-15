// QA40 (R373) step 2: the ONE place the colour rule (Nathan 12-13, R371) lives for the System Evaluation list.
// yellow = "you need something to complete this properly"; red = "you have personally made decisions that are incompatible";
// grey = the tool cannot check it / a tip (non-removable, never counted: decisions.md 12-13).
// Precedence when two old surfaces disagreed (C6: Room used 100-125% is a Habitat caution but a Notes gate): the Habitat placement wins (it carries the QA34/QA39 caps),
// then the report, then the Notes group.
import type { Issue, Severity } from './model';

const UNCHECKED = /the tool cannot (check|see)|not checked|not researched|cannot check this/i;
const rank = (s: Severity) => s === 'red' ? 0 : s === 'yellow' ? 1 : 2;

export function severityOf(i: Issue): Severity {
  if (UNCHECKED.test(i.message)) return 'grey';
  const hab = i.legacy.find(p => p.surface === 'habitat' || p.surface === 'habitat-warning');
  if (hab && 'tone' in hab) return hab.tone === 'bad' || hab.tone === 'problem' ? 'red' : hab.tone === 'neutral' || hab.tone === 'unknown' ? 'grey' : 'yellow';
  const rep = i.legacy.find(p => p.surface === 'report');
  if (rep && 'level' in rep) return rep.level === 'problem' ? 'red' : rep.level === 'unknown' ? 'grey' : 'yellow';
  // a missing thing (heater, filter, lid, cover) is only ever yellow
  if (i.legacy.some(p => p.surface === 'support' || p.surface === 'need')) return 'yellow';
  const n = i.legacy.find(p => p.surface === 'notes');
  if (n && 'group' in n) return n.group === 'Welfare and physical limits' || n.group === 'Your limits' ? 'red' : 'yellow';
  return i.severity;
}
export const worst = (a: Severity, b: Severity): Severity => rank(a) <= rank(b) ? a : b;
