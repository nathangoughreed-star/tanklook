# Evidence and abandonment standard (Nathan 2026-12-03)

| Change type | Required evidence |
|---|---|
| Visual change | Before/after shots from the same scene and camera, on live or the harness; Nathan's look for subjective ones (blind A/B) |
| Performance | Alternating A/B frames (`perf-ab-alternate-frames`), warm-up, median and p95, A/A noise result, commit SHA, device; first-tank KB measured |
| Bundle / load size | Real incremental bytes (first-tank KB before/after) against the 1352 KB budget |
| Behavior / animation | Metrics from the behavior harness plus a clip or strip Nathan sees; the guard/test that pins it |
| Engine numbers / data | Oracle or test diff showing exactly what moved and why; source for any sourced default |
| Correctness fix | A failing test or repro that now passes |
| Refactor / tooling | Build + own tests green; no behavior change shown by an unchanged output |

**Abandonment.** Define abandonment (revert) criteria BEFORE the experiment. Inconclusive (within A/A noise, no visible gain) is an acceptable outcome: record it, close it, keep the branch. Do not extend an experiment to rescue it.

**Exceptions** (no benchmark needed): confirmed correctness fixes (repro + test), and removing demonstrably unnecessary operations (dead code, duplicated work shown by reading the code), still with build + own tests.

Measurement writeups for ChatGPT carry the five items in CLAUDE.md (SHA, config, raw measurements, repro command, limitations).
