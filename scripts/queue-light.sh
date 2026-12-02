#!/usr/bin/env bash
# Merge train, light lane (QU1 2026-12-02): docs and tooling entries do not wait for the train. Takes every ready/ entry whose
# own changes classify as docs or tooling, merges them on main, runs the smoke check if any is tooling, pushes (re-merging
# main on a lost race) and deletes the ready refs. Conflicts with main fail the entry; conflicts with each other wait.
# Runs in CI only (queue-light.yml); the toy test scripts/queue-train-test.sh drives it on a throwaway repo.
set -uo pipefail
. "$(dirname "$0")/queue-lib.sh"
SMOKE=${SMOKE_CMD:-bash scripts/queue-smoke.sh}
git fetch -q "$R" main "+refs/heads/ready/*:refs/remotes/$R/ready/*" 2>/dev/null
mapfile -t ents < <(git for-each-ref --sort=committerdate --format='%(refname:strip=3)' "refs/remotes/$R/ready/")
light=()
for e in "${ents[@]}"; do c=$(entry_class "$e"); if [ "$c" = docs ] || [ "$c" = tooling ]; then light+=("$e"); fi; done
[ ${#light[@]} -eq 0 ] && { echo "light: nothing waiting"; exit 0; }
smoke_red() { grep -E 'FAIL|rror' "$1" | head -8; }
for try in 1 2 3 4 5; do
  git fetch -q "$R" main; git reset -q --hard; git checkout -q -B light "$R/main"; BASE=$(git rev-parse HEAD); merged=()
  for e in "${light[@]}"; do
    git rev-parse -q --verify "$R/$e" >/dev/null || continue
    if git merge-base --is-ancestor "$R/$e" HEAD; then git push -q "$R" --delete "$e" 2>/dev/null; echo "already on main: $e"; continue; fi
    if git merge -q --no-ff -m "queue: merge $e" "$R/$e" >/dev/null 2>&1; then merged+=("$e"); continue; fi
    git merge --abort 2>/dev/null; git reset -q --hard
    git checkout -q -B probe "$BASE"
    if git merge -q --no-ff -m probe "$R/$e" >/dev/null 2>&1; then echo "left for the next pass (conflicts with another entry): $e"
    else git merge --abort 2>/dev/null; git reset -q --hard; fail_entry "$e" "Conflict with main. Merge origin/main into your branch, resolve, and queue again."; fi
    git checkout -q light
  done
  [ ${#merged[@]} -eq 0 ] && exit 0
  if [ "$(git diff --name-only "$BASE" HEAD | bash scripts/queue-classify.sh)" = tooling ]; then
    if ! $SMOKE > "$TMPD/light.log" 2>&1; then
      for e in "${merged[@]}"; do   # smoke each entry alone: the red one fails, the others go round again
        git checkout -q -f -B one "$BASE"; git merge -q --no-ff -m one "$R/$e" >/dev/null 2>&1 || continue
        if [ "$(git diff --name-only "$BASE" HEAD | bash scripts/queue-classify.sh)" = tooling ] && ! $SMOKE > "$TMPD/light1.log" 2>&1; then
          fail_entry "$e" "Smoke check red:
$(smoke_red "$TMPD/light1.log")"
        fi
      done
      continue
    fi
  fi
  if git push -q "$R" "HEAD:refs/heads/main" 2>/dev/null; then
    for e in "${merged[@]}"; do git push -q "$R" --delete "$e" 2>/dev/null; done
    echo "LANDED ${merged[*]} as $(git rev-parse --short HEAD), build $(git rev-list --count HEAD)"; exit 0
  fi
  echo "push rejected (main moved); again"
done
exit 0
