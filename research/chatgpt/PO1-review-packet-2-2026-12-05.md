# PO1 review packet 2 (R300, milestone: variant results and owner package), 2026-12-05

**Ask:** please check measurement validity, quality regressions and candidate selection for the variant results.

- Report: `research/chatgpt/PO1-owner-package-2026-12-05.md` (with `PO1-pareto-writeup-2026-12-04.md` update section)
- Report revision (main): `231c51032009496db0dd6e5073ae18e4d25f7020`
- Implementation SHA: `cf13889053efe8e1e3083e751ed0fe945910cd79` (branch `exp/po1-r300`, flags default off, not queued). Baseline: `5f0a83ddf1bb840462bec62f68218e7b31d97644`
- R-number: R300. Raw data: `research/chatgpt/data/PO1-pareto/` at the report revision.

Review questions:
1. Measurement: pinned fresh-browser runs, counterbalanced order, A/A controls, no vsync. Is the claim set (established vs inconclusive) supported? Especially unicache: CPU per frame drops 4-10 ms but p95/p99 gaps and long-frame counts get worse in two confirm runs (before and after removing a per-call allocation); is that stall plausibly GPU back-pressure pacing, and is it correct not to call unicache a no-regression optimization?
2. Quality: are grain8 (faceted close-up gravel), shadows-off and the governor budget labelled correctly as visible tradeoffs, and is the stills evidence adequate?
3. Selection: is anything on the Pareto view wrongly called dominated or missing (settled cadence `cad`, `gov16/gov20`, combinations)?
