# QA28: ?propcost on a narrow screen (2026-12-11)

Flag `?propcost` stays default OFF. With it off the header markup, the Discover panel and the cost drawer are unchanged (the old chip branch is the same JSX; the new CSS classes appear only in the flag-on chip).

## Asked
From CH2 block 2 (V1, N2; `research/chatgpt/CH2-challenger-writeup-2026-12-11.md`): at 412 px the strip chip read "This tank now $72 · With this" and the idea figure was cut off; tapping the chip opened "Cost and time" without the "With this idea" line, because opening the drawer closes Discover on a phone and Discover's unmount clears the proposal on view (`src/shell/discover.tsx:129`).

## Done
1. **Narrow chip** (`src/shell/App.tsx` CheckBar, `src/shell/shell.css`): with a proposal on view, the chip holds the long form (`pcfull`, unchanged text, used on desktop) and a compact form (`pccompact`, phone only): `$80 → $886`. The change (+$805, +$18/mo, +45 min/wk) is in the chip's tooltip and in the drawer line. Reason for dropping "Now" and the delta from the chip: at 412 px the chips are about 123 px wide and clip long text ("Now $80 → $886 (+$8" was still cut off in my first try).
2. **Drawer keeps the idea** (`App.tsx`, `src/shell/logic/propCost.ts` `ideaUpdate`): tapping the Cost chip while an idea is on view sets a hold. Discover's "nothing on view" that follows is ignored while the hold is on; a new proposal ends the hold; when the drawer closes (any way) the header goes back to what Discover really has on view (nothing, if Discover closed). Staleness is unchanged: `proposalCost` still returns null when `prepareProposal` refuses (baseRev, locks, scope), so a stale idea shows no line.
3. **Tests** (`test/qa20-proposal-cost.test.ts`, 15 pass, was 12): hold logic (clear ignored while held, new proposal wins, no hold = clear); a kept proposal prices while fresh and gives null after the tank changed; flag off = old header branch and `propCostOn()` false.

## Pictures (`research/screens/QA28/`)
Route: `?propcost`, blank freshwater tank, Discover > Whole tank > Show me three setups > first card (Dutch Garden), then tap the cost chip. Before = live tanklook.com; after = local dev server of this branch. Headless Chrome, 412 x 915 (mobile emulation) and 1400 x 900.
- before-m412-1-preview.jpg, before-m412-2-drawer.jpg, after-m412-1-preview.jpg, after-m412-2-drawer.jpg
- before-1400-1-preview.jpg, before-1400-2-drawer.jpg, after-1400-1-preview.jpg, after-1400-2-drawer.jpg

Measured: after at 412, chip reads "$80 → $886" fully (chip 75 px wide, no clipping); drawer shows "With the idea on view: $886 to set up, $18/mo, 1 h 10 min/wk (+$805, +$18/mo, +45 min/wk)". At 1400 the chip is the long form, as before.

## Not validated
- No component test of the React header (no DOM test harness here); the drawer hold is verified by the pure-function test plus the screenshots, not by a mounted-component test.
- Real touch devices, iOS Safari, widths between 412 and the phone breakpoint, and a 320 px screen.
- Closing the drawer by Escape/back after the hold (code path is the same effect, not exercised by screenshot).
- The live "before" pictures were taken from build live at the time; the drawer "With this idea" line may differ if live moved.

## Open questions for ChatGPT
- Is the compact "$80 → $886" enough on the strip, or should the delta (+$805) be visible without opening the drawer (needs a taller chip)?
- Should the drawer line become a labelled row rather than the grey sentence?

Queue: see commit on `ready/qa28-*` (status in the coordinator's report).
