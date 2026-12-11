# Sprint 2 charter (R351, written by Coordinator 38 on 2026-12-11, run by Coordinator 39)

Authorization: Nathan, 2026-12-11. His exact words are in `research/decisions.md` (12-11 row).
The plan is the proposal plus ChatGPT's Revision 1 in `research/chatgpt/SPRINT2-proposal-writeup-2026-12-10.md`; this charter is the operating version of it.
Deadline: the weekly reset, 2026-12-12 04:00 UTC.

## Hard rules
- **No paid usage.**
  - Hard stop: no new lane, no new lane turn and no Wave 2 once weekly all-models reaches 95%.
  - Extra usage is still enabled on the account, so this stop is the only guard. Recommend to Nathan once, as a statement and not a question, that he turn extra usage off.
- **Pace so every lane finishes.**
  - Read `get_usage` at every lane report, and at least every 3 h.
  - Projected use at finish = now + (burn per hour so far x hours of work left).
  - If the projection passes 93%, step down in this order:
    1. defer PX6;
    2. lower effort high -> medium;
    3. move Fable lanes to Opus;
    4. move Opus lanes to Sonnet.
  - Say each step-down in one line to Nathan.
- **Shipping:** not limited to research.
  - New behavior goes behind a flag that defaults off.
  - Correctness fixes go live right away (the trip exception continues).
  - Defaults change only on Nathan's decision.
- **Nathan is on vacation.** Ask few questions, batched. Every question about something visible comes with pictures and a plain explanation.
- **ChatGPT:**
  - Every lane ends with a writeup in `research/chatgpt/` and a review packet on PR #3 (`bash scripts/review-submit.sh ... ` in the background).
  - Its ACTION comments are recommendations: act on them inside this charter.
- **One owner for each finding and each shared test file.**
- **Browser and perf work is serialized:**
  - one Edge at a time, through `%TEMP%\gb-browser-c38.lock`;
  - wait until the lock is absent, create it with your lane ID, delete it in a finally block.
- **Every behavior claim carries:**
  - the original acceptance criterion;
  - the SHA or live build;
  - the exact route or fixture;
  - expected vs actual;
  - a durable failing test or a reproducible trace.
- **Lanes do not use subagents on Opus or Fable**: the model guard hook blocks them.

## Models (conservative)
Fable has its own weekly bucket (4% used) but presumably also counts toward the shared one. It goes where it changes the outcome: ambiguous acceptance criteria, the nitrogen assumptions, and challenging high-consequence claims.

| Lane | Model / effort | Why |
|---|---|---|
| C39 coordinator | Sonnet / high | Dispatch and bookkeeping. Its many turns re-read the whole context. |
| FC1 fix completeness | Opus / high | Entry-point mapping is tool-heavy reasoning. |
| LJ1 live journey | Opus / medium | Browser execution. |
| DP1 decision packets | Opus / medium | Packet assembly from existing evidence. |
| NM1 nitrogen | Fable / high | Model assumptions, units and calibration boundaries. |
| CH2 challenger | Fable / high | Independent challenge. Runs even if Wave 2 is cut. |
| PX6 perf (Wave 2, deferrable) | Opus / medium | Benchmark operation. |
| Fix lanes | Sonnet / medium | Narrow fixes, failing test first. |

**How the models are reached:**
- Lanes run as in-process subagents (the Agent tool, `lane` type, worktree isolation where they write code).
- The subagent model guard (`~/.claude/scripts/subagent_model_guard.py`) denies `opus` and `fable` unless `C:\Users\nreed\.claude\allow-opus-subagents` exists and is under 24 h old. Only Nathan creates that file; C38 told him so on 12-11.
- With the file present: use the table above, passing `model: "opus"` or `model: "fable"` on the Agent call.
- Without it: FC1, NM1 and CH2 run on Sonnet at high effort, everything else on Sonnet at medium. Never work around the guard.

## Lanes

Every lane gets a capped first block: one scoped task, then a report. The coordinator adds work only after reading the burn.

**FC1: fix completeness (live features).**
- Pick 5-8 high-impact, already-live R302/R312 fixes from persistence and cross-entry-point QA. Candidates: Tier 1 save, recovery and cross-tab rows; R344-R349.
- For each, map every entry point the original finding covered (example: applyProposal vs applyCard, R349) and check that the fix reaches each one.
- Any gap becomes a durable failing test plus a one-line fix brief.
- Items still being implemented are listed separately, tied to their candidate SHA, and not counted as gaps.
- Known open path: `src/assistant/execute.ts:88` writes the tank with no gear reconcile.

**LJ1: live first-use journey.**
- On the live build, run the first-use journey and the highest-risk actions first: Apply, Undo, Save, reload, Share.
- Expand to the other `scripts/dqa-case-*.mjs` cases only where results justify it.
- Also do a beginner-persona walkthrough of the first 5 minutes, marked as friction diagnosis, not comprehension evidence.
- Evidence goes in `research/qa/LJ1/`.

**DP1: decision packets.**
- The top 2-3 owner decisions that actually unblock work, taken from HANDOFF "Decisions waiting on Nathan". Likely candidates:
  - the CO2 mist look (R350);
  - the `?fitgear` default (QA7 pictures);
  - the `?nitrogen` default, after NM1.
- Built from existing evidence and LJ1 captures.
- Each packet: matched pictures, effect, options, a recommendation, rollback, and a short plain explanation.
- Send the pictures to Nathan with SendUserFile and ask once per decision.

**NM1: nitrogen model.**
- Paired fixed-gear and regenerated fixtures for a few consequential cases (small community, planted, big fish).
- State units, data provenance and sensitivities, and the boundary between numerically verified results and calibrated predictions.
- The 37 expert lists only screen for surprising outcomes; an accepted list cannot calibrate predicted TAN or nitrate.
- Any `?nitrogen` default recommendation stays conditional on calibration and the flag-on wording.

**CH2: challenger.**
- After Wave 1 reports, independently re-check every consequential claim, without being handed the lanes' conclusions: give it the claims and the code.
- Keep it short if the budget is tight. It is never cut.

**PX6: equivalent-fidelity perf (Wave 2, first to defer).**
- The top 1-2 PX4/PX5 candidates.
- Predeclare the fidelity check and the effect threshold.
- Fresh-page ABBA with a same-shape A/A control and paired p50/p95, plus normal-loop draw gaps for any pacing claim. BB2's manual draw loop did not establish pacing (ChatGPT 7573159879).

**Fix lanes.**
- Only for defects that are independently confirmed and already authorized.
- Failing test first. Commit, then `bash scripts/queue.sh`.

## Half-budget cut (in this order)
1. PX6.
2. Broad packet assembly.
3. The 37-list sweep.
4. Low-risk FC1 coverage.

Always keep the top FC1/LJ1 runs and a short CH2.

## Finish (before 2026-12-12 04:00 UTC)
- One summary writeup: `research/chatgpt/SPRINT2-results-writeup-2026-12-11.md`. It lists what was asked vs done, the evidence, what was not validated, and each lane's actual model and burn. Sprint 1 never recorded its cost.
- A review packet for that writeup.
- R351 notes updated.
- Nathan gets the short version.
