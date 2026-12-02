#!/usr/bin/env bash
# Queue this worktree's work for main (merge queue, Nathan 2026-11-30). Pushes HEAD to ready/<branch>-<sha7>; the
# "Merge queue" workflow merges it with main, runs the tests, and lands + deploys it only if they pass.
#   bash scripts/queue.sh            queue and return at once
#   bash scripts/queue.sh --wait     queue, then wait for the result (run it in the background and end your turn)
# In the shared folder use scripts/ship.sh instead (it commits only your files, then queues them).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain --untracked-files=no)" ] || echo "queue: note: uncommitted edits are not included (commit them first)" >&2
# Merge train (2026-12-02): bring in main first, so the pushed branch carries the current queue workflow (a branch cut from an
# older main would start the retired per-entry pipeline). A conflict stops here with nothing pushed.
git fetch -q origin main && ! git merge-base --is-ancestor origin/main HEAD && { git merge -q --no-edit origin/main || { git merge --abort; echo "queue: conflict with main. Merge origin/main, resolve, commit, run again." >&2; exit 1; }; }
b=$(git rev-parse --abbrev-ref HEAD); [ "$b" = HEAD ] && b=detached
name="${b#claude/}"; name="${name//\//-}-$(git rev-parse --short HEAD)"
out=$(git push -q origin "HEAD:refs/heads/ready/$name" 2>&1) || { echo "$out" >&2; exit 1; }   # hide GitHub's "create a PR" banner
echo "queue: queued ready/$name. Docs and tooling land in about a minute; code rides the next merge train (smoke + build + the full tests once per batch of up to 6)."
echo "       No need to wait: say \"queued\" and end your turn; check lists anything that fails (optional: bash scripts/queue-wait.sh $name in the background)."
[ "${1:-}" = "--wait" ] && exec bash scripts/queue-wait.sh "$name"
exit 0
