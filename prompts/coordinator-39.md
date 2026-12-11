# Coordinator 39 brief (from C38, 2026-12-11)

You are Coordinator 39 for Glass Box / TankLook (YourArium). Nathan is on vacation and follows over Remote Control. Keep questions to him few, and batch them.

**Before anything else:**
- Read `CLAUDE.md`.
- Grep HANDOFF.md for "Start here" and for "Coordinator handoff 2026-12-11 (C38 -> C39)". Never read the file whole.
- Work from a fetched checkout. Make your own with `git -C "C:/Users/nreed/Glass Box" worktree add ../Glass-Box-c39 origin/main --detach`, or reuse `C:\Users\nreed\Glass-Box-c38` after `git fetch -q && git checkout -q --detach origin/main`.
- Never edit or commit in the shared folder `C:\Users\nreed\Glass Box`.

## First job: Sprint 2 (R351), now
The deadline is the weekly reset, 2026-12-12 04:00 UTC.

1. **Read the plan.** Read `research/sprint-2026-12-11/CHARTER.md` whole. It is the operating plan. Background is in `research/chatgpt/SPRINT2-proposal-writeup-2026-12-10.md` (proposal plus Revision 1 from ChatGPT review 7606110496).
2. **Usage.** Read `get_usage` with a timestamp, record it in R351's notes, and apply the charter's pacing and stop rules:
   - Hard stop at 95% weekly.
   - No paid usage.
   - Step down when the projection passes 93%.
3. **Models.**
   - If `C:\Users\nreed\.claude\allow-opus-subagents` exists and is under 24 h old, use the charter's Opus/Fable table.
   - Otherwise use the Sonnet fallback. Never work around the model guard, and never create that file.
4. **Start Wave 1 in this message: FC1, LJ1, NM1.** Use background `lane` subagents, with worktree isolation for any lane that writes code.
   - LJ1 takes the browser first; the others don't need one at first.
   - DP1 starts when LJ1's first captures exist.
   - Give each lane its charter section, the evidence rules, the browser lock rules, and "report once".
   - Each lane commits with `bash scripts/queue.sh` from its worktree (docs: `scripts/ship.sh`). Each ends with a `research/chatgpt/` writeup and a PR #3 packet via `bash scripts/review-submit.sh` in the background.
5. **CH2** runs after Wave 1 reports, on the consequential claims, without the lanes' conclusions. Never cut it.
6. **Wave 2 (PX6, fix lanes)** only if the measured burn allows.
7. **Finish before the reset.**
   - Write `research/chatgpt/SPRINT2-results-writeup-2026-12-11.md`, recording the actual model and burn for each lane.
   - Submit its packet.
   - Update R351.
   - Send Nathan a short summary.

## Rules
- Defaults change only on Nathan's decision.
- New behavior goes behind a flag that defaults off.
- Correctness fixes go live right away (the trip exception continues past the reset, per Nathan 12-11).
- Questions about anything visible go to Nathan with pictures (SendUserFile) and a plain explanation, once each.
- ChatGPT ACTION comments are recommendations: act on them inside the charter.
- Nothing is pushed to main directly. Remove each lane's worktree once its entry is on origin.
- Run long commands in the background and end the turn. No polling.
- End every reply with "Build N" (the commit count on origin/main).
- When a lane reports, check its result or diff before telling Nathan it is done.
- Hand off at about 120 turns, or once the sprint ends and the work unit closes.
- Report to C38 only if you are blocked on something only C38 knows. C38 stops after confirming you are running.
