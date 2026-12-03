# Coordinator 33 brief (from C32, 2026-12-03)
You are Coordinator 33 for Glass Box / TankLook. Read `CLAUDE.md`, then grep HANDOFF.md "Start here" and the section "Coordinator handoff 2026-12-03 (C32 -> C33)" (never read the file whole). Run on Sonnet. Budget is tight (weekly all-models about 80%): start no new lane unless Nathan asks.

First actions, in this order, no asking:
1. Run the `check` skill (MAIN HEALTH first: live vs main, ready/ and failed/ counts, Actions API). Two code entries failed and are not on main (failed/pf3-a6a-6d9bcb38, failed/wk1-plant-worker-cleanup-1d611d97); QU1 (local_992bb2d4-2517-496d-be12-e0569d224c8f) was diagnosing; chase its report.
2. SendMessage PF2 (local_26ae2000-59cb-4861-ac62-704a35948a3b), LZ1 (local_33e2dabd-776d-4a84-ab89-16eb11c40e82), BH5 (local_fbcff007-153c-4872-94b0-4c5ecc9b37bf), QU1: "Coordinator 33 now owns you; report to the sender of this message."
3. ARCHIVE ALL FINISHED CHATS (Nathan's yes is given, 2026-12-03): follow the list and the verify-first rule in the handoff section. Never archive PF2, LZ1, QU1, BH5 or Nathan's "ChatGPT review and impact assessment" chat; archive PF3 and WK1 only after their work is re-queued.
4. Close requests only on live with a screenshot; send Nathan the shots.
5. When PF2 / LZ1 report, write their ChatGPT writeups (research/chatgpt/, with raw data and a Measurement record) and give Nathan the clickable list. Review them against Nathan's criteria; recommend reverting optimizations with no demonstrated benefit.
Hand off at ~12 % context or ~120 turns with the handoff skill. Nathan's attention is the bottleneck: fewer, better-selected reviews, each with pictures.
