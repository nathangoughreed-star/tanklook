# QA20: proposal cost disclosure (R351, ChatGPT "Medium: 04C")

## Asked vs done
- Asked: while a proposal is on view, label the header figure as the installed tank's and show the proposal's total or change, priced by Apply's rules. Behind a new flag, default off.
- Done: flag `?propcost` (`src/scene/propcostFlag.ts`, `window.__propCost` override). With it on, the header cost button reads "This tank now $A · $B/mo · C  | With this idea $A' · $B'/mo · C' (+change, +change/mo, +change/wk)" while a Discover preview (single idea or gallery pick) is on view. Flag off: the header JSX takes the original branch, text unchanged.
- Pricing: `src/shell/logic/propCost.ts` `proposalCost` runs the steps `applyProposal` runs (checkProposal -> reconcileGearAfterApply -> dropHeld), then the header's own `demandFor` + `costView`. Owned gear, price overrides, sale prices and rounding are therefore the header's rules. A proposal Apply would refuse (locks, scope) shows no figure.
- Wiring: DiscoverSection publishes the proposal on view (cleared when stale, closed or unmounted); App reads it only when the flag is on.

## Tests (`test/qa20-proposal-cost.test.ts`, 6 pass)
- 04C-like tank (owned filter in use, Must-use heater, typed price on the tank line, proposal swaps light and adds fish): preview total equals the header after a real `applyProposal`, and differs from the pre-Apply header.
- Refused proposal gives no figure; asking does not touch the tank.
- Flag off: default off, header cost model byte-identical with a proposal published; subscribe/unsubscribe.

## Not validated / limits
- Assistant batch Apply has no on-screen preview in the shell (execute.ts applies directly), so it is not covered; the legacy non-`?ui=2` Discover panel is not changed.
- The "Fits" panel and cost drawer are unchanged: they still show the current tank (the drawer is labelled by the header only).
- Phone check strip uses the same CheckBar; width not checked on a phone.

## Open questions for ChatGPT
- Is "This tank now / With this idea" the right wording, and should the change be shown by default instead of the long form?

## Screenshots
None taken. The browser lock (gb-browser-c38.lock) was held by PX6 (lock file 35 min old when first seen) and still held after a 9 minute wait, so the browser step was skipped, not looped. The visible header text is therefore not checked on screen.

## Queue status
Entry: filled in by the report.

## Block 2 (ChatGPT review of PR #3, comment 7624197494)
- Freshness: new pure `prepareProposal(store, p)` in `src/scene/proposal.ts` does the baseRev check, checkProposal, reconcileGearAfterApply and dropHeld. `applyProposal` and `proposalCost` both call it, so they cannot drift. A stale proposal has no estimate and Apply refuses it (test: the store moves under a visible proposal).
- Normalization: `proposalCost(store, p, P)` lays the prepared candidate through a scratch `Store`'s own `update` (holdKitAndModel and the rest), then prices that tank with the header's `demandFor` + `costView`.
- Parity tests (estimate equals header after a real Apply): 04C-like, integrated kit swap, kit tank with a light change (kit gear held back), held gear (Keep filter), altered price override. Change words asserted against actual totals; rounding boundaries of `changeWord` (0.49 same, 0.5 +$1, -0.5 -$1, 1.5 +$2, 579.6 +$580). 12 tests in `test/qa20-proposal-cost.test.ts` pass; qa19-kit-filter-swap, qa15-gear-consistency, fc1-fix-completeness, qa5-model-lock-intent also pass (56 passed, 1 expected fail).
- Drawer: with the flag on and a proposal on view, the Cost drawer starts with "This tank now. These figures are the tank as it is now. With the idea on view: ..." (`propNote` in `drawers.tsx`).
- Browser / 412 px layout / screenshots: NOT done. The browser lock was held by PX6, then DP1, through more than 25 minutes of waiting (it was already 77 minutes old at first look). No screenshots exist; narrow-width layout is unverified.
