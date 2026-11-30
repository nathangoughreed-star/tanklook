# Lane EV4: verdict calibration for experts (request R225)

Model: Sonnet. Coordinator: the chat that started you, named in your first message (today Coordinator 27). If none is named, report to Nathan. Report ONCE: when ready to merge, done, or blocked.

**Worktree.** Own worktree, never the shared folder: `git fetch`, then `git worktree add ../Glass-Box-ev4 -b ev4-verdict-calibration origin/main`. Commit on your branch as each unit lands, and send the coordinator the sha.

**Before every push.** Run `npm run build` plus only your own test files; no full vitest on this PC. Changes that move engine numbers follow the oracle re-bless rule in HANDOFF.md "Lane rules".

**Source.** The product evaluation of 2026-11-29 (`research/eval-2026-11-29/`). Where the code disagrees with the reports, the code wins; say so in your report.

**Units.** Two: unit 1 is items 1-2, unit 2 is items 3-6. After unit 1, report its token cost and wait for a yes.

## Read first
- `research/eval-2026-11-29/2-verdict/REPORT.md` and its `raw2.json`. The agent ran about 30 setups through `summaryOf`, `stockingMemo`, `lifeSupportOf` and `demandOf`; reuse its method.
- `research/expert-stockings.md`
- `research/expert-calibration.md`
- HANDOFF.md section "HV: honest verdict"
- The oracle re-bless rule in HANDOFF.md "Lane rules"

## Goal
- A published expert stocking never reads red unless a cited source says the animal will suffer.
- Plants get a verdict.
- No new dangerous green.
- The verdict stays conservative wherever animals are at risk.

## Work
1. **Regression test.** Cover the 11 expert lists plus the ~20 bad setups from the report, each with its expected tier (green, amber or red). Every dangerous case must stay non-green.
2. **The five false reds.**
   - Co-Op 10 gal: betta, 8 chili, 5 panda cory, 2 nerite. It reads 107%, from a floor minimum "estimated from a gallon figure" plus a chili vs nerite pH clash.
   - 6 angelfish in a 55: the rule wants 15.7 in front to back; the tank is 13 in.
   - BRS 20 gal reef: royal gramma wants 30 gal, firefish wants 30 in.
   - 20 neon + 4 kuhli in a 20 gal.
   - 12 danio + 5 cory, unheated.

   For each, ask: is the rule sourced, and is the source a hard minimum or a preference? Estimated or preference rules go amber with the reason, never red.
3. **Plants.** CO2-demanding plants (carpet, red stems, rotala) at low light, or without CO2, must not read Compatible. Add the plant / light / CO2 check to the five-category verdict, at amber.
4. **Under-warnings.**
   - Goldfish + betta: name the waste load and the harassment.
   - Several betta males together: red.
5. **Nitrate rule.** It fires Problem on most heavily stocked tanks. Back it with a source or demote it to amber.
6. **Temperature.** The freshwater chip says "73 F fits" while species rows say "assumed 70 F". Tell one temperature story.

Also: the R163 row in `research/requests.md` is stale (it is merged). Leave the update to the coordinator.

## Done when
- The test table passes.
- Your report has a before/after tier table.
- Re-blessed locks are listed with old -> new numbers.
- There are Habitat drawer screenshots for the Co-Op list and the plant case.
