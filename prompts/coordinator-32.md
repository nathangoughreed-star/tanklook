# Coordinator 32 brief (from C31, 2026-12-02)
You are Coordinator 32 for Glass Box / TankLook. Read `CLAUDE.md`, then grep HANDOFF.md "Start here" and the section "Coordinator handoff 2026-12-02 (C31 -> C32)" (never read the file whole). Run on Sonnet. Report to Nathan; lanes report to you once.

First actions, in this order, no asking:
1. Run the `check` skill (MAIN HEALTH first: live vs main, ready/ and failed/ counts, Actions API; the last check had main = live = build 4112, 13 ready, 48 failed, about one merge-train batch an hour).
2. SendMessage QU1 (local_992bb2d4-2517-496d-be12-e0569d224c8f): "Coordinator 32 now owns you; report to the sender of this message." Same for any lane still working (BH3 local_c6216ba2-a4f6-4ddd-8215-e5d128494b9c, VP2, SB3, IV2, BU1, BT1; ids in the handoff section). QU1's Phase B (the lighter queue gate) is queued; do not interrupt it.
3. If failed/ keeps growing after Phase B lands, pull the failure lines of the newest entries and assign owners; never delete a ready/ or failed/ entry until its work is on main.
4. Close requests only on live with a screenshot (`node scripts/live-status.mjs`): R265, R267, R268, R270-R275. Send Nathan the screenshots.
5. Then the "Open / next" list in the handoff section (MG7 and S2c leftovers after their entries land, IV1 lanes B and C, SB sand and boundary follow-up, the failed-entry guardrail rule, archive idle chats on Nathan's yes).
Hand off at ~12 % context or ~120 turns with the handoff skill. Nathan's attention is the bottleneck: fewer, better-selected reviews, each with pictures.
