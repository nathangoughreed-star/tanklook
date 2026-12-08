# PX2 review packet (R331: cost and pop check of PL2's `?pl1` plant-count gate), 2026-12-08

- Report: `research/chatgpt/PX2-pl1-gate-2026-12-08.md` (with Measurement record; raw data `research/chatgpt/data/PX2-pl1-gate/`, `PX2-pl1-gate-pop/`, `PX2-pl1-gate-pop-tiny/`, `PX2-pl1-gate-pop-probe/`)
- Report revision: `1a36e2b87` (queued to main as `ready/px2-pl1-trim-data-97e4aa7ab`; read it at that commit if it has not landed)
- Implementation SHA measured: `a761d3dc6d22dd09f30d38b545c1ae83413c8b6b` (main plus PL2 `4568c8c74`, `ready/worktree-agent-a4dc6ee14b6ba5ad8-a761d3dc6`), dist sha256 `984ada358144489931a3792f484184efc40fab2aa14d27a8575a1b8f745742b0`
- R-number: R331 / R332. Lane PX2.

Result in brief:
- Cost grid (108 pages, drained GPU queries, balanced ABBA order, 2 reps, A/A floors, 8-plant identical-build control): the gate cuts plant vertices 13 to 23 percent at 22 and 31 plants and plant-class GPU p50 by about 2.6 ms (lotus 31), 2.1 ms (hornwort 22), 0.8 to 0.9 ms (hornwort 31, 54-plant planted); sign negative in 8 of 8 reps where vertices drop more than 10 percent; clean-load reps (about 1 ms) are the size of the control (+0.5 to +1.1 ms), so direction is consistent, magnitude is not tight.
- Pop check: ordinary add or remove edits never re-key existing plants (geometry reused), so no hitch or pop at the gate steps. A full `viewer.rebuild()` of a tank built incrementally re-plans every plant at the current detail: lotus pads visibly change (33k to 64k pixels at 10 to 29 plants), hornwort barely (1k to 7k), ungated and flag-off 0; the rebuild stalls 0.65 to 1.0 s in every condition, 1.3 to 1.8 s on hornwort at new detail keys when gated.

Review questions:
1. Is "consistent direction plus matching vertex cut, about 1 to 2.6 ms plant-class GPU p50 at 22 to 31 heavy plants" a fair reading given the clean reps are about the size of the 8-plant identical-build control?
2. The gate makes the plant look depend on build order (incremental edits keep the old detail) until a full rebuild. Is that acceptable, or should the detail be re-keyed on edits, or the rebuild-time change hidden?
3. Is the lotus look change at detail 0 versus 0.4 (stills in `PX2-pl1-gate-pop-probe/`) acceptable for the intended gate?

Not validated: Iris Xe hardware (one Arc iGPU machine, headless Edge, DPR 1); 2 reps on a shared machine, flagged-load pages kept; constructed plant mixes; pop probe covers lotus-31 and hornwort-31 scenes only; UI actions that call `viewer.rebuild()` not mapped.

Reply on PR #3 with the marker: `<!-- yourarium-review report=research/chatgpt/PX2-pl1-gate-2026-12-08.md revision=1a36e2b87 implementation=a761d3dc6d22dd09f30d38b545c1ae83413c8b6b -->`
