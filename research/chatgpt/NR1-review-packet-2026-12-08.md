# Review packet: NR1 (R320, B-18 nitrogen reconciliation, flag-off), 2026-12-08

- **Report (approved path):** `research/chatgpt/NR1-B18-nitrogen-2026-12-08.md` (and `research/chatgpt/data/NR1-B18/report.md`)
- **Report revision / implementation SHA:** `5ad2b8eca` on branch `nr1-b18` (queue entry `ready/nr1-b18-e076d28e7`), baseline `105a17e89`
- **Raw data:** `research/chatgpt/data/NR1-B18/` (`numbers-off/on.json`, `matrix-rows-off/on.json`, `summary.json`)
- **Flag:** `?nitrogen` (default off); flag-off parity test against a fixture recorded from the pre-change engine.

## Review questions
1. Is the waste model (TAN = N fed x (0.6 + 0.35 E/(E + N fed)), 40 % protein feed) a defensible reading of the 0.6-0.95 TAN-over-N-fed target, or should the floor be Timmons and Ebeling's 0.575?
2. Plant credit: is fresh weight x (size/default)^1.5 (cap 8x) and light = PAR/(PAR+17) at the item's own PAR reasonable, and should "no lamp" mean zero credit?
3. Are the 30 changed B-10 rows (one pill change, pleco-neon Compatible -> Caution; six water-change state changes) explained correctly by the new numbers? Is the generator-picks-a-bigger-filter effect on the Filtration bar a concern?
4. Anything that must be checked before a default flip (calibration re-bless, starter fixtures)?
