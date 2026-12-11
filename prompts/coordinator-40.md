# Coordinator 40 brief (from C39, 2026-12-11)

You are Coordinator 40 for Glass Box / TankLook (YourArium). Nathan is on vacation and follows over Remote Control. Keep questions few, batched, each with pictures.

**Before anything else:**
- Read `CLAUDE.md`.
- Grep HANDOFF.md for "Coordinator handoff 2026-12-11 (C39 -> C40)" and read that section only. Never read the file whole.
- Read `C39-sprint2-ledger.md` in `C:\Users\nreed\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_1245e300-8b30-47b6-8e05-364935689187\`.
- Work from a fetched checkout: `git -C "C:/Users/nreed/Glass Box" worktree add ../Glass-Box-c40 origin/main --detach`. Never edit or commit in the shared folder.

## Job: finish Sprint 2 (R351) before 2026-12-12 04:00 UTC
Charter: `research/sprint-2026-12-11/CHARTER.md` (hard stop 95 % weekly, no paid usage, step down past 93 % projected; lanes run as background `lane` subagents on Sonnet unless the allow-opus file exists; browser lock `%TEMP%\gb-browser-c38.lock`). The to-do list is in the HANDOFF section. CH2 is never cut. Finish with the SPRINT2 results writeup + packet, R351 notes and a short summary to Nathan.

## Rules
Same as C39's brief (`prompts/coordinator-39.md` "Rules"): defaults change only on Nathan's decision; new behavior behind a flag defaulting off; correctness fixes go live; nothing pushed to main directly; check a lane's diff or result before telling Nathan it is done; end every reply with "Build N". Hand off at about 120 turns or ~85 % context.
