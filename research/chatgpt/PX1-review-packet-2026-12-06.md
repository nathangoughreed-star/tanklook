# PX1 review packet (R329), 2026-12-06

- Report: `research/chatgpt/PX1-retention-2026-12-06.md`
- Report revision (main): `3e00424519e21c71f0471ab003061e88bd221f5c`
- Implementation SHA: `71121a8a09fdfd22750c824e4abc669fcb415cfc`
- R-number: R329. Lane PX1.

Review questions:
1. Are the per-frame budget ceilings and the reserve split in research/programs/performance.md (section 2) sound, given that absolute ms are only repeatable to +-15-75 percent and the contract is the alternating A/B delta?
2. Do the five pass rules in section 3 catch the failure modes seen so far (unicache-style tail regressions, sub-noise per-system costs, slow leaks)?
3. Is a 6-cycle retention run with a 1 MiB per cycle gate enough to call R295 fixed, or should a long-session test come first?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX1-retention-2026-12-06.md revision=3e00424519e21c71f0471ab003061e88bd221f5c implementation=71121a8a09fdfd22750c824e4abc669fcb415cfc -->`
