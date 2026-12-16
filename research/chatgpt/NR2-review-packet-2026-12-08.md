# Review packet: NR2 (R320, B-18 nitrogen corrections after review comment 7529780435), 2026-12-08

- **Report (approved path):** `research/chatgpt/NR2-B18-nitrogen-corrections-2026-12-08.md` (and `research/chatgpt/data/NR2-B18/report.md`)
- **Report revision / implementation SHA:** `532c6e0fad1eba39259e7072d1a1ef89b2a70428` (code `e3a01f49c`) on branch `origin/ready/nr2-b18-532c6e0fa`; builds on NR1 `5ad2b8eca` (NR1's own queue entry failed on the provenance ratchet, fixed here). Flag `?nitrogen`, default off.
- **Raw data:** `research/chatgpt/data/NR2-B18/` (`numbers-off/on.json` regenerated gear, `fixed-off/on.json` fixed stock and gear, `matrix-rows-off/on.json`, `summary.json`)

## Review questions
1. High finding: are the multipliers (temperature, class, marine) now correctly treated as intake changes applied before the TAN split, with TAN-N / N taken in tested at 0.6-0.95 on the real `tanOf` path? Is reporting TAN over the NOMINAL ration as fraction x multiplier acceptable, given the numbers are unchanged from NR1?
2. Plant credit: is a fixed conservative patch PAR (20) and the named `PLANT_TUNE` set an acceptable stand-in until calibrated; is "not counted" for a no-lamp tank worded safely?
3. Do the fixed-gear versus regenerated tables (filter identity, capacity) now explain the falling filtration bars (comets-2, discus-86) and the single filtration-bar 100 % crossing (oscar-20l)?
4. Is the flag-on nitrate failure wording ("In the modeled weekly change ... with the tap nitrate you entered") scoped correctly?
5. What must exist before a default decision (calibrated sensitivity fixtures, starter re-baseline)?
