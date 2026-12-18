// R386 Stage B: Fix, Fix all, Notes "Fix these" and the bundle apply all go through the Keep guard (Store.guardedEdit) when `?keeptree` is on. A kept item that blocks a change is NAMED, never silently
// overridden, and nothing is released here: releasing is the person's choice (Stage C's card passes `release`). Flag off = the edits exactly as before (one editTank, no checks).
import type { Store } from '../../scene/store';
import type { TankSetup } from '../../scene/types';
import { keepTreeOn } from '../../scene/keepFlag';
import { keepWords, releaseTargetsOf, sceneNames, type KeepNames } from '../../scene/keepTree';
import { catLabel, itemName } from './equipment';
import type { ApplyResult } from '../../scene/proposal';
import type { Violation } from '../../scene/locks';
import { LIBRARY } from '../../scene/items';
import { speciesOf } from '../../data/species';
import { pieceName } from './scape';
import { combinePlans } from './systemEval';
import type { FixPlan } from './noteFixes';

type Say = (text: string, bad?: boolean) => void;
/** Names as the shell shows them: the same piece names as the Placed list, the species' common name. */
export const shellNames: KeepNames = { ...sceneNames(id => speciesOf({ species: id })?.name ?? id, v => LIBRARY[v]?.label ?? v), item: (t, it) => pieceName(t, it), cat: c => catLabel(c), gear: (c, i) => itemName(c, i) };
/** "Tank > Size and shape is kept" for what a refusal names, in the shell's words. */
export const refusalWords = (t: TankSetup, vs: readonly Violation[]): string => {
  const w = keepWords(t, vs, shellNames), keep = w.filter(x => x !== 'Keep'), only = w.length === 1 && w[0] === 'Keep';
  return only ? 'it would change the Keep settings' : `${keep.join(' and ')} ${keep.length === 1 ? 'is' : 'are'} kept`;
};

/** R386 C4: the words for an Apply that a kept item refused: names the kept item (`old` stays for a stale or out-of-scope refusal, and when the Keep tree is off). */
export const applyRefusal = (store: Store, r: Exclude<ApplyResult, { ok: true }>, old: string): string =>
  keepTreeOn() && r.reason === 'locks' && r.violations.length ? `Not applied: ${refusalWords(store.tank, r.violations)}.` : old;

/** One plan, one undo step. Returns whether it was applied; a refusal says which kept item is in the way (nothing changed). */
export function applyFix(store: Store, p: FixPlan, say: Say, release?: readonly string[]): boolean {
  const i = store.scene.active;
  if (!keepTreeOn()) { store.editTank(i, t => p.apply(t)); return true; }
  const r = store.guardedEdit(i, t => p.apply(t), { release });
  if (r.ok) return true;
  say(`Not applied (${p.what || p.label}): ${refusalWords(store.tank, r.violations)}.`, true);
  return false;
}

/** R386 C3: why a plan cannot be applied right now, in the shell's words, and what releasing would take (`targets`, what "Release X" passes back). Undefined when the plan is allowed. `release` is judged as already released. Changes nothing. */
export interface PlanBlock { words: string; names: string[]; targets: string[] }
export function judgePlan(store: Store, p: FixPlan, release: readonly string[] = []): PlanBlock | undefined {
  if (!keepTreeOn()) return undefined;
  const v = store.guardCheck(store.scene.active, t => p.apply(t), { release });
  return v.length ? { words: refusalWords(store.tank, v), names: keepWords(store.tank, v, shellNames), targets: releaseTargetsOf(v) } : undefined;
}

export interface FixManyResult { applied: FixPlan[]; skipped: { plan: FixPlan; why: string }[] }
/** Several plans as ONE undo group. Each is judged against the state the earlier ones produced; a conflicting plan is skipped and named, the rest apply. Never reported as fully fixed when one was skipped. */
export function applyFixes(store: Store, plans: FixPlan[], say: Say, releases?: ReadonlyMap<FixPlan, readonly string[]>): FixManyResult {
  const i = store.scene.active;
  if (!keepTreeOn()) { if (plans.length) store.editTank(i, t => (plans.length === 1 ? plans[0] : combinePlans(plans)).apply(t)); return { applied: plans, skipped: [] }; }
  const out: FixManyResult = { applied: [], skipped: [] }, key = `fixall-${Date.now()}`;
  store.seal();
  for (const p of plans) {
    const r = store.guardedEdit(i, t => p.apply(t), { coalesce: key, release: releases?.get(p) });
    if (r.ok) out.applied.push(p); else out.skipped.push({ plan: p, why: refusalWords(store.tank, r.violations) });
  }
  store.seal();
  if (out.skipped.length) say(`${out.applied.length} of ${plans.length} applied. Skipped: ${out.skipped.map(s => `${s.plan.what || s.plan.label} (${s.why})`).join('; ')}.`, true);
  return out;
}
