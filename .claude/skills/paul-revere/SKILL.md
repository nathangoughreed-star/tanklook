---
name: paul-revere
description: When Nathan says "paul revere" (usually after the PC died, rebooted or the internet dropped), wake every Glass Box chat that went idle or got stuck mid-task, then report each one's status.
---

# Paul Revere: wake stuck chats

1. `list_sessions` for the Glass Box group. Skip archived chats.
2. For each idle chat, `list_events` with limit about 6 and read its last assistant text.
3. Sort each chat into one of:
   - **Stuck**: its last report says "still running", "waiting on" a background job or notification, or it ended
     mid-step (a build, render, sheet queue or test that never reported back). Send it one message:
     "Your machine restarted / the network dropped. Check whether your last background job finished (read its output
     file or re-run it in the background), then resume your unfinished work and report once when done."
   - **Waiting on Nathan**: do not wake it; list its question in the report.
   - **Finished**: do not wake it; offer to archive it.
4. Report one table: chat (ID + link) | what it was doing | woken? | waiting on Nathan?

No polling afterwards: each woken chat reports once. Why: chats stall silently when a notification never arrives or the
machine restarts, and their work is forgotten (Nathan 2026-11-29).
