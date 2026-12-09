// QA15 (R349): keep the equipment model (`brief.project.gear`) and the design's own gear in step after a Discover Apply.
// A proposal replaces whole fields (light, tech, ...), so for a light / filter / heater it changed, the model's "in use" item must name the part now on the design,
// and the unit's own `owned` flag (what the cost engine reads, QA13) must say exactly whether that item is in the owned list. The caller (applyProposal) runs this on
// the tank it is about to store, so the design and the model change in the same undo step.
import type { TankSetup } from './types';
import { filterUnits, heaterUnits, techOf, withUnits } from './tech';
import { gearItemOf, gearOfTank, editGear, isOwned, setInUse, GENERIC } from './gearOwn';
import { hoodProduct } from '../data/hoods';

const PARTS = ['light', 'heater', 'filter'] as const;
type Part = typeof PARTS[number];
const own = (item: string) => item.startsWith('own:');   // a brand we do not list: it sits on the design as the generic part

/** Does the model's in-use item already name what the design holds? */
function names(S: TankSetup, part: Part, use: string): boolean {
  const on = gearItemOf(S, part);
  if (use === on) return true;
  if (own(use) && on === GENERIC) return true;
  return part === 'light' && S.lid === 'hood' && !!hoodProduct(use) && S.hoodProduct === use;   // a hood holds its own lamps
}

function flag(S: TankSetup, part: Part, on: boolean): void {
  const set = <T extends { owned?: boolean; paidUsd?: number }>(u: T): T => { const { owned: _o, paidUsd: _p, ...rest } = u; return (on ? { ...rest, owned: true, ...(u.paidUsd !== undefined ? { paidUsd: u.paidUsd } : {}) } : rest) as T; };
  if (part === 'light') { if (!!S.light.owned !== on && !(S.lid === 'hood' && hoodProduct(S.hoodProduct))) S.light = set(S.light); return; }
  const t = techOf(S), units = part === 'heater' ? heaterUnits(t) : filterUnits(t);
  if (!units.length || !!units[0].owned === on) return;
  const next = [set(units[0]), ...units.slice(1)];
  S.tech = { ...(part === 'heater' ? withUnits(t, 'heater', next as never) : withUnits(t, 'filter', next as never)), preset: t.preset };
}

/** After `before` -> `after` (a proposal's result): reconcile the gear model on `after` for each part whose item changed. Mutates `after`. */
export function reconcileGearAfterApply(before: TankSetup, after: TankSetup): void {
  if (!after.brief?.project?.gear) return;
  for (const part of PARTS) {
    const cur = after.brief?.project?.gear?.[part]; if (cur?.use === undefined) continue;
    // only a part whose item changed gets a new "in use"; an unchanged one keeps what the person set (its flag is still re-read from the model: a proposal replaces whole units)
    if (gearItemOf(before, part) !== gearItemOf(after, part) && !names(after, part, cur.use)) editGear(after, g => setInUse(g, part, gearItemOf(after, part)));
    const g = gearOfTank(after), use = g[part]?.use;
    if (use !== undefined && names(after, part, use)) flag(after, part, isOwned(g, part, use));
  }
}
