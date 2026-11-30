# Glass Box / TankLook (Yourarium): rules for every chat

Procedures live in project skills (`.claude/skills/`), loaded only when needed: **gb-ship** (commit + push),
**fish-build**, **fish-review**, **handoff**, **paul-revere**, and the user-level **check**. Project agents
(`.claude/agents/`): **finder** (Haiku lookups), **lane** (Sonnet worker), **fish-checker** (PIPELINE steps 7-9).

## Commit your own work immediately (Nathan, 2026-11-12)
Every chat commits its own finished work itself, right away, with the **gb-ship** skill. Never end with "left uncommitted" or "left for the coordinator".
- Shared folder `C:/Users/nreed/Glass Box`: `npm run build` + the tests for what you touched, then `scripts/ship.sh -m "<what and why>" <your files>`. Direct push / pull / stash / reset are blocked there (`scripts/git_guard.py`).
- Worktree (`.claude/worktrees/*`, `../Glass-Box-*`): commit on your branch; if your brief says a coordinator merges, send the sha.
- Not finished, or Nathan said not to commit? Say that plainly in your last reply. A Stop hook (`scripts/commit_check.py`) enforces this once per stop.

## Push freeze (Nathan, 2026-11-27)
When `C:/Users/nreed/.claude/glassbox-push-freeze.json` exists, main is frozen except for the folders it lists: commit on your branch, say "committed, not pushed", push when the file is gone. Don't look for another way to push. Why: with main red, every push cancels the deploy before it (no deploy succeeded for 16 hours on 2026-11-27).

## Fish
- Every new species and look change is drawn from real photos (two or more per look, one per sex), with a written look and the photo URLs recorded (`research/species-art-method.md`).
- "The model" means the **build-B** model unless Nathan says otherwise. `src/data/fishLive.json` lists the approved ones; a fish not in it still draws its old model live, so ask if unsure which he is looking at.
- Building or fixing a model: the **fish-build** skill (runbook `research/fish-sheets/PIPELINE.md`). Showing models to Nathan: the **fish-review** skill.

## Other house rules
- **Nathan's asks outside your task are forwarded at once (2026-11-15)** to the coordinator chat, with his exact words and any picture path, before anything else; tell him you did. The coordinator logs every ask in `research/requests.md` (R81 sat in a lane chat for four hours).
- End replies with "Build N", the commit count on origin/main. `node scripts/live-status.mjs` says which build is live.
- Use US units.
- Project state lives in `HANDOFF.md` ("Start here"). Grep it by section; never read it whole. Lane history is in `HANDOFF-archive.md` (grep only).
