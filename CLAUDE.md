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
- "The model" means the **build-B** model unless Nathan says otherwise. `src/data/fishLive.json` lists the approved ones; a fish not in it still draws its old model live, so ask if unsure which he is looking at.
- Building or fixing a model: the **fish-build** skill (runbook `research/fish-sheets/PIPELINE.md`). Showing models to Nathan: the **fish-review** skill.

## Other house rules
- **Nathan's asks outside your task are forwarded at once (2026-11-15)** to the coordinator chat, with his exact words and any picture path, before anything else; tell him you did. The coordinator logs every ask in `research/requests.md` (R81 sat in a lane chat for four hours).
- **ChatGPT writeups (Nathan 2026-12-03):** when a lane that started from a ChatGPT review or handoff ends with results (or its entry fails), the coordinator writes `research/chatgpt/<LANE>-<topic>-writeup-<date>.md` without being asked and links it to Nathan in chat as a clickable list (he sends them back to ChatGPT), with an explicit ping in the same reply saying the writeup was written or updated (never silently). Same folder always. **Raw benchmark/measurement JSON is committed with the writeup whenever practical** (copy it from the lane's scratchpad into `research/chatgpt/data/<LANE>-<topic>/`, or link the lane's committed data path; keep files small, no videos or PDFs there) and the writeup lists every path under a 'Raw data' section, saying plainly what was NOT saved. Every benchmark or measurement writeup also carries a **Measurement record** with: (1) the exact commit SHA benchmarked (and the baseline SHA); (2) test configuration: scene, resolution, graphics/quality settings, hardware (CPU/GPU) and browser; (3) the individual measurements, not just averages or medians (the raw JSON); (4) reproduction instructions: the script and the exact command; (5) known limitations: measurement noise (A/A result), incomplete tests, uncontrolled variables. Briefs for ChatGPT-originated measurement lanes must ask for these five items up front. Contents: what was asked vs done, evidence tables with raw-data paths, what was NOT validated, open questions for ChatGPT, queue entry and status (queued / merged / live / failed), housekeeping. Update the same file when the lane continues. Ship docs-only with `scripts/ship.sh`.
- End replies with "Build N", the commit count on origin/main. `node scripts/live-status.mjs` says which build is live.
- Use US units.
- Project state lives in `HANDOFF.md` ("Start here"). Grep it by section; never read it whole. Lane history is in `HANDOFF-archive.md` (grep only).
