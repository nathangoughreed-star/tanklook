// QA20 (R351, LJ1 04C): what a proposal costs BEFORE it is accepted. The figures come from the same steps Apply takes (scene/proposal.ts applyProposal): checkProposal's result,
// reconcileGearAfterApply (the owned flag follows the gear the proposal put on), dropHeld, then the header's own demandFor + costView, so owned gear, price overrides, sale prices and
// rounding are the header's rules, not a second set. A tiny publish/subscribe holds "the proposal now on view" between the Discover section and the header.
import type { TankSetup } from '../../scene/types';
import { checkProposal, type Proposal } from '../../scene/proposal';
import { reconcileGearAfterApply } from '../../scene/gearSync';
import { dropHeld } from '../../scene/locks';
import { demandFor, costView, usd } from './checks';
import { fmtMinDelta } from '../../units';
import type { UserProfile } from '../../demand/types';

export interface PropCost {
  /** the header's figure strings for the tank as it would be after Apply (the same strings the header shows once applied) */
  setup: string; monthly: string; minutes: string;
  /** the change from the tank as it is now ("+$580", "+$6/mo", "+35 min/wk"; "same" when it does not move) */
  dSetup: string; dMonthly: string; dMinutes: string;
}
const sgn = (v: number, f: (n: number) => string, tiny: number, unit = '') => Math.abs(v) < tiny ? 'same' : (v < 0 ? '−' : '+') + f(Math.abs(v)) + unit;
/** null when the proposal cannot be applied (Apply would refuse it) or the tank has no price yet. */
export function proposalCost(tank: TankSetup, effTank: TankSetup, p: Proposal, active: number, P: UserProfile): PropCost | null {
  try {
    const c = checkProposal(tank, p, effTank);
    if (!c.ok) return null;
    reconcileGearAfterApply(tank, c.after); dropHeld(c.after);
    const D1 = demandFor(c.after, active, P), D0 = demandFor(tank, active, P), v = costView(D1, 8, { S: c.after, P });
    const a = D1.totals, b = D0.totals;
    return { setup: v.setup, monthly: v.monthly, minutes: v.minutes,
      dSetup: sgn(a.setupUsd - b.setupUsd, usd, 0.5), dMonthly: sgn(a.upkeepUsdMo - b.upkeepUsdMo, usd, 0.5, '/mo'), dMinutes: Math.abs(a.minPerWeek - b.minPerWeek) < 2.5 ? 'same' : `${fmtMinDelta(a.minPerWeek - b.minPerWeek)}/wk` };
  } catch { return null; }
}

let cur: Proposal | null = null;
const subs = new Set<(p: Proposal | null) => void>();
export const proposalOnView = (): Proposal | null => cur;
export function setProposalOnView(p: Proposal | null): void { if (cur === p) return; cur = p; for (const f of subs) f(p); }
export function onProposalView(f: (p: Proposal | null) => void): () => void { subs.add(f); return () => { subs.delete(f); }; }
