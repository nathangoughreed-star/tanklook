// QA20 (R351, LJ1 04C): what a proposal costs BEFORE it is accepted. The figures come from the same steps Apply takes (scene/proposal.ts applyProposal): checkProposal's result,
// reconcileGearAfterApply (the owned flag follows the gear the proposal put on), dropHeld, then the header's own demandFor + costView, so owned gear, price overrides, sale prices and
// rounding are the header's rules, not a second set. A tiny publish/subscribe holds "the proposal now on view" between the Discover section and the header.
import { Store } from '../../scene/store';
import { prepareProposal, type Proposal } from '../../scene/proposal';
import { demandFor, costView, usd } from './checks';
import { fmtMinDelta } from '../../units';
import type { UserProfile } from '../../demand/types';

export interface PropCost {
  /** the header's figure strings for the tank as it would be after Apply (the same strings the header shows once applied) */
  setup: string; monthly: string; minutes: string;
  /** the change from the tank as it is now ("+$580", "+$6/mo", "+35 min/wk"; "same" when it does not move) */
  dSetup: string; dMonthly: string; dMinutes: string;
}
export const changeWord = (v: number, f: (n: number) => string, tiny: number, unit = '') => Math.abs(v) < tiny ? 'same' : (v < 0 ? '−' : '+') + f(Math.abs(v)) + unit;
/** null when Apply would refuse the proposal (stale revision, locks, scope) or the tank has no price yet. The candidate is the one Apply commits (prepareProposal), laid through the Store's own scene normalization on a scratch copy. */
export function proposalCost(store: Store, p: Proposal, P: UserProfile): PropCost | null {
  try {
    const r = prepareProposal(store, p);
    if (!r.ok) return null;
    const i = store.scene.active, scratch = new Store(structuredClone(store.scene));
    scratch.update(s => { s.tanks[i] = structuredClone(r.candidate); });
    const D1 = demandFor(scratch.tank, i, P), D0 = demandFor(store.tank, i, P), v = costView(D1, 8, { S: scratch.tank, P });
    const a = D1.totals, b = D0.totals;
    return { setup: v.setup, monthly: v.monthly, minutes: v.minutes,
      dSetup: changeWord(a.setupUsd - b.setupUsd, usd, 0.5), dMonthly: changeWord(a.upkeepUsdMo - b.upkeepUsdMo, usd, 0.5, '/mo'), dMinutes: Math.abs(a.minPerWeek - b.minPerWeek) < 2.5 ? 'same' : `${fmtMinDelta(a.minPerWeek - b.minPerWeek)}/wk` };
  } catch { return null; }
}

let cur: Proposal | null = null;
const subs = new Set<(p: Proposal | null) => void>();
export const proposalOnView = (): Proposal | null => cur;
export function setProposalOnView(p: Proposal | null): void { if (cur === p) return; cur = p; for (const f of subs) f(p); }
export function onProposalView(f: (p: Proposal | null) => void): () => void { subs.add(f); return () => { subs.delete(f); }; }

/** QA28: what the header does when Discover tells it the proposal on view changed. While the cost drawer holds the idea (keep), a "nothing on view" (Discover closing because the drawer opened) is ignored; a new proposal always wins and ends the hold. */
export function ideaUpdate(incoming: Proposal | null, keep: boolean): { set: boolean; keep: boolean } {
  return incoming ? { set: true, keep: false } : keep ? { set: false, keep: true } : { set: true, keep: false };
}
