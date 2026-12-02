#!/usr/bin/env bash
# Merge train, step 1 (QU1 2026-12-02): pick the batch and assemble ONE integration candidate on a pinned main.
#   - Continues the bisect queue on train/state first; otherwise takes the oldest code entries, at most BATCH_MAX (default 6).
#     Docs and tooling entries belong to the light lane (queue-light.sh); this takes code AND ci entries (the queue's own files).
#   - Merges them on top of main (pinned as BASE). An entry that conflicts with main fails to failed/<name>; one that only
#     conflicts with another entry in the batch is left in ready/ for a later batch.
#   - Pushes the candidate to refs/heads/train/cand-<run> and prints sha, base, group for the workflow jobs
#     (GITHUB_OUTPUT: has_work, sha, base, group).
# Nothing reaches main here.
set -uo pipefail
. "$(dirname "$0")/queue-lib.sh"
BATCH_MAX=${BATCH_MAX:-6}
RUN_ID=${GITHUB_RUN_ID:-local}
OUT=${GITHUB_OUTPUT:-/dev/stdout}
out() { echo "$1=$2" >> "$OUT"; }
out has_work false

git fetch -q "$R" main "+refs/heads/ready/*:refs/remotes/$R/ready/*" 2>/dev/null
state_load
exists() { git rev-parse -q --verify "$R/$1" >/dev/null 2>&1; }

# 1. the group: first usable line of the bisect queue, else a fresh batch
group=(); attempts=0; fresh=1; rest=()
while IFS= read -r line; do
  [ -z "$line" ] && continue
  read -r -a w <<< "$line"; a=${w[0]}; ents=()
  for e in "${w[@]:1}"; do exists "$e" && ents+=("$e"); done
  if [ ${#group[@]} -eq 0 ] && [ ${#ents[@]} -gt 0 ]; then group=("${ents[@]}"); attempts=$a; fresh=0
  elif [ ${#ents[@]} -gt 0 ]; then rest+=("$a ${ents[*]}"); fi
done < <(queue_read)
if [ ${#group[@]} -eq 0 ]; then
  while read -r e; do
    [ ${#group[@]} -ge "$BATCH_MAX" ] && break
    c=$(entry_class "$e"); { [ "$c" = code ] || [ "$c" = ci ]; } && group+=("$e")
  done < <(git for-each-ref --sort=committerdate --format='%(refname:strip=3)' "refs/remotes/$R/ready/")
fi
[ ${#group[@]} -eq 0 ] && { echo "plan: no code entries waiting"; exit 0; }

# 2. assemble on the pinned main
BASE=$(git rev-parse "$R/main"); git reset -q --hard; git checkout -q -B train-cand "$BASE"
merged=(); left=()
for e in "${group[@]}"; do
  if git merge-base --is-ancestor "$R/$e" HEAD; then git push -q "$R" --delete "$e" 2>/dev/null; echo "already on main: $e"; continue; fi
  if git merge -q --no-ff -m "queue: merge $e" "$R/$e" >/dev/null 2>&1; then merged+=("$e"); continue; fi
  git merge --abort 2>/dev/null; git reset -q --hard
  git checkout -q -B train-probe "$BASE"
  if git merge -q --no-ff -m probe "$R/$e" >/dev/null 2>&1; then left+=("$e"); echo "left for a later batch (conflicts with another entry): $e"
  else git merge --abort 2>/dev/null; git reset -q --hard; fail_entry "$e" "Conflict with main. Merge origin/main into your branch, resolve, and queue again."; fi
  git checkout -q train-cand
done
if [ ${#merged[@]} -eq 0 ]; then
  { for l in "${rest[@]}"; do echo "$l"; done; } | queue_write; echo "plan: nothing mergeable in this group"; exit 0
fi

# 3. record the group at the front of the queue, publish the candidate
{ echo "$attempts ${merged[*]}"; for l in "${rest[@]}"; do echo "$l"; done; } | queue_write
sha=$(git rev-parse HEAD)
git push -q -f "$R" "$sha:refs/heads/train/cand-$RUN_ID" || { echo "plan: could not publish the candidate"; exit 1; }
echo "plan: ${#merged[@]} entries on $(git rev-parse --short "$BASE"): ${merged[*]}  (candidate $(git rev-parse --short "$sha"))"
cls=$(git diff --name-only "$BASE" HEAD | bash scripts/queue-classify.sh)
# ONE partition of the suite, made here from the candidate's own test files and passed to every shard job. No shard ever
# derives its own list (and none falls back to vitest's --shard), so the shards cannot overlap or leave a file out.
if [ "$cls" = code ]; then
  state_get times.json > "$TMPD/times.json" 2>/dev/null || echo '{}' > "$TMPD/times.json"
  node scripts/shard-files.mjs manifest 6 "$TMPD/times.json" > "$TMPD/manifest.json" || { echo "plan: manifest failed"; exit 1; }
  out manifest "$(base64 < "$TMPD/manifest.json" | tr -d '\n')"
fi
out has_work true; out sha "$sha"; out base "$BASE"; out group "${merged[*]}"; out class "$cls"
out has_code "$([ "$cls" = code ] && echo true || echo false)"
out plan_start "$(date +%s)"
exit 0
