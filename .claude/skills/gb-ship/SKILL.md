---
name: gb-ship
description: Commit finished Glass Box work and send it to main through the merge queue. Use whenever a chat in this repo has finished, tested work to commit, in the shared folder or a worktree, or when the commit_check Stop hook says files are uncommitted.
---

# Shipping Glass Box work (merge queue)

Nothing is pushed to main directly (Nathan 2026-11-30; `scripts/git_guard.py` refuses it in every checkout). Work goes
to a `ready/<name>` branch; the **Merge queue** workflow (`.github/workflows/queue.yml`) merges it with main, runs the
6 test shards on GitHub, and lands + deploys it only if they pass. Docs / research / `.claude` / Python-tooling-only
changes land in seconds without tests. A red or conflicting entry becomes `failed/<name>` and main is untouched.

## 0. Freeze check
If `C:/Users/nreed/.claude/glassbox-push-freeze.json` exists, the queue is closed unless your folder is listed in it.
Then commit on your branch, say "committed, not queued (freeze)", and stop. Never look for another way onto main.

## 1. Verify (what you touched, not everything)
- `npm run build` (tsc over src and test, vite build, size budget). Run it in the background if slow and end the turn.
- Only the test files for what you touched: `npx vitest run test/<file>.test.ts ...`. Never the full suite on this PC;
  the queue runs it on GitHub.
- Visible change: check it on screen or in a saved screenshot before calling it done.
- Docs-only change: skip the build.

## 2. Commit and queue
- **Worktree** (preferred; `.claude/worktrees/*`, `../Glass-Box-*`): commit on your branch, then `bash scripts/queue.sh`.
- **Shared folder** (`C:/Users/nreed/Glass Box`): `bash scripts/ship.sh -m "<what and why>" <your files>`. It commits
  only those paths, checks for a conflict with main, and queues them. If a file you changed also has another chat's
  uncommitted edit, ship it anyway and say so in the message.
- `species.json` edits: `research/fish-sheets/PIPELINE.md` step 13 (hash-object recipe).
- After any squash or rebase: `git diff --name-status origin/main`; any D outside your files means a stale base.

## 3. Result (no polling)
Run `bash scripts/queue-wait.sh <name>` (the name the script printed) **in the background** and end your turn. You are
woken when it prints LANDED (on main, build N) or FAILED (tests red or a conflict; the log link is printed). On FAILED,
fix it and queue again; in the shared folder the failed commit stays in local history, so fix it forward at once.

## 4. Message and report
Subject says what and why, with the request ID (R###) or lane ID; end with the session's attribution line. Report
"queued", "merged" (landed, build N) and "live" (`node scripts/live-status.mjs`) as separate states. End the reply with
"Build N" (commit count on origin/main).
