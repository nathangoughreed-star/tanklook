# RR-BV-6: Water-column use of common aquarium schooling fishes

Program: behavior (R326, lane BV1). Mechanism: which part of the water column (surface, upper, middle, lower, near-bottom) small schooling fishes favour in a home aquarium and in the wild, and how much it shifts with cover, light, feeding and group size. Species: danio (zebra and giant), white cloud, dwarf pencilfish, silver dollar, neon rainbowfish, platy, molly, swordtail, neon tetra, cardinal tetra, rummynose, ember tetra, bleeding heart tetra, black neon tetra, celestial pearl danio, harlequin rasbora, hatchetfish (top, already), glass catfish.

## What we know (repo)
- The behavior program's `?levels` flag (default off) in `src/behavior/levels.ts`: a table of 8 top and 7 low species. Every row is an **estimated parameter** recalled from general aquarium literature, not checked. Only `top` / `low` / mid-water exist as bands (`BANDS` in `src/scene/scatter.ts`: top 0.65-0.98, mid 0.2-0.8, low 0.02-0.4 of the free water height).
- Catalog levels already set: hatchet, guppy, endler, clown killifish (top); cherry barb, peacock gudgeon, ocellaris (low). Audit: `research/sprint-2026-12-04/L4-fish-behavior.md` R5 (acceptance: a danio and a neon group's 10th-90th percentile height ranges overlap under 30 %).
- Current sim spreads mid-water fish over 20-80 % of the water height, so a danio and a neon tank looks the same.

## Questions
1. For each species listed: where is it usually seen (percent of observations or time in surface / upper / middle / lower / bottom thirds), in the wild and in a planted home tank? A table is fine; say which values are measured.
2. Which of them are really strongly stratified (stay in one band), and which use the whole column?
3. How do tank depth, cover (plants, floating plants), lighting and feeding change the band? Does a fish that is stressed or alone move down or up?
4. When mixed species share a tank, do their bands separate more than in single-species tanks?
5. How wide is the band: the 10th-90th percentile range of height as a fraction of water depth, per species, for a 12-24 in deep tank.

## Deliverable
A table per species: band (top, mid, low), the usual range as fractions of water depth with its evidence class, citation or keeper source, and a one-line note on what shifts it. A final list of "usable parameters" to replace the table in `levels.ts`, plus any species whose band changes by group size or cover.

## Unblocks
Replaces the estimated table behind `?levels`, and is the evidence for turning height levels on by default (a visible change that needs Nathan's decision); also the L4-R7 "behavior shows the stocking verdict" work.

## Evidence classes and scope
Tag every finding with one of: **measured** (quantitative study, with citation), **documented observation** (published or keeper account, with citation), **inferred** (reasoning from related species or anatomy, labelled), **estimated parameter** (a usable number with its basis and range). Say "unknown" where nothing exists rather than inventing precision. Describe the real animal, not our simulation's limits. Use US units (gallons, inches, deg F) for tank sizes and temperatures.

Answer as one issue with the "Research answer" template (`.github/ISSUE_TEMPLATE/research-request.md`), titled "RR-BV-6: Water-column use of schooling fishes".
