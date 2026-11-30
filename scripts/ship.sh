#!/usr/bin/env bash
# Commit named files and queue them for main (merge queue) WITHOUT touching anyone else's uncommitted work.
# This is the only way to push from the shared folder (C:/Users/nreed/Glass Box), which many chats edit at once
# (Nathan 2026-10-19, after a `pull --rebase --autostash` failed to restore other chats' edits and had to be checked
# by hand). scripts/git_guard.py blocks direct push / pull / stash there and points here.
#
#   scripts/ship.sh -m "message" path [path...]      (or -F msgfile)
#
# 1. Commits only the named paths (new files included); other chats' edits, staged or not, stay out.
# 2. Merges that commit with origin/main in a throwaway worktree (conflict check) and pushes it to ready/<name>; the
#    Merge queue workflow tests it and lands it on main only if green. The shared folder is never
#    stashed, rebased or reset. A real content conflict stops here with nothing pushed and nothing touched.
# 3. Fast-forwards the shared folder to origin/main. If that would overwrite a file another chat has dirty,
#    git refuses without touching anything; the folder just stays behind until a later ship. Harmless.
# A FAILED ship's commit stays in the shared folder's local history (later ships carry it), so fix it forward with
# another ship at once; scripts/queue-wait.sh says LANDED or FAILED.
set -euo pipefail
msg=() paths=()
while (($#)); do
  case "$1" in
    -m) msg=(-m "$2"); shift 2 ;;
    -F) msg=(-F "$2"); shift 2 ;;
    --) shift; paths+=("$@"); break ;;
    *) paths+=("$1"); shift ;;
  esac
done
((${#msg[@]})) || { echo "ship: give a message with -m or -F" >&2; exit 2; }
((${#paths[@]})) || { echo "ship: name the files to commit (never everything: other chats share this folder)" >&2; exit 2; }

top=$(git rev-parse --show-toplevel); cd "$top"
# Shared folder: docs and tooling only (Fable review 2026-11-30). Code needs the full tests, and a failed code ship
# would stay in this folder's local history and ride along with everyone's later ships. Code goes in a worktree chat.
if [ "$(printf '%s\n' "${paths[@]}" | sed "s|^$top/||; s|^\./||" | bash scripts/queue-classify.sh)" = code ]; then
  echo "ship: refused: these files need the full test suite (code). The shared folder ships docs and tooling only." >&2
  echo "      Do code work in a worktree chat: commit there, then bash scripts/queue.sh. Nothing was committed." >&2
  exit 3
fi
git add -- "${paths[@]}"
git commit -q "${msg[@]}" --only -- "${paths[@]}"
mine=$(git rev-parse HEAD)
echo "ship: committed $(git log -1 --format='%h %s' "$mine")"

git fetch -q origin main
tmp=$(mktemp -d "${TMPDIR:-/tmp}/ship.XXXXXX"); rmdir "$tmp"
git worktree add -q --detach "$tmp" origin/main
cleanup() { git worktree remove "$tmp" 2>/dev/null || git worktree remove --force "$tmp"; }
trap cleanup EXIT
# Fail fast on a conflict here, before queueing (the queue would refuse it too, 15 min later).
if ! git -C "$tmp" merge -q --no-edit "$mine"; then
  git -C "$tmp" merge --abort
  echo "ship: CONFLICT merging with origin/main. Nothing queued; the shared folder is untouched." >&2
  echo "      Your commit $mine is on local main. Resolve in your own worktree, or ask the coordinator." >&2
  exit 1
fi
# Merge queue (Nathan 2026-11-30): never push main directly. ready/<name> is merged, tested and landed by
# .github/workflows/queue.yml only if the tests pass; docs-only changes land in seconds without tests.
name="ship-$(date +%m%d-%H%M%S)-$(git rev-parse --short "$mine")"
out=$(git -C "$tmp" push -q origin "HEAD:refs/heads/ready/$name" 2>&1) || { echo "$out" >&2; exit 1; }   # hide GitHub's "create a PR" banner
echo "ship: queued ready/$name. It lands on main in ~15 min if the tests pass (seconds for docs-only)."
echo "      No need to wait: say \"queued\" and end your turn; check lists anything that fails (optional: bash scripts/queue-wait.sh $name in the background)."

# Catch the shared folder up to whatever main already has (never over another chat's dirty file).
if git merge -q --ff-only origin/main 2>/dev/null; then
  echo "ship: shared folder at $(git log -1 --format=%h)"
else
  echo "ship: shared folder left at $(git rev-parse --short HEAD) (another chat's uncommitted edits block a fast-forward; harmless)."
fi
echo "ship: main is at build $(git rev-list --count origin/main) (your change is not in it until it lands)"
