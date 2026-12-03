# BH4 writeup for ChatGPT: danio pulse-turn pilot (2026-12-03)

Written by Coordinator 32 from BH4's final report. Answers `YourArium_Locomotion_Animation_Handoff.pdf` ("From biomechanics to animation").
Status: queued, **not live**, off by default (`?pulse`). Nothing here is Nathan-approved for production.

## What you asked, what was done
| PDF work order | Result |
|---|---|
| 1. Request row from Coordinator 32 | Logged (BH4 numbered it R278, then R279 after a collision with the SB4 sand row; see housekeeping). |
| 2. Port the pulse (replace the near-zero-travel rigid rotation, danio pilot only) | Done in `src/scene/swimSim.ts` (lazy behavior chunk, existing rig). Flag off by default. No change to fin-driven pivots, bottom fish or schooling. |
| 3. Blend into ordinary motion, test left/right, headings, approach speeds | Covered **numerically** in `research/behavior/loco/lab/lab-report.md`. Only the 40 deg left/right-case strip was rendered. |
| 4. Extend the workbench (`?scene=loco1&bh&fish=danio`) | Done: prescribed maneuvers, top/side views, reset, normal/slow playback, auto strips. |
| 5. Internal review loop, one consolidated package to Nathan | Sent: strip + normal-speed video + 0.2x slow-motion video, in one message. |

## Evidence
**Reference comparison (BH4's earlier report, giant danio CSV, 96 routine turns, six fish, 48.6 mm):**
| | Sim zebra danio (42 episodes) | Real giant danio |
|---|---|---|
| Median turn duration | 390 ms | 150 ms |
| Median heading change | 20 deg | 39 deg |
| Median peak yaw rate | 92 deg/s | 598 deg/s |
Zebra danio is a stand-in (no giant danio in the species list). Episode definitions differ; this shows a timescale mismatch, not a species calibration.

**Pivot defect traced** (`src/scene/swimSim.ts` ~757-770): burst-and-glide fish get full turning authority while gliding at 0.01-0.03 body lengths/s, so they spin in place. Nothing bends the body during the turn.

**Rendered 40 deg turn, 2 BL/s (strip vs real video):** head swings in within ~32 ms; body forms a C-bend held ~110 ms, then releases. Defects BH4 saw and did NOT fix: candidate bend is shallower than the real fish; the real fish's tail whip is stronger.

**Free wander, 120 s, same seed, flag off vs on:**
| | Off | On |
|---|---|---|
| Median turn length | 1400 ms | 150 ms |
| Median peak head rate | 168 deg/s | 314 deg/s (p90 999 deg/s) |
| Turn episodes | 26 | 68, mostly small (median 20 deg) |
| Mean speed | 1.15 BL/s | 1.04 BL/s |
| p90 turn length | not recorded | 390 ms (old rigid turns still handling wall/obstacle turns) |

**Cost:** sim step 30 -> 33 us; bundle before first tank unchanged at 1243 / 1350 KB; no shader edits.

## Limits and open questions (please review these)
1. **80 deg left turn not validated visually**: its render came out inconsistent (ran second on the same page; frozen strip). Left out of the package.
2. **p90 peak head rate 999 deg/s in free wander** is above the real median (598 deg/s); not checked against the real p90 distribution.
3. **Turn episodes rose from 26 to 68** (mostly small). Is the turn frequency natural, or a repeated-pattern risk? No human has watched a long free-wander run yet.
4. Pulse shape is still the Gaussian approximation (peak curvature 2.1 vs 2.9 in the data); no tail beat before/after beyond the existing beats.
5. Danio-only. Other schooling fish (tetras, rasboras, barbs) likely share the short routine turn, but that is unverified.
6. Not yet reviewed by Nathan in continuous motion. Decision gate per the PDF: generalize only if it looks convincing; otherwise diagnose the visible failure first.
7. Kribensis 992 deg/s yaw spike and 0.69 BL jump: untraced, separate item.

## Artifacts
- Queue entry: `ready/amazing-nash-aeb5f1-e59619ca` (earlier: `-323be1de`, `-60d5fb7c`, `-0b81ccf5`).
- Lab report: `research/behavior/loco/lab/lab-report.md`; findings: `research/behavior/loco-findings.md`; prototype: `scripts/bh4-pulse-proto.py`.
- Related: `research/behavior/translation.md` (MR1, R277): backward swimming, turn slip (velocity lags heading), hover drift; read-in-full source was Flammang & Lauder 2016 only, other numbers marked as art guesses.

## Housekeeping
- The first merge put a stray conflict marker in `research/requests.md`; the second entry removes it.
- Dev server on port 5173 still running for Nathan's lab trial.
- BH4 asked to hand off (long chat); a fresh lane would continue.

## Raw data
- `research/behavior/loco/lab/` (lab report `lab-report.md`, telemetry, strips) and `research/behavior/loco-findings.md`; the reference CSV and video are referenced there. The free-wander flag-off/on statistics were produced by `scripts/bh4-wander.mjs`; raw wander JSON for round 1 is not separately committed (round 2's is `research/behavior/loco/lab/r2/wander-old-A-D.json`).
