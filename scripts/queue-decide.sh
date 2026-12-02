#!/usr/bin/env bash
# Merge train, step 3 (QU1 2026-12-02): act on the gate result for the candidate the plan step built.
#   RESULT=green  land EXACTLY the tested candidate (fast-forward). If main gained only docs/tooling meanwhile, those are merged
#                 in (tests cannot see them); if it gained code, nothing lands and the group is tested again.
#   RESULT=red    one entry: failed/<name> with the failure lines. More: the group is split in halves, left first; each half is
#                 tested on the then-current main, so an interaction between two individually green entries ends up on the
#                 second one, with the reason saying it failed on top of what had landed.
#   RESULT=infra  gate did not run (cancelled, runner lost): same group again; after 3 attempts it is treated as red.
# Env: RESULT SHA BASE GROUP GATE(full = full vitest ran; ci = build + smoke only, recorded in landed.log and no deploy) FAIL_LINES RUN_ID  (GH_TOKEN + GITHUB_REPOSITORY to dispatch the deploy).
set -uo pipefail
. "$(dirname "$0")/queue-lib.sh"
: "${RESULT:?}" "${SHA:?}" "${BASE:?}" "${GROUP:?}"
read -r -a group <<< "$GROUP"
RUN_ID=${RUN_ID:-${GITHUB_RUN_ID:-local}}
git fetch -q "$R" main "+refs/heads/ready/*:refs/remotes/$R/ready/*" 2>/dev/null; state_load
reason="$(cat "${FAIL_LINES:-/dev/null}" 2>/dev/null | head -12)"
rest() { queue_read | tail -n +2; }          # queue without its front group
newq() { { "$@"; rest; } | queue_write; }

land() {
  local cur moved target="$SHA" cls
  git fetch -q "$R" "refs/heads/train/cand-$RUN_ID" 2>/dev/null; git checkout -q -f "$SHA" 2>/dev/null || git checkout -q -f FETCH_HEAD
  cur=$(git rev-parse "$R/main")
  if [ "$cur" != "$BASE" ] && ! git merge-base --is-ancestor "$cur" "$SHA"; then
    cls=$(git diff --name-only "$BASE" "$cur" | bash scripts/queue-classify.sh)
    if [ "$cls" = code ] || [ "$cls" = ci ]; then echo "STALE: main gained code since the candidate was cut; the group is tested again."; return 2; fi
    git merge -q --no-edit "$cur" || { git merge --abort; echo "STALE: docs/tooling merge conflicted"; return 2; }
    target=$(git rev-parse HEAD); echo "main moved by $cls only; merged it into the tested candidate"
  fi
  git push -q "$R" "$target:refs/heads/main" 2>/dev/null || { echo "STALE: main moved during the push"; return 2; }
  LANDED=$target
  for e in "${group[@]}"; do git push -q "$R" --delete "$e" 2>/dev/null; done
  echo "LANDED ${group[*]} as $(git rev-parse --short "$target"), build $(git rev-list --count "$target")"
}

metric() { { state_get metrics.log; echo "$(date -u +%FT%TZ) run=${GITHUB_RUN_ID:-local} result=$1 entries=${#group[@]} wall_s=$(( $(date +%s) - ${PLAN_START:-$(date +%s)} ))"; } > "$TMPD/metrics.log"; state_put metrics.log "$TMPD/metrics.log" || true; }

case "$RESULT" in
  green)
    land; rc=$?
    if [ $rc -eq 0 ]; then
      newq true
      # state: which commits passed the full gate (deploy.yml refuses to skip its tests for any other sha), run metrics,
      # shard timings, and retried tests (retries are an exception log, not silent)
      { state_get landed.log; echo "$LANDED $SHA $(date +%s) ${GITHUB_RUN_ID:-local} gate=${GATE:-full}"; } > "$TMPD/landed.log"
      now=$(date +%s); oldest=$now
      for e in "${group[@]}"; do t=$(git log -1 --format=%ct "$R/$e" 2>/dev/null || echo "$now"); [ "$t" -lt "$oldest" ] && oldest=$t; done
      { state_get metrics.log; echo "$(date -u +%FT%TZ) run=${GITHUB_RUN_ID:-local} result=green entries=${#group[@]} landed=$(git rev-parse --short "$LANDED") wall_s=$(( now - ${PLAN_START:-$now} )) oldest_entry_age_s=$(( now - oldest )) attempts=${ATTEMPTS:-0}"; } > "$TMPD/metrics.log"
      extra=("landed.log" "$TMPD/landed.log" "metrics.log" "$TMPD/metrics.log")
      if [ -f "${TIMES_FILE:-/nonexistent}" ]; then
        extra+=("times.json" "$TIMES_FILE")
        if [ -s "${RETRIES_FILE:-/nonexistent}" ]; then
          { state_get retries.log; sed "s|^|$(date -u +%F) ${SHA:0:8} |" "$RETRIES_FILE"; } > "$TMPD/retries.log"; extra+=("retries.log" "$TMPD/retries.log")
          echo "WARNING: $(wc -l < "$RETRIES_FILE") test(s) passed only on retry (see the job summary and train/state retries.log)"
        fi
      fi
      state_put "${extra[@]}" || echo "WARNING: could not record landed.log; deploy will run its own tests"
      # deploy only when application code is in the batch (gate=full); a ci-only landing changes nothing that is published
      if [ "${GATE:-full}" = full ] && [ -n "${GH_TOKEN:-}" ] && [ -n "${GITHUB_REPOSITORY:-}" ]; then
        curl -fsS -X POST -H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json" \
          "https://api.github.com/repos/$GITHUB_REPOSITORY/actions/workflows/deploy.yml/dispatches" \
          -d "{\"ref\":\"main\",\"inputs\":{\"sha\":\"$LANDED\",\"build_run\":\"$([ "$LANDED" = "$SHA" ] && echo "${GITHUB_RUN_ID:-}")\"}}" && echo "dispatched deploy.yml for $LANDED"
      fi
    else newq echo "0 ${group[*]}"; fi ;;
  infra)
    metric infra
    read -r a _ < <(queue_read | head -1); a=$(( ${a:-0} + 1 ))
    if [ "$a" -lt 3 ]; then newq echo "$a ${group[*]}"; echo "gate did not run; will retry (attempt $a)"; exit 0; fi
    RESULT=red; reason="The gate did not complete 3 times (cancelled or runner lost); treated as red." ;&
  red)
    metric "red-${#group[@]}"
    if [ ${#group[@]} -eq 1 ]; then
      fail_entry "${group[0]}" "Gate red on its own candidate (typecheck, build, size budget or tests):
$reason
(tested on main $(git rev-parse --short "$BASE"); if this entry was split out of a bigger batch, earlier entries of that batch were already on main, so it may clash with one of them)"
      newq true
    else
      h=$(( ${#group[@]} / 2 )); l="${group[*]:0:h}"; r="${group[*]:h}"
      { echo "0 $l"; echo "0 $r"; rest; } | queue_write
      echo "red: split into [$l] then [$r]"
    fi ;;
esac
git push -q "$R" --delete "refs/heads/train/cand-$RUN_ID" 2>/dev/null
exit 0
