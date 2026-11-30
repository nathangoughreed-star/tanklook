#!/usr/bin/env bash
# Wait for a merge-queue entry to land or fail. Uses `git ls-remote` (no GitHub API rate limit), one look a minute,
# gives up after 90 min. Run it in the BACKGROUND and end your turn; you are notified when it exits.
#   bash scripts/queue-wait.sh <name>      (the name scripts/ship.sh or scripts/queue.sh printed, without ready/)
# Exit 0 = LANDED, 1 = FAILED, 2 = still waiting after 90 min.
set -u
name=${1:?usage: queue-wait.sh <name>}
name=${name#ready/}
runs="https://github.com/nathangoughreed-star/tanklook/actions/workflows/queue.yml"
for i in $(seq 1 90); do
  refs=$(git ls-remote origin "refs/heads/ready/$name" "refs/heads/failed/$name" 2>/dev/null)
  if grep -q "refs/heads/failed/$name" <<<"$refs"; then
    echo "FAILED: ready/$name was not merged (tests red or a conflict). The commit is on failed/$name. Log: $runs"
    exit 1
  fi
  if [ -z "$refs" ]; then
    git fetch -q origin main
    echo "LANDED: ready/$name is on main, build $(git rev-list --count origin/main). Live after the deploy (~5 min): node scripts/live-status.mjs"
    exit 0
  fi
  sleep 60
done
echo "WAITING: ready/$name still queued after 90 min. Log: $runs"
exit 2
