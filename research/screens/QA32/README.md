# QA32: live captures for QA24 and QA29 (2026-12-12, live build 5482, tanklook.com, 1400 x 900, no flags)

Headless Chrome via the dqa-flow helpers (real clicks), temp profile, browser lock held only while running. Images are cropped to the right 920 px and labelled in yellow.

## 1. QA24: QA24-skimmer-total.png
Path: "From an animal I want" door, Saltwater, 2 ocellaris clownfish, Plan a tank for these, header cost button, Cost and time drawer. Tank: 24.1 x 12.1 in, 15.9 gal.
- Seen: Protein skimmer $136 (top of "Costs most to set up"); TO SET UP $498 (header and drawer); upkeep $47/mo, 1 h 5 min/wk. Other lines: filter $66, heater $35.
- Expected: skimmer about $136, setup total about $498 (was $664). MATCH. The flat in-sump $302 skimmer row is gone.

## 2. QA29: QA29-habitat-no-waterchange-row.png
Fixture built on live: 20 long tank, filter and heater, 6 guppies, 5 plants (Cryptocoryne, Java fern, Anubias, Amazon sword, Vallisneria). Habitat drawer open, every "Who fills it?" section expanded.
- Seen: NO water-change row and no nitrate text anywhere. The Habitat drawer (also the Cost drawer and the header water chip, searched for "nitrate" / "water change") shows Room used, Floor, Tank minimum, Filtration ("Live plants (5) add about 13% to the filter's capacity"), By topic. Whether this fixture's nitrate rise is 0 was therefore not visible either.
- Expected: "none needed for nitrate" plus a note about the routine 10% a week. NOT SEEN.
- Cause (code read, not a live bug in the new wording): the nitrate-only water-change row is drawn only by `attachFullnessTile` (src/ui/fullnessTile.ts, `nitrogenRows` / `waterChangeText`), and that is mounted only by `attachSideOverlays` (src/ui/sideOverlays.ts). Nothing in src calls `attachSideOverlays` (grep, this worktree at origin/main), so the legacy tile with the "Where the ammonia goes, per day" section is not on the live page. QA29's wording fix is correct in code and tests but has no live surface. The new-shell Habitat drawer (src/shell/logic/checks.ts) uses `tileState` only and has no nitrogen section.
- Decision for the coordinator: either surface the nitrogen rows (nitrate-only water change, routine 10% note, ammonia pointer) in the new Habitat drawer, or accept that the CH2 N3 finding has no visible tile to fix.
