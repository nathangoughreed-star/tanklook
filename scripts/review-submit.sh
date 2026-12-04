#!/usr/bin/env bash
# ONE operation: submit a review packet on PR #3 AND start the watcher that wakes this session when ChatGPT reviews it (Nathan 2026-12-04).
# Run it with the Bash tool's run_in_background and END THE TURN. Submitting is quick; the process then becomes the dependency watcher,
# so its exit (native job completion) re-invokes the session. Zero AI tokens while waiting.
#   bash scripts/review-submit.sh --lane PO1 --report research/chatgpt/X-writeup-2026-12-04.md --impl <sha> --req R300 \
#        --ask "question 1|question 2" [--revision <sha>] [--timeout-min 240] [--poll-s 120]
# --revision defaults to the last commit touching --report on origin/main (the report must already be on main).
# Exit codes: watcher's (0 review matched, 2 timeout, 3 GitHub unreachable, 4 impossible, 5 duplicate), 6 bad usage, 7 submit failed.
set -euo pipefail
lane=; report=; impl=; req=; ask=; rev=; tmo=240; poll=120
while [ $# -gt 0 ]; do case "$1" in --lane) lane=$2;; --report) report=$2;; --impl) impl=$2;; --req) req=$2;; --ask) ask=$2;; --revision) rev=$2;; --timeout-min) tmo=$2;; --poll-s) poll=$2;; *) echo "bad arg $1" >&2; exit 6;; esac; shift 2; done
[ -n "$lane" ] && [ -n "$report" ] && [ -n "$impl" ] && [ -n "$req" ] || { echo "usage: see header of scripts/review-submit.sh" >&2; exit 6; }
cd "$(git rev-parse --show-toplevel)"
git fetch -q origin main review/wi1-pilot
[ -n "$rev" ] || rev=$(git log -1 --format=%H origin/main -- "$report")
[ -n "$rev" ] && git cat-file -e "origin/main:$report" 2>/dev/null || { echo "report $report is not on origin/main yet: queue/land it first" >&2; exit 7; }
impl=$(git rev-parse "$impl^{commit}") || { echo "unknown implementation sha" >&2; exit 7; }
day=$(date +%Y-%m-%d); pkt="research/chatgpt/${lane}-review-packet-${day}.md"
if git ls-tree --name-only origin/review/wi1-pilot "$pkt" | grep -q .; then n=2; while git ls-tree --name-only origin/review/wi1-pilot "${pkt%.md}-$n.md" | grep -q .; do n=$((n+1)); done; pkt="${pkt%.md}-$n.md"; fi
wt=$(mktemp -d)/gb-review
git worktree add -q "$wt" origin/review/wi1-pilot --detach
trap 'git worktree remove --force "$wt" 2>/dev/null || true' EXIT
(
  cd "$wt"; git checkout -q -B review/wi1-pilot origin/review/wi1-pilot
  { echo "# $lane review packet ($req), $day"; echo
    echo "- Report: \`$report\`"; echo "- Report revision (main): \`$rev\`"; echo "- Implementation SHA: \`$impl\`"; echo "- R-number: $req. Lane $lane."; echo
    echo "Review questions:"; i=1; IFS='|' read -ra qs <<< "${ask:-Please review the report and implementation.}"; for q in "${qs[@]}"; do echo "$i. $q"; i=$((i+1)); done; echo
    echo "Reply on PR #3 with the marker: \`<!-- yourarium-review report=$report revision=$rev implementation=$impl -->\`"; } > "$pkt"
  git add "$pkt"; git commit -q -m "Review packet: $lane $req ($day)"
  git push -q origin review/wi1-pilot
) || { echo "packet submit failed" >&2; exit 7; }
echo "submitted $pkt; watching for the ChatGPT review (exit wakes this session)"
git worktree remove --force "$wt" 2>/dev/null || true; trap - EXIT
exec node scripts/dep-watch.mjs review --report "$report" --revision "$rev" --impl "$impl" --lane "$lane" --timeout-min "$tmo" --poll-s "$poll"
