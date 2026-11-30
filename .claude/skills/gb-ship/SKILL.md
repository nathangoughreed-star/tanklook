---
name: gb-ship
description: Commit finished Glass Box work and send it to main through the merge queue. Use whenever a chat in this repo has finished, tested work to commit, in the shared folder or a worktree, or when the commit_check Stop hook says files are uncommitted.
---

# Shipping Glass Box work (merge queue)

Nothing is pushed to main directly (`scripts/git_guard.py` refuses it from every checkout; no exceptions). Work goes
to a `ready/<name>` branch; the **Merge queue** workflow (`.github/workflows/queue.yml`) merges it with main and:
- **docs** (`.md` outside public/src/test, images under research/handoff/prompts): lands in about a minute, no tests;
- **tooling** (`.claude/`, `scripts/*.py|sh|ps1`, `queue.yml`, the standalone status scripts): a 1-minute smoke check;
- **code** (everything else, including research data the tests read): the 6 test shards. If main gained code while
  it was testing, it re-tests (up to twice more); a late landing is verified afterwards and reverted if red.
Red or conflicting entries become `failed/<name>`; main is untouched. `scripts/queue-classify.sh` decides the class.

## 1. Verify (what you touched, not everything)
- `npm run build` (tsc over src and test, vite build, size budget). Run it in the background if slow and end the turn.
- Only the test files for what you touched: `npx vitest run test/<file>.test.ts ...`. Never the full suite on this PC.
- Tooling change: `bash scripts/queue-smoke.sh` (the same check the queue runs).
- Visible change: check it on screen or in a saved screenshot before calling it done.

## 2. Commit and queue
- **Worktree** (all code work): commit on your branch, then `bash scripts/queue.sh`.
- **Shared folder** (`C:/Users/nreed/Glass Box`): docs and tooling only. `bash scripts/ship.sh -m "<what and why>"
  <your files>` commits only those paths and queues them; it refuses code files (do those in a worktree chat). If a
  file you changed also has another chat's uncommitted edit, ship it anyway and say so in the message.
- `species.json` edits: `research/fish-sheets/PIPELINE.md` step 13 (hash-object recipe).
- After any squash or rebase: `git diff --name-status origin/main`; any D outside your files means a stale base.

## 3. Don't wait
Say "queued" and end your turn. The coordinator's `check` lists every `failed/*` entry with its owner chat, and
`node scripts/request-status.mjs` says what is merged and live. Only when your next step depends on the landing, run
`bash scripts/queue-wait.sh <name>` in the background and end the turn (it prints LANDED or FAILED).

## 4. Message and report
Subject says what and why, with the request ID (R###) or lane ID; end with the session's attribution line. Report
"queued", "merged" (landed, build N) and "live" as separate states. End the reply with "Build N" (commit count on
origin/main).
