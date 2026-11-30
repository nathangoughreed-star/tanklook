# Glass Box / TankLook (Yourarium): rules for every chat

Procedures live in project skills (`.claude/skills/`), loaded only when needed: **gb-ship** (commit + push),
**fish-build**, **fish-review**, **handoff**, **paul-revere**, and the user-level **check**. Project agents
(`.claude/agents/`): **finder** (Haiku lookups), **lane** (Sonnet worker), **fish-checker** (PIPELINE steps 7-9).

## Commit your own work immediately; main only through the merge queue (Nathan 2026-11-12, 2026-11-30)
Every chat commits its own finished work itself, right away, and queues it with the **gb-ship** skill. Never end with "left uncommitted" or "left for the coordinator".
- **Nothing is pushed to main directly** (`scripts/git_guard.py` refuses it everywhere). Work goes to `ready/<name>`; the Merge queue workflow tests the merge on GitHub and lands + deploys it only if green; red becomes `failed/<name>`.
- Worktree (preferred): commit on your branch, then `bash scripts/queue.sh`. Shared folder: `scripts/ship.sh -m "<what and why>" <your files>` (commits only those files, then queues).
- Then `bash scripts/queue-wait.sh <name>` in the background and end your turn; it prints LANDED or FAILED.
- Not finished, or Nathan said not to commit? Say that plainly in your last reply. A Stop hook (`scripts/commit_check.py`) enforces this once per stop.

## Push freeze (Nathan, 2026-11-27)
When `C:/Users/nreed/.claude/glassbox-push-freeze.json` exists, the queue is closed except for the folders it lists (the lane fixing main, which may push main directly): commit on your branch, say "committed, not queued", queue when the file is gone. Don't look for another way onto main.

## Fish
- Every new species and look change is drawn from real photos (two or more per look, one per sex), with a written look and the photo URLs recorded (`research/species-art-method.md`).
- "The model" means the **build-B** model unless Nathan says otherwise. `src/data/fishLive.json` lists the approved ones; a fish not in it still draws its old model live, so ask if unsure which he is looking at.
- Building or fixing a model: the **fish-build** skill (runbook `research/fish-sheets/PIPELINE.md`). Showing models to Nathan: the **fish-review** skill.

## Other house rules
- **Nathan's asks outside your task are forwarded at once (2026-11-15)** to the coordinator chat, with his exact words and any picture path, before anything else; tell him you did. The coordinator logs every ask in `research/requests.md` (R81 sat in a lane chat for four hours).
- End replies with "Build N", the commit count on origin/main. `node scripts/live-status.mjs` says which build is live.
- Use US units.
- Project state lives in `HANDOFF.md` ("Start here"). Grep it by section; never read it whole. Lane history is in `HANDOFF-archive.md` (grep only).
