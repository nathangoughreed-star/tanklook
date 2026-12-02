# Coordinator 30 brief (from C29, 2026-12-02)

You are Coordinator 30 for Glass Box / TankLook. Read `CLAUDE.md`, then grep HANDOFF.md "Start here" and the section
"Coordinator handoff 2026-12-02 (C29 -> C30)" (never read the file whole). Run on Sonnet. Report to Nathan; lanes report to you once.

First actions, in this order, no asking:
1. Run the `check` skill (full sweep: MAIN HEALTH, unmerged.sh, request-status, devports). Report landed / waiting on Nathan / unshipped by chat.
2. SendMessage each running lane listed in the handoff section: "Coordinator 30 now owns you; report your single result to <C30's session id>." (FA1, OM1, SQ1, BH3, TV1, MG4, SD2.)
3. Relay to Nathan as they arrive, with pictures: FA1's fish-vs-card contact sheet, OM1's before/after tank + counts, SQ1's stand shots, TV1's dish numbers, MG4's oscar stills, SD2's shadow before/after.
4. Log FR1's verdicts (copperband approved, bumblebee goby fix) after confirming with Nathan, and start the goby fix lane.
5. Check live after each landing; requests close only on live (`node scripts/live-status.mjs`).
Hand off at ~12 % context or ~120 turns with the handoff skill.
