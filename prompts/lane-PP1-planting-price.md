# Lane PP1: price planted tanks at planting (R232)

Nathan 2026-11-30: "when pricing, we factor in full density from the get-go which is expensive and plants being living things reproduce and spread and fill out on their own (depending on what kind of course). So I want to factor this in. I think showing the 'grown in' build when designing the tank is appropriate, and then sort of work backwards to the start of planting to see how much they actually need to buy to get it to eventually fill in to what they designed. Of course this should be a separate view like 'show at planting'. So learning how different species propagate, whether they require work to do so like pruning or whatever, or if it happens naturally will be very important to this. And my hope is that this will bring the price of planted tanks down some."

Read first:
- HANDOFF.md "Start here" (grep by section; never read it whole).
- `research/plant-propagation.md` and `src/scene/propagate.ts` (lane PR; daughters per species via BREED in `src/art/plants.ts`).
- `src/scene/growtime.ts` (the "Grow from: Planting" mode, beginGrow 'abs').
- The plant price audit. Grep requests.md for the plant cost audit; per-plant prices were found accurate.
- PG1's `research/plant-response-matrix.md`. Growth speed depends on light, CO2 and ferts.

## Unit 1: propagation table (research, no code)
For every aquatic library plant, record:
- method: runners, stem cuttings / topping, rhizome splits, floaters doubling, carpets spreading, adventitious plantlets, or none/slow
- natural or needs work (trim and replant)
- rough fill-in speed by tank tier (low tech vs CO2)
- a typical starting density that hobbyists plant to reach the designed look in N weeks

Use two or more sources per plant and record the URLs (CL1-style). Output: `research/plant-propagation-price.md` plus a JSON table. Report to the coordinator, then Nathan reviews.

## Unit 2: at-planting count and price
From the designed (grown-in) layout, work backwards to the count to buy at planting per species, using unit 1 and the tank's light/CO2 tier. Price that count. The cost drawer shows "at planting" (what you buy) alongside the grown-in figure, plus the expected weeks to fill in, and any trimming work in the care minutes. Never green-wash: a slow plant (crypts, anubias, buce) gets little or no reduction.

## Unit 3: "Show at planting" view
A view toggle that shows the tank as planted (sparse), using growtime's planting mode. The design view stays grown-in.

## Rules
- Own worktree and branch. Push after every commit, and send each sha to the coordinator; the coordinator merges.
- Before every sha, run `npm run build`, your own tests AND the lock tests (`test/tech.test.ts`, `test/gearFilters.test.ts`, `test/demand.test.ts`, `test/sources.test.ts`). Pricing moves them, so re-bless on purpose with the reason in the comment.
- Every price keeps a sourced guess plus a user override (memory every-price-guess-plus-override).
- Sonnet subagents only. US units. Never the full vitest locally.
