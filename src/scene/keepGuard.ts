// R386 Stage B: THE Keep guard. One pure judgement every tool's apply path uses: given the design just before and the design as it will land (after the store's own normalizing), what does the change
// break? Built only from existing parts: lockViolations over the UNION of scene locks and the equipment model's locks (locksOf), the "a tool never changes locks" rule (as checkProposal had it), and diffTouches for
// an area whose Discover switch is off. Only active behind `?keeptree` for callers that did not guard before (Fix, bundles); checkProposal adds the off-area check only when the flag is on.
import { diffTouches } from './scope';
import { discoverIsOn } from './discoverScope';
import { ITEM_PROPS, TANK_PROPS, lockViolations, locksOf, type Violation } from './locks';
import { ensureUids } from './uid';
import { releaseKeeps } from './keepTree';
import type { TankSetup } from './types';

const ITEM_GROUPS = Object.keys(ITEM_PROPS);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** QA5: the equipment model's lock intent as plain data (moved here so checkProposal and the guard read it one way). */
export const modelLockIntent = (t: TankSetup): Record<string, string[]> => {
  const g = t.brief?.project?.gear ?? {}, out: Record<string, string[]> = {};
  for (const cat of Object.keys(g).sort()) { const l = g[cat]?.locked; if (l?.length) out[cat] = [...l].sort(); }
  return out;
};

/** Areas a change touched whose Discover switch is off in `before` (the whole area is kept: additions and removals count). */
export function areaViolations(before: TankSetup, after: TankSetup): Violation[] {
  return diffTouches(before, after).tabs.filter(tab => !discoverIsOn(before, tab)).map(tab => ({ kind: 'area' as const, target: tab, detail: `The ${tab} area is kept; the change touches it.` }));
}
/** Does lock `a` still hold everything lock `b` held? (no props = every group; the tank's `room` is covered by `stand` and `lid` together) */
const covers = (a: { props?: string[] }, b: { props?: string[] }, all: readonly string[]) => {
  const A = a.props?.length ? a.props : all, B = b.props?.length ? b.props : all;
  return B.every(g => A.includes(g) || (g === 'room' && A.includes('stand') && A.includes('lid')));
};
/** A tool's change may not edit the Keep settings themselves (the locks, the area switches, a required product). `addOnly` (a bundle writes its own kit locks): new locks are fine, but every lock that was there must still hold what it held. */
export function lockEditViolations(before: TankSetup, after: TankSetup, addOnly = false): Violation[] {
  const bad: Violation[] = [{ kind: 'locks', target: 'locks', detail: 'A tool cannot change the Keep settings.' }];
  if (!same(before.discoverOn, after.discoverOn) || !same(modelLockIntent(before), modelLockIntent(after))) return bad;
  if (!addOnly) return same(before.locks, after.locks) ? [] : bad;
  const A = after.locks, B = before.locks; if (!B) return [];
  const all = (t: string) => t === 'tank' ? Object.keys(TANK_PROPS) : t === 'substrate' || t === 'backdrop' ? [] : ITEM_GROUPS;
  const lost = B.objects.some(o => { const n = A?.objects.find(x => x.target === o.target); return !n || !covers(n, o, all(o.target)); }) || B.roster.some(r => !A?.roster.some(x => x.species === r.species && x.mode === r.mode && x.n === r.n));
  return lost ? bad : [];
}

/** Every Keep this change breaks. `addLocks`: the tool writes its own locks (a bundle's kit locks); it may add but never loosen one. `release` names keeps the person chose to release for this one change (see releaseKeeps): they are dropped from both sides first, so the change is judged against everything else. Pure. */
export function keepGuard(before: TankSetup, after: TankSetup, o: { release?: readonly string[]; addLocks?: boolean } = {}): Violation[] {
  const b = ensureUids(structuredClone(before)), a = ensureUids(structuredClone(after));
  if (o.release?.length) { releaseKeeps(b, o.release); releaseKeeps(a, o.release); }
  return [...lockViolations(b, a, locksOf(b)), ...lockEditViolations(b, a, o.addLocks), ...areaViolations(b, a)];
}
