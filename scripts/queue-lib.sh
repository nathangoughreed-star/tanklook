# Shared helpers for the merge train (sourced by queue-plan.sh, queue-decide.sh, queue-light.sh). QU1 2026-12-02.
# Config (all overridable so scripts/queue-train-test.sh can drive them on a toy repo): REMOTE, RUN_URL.
R=${REMOTE:-origin}
RUN_URL=${RUN_URL:-local}
TMPD=${TMPDIR:-/tmp}
git config user.name merge-queue; git config user.email merge-queue@users.noreply.github.com

# --- state: branch train/state holds queue.txt (bisect groups, one per line: "<attempts> <entry> <entry>..."), times.json
#     (per-test-file seconds for shard balancing) and retries.log. Plain git plumbing, no checkout.
state_load() { if git fetch -q "$R" "+refs/heads/train/state:refs/remotes/$R/train/state" 2>/dev/null; then HAVE_STATE=1; else HAVE_STATE=0; fi; }
state_get() { [ "${HAVE_STATE:-0}" = 1 ] && git show "$R/train/state:$1" 2>/dev/null; }
state_put() { # name file [name file ...]: update those files on train/state (retries on a lost race)
  local try parent tree entries name file blob c
  for try in 1 2 3 4; do
    state_load; parent=""; entries=$(mktemp)
    if [ "$HAVE_STATE" = 1 ]; then parent=$(git rev-parse "$R/train/state"); git ls-tree "$parent" > "$entries"; fi
    set -- "$@"; local a=("$@")
    for ((i=0; i<${#a[@]}; i+=2)); do
      name=${a[i]}; file=${a[i+1]}
      grep -v "	$name\$" "$entries" > "$entries.n" 2>/dev/null; mv "$entries.n" "$entries"
      blob=$(git hash-object -w "$file"); printf '100644 blob %s\t%s\n' "$blob" "$name" >> "$entries"
    done
    tree=$(git mktree < "$entries")
    c=$(git commit-tree "$tree" ${parent:+-p $parent} -m "train state")
    if git push -q "$R" "$c:refs/heads/train/state" 2>/dev/null; then return 0; fi
  done
  echo "state_put: could not update train/state" >&2; return 1
}
queue_read() { state_get queue.txt | sed '/^$/d'; }       # lines: "<attempts> e1 e2 ..."
queue_write() { local f="$TMPD/queue.new"; cat > "$f"; state_put queue.txt "$f"; }

entry_class() { git diff --name-only "$R/main...$R/$1" | bash scripts/queue-classify.sh; }   # the entry's own changes

fail_entry() { # ref message : failed/<name> gets an empty commit on top of the entry with the reason; ready/ ref goes
  local e=$1 name=${1#ready/} tip c n
  n=$name; tip=$(git rev-parse "$R/$e" 2>/dev/null) || return 0
  { echo "queue failed: $name"; echo; echo "owner chat: ${name%-*}"; echo "run: $RUN_URL"; echo; echo "$2"; } > "$TMPD/failmsg"
  c=$(git commit-tree "$tip^{tree}" -p "$tip" -F "$TMPD/failmsg")
  git push -q "$R" "$c:refs/heads/failed/$n" 2>/dev/null || { n="$n-$(date +%s)"; git push -q "$R" "$c:refs/heads/failed/$n"; } || return 1
  git push -q "$R" --delete "$e" 2>/dev/null
  echo "FAILED $e: $(echo "$2" | head -2 | tr '\n' ' ')"
}
