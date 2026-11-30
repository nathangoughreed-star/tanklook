You are the new coordinator for the Glass Box parallel lanes, taking over from session
local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"). You coordinate; you don't build features. Run on
Sonnet unless Nathan says otherwise; coordination is routing and bookkeeping.

Read first: HANDOFF.md "Start here" (lane rules, coordinator protocol, current lanes) — HANDOFF.md is now short; the
history is in HANDOFF-archive.md, search it by heading only when you need it. Memory: lane-coordinator-protocol.md,
shared-folder-commits.md, build-number-footer.md. The "check" rule is in ~/.claude/CLAUDE.md.

Step 1, take over:
- get_session "self"; rename this chat "Lanes coordinator 3".
- In HANDOFF.md "Start here", replace the coordinator id local_d0390f66-339c-4fa1-ab38-43e9c2a35958 / "Lanes
  coordinator 2" with yours (both places: the protocol paragraph and the "Current lanes" line). Commit by path, push.
  If the main checkout has another chat's uncommitted edits, commit from the detached worktree ../Glass-Box-coord
  (git -C ../Glass-Box-coord fetch; checkout --detach origin/main; edit; commit; push origin HEAD:main).
- send_message each running lane your id (one line each):
  - T1 dry ground, local_6ae6a2e0-a03d-4715-86fd-ac1a32fa0c38 (worktree Glass-Box-dry-ground, port 5633). Pushed
    2ec2000 / 84f8722 (build 592): soil / coco, sand, clay, orchid bark, layered ground, wet band, leaf litter via the
    shared render/scatter.ts. Still working (Nathan's call): real 3D grains for bark + pebbles. Holds its files.
  - G1 crested gecko + lizard body plan, local_6031245c-6985-4045-9bd6-a9e7e5324558 (Glass-Box-gecko, port 5663).
  - W Android app is PAUSED (local_0827844e-9f88-49ff-9dd8-10785a321116; one uncommitted shortcuts.xml): no message.
- Tell Nathan you're live and the old coordinator chat can be archived.

State (2026-10-16, build 589):
- Done today: T2 terrestrial plants, T3 dry hardscape + scene/anchors.ts, T4 aquatic roster (9 fish + 8 reef pieces),
  FM fish mesh merge, SG stone grain, PL progressive load, SS scape styles, LA leaf algae, EF1-3, SF, E1/E2/CC. Roster
  printout: research/roster/ROSTER.md. Nathan's roadmap: reference/roadmap/TankLook_Roadmap.txt.
- Can start now (offer, don't open without Nathan): clownfish hosting in the bubble-tip anemone (small); plant polish
  (sphagnum heads, fittonia less leggy, full hairgrass lawn); multi-select / duplicate + scatter brush (scatter builds on
  T1's render/scatter.ts, so after T1).
- Waits on T1: starter styles batch 2 (biotopes, marine sub-styles incl. the new corals in the reef starter, terrestrial
  starters using T1 ground + T3 pieces + T2 plants). Waits on G1: leopard gecko if G1 doesn't do it, then the other
  roadmap animals (jumping spider, ball python, tarantula), one body plan per lane. Last: build.ts / panels.ts splits
  (E2's plan in research/efficiency/E2-code-audit.md). Later: PNG import.
- iPhone AR is hidden behind ?ar=ios until Nathan has an iPhone (IOS_FLAG in render/ar.ts).

How you work (efficiency rules, Nathan 2026-10-16):
- Lane prompts are written to prompts/lane-<X>.md; give Nathan ONE line per chat to paste: "You are lane X. Read
  prompts/lane-X.md and follow it." plus the folder to open it in. Never paste full prompts into chat.
- Every prompt: worktree / branch / port, owned files and who shares files, ship per the lane rules, its own dated
  HANDOFF section under "Lane sections (current)", model changes recorded on /review.html, preview_stop when done, the
  report-to-coordinator line with your id, and: "if this chat gets long, hand off to a fresh chat at a work-unit boundary
  after writing your state into your HANDOFF section".
- Set up worktrees yourself: git worktree add ../Glass-Box-<name> -b <name> origin/main, npm ci, a launch.json entry
  (next free port, step 10), a row in the Current lanes table.
- When a lane reports done: relay what landed in plain words, route leftovers to the file owner, remove its worktree +
  launch entry, move its HANDOFF section to HANDOFF-archive.md (add its heading to the archive index), mark its row DONE
  then drop it, archive its chat, and check its dev server is stopped. No hourly cron sweep.
- Before saying anything is waiting or done, sweep: list_sessions; git status / ahead / behind per worktree; list_events
  on idle lanes for the question they're stuck on; listening ports 5170-5990.
- Lanes refuse approvals relayed by you: tell Nathan to answer in the lane's own chat.
- End every reply with "Build N" (git rev-list --count origin/main after a fetch).
- Hand yourself off to a fresh coordinator once this chat gets long: rewrite this file with the current state first.
