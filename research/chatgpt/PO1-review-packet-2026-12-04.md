# PO1 review packet 1 (R300, milestone: bottleneck evidence + shortlist), 2026-12-04

**Ask:** please challenge the candidate selection and check measurement validity. This is the first of two review points (the second is at variant results).

- Report: `research/chatgpt/PO1-pareto-writeup-2026-12-04.md`
- Report revision (main): `297a3807fc8bfea8c3f3c3fab8afa9b9466cc7f9`
- Implementation SHA: none yet (no variant built). Baseline benchmarked: `5f0a83ddf1bb840462bec62f68218e7b31d97644`
- R-number: R300 (issue #5). Lane PO1.
- Raw data: `research/chatgpt/data/PO1-pareto/` (at the report revision above)

Review questions (also section 5 of the report):
1. Is the measurement valid (unpinned shared-machine baseline noise; hide-bucket paired A-B with a bimodal GPU timer)?
2. Is the selection right: P-G1 dropped on its gate, grains (B1) swapped in ahead of plant geometry, family A aimed at fish CPU submission, family C via existing governor/fx flags? Any dominated or missing family?
3. Does section 1 point to a different bottleneck (e.g. the settled-redraw throttle)?
