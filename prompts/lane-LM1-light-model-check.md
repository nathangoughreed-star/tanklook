# Lane LM1: lighting model check against real PAR data (R229)

Nathan 2026-11-30: "we should probably revisit our lighting model and make sure it agrees with some kind of known anecdotal data, and some research on wattage, light type, water depth scenarios should be compared for our sim vs expected values."

This is a validation lane: measure first, tune nothing until Nathan has seen the error table. The plant fit gate (R228, lane PG1) rests on our PAR number, so this lane finishes before that gate goes live.

Read first: HANDOFF.md "Start here" (grep by section, never whole), `research/plant-response-matrix.md` sections 5 and 6, and the model code: `src/demand/needs.ts` (lightFor), `src/scene/plantfit.ts` (PAR), `src/scene/lightproduct.ts`, `FRESH_TIERS`, `src/scene/lightneeds.ts`.

## Unit 1: reference data
Gather published and hobbyist PAR measurements for real lights at real depths and mounting heights:
- Sources: manufacturer PAR charts (Chihiros, Fluval Plant 3.0, Finnex, Nicrew, Hygger, others) and hobbyist meter readings (Apogee, Seneye). Also the 2Hr Aquarist and Barr Report light guides.
- Scenarios: water depth 12, 18 and 24 in; T5 vs LED; low, mid and high wattage; at least 20 scenarios.
- Two or more sources per scenario where possible. Record every URL.
- Write the results to `research/light/lm1-reference.json` and a readable table in `research/light/lm1-check.md`.

## Unit 2: sim vs expected
- Run the same scenarios through our model as a script or test: same light product, tank size, depth and height.
- Report per scenario: expected PAR (range), our PAR, error in % and its sign. Then summarize the systematic bias: by depth, by light type, by wattage.
- Propose fixes ranked by error removed. Do not apply them.
- Report the table to the coordinator (Coordinator 27). Nathan decides on tuning.

Rules:
- Own worktree and branch. Push the branch after every commit and send the sha to the coordinator; the coordinator merges.
- `npm run build` plus your own tests before each push. Never the full vitest locally.
- Sonnet subagents only. US units in reports: inches, gallons, watts; PAR stays in umol/m2/s.
- Don't touch PF1 (frame rate) or RR (room light) files. Our model is plant PAR, not render lighting.
