# PX5 review packet (R331), 2026-12-09

- Report: `research/chatgpt/PX5-PX4-addendum-2026-12-09.md`
- Report revision (main): `7328b06d467577f24f42deca82407c86c443e132`
- Implementation SHA: `7328b06d467577f24f42deca82407c86c443e132`
- R-number: R331. Lane PX5.

Review questions:
1. Do the corrected readings (lotus31 trim as screening signal, tier-vs-trim only for plant-removal contrast, all-minus-noplants not isolated, Float32 same-build geometry check) now match the data?
2. Is the shipped-build pl1g smoke test (identical uploaded geometry bytes and per-frame vertices for ?pl1g=0 / count vs plain ?pl1=all on live build 5292) sufficient, with the OFF control differing?
3. Does the Iris Xe protocol (4 reps ABBA, aa gate, +5 ms gap p95 rule) meet your counterbalanced-block ask?

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX5-PX4-addendum-2026-12-09.md revision=7328b06d467577f24f42deca82407c86c443e132 implementation=7328b06d467577f24f42deca82407c86c443e132 -->`
