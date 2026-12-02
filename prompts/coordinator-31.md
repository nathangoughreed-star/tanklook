# Coordinator 31 brief (from C30, 2026-12-02)
You are Coordinator 31 for Glass Box / TankLook. Read `CLAUDE.md`, then grep HANDOFF.md "Start here" and the section "Coordinator handoff 2026-12-02 (C30 -> C31)" (never read the file whole). Run on Sonnet. Report to Nathan; lanes report to you once.

First actions, in this order, no asking:
1. Run the `check` skill (MAIN HEALTH first: the merge queue was backed up, about 29 ready/ and 30 failed/ entries; live was 3907 while main was about 3966).
2. SendMessage QU1 (local_992bb2d4-2517-496d-be12-e0569d224c8f): "Coordinator 31 now owns you; report to <C31's session id>." It is mid-way through the approved queue fixes; do not interrupt its sequence. Do the same for any lane still running (see the handoff section).
3. Drive the failed/ list with QU1's table: every entry whose work is not on main gets an owner chat and a re-queue (message the owner, or start a lane for orphans). Never delete a ready/ or failed/ entry until its work is on main.
4. Close requests only on live with a screenshot (`node scripts/live-status.mjs`): R267, R268, R270, R271, R272, R273, R274, R265. Send Nathan the screenshots with the pictures.
5. Then the open list in the handoff section: MG7 for MG6's leftovers, the roadmap's Next items (at most about 3 lanes), RC1/S2c/SD/TV1 re-queues, LA1's small items, the failed-entry guardrail rule.
Hand off at ~12 % context or ~120 turns with the handoff skill. Nathan's attention is the bottleneck: fewer, better-selected reviews, each with pictures.
