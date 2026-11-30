---
name: gb-ship
description: Commit and push finished Glass Box work the house way. Use whenever a chat in this repo has finished, tested work to commit, in the shared folder or a worktree, or when the commit_check Stop hook says files are uncommitted.
---

# Shipping Glass Box work

## 0. Freeze check
If `C:/Users/nreed/.claude/glassbox-push-freeze.json` exists, main is frozen unless your folder is listed in it. Then:
`git add <your files>` + `git commit`, say "committed, not pushed (freeze)", and stop. Never look for another way to push.

## 1. Verify (what you touched, not everything)
- `npm run build` (tsc over src and test, vite build, size budget). Run it in the background if it is slow and end the turn.
- Only the test files for what you touched: `npx vitest run test/<file>.test.ts ...`. Never the full suite on this PC
  (GitHub runs it on every push to main).
- Visible change: check it on screen or in a saved screenshot before calling it done.
- Docs-only change: skip the build.

## 2. Commit
- **Shared folder** (`C:/Users/nreed/Glass Box`): `bash scripts/ship.sh -m "<what and why>" <your files>`. It commits
  only those paths and pushes. Direct push / pull / stash / reset are blocked there (`scripts/git_guard.py`).
  If a file you changed also has another chat's uncommitted edit, ship it anyway and say so in the message.
- **Worktree** (`.claude/worktrees/*`, `../Glass-Box-*`): commit on your branch, then
  `git push -q origin HEAD:refs/heads/<branch>` as a backup. If your brief says a coordinator merges, send it the sha.
- `species.json` edits: follow `research/fish-sheets/PIPELINE.md` step 13 (hash-object recipe).
- After any squash or rebase: `git diff --name-status origin/main`; any D outside your files means a stale base.

## 3. Message
Subject says what and why, with the request ID (R###) or lane ID. End with the attribution line the session gives you.

## 4. Report
Say "merged" (on main, build N) and "live" (deploy finished, seen on tanklook.com) separately.
`node scripts/live-status.mjs` tells you which build is live. End the reply with "Build N" (commit count on origin/main).
