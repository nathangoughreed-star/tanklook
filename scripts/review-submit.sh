#!/usr/bin/env bash
# ONE operation: submit a review packet on PR #3 AND start the watcher that wakes this session when ChatGPT reviews it (Nathan 2026-12-04).
# Run it with the Bash tool's run_in_background and END THE TURN. Submitting is quick; the process then becomes the dependency watcher,
# so its exit (native job completion) re-invokes the session. Zero AI tokens while waiting.
#   bash scripts/review-submit.sh --lane PO1 --report research/chatgpt/X-writeup-2026-12-04.md --impl <sha> --req R300 \
#        --ask "question 1|question 2" [--revision <sha>] [--timeout-min 240] [--poll-s 120]
# --revision defaults to the last commit touching --report on origin/main (the report must already be on main).
# TYPED requests (R381-R384, scripts/lib/exchange.mjs): add --type research|investigation|plan-review|result-review|verification and --request <stable id, e.g. R383-plan-1>
#   [--findings F1+F2 (verification)] [--route direct|result|plan-and-result|investigation (a transport kind such as 'automatic' is refused; if omitted the header FLAGS route-defaulted)] [--phase/--scope/--procedure (procedure defaults to the job profile procedureRevision; unreadable = flagged)] [--request-timeout-min 240 (the request's own validity window, recorded in the marker; --timeout-min is only this session's wait)] [--job yourarium] [--base <sha>] [--correction <sha>] [--of <request-id>] [--landed <sha>] [--supersedes <seq|request-id>] [--seq N].
#   binds per type: research brief=report rev; investigation brief + baseline(--base); plan-review plan=report rev + base; result-review report rev + impl; verification findings + correction + of.
#   --report is public authorized material only; the request id is NEVER derived from it. Without --type this script behaves exactly as before (legacy result packet).
#   ONE automatic retry on timeout (Nathan C3): reconcile first (reply exists / review observably active / superseded / newer bound revision), else retry exactly once
#   with the same job/type/request/seq/binds and attempt 2 (resend if never delivered, re-announce without new content if delivered); a second timeout is BLOCKED (exit 2).
#   A second submission of the same request id is refused (exit 5) unless --supersedes is given; typed replies must be a swp-exchange RESPONSE marker.
#   Several legacy packets in one invocation (--report a.md,b.md) are sent one at a time, each serial; a single legacy submit stays default-off.
#   Typed submits record report=<path> in the request marker whenever --report (public material) is given, which is what lets the retry check for a newer bound revision.
# ONE IN FLIGHT per transport, checked at SUBMISSION (QA-17 finding b): a typed request first waits (zero model tokens) until every open request on this transport is
#   answered, blocked or superseded, then submits; if the wait times out (--timeout-min) nothing is submitted and the exit is 2 = BLOCKED (never silently resent).
#   Typed requests are serial by default (--no-serial 1 overrides, for scratch tests). Legacy submissions keep their old behaviour unless --serial 1 (default-on is Nathan's decision).
# Exit codes: watcher's (0 review matched, 2 timeout, 3 GitHub unreachable, 4 impossible, 5 duplicate), 6 bad usage, 7 submit failed.
set -euo pipefail
orig=("$@")
lane=; report=; impl=; req=; ask=; rev=; tmo=240; poll=120; job=yourarium; type=; request=; base=; corr=; of=; landed=; supersedes=; seq=; rtmo=240; serial=; noserial=; findings=; attempt=1; reannounce=; route=; phase=; scope=; procedure=; noretry=
while [ $# -gt 0 ]; do case "$1" in --lane) lane=$2;; --report) report=$2;; --impl) impl=$2;; --req) req=$2;; --ask) ask=$2;; --revision) rev=$2;; --timeout-min) tmo=$2;; --poll-s) poll=$2;;
  --job) job=$2;; --type) type=$2;; --request) request=$2;; --base) base=$2;; --correction) corr=$2;; --of) of=$2;; --landed) landed=$2;; --supersedes) supersedes=$2;; --seq) seq=$2;; --request-timeout-min) rtmo=$2;; --serial) serial=$2;; --no-serial) noserial=$2;; --findings) findings=$2;; --attempt) attempt=$2;; --reannounce) reannounce=$2;; --route) route=$2;; --phase) phase=$2;; --scope) scope=$2;; --procedure) procedure=$2;; --no-retry) noretry=$2;; *) echo "bad arg $1" >&2; exit 6;; esac; shift 2; done
cd "$(git rev-parse --show-toplevel)"
if [ -z "$type" ] && [[ "$report" == *,* ]]; then # SEVERAL legacy packets in one invocation are never burst: one at a time, each serial (waits for the previous to be answered, blocked or timed out)
  IFS=',' read -ra reps <<< "$report"; worst=0
  for r1 in "${reps[@]}"; do
    na=(); skip=; for a in "${orig[@]}"; do if [ -n "$skip" ]; then na+=("$r1"); skip=; elif [ "$a" = "--report" ]; then na+=("$a"); skip=1; else na+=("$a"); fi; done
    rc=0; bash "$0" "${na[@]}" --serial 1 || rc=$?; [ "$rc" -le "$worst" ] || worst=$rc
    [ "$rc" -eq 0 ] || { echo "stopping after $r1 (exit $rc): the remaining packets are not sent in a burst" >&2; break; }
  done
  exit "$worst"
fi
[ "$job" = yourarium ] || { echo "this transport carries job=yourarium only (the reviewer processes no other job)" >&2; exit 6; }
if [ -z "$type" ]; then
[ -n "$lane" ] && [ -n "$report" ] && [ -n "$impl" ] && [ -n "$req" ] || { echo "usage: see header of scripts/review-submit.sh" >&2; exit 6; }
else
[ -n "$lane" ] && [ -n "$req" ] && [ -n "$request" ] || { echo "typed usage: --lane --req --type --request (+ per-type fields), see header of scripts/review-submit.sh" >&2; exit 6; }
fi
if [ -n "$type" ]; then # scope gate (Nathan 2026-12-16): every TYPED request must be inside the approved scope of this transport, checked BEFORE anything is written or pushed. Any failure, or the tool missing = exit 6. Attempt 2 (retry) re-enters here too.
  swpbin="${SWP_REVIEW_BIN:-$HOME/.claude/workflow/bin/swp-review.mjs}" # SWP_REVIEW_BIN is for tests only
  [ -f "$swpbin" ] || { echo "scope check unavailable ($swpbin missing): typed request refused, use the manual route" >&2; exit 6; }
  scr=0; sco=$(node "$swpbin" scope-check --cwd "$(pwd)" --transport review-pr --type "$type" --request "$request" 2>&1) || scr=$?
  [ "$scr" -eq 0 ] || { echo "scope check refused ($type $request, exit $scr): $sco" >&2; exit 6; }
fi
git fetch -q origin main review/wi1-pilot
if [ -z "$type" ] || [ "$type" != verification ]; then
[ -n "$report" ] || { echo "--report is required" >&2; exit 6; }
[ -n "$rev" ] || rev=$(git log -1 --format=%H origin/main -- "$report")
[ -n "$rev" ] && git cat-file -e "origin/main:$report" 2>/dev/null || { echo "report $report is not on origin/main yet: queue/land it first" >&2; exit 7; }
fi
resolve() { git rev-parse "$1^{commit}" 2>/dev/null || { echo "unknown commit $1" >&2; exit 7; }; }
[ -z "$impl" ] || impl=$(resolve "$impl")
[ -z "$type" ] || [ -z "$rev" ] || rev=$(resolve "$rev") # typed revisions are FULL shas (3a)
if [ -n "$type" ]; then
  case "$type" in
    research) binds="brief:$rev";;
    investigation) [ -n "$base" ] || { echo "investigation needs --base" >&2; exit 6; }; binds="brief:$rev,baseline:$(resolve "$base")";;
    plan-review) [ -n "$base" ] || { echo "plan-review needs --base (code revision the plan applies to)" >&2; exit 6; }; binds="plan:$rev,base:$(resolve "$base")";;
    result-review) [ -n "$impl" ] || { echo "result-review needs --impl" >&2; exit 6; }; binds="report:$rev,impl:$impl";;
    verification) [ -n "$corr" ] && [ -n "$of" ] && [ -n "$findings" ] || { echo "verification needs --findings, --correction and --of" >&2; exit 6; }; binds="findings:$findings,correction:$(resolve "$corr"),of:$of";;
    *) echo "unknown --type $type" >&2; exit 6;;
  esac
  [ -z "$landed" ] || landed=$(resolve "$landed")
  maxseq=$(node scripts/lib/exchange.mjs max-seq --job "$job" --type "$type" --request "$request") || exit 6
  if [ "$attempt" = 2 ]; then [ -n "$seq" ] || { echo "attempt 2 needs the original --seq" >&2; exit 6; }  # the ONE automatic retry: same logical request, no duplicate check
  elif [ -n "$seq" ]; then [ "$seq" -gt "$maxseq" ] || { echo "duplicate: $job/$type/$request seq $seq already submitted" >&2; exit 5; }
  elif [ "$maxseq" -gt 0 ]; then [ -n "$supersedes" ] || { echo "duplicate: $job/$type/$request already submitted (seq $maxseq); use --supersedes $request:$maxseq for a corrected request" >&2; exit 5; }; seq=$((maxseq+1))
  else seq=1; fi
  mk=$(node scripts/lib/exchange.mjs build-request --job "$job" --type "$type" --request "$request" --seq "$seq" --binds "$binds" ${report:+--report "$report"} ${supersedes:+--supersedes "$supersedes"} --attempt "$attempt" ${landed:+--landed "$landed"} --timeout-min "$rtmo") || { echo "invalid typed request" >&2; exit 6; }
  reqline=$(printf '%s\n' "$mk" | sed -n 1p); resline=$(printf '%s\n' "$mk" | sed -n 2p)
  if [ -n "$report" ] && [ "$type" != verification ]; then supcheck="checked (seq and bound revision)"; else supcheck="supersede not checked (seq only: no report= path to look up the revision)"; fi
  header=$(node scripts/lib/exchange.mjs header --job "$job" --type "$type" --request "$request" --seq "$seq" --binds "$binds" ${report:+--report "$report"} ${supersedes:+--supersedes "$supersedes"} --attempt "$attempt" ${landed:+--landed "$landed"} --timeout-min "$rtmo" ${route:+--route "$route"} ${phase:+--phase "$phase"} ${scope:+--scope "$scope"} ${procedure:+--procedure "$procedure"}) || { echo "header build failed" >&2; exit 6; }
else
impl=$(git rev-parse "$impl^{commit}") || { echo "unknown implementation sha" >&2; exit 7; }
fi
if [ "$attempt" != 2 ] && { { [ -n "$type" ] && [ -z "$noserial" ]; } || { [ -z "$type" ] && [ -n "$serial" ]; }; }; then
  rc=0; open=$(node scripts/lib/exchange.mjs wait-clear --timeout-min "$tmo" --poll-s "$poll") || rc=$?
  if [ "$rc" -eq 2 ]; then echo "BLOCKED: a request is still in flight on this transport ($open); nothing submitted, nothing resent" >&2; exit 2
  elif [ "$rc" -ne 0 ]; then echo "in-flight check failed (exit $rc): not submitting (fail closed)" >&2; exit 7; fi
fi
day=$(date +%Y-%m-%d); pkt="research/chatgpt/${lane}-review-packet-${day}.md"
[ -z "$type" ] || pkt="research/chatgpt/${lane}-exchange-packet-${type}-${request}-s${seq}$([ "$attempt" != 2 ] || echo -a2)-${day}.md"
if [ -z "$type" ] && git ls-tree --name-only origin/review/wi1-pilot "$pkt" | grep -q .; then n=2; while git ls-tree --name-only origin/review/wi1-pilot "${pkt%.md}-$n.md" | grep -q .; do n=$((n+1)); done; pkt="${pkt%.md}-$n.md"; fi
wt=$(mktemp -d)/gb-review
git worktree add -q "$wt" origin/review/wi1-pilot --detach
trap 'git worktree remove --force "$wt" 2>/dev/null || true' EXIT
(
  cd "$wt"; git checkout -q -B review/wi1-pilot origin/review/wi1-pilot
  if [ -z "$type" ]; then
  { echo "# $lane review packet ($req), $day"; echo
    echo "- Report: \`$report\`"; echo "- Report revision (main): \`$rev\`"; echo "- Implementation SHA: \`$impl\`"; echo "- R-number: $req. Lane $lane."; echo
    echo "Review questions:"; i=1; IFS='|' read -ra qs <<< "${ask:-Please review the report and implementation.}"; for q in "${qs[@]}"; do echo "$i. $q"; i=$((i+1)); done; echo
    echo "Reply on PR #3 with the marker: \`<!-- yourarium-review report=$report revision=$rev implementation=$impl -->\`"; } > "$pkt"
  git add "$pkt"; git commit -q -m "Review packet: $lane $req ($day)"
  else
  if [ -n "$reannounce" ]; then
  { echo "# $lane exchange packet RE-ANNOUNCE ($type $request, seq $seq, attempt 2), $day"; echo
    echo "Attempt 2 of the SAME request, delivered but unanswered after its timeout. No new content: see the attempt 1 packet for the questions and evidence. Identity, seq and binds are unchanged."; echo
    echo "Supersede check: $supcheck"; echo
    echo "Request header (same as attempt 1):"; echo; echo '```'; echo "$header"; echo '```'; echo
    echo "$reqline"; echo; echo "To reply on PR #3, write ONE line of its own (not quoted, not in a code block). Template: \`$resline\`"; } > "$pkt"
  else
  { echo "# $lane exchange packet ($type $request, seq $seq), $day"; echo
    echo "- Job: $job. Type: $type. Request: $request (identity = job/type/request; the report path is not part of it). Seq: $seq. R-number: $req. Lane: $lane."
    echo "- Binds (the reply must echo every one): \`$binds\`"; [ -z "$report" ] || echo "- Report (public material): \`$report\`"; echo
    echo "Questions:"; i=1; IFS='|' read -ra qs <<< "${ask:-Please review.}"; for q in "${qs[@]}"; do echo "$i. $q"; i=$((i+1)); done; echo
    echo "Request marker (do not copy this line; a quoted request marker is never a verdict):"; echo; echo "$reqline"; echo
    [ "$attempt" != 2 ] || { echo "Supersede check: $supcheck"; echo; }
    echo "Request header:"; echo; echo '```'; echo "$header"; echo '```'; echo
    echo "To reply on PR #3, write ONE line of its own (not quoted, not in a code block) with a verdict filled in. Template: \`$resline\`"; } > "$pkt"
  fi
  git add "$pkt"; git commit -q -m "Exchange packet: $lane $req $type $request seq $seq attempt $attempt ($day)"
  fi
  git push -q origin review/wi1-pilot
) || { echo "packet submit failed" >&2; exit 7; }
echo "submitted $pkt; watching for the ChatGPT review (exit wakes this session)"
git worktree remove --force "$wt" 2>/dev/null || true; trap - EXIT
if [ -n "$type" ]; then
  watch() { node scripts/dep-watch.mjs exchange --job "$job" --type "$type" --request "$request" --seq "$seq" --attempt "$attempt" --binds "$binds" ${landed:+--landed "$landed"} --lane "$lane" --timeout-min "$tmo" --poll-s "$poll"; }
  rc=0; watch || rc=$?; [ "$rc" -eq 2 ] || exit "$rc"
  [ -z "$noretry" ] || exit 2 # scratch/tests only: report the first timeout without the automatic retry
  extended=
  while :; do # ONE automatic retry (Nathan C3): reconcile first; 0 answered, 4 superseded, 2 blocked (attempt 2 timed out), 20 wait one more timeout, 21 resend, 22 re-announce
    drc=0; node scripts/lib/exchange.mjs reconcile --job "$job" --type "$type" --request "$request" --seq "$seq" --binds "$binds" --attempt "$attempt" ${extended:+--extended 1} ${report:+--report "$report"} ${landed:+--landed "$landed"} || drc=$?
    case "$drc" in
      0|4|2) exit "$drc";;
      24) echo "the trusted reviewer reported the request as malformed: automatic retry stopped (operational issue for the coordinator)" >&2; exit 2;;
      23) echo "the trusted reviewer replied but the reply does not validate: automatic retry stopped (operational issue for the coordinator)" >&2; exit 2;;
      20) extended=1; rc=0; watch || rc=$?; [ "$rc" -eq 2 ] || exit "$rc";;
      21) exec bash "$0" "${orig[@]}" --attempt 2 --seq "$seq";;
      22) exec bash "$0" "${orig[@]}" --attempt 2 --seq "$seq" --reannounce 1;;
      *) exit 7;;
    esac
  done
fi
exec node scripts/dep-watch.mjs review --report "$report" --revision "$rev" --impl "$impl" --lane "$lane" --timeout-min "$tmo" --poll-s "$poll"
