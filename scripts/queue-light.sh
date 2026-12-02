#!/usr/bin/env bash
# Merge train, light lane (QU1 2026-12-02): docs and tooling entries do not wait for the train. Takes every ready/ entry whose
# own changes classify as docs or tooling (NOT ci: the queue's own files go through the train), merges them on main, runs the
# smoke check if any is tooling, pushes (re-merging main on a lost race) and deletes the ready refs. Conflicts with main fail the
# entry; conflicts with each other wait. If the batch is red in smoke, entries land ONE AT A TIME, each smoked on the then-current
# main, so two entries that are green alone and red together end with the second one in failed/ instead of looping.
# Exits non-zero if entries it took are still waiting after the retries (the run is then red, not quietly green).
# Runs in CI only (queue-light.yml); scripts/queue-train-test.sh drives it on a throwaway repo.
set -uo pipefail
. "$(dirname "$0")/queue-lib.sh"
SMOKE=${SMOKE_CMD:-bash scripts/queue-smoke.sh}
git fetch -q "$R" main "+refs/heads/ready/*:refs/remotes/$R/ready/*" 2>/dev/null
mapfile -t ents < <(git for-each-ref --sort=committerdate --format='%(refname:strip=3)' "refs/remotes/$R/ready/")
light=()
for e in "${ents[@]}"; do c=$(entry_class "$e"); if [ "$c" = docs ] || [ "$c" = tooling ]; then light+=("$e"); fi; done
[ ${#light[@]} -eq 0 ] && { echo "light: nothing waiting"; exit 0; }
smoke_red() { grep -E 'FAIL|rror' "$1" | head -8; }
tooling_in_head() { [ "$(git diff --name-only "$BASE" HEAD | bash scripts/queue-classify.sh)" = tooling ]; }
SEQ=0; pending=("${light[@]}")
for try in $(seq 1 40); do
  [ ${#pending[@]} -eq 0 ] && exit 0
  git fetch -q "$R" main; git reset -q --hard; git checkout -q -B light "$R/main"; BASE=$(git rev-parse HEAD); merged=(); next=()
  for e in "${pending[@]}"; do
    git rev-parse -q --verify "$R/$e" >/dev/null || continue
    if git merge-base --is-ancestor "$R/$e" HEAD; then git push -q "$R" --delete "$e" 2>/dev/null; echo "already on main: $e"; continue; fi
    [ "$SEQ" = 1 ] && [ ${#merged[@]} -ge 1 ] && { next+=("$e"); continue; }      # sequential mode: one entry per push
    if git merge -q --no-ff -m "queue: merge $e" "$R/$e" >/dev/null 2>&1; then merged+=("$e"); continue; fi
    git merge --abort 2>/dev/null; git reset -q --hard
    git checkout -q -B probe "$BASE"
    if git merge -q --no-ff -m probe "$R/$e" >/dev/null 2>&1; then echo "left for the next pass (conflicts with another entry): $e"; next+=("$e")
    else git merge --abort 2>/dev/null; git reset -q --hard; fail_entry "$e" "Conflict with main. Merge origin/main into your branch, resolve, and queue again."; fi
    git checkout -q light
  done
  if [ ${#merged[@]} -eq 0 ]; then pending=("${next[@]}"); [ ${#pending[@]} -eq 0 ] && exit 0; continue; fi
  if tooling_in_head && ! $SMOKE > "$TMPD/light.log" 2>&1; then
    if [ ${#merged[@]} -eq 1 ]; then
      fail_entry "${merged[0]}" "Smoke check red$([ "$SEQ" = 1 ] && echo " on top of main with earlier entries of this pass landed"):
$(smoke_red "$TMPD/light.log")"
      pending=("${next[@]}"); continue
    fi
    echo "smoke red for the batch ${merged[*]}: landing one at a time"; SEQ=1; pending=("${merged[@]}" "${next[@]}"); continue
  fi
  if git push -q "$R" "HEAD:refs/heads/main" 2>/dev/null; then
    for e in "${merged[@]}"; do git push -q "$R" --delete "$e" 2>/dev/null; done
    echo "LANDED ${merged[*]} as $(git rev-parse --short HEAD), build $(git rev-list --count HEAD)"
    pending=("${next[@]}"); continue
  fi
  echo "push rejected (main moved); again"; pending=("${merged[@]}" "${next[@]}")
done
if [ ${#pending[@]} -gt 0 ]; then echo "light: still waiting after the retries: ${pending[*]}"; exit 1; fi
exit 0
