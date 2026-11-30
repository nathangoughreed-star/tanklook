# Lane LB: length bonus in density + turning clearance (prototype, not shipped)

Context: Nathan wants tank SHAPE to matter for swimmers in the stocking density model (`src/scene/stocking.ts`), without touching the sourced
minimum-tank gate (`src/scene/tankMin.ts`, decisions MX1-MX9: red/green lines, each measure on its own). Design basis is the proposal
in `C:\Users\nreed\Downloads\TankLook_Geometry_Scoring_Proposal.docx` plus the review below. Read stocking.ts lines ~110-180 (height curve,
`heightMul`, `BOTTOM_REF_CM`) and `research/height-curve.md` first.

## Design (decided)
- Length bonus: `B_L = 1 + beta * (1 - sqrt(W/L))`, L >= W the footprint's bounding-box sides (`floorOf` in tankMin.ts gives runMm / widthMm).
  Bounding box, NOT sqrt(A)/L: a circle, hexagon or square then has W/L = 1 and gets zero bonus.
- Reference-normalised: `F_L = B_L / B_L,ref`. Applied to the species' effective room so the density at the reference shape is unchanged.
  The reference elongation is an open choice: pick the median W/L of the tanks in the 37 published lists (compute it, report it), so the median
  result does not move. NOTE the direction: F_L > 1 must mean MORE room (lower density reading); check how `heightMul` is applied (it is a
  multiplier on the load side) and apply F_L the right way round. Squarer-than-reference tanks get stricter; say how many of the 37 flip.
- beta by class, not per species: none = 0 (bottom zone, land), low, mid, high. Provisional: low 0.2 (bettas, slow midwater), mid 0.4, high 0.7 (danios,
  fast horizontal schoolers; reuse `HS_LOW_IDS` as the starting point). These are judgment parameters, document them as such.
- No gamma exponent: the `Hs` class multipliers already carry height sensitivity.
- Bottom dwellers: height is already capped (`BOTTOM_REF_CM`, Nathan 2026-10-22), so no change; just record in notes that "all"-zone fish use half curve.

## Steps (in order, report once at the end)
1. Prototype F_L in density only. Compare the 37 expert-rated setups with and without it (sdlog of percent at the published max, number that flip
   pass/fail, false-greens first). It ships only if the spread does not get worse; if it is neutral, report it as Nathan's judgment call.
2. Turning clearance for ALL species (small swimmers have no width check today; `LARGE_BODY_MM` 150 only covers big fish): `W_min = k_turn * adult length`.
   Do NOT assume k = 2. Sweep k in {1, 1.5, 2} over the tank catalogue x species and report how many tank/species pairs that pass today would flip
   (e.g. a 75 gal is 18 in wide: 2x fails any fish over 9 in). Keep existing stronger sourced widths (take the max). Heuristic, label it so, and keep
   borderline failures yellow, not red, until Nathan decides.
3. Shape-sensitivity test, independent of the 37 lists (they probably lack aspect-ratio variety): same area and height, square / 2:1 / 4:1 / 8:1 / circle,
   per beta class; plus thin-tank adversary (72 x 2 in) must be blocked by step 2 before the bonus is enabled.
4. Out of scope: group-dependent minimum lines, hardscape corridors, any change to `tankMin.ts` lines.

## Rules
Tests for new behaviour; run the full suite. Commit via `scripts/ship.sh`; send the sha to the coordinator, never push. Do not turn the bonus on in
production output without Nathan's yes: land it behind a flag or as a prototype script with the numbers. US units in anything Nathan reads.
Write results to `research/length-bonus.md`.
