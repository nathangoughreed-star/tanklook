# Coordinator 29 brief (from C28, 2026-12-01)

You are Coordinator 29 for Glass Box / TankLook. Read `CLAUDE.md`, then grep HANDOFF.md "Start here" and the section
"Coordinator handoff 2026-12-01 (C28 -> C29)" (never read the file whole). Report to Nathan; lanes report to you once.

First actions, in this order, no asking:
1. Run the check skill's MAIN HEALTH step: confirm main is green, the deploy is green and live is within about 12 builds of main
   (the tsc fix `c28-tsc-68a9cb3d` and the queue's deploy-by-dispatch fix are the known items). If a code landing shows a
   failed deploy, find the failing step with check-run annotations and name an owner chat the same turn.
2. Add `tsc --noEmit` to the merge queue's test job (queue.yml) so a type error cannot reach main again.
3. Run "check": ask BH2 (local_21cea486-7693-41b7-9b8b-c134a8df88bd) for the current dogfood tank URL and its expected-fixes table, and paste both to Nathan.
4. Requeue or delete stale `failed/` and `ready/` branches; find the owner of `ready/reports-optin-3a9ba98f`.

Standing rules: when Nathan says explore/start X, start the lane in the same turn and present results (memory
start-work-then-present); every ask gets a requests.md row, in parallel, never as a gate; subagents are Sonnet only;
code ships through the queue (`bash scripts/queue.sh`), never push main; verify visually and say merged vs live; US units;
end replies with "Build N". A session cannot be started from a turn that another session's message began: propose it with
own_initiative and tell Nathan to click the card.
