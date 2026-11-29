# Lane EV3: saltwater credible (request R216)

Model: Sonnet.

**Coordinator:** the chat that started you, named in your first message (today Coordinator 27). If none is named, report to Nathan. Report ONCE: when ready to merge, done, or blocked.

**Worktree:** use your own, never the shared folder: `git fetch`, then `git worktree add ../Glass-Box-ev3 -b ev3-saltwater origin/main`. Commit on your branch as each unit lands, and send the coordinator the sha.

**Before every push:** `npm run build`, plus only your own test files (no full vitest on this PC). If a change moves engine numbers, follow the oracle re-bless rule in HANDOFF.md "Lane rules".

**Source:** the product evaluation of 2026-11-29 (`research/eval-2026-11-29/`). Where the code disagrees with the reports, the code wins; say so in your report.

**Size:** one work unit. Report its token cost.

## Read first
- `research/eval-2026-11-29/1-first-visit/REPORT.md`, persona (b).
- `research/eval-2026-11-29/3-competitors/REPORT.md`, job J2. We are the only builder with reef; TankMates and Aquascaper Studio have none.
- `research/eval-2026-11-29/5-visual/REPORT.md`. Reef rock is the worst object in the scene, but its shading is covered by R191/R192, not this lane.

## Goal
Someone planning a first reef can build a believable nano reef from start to finish.

1. **Corals in Animals.** In saltwater mode, corals can be picked in Animals.
   - The Reef example already places corals. Find that data and expose it with care level, light need and placement height.
   - Coral light need feeds the verdict. Today a 10 gal clownfish + anemone tank never mentions weak light, and its output is identical at 15% and default light.
2. **No freshwater plants in saltwater mode.** Dwarf sagittaria and carpet patch currently show up. Offer macroalgae if the data exists; otherwise show an empty state that says why.
3. **No freshwater stock in saltwater Discover.** Discover > Whole tank currently offers "Saltwater tank: Neon tetra".
4. **A size warning that contradicts itself.** Under Compatible, an orange line says "below the recommended size: Bulk Reef Supply recommends about 24 in long, this one is 24 in long". Fix the comparison (rounding, or >= vs >).
5. **List what else a nano reef is missing.** Today the only inverts are a hermit crab, a cleaner shrimp and a bubble-tip anemone. Note gaps such as a cleanup crew in your report. Don't add art for new species in this lane.

## Done when
- **Build test:** a 20 gal reef with clownfish, 3 corals and a cleanup crew, built from a clean profile.
- **Screenshots:** the sequence saved in `research/screens/EV3/`.
- **Tests:** written for items 2-4.
