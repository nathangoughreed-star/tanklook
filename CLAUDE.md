# Glass Box / TankLook (Yourarium): rules for every chat

Procedures live in project skills (`.claude/skills/`), loaded only when needed: **gb-ship** (commit + push),
**fish-build**, **fish-review**, **handoff**, **paul-revere**, and the user-level **check**. Project agents
(`.claude/agents/`): **finder** (Haiku lookups), **lane** (Sonnet worker), **fish-checker** (PIPELINE steps 7-9).

## Commit your own work immediately; main only through the merge queue (Nathan 2026-11-12, 2026-11-30)
Every chat commits its own finished work itself, right away, and queues it with the **gb-ship** skill. Never end with "left uncommitted" or "left for the coordinator".
- **Nothing is pushed to main directly**, no exceptions (`scripts/git_guard.py` refuses it everywhere). Work goes to `ready/<name>`; the Merge queue workflow tests the merge on GitHub and lands + deploys it only if green (re-testing if main moved, reverting a late landing that fails); red becomes `failed/<name>`.
- **Code work happens in a worktree**: commit on your branch, then `bash scripts/queue.sh`. The shared folder ships docs and tooling only: `scripts/ship.sh -m "<what and why>" <your files>` (refuses code files).
- Say "queued" and end your turn; don't wait. `check` lists failed entries with their owner.
- Not finished, or Nathan said not to commit? Say that plainly in your last reply. A Stop hook (`scripts/commit_check.py`) enforces this once per stop.
- The push-freeze file is retired (2026-11-30): while main is red, code entries simply fail until the fix lands through the queue.

## Fish
- Every new species and look change is drawn from real photos (two or more per look, one per sex), with a written look and the photo URLs recorded (`research/species-art-method.md`).
- **There is only build B (R267, 2026-12-02).** Every fish is drawn from its build-B row (`<id>b`, art + anatomy in `src/data/fishart/`); the pre-build-B fish models are deleted, so there is no "old model" to confuse it with. `src/data/fishLive.json` `live` maps a species to its approved build-B look; `hold` lists built fish Nathan has not approved (left out of the app until he does: move the id from `hold` to `live`). Only the colour / fin forms, female looks and albino forms of some species (`research/pre-b-models-inventory.md`) still repaint a legacy procedural plan in `src/art/fishgen.ts`; never use those as a fish model. Non-fish animals (shrimp, snails, herps, arthropods) keep their own art files.
- Building or fixing a model: the **fish-build** skill (runbook `research/fish-sheets/PIPELINE.md`). Showing models to Nathan: the **fish-review** skill.

## Other house rules
- **Nathan's asks outside your task are forwarded at once (2026-11-15)** to the coordinator chat, with his exact words and any picture path, before anything else; tell him you did. The coordinator logs every ask in `research/requests.md` (R81 sat in a lane chat for four hours).
- End replies with "Build N", the commit count on origin/main. `node scripts/live-status.mjs` says which build is live.
- Use US units.
- Project state lives in `HANDOFF.md` ("Start here"). Grep it by section; never read it whole. Lane history is in `HANDOFF-archive.md` (grep only).
