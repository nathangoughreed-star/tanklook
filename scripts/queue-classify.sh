#!/usr/bin/env bash
# Reads changed paths (one per line) on stdin; prints the strictest class: docs < tooling < ci < code.
# Used by .github/workflows/queue.yml (what to test) and scripts/ship.sh (what the shared folder may ship).
#   docs     .md outside public/ src/ test/; images under research/ handoff/ prompts/   -> no tests, no deploy
#   tooling  .claude/**, other scripts/*.py|sh|ps1, .gitignore, research/chatgpt/{current,lanes}.json (operational state)                          -> light lane: 1-minute smoke check
#   ci       the queue itself: .github/workflows/*, scripts/queue*.sh, queue-classify, shard-files, vitest-report,
#            ship.sh, git_guard.py  -> NOT the light lane: the train validates them (smoke incl. the toy-repo train test,
#            build, manifest and reporter self-tests) because a mistake here stalls or mis-gates every later landing
#   code     everything else (src, test, public, package files, scripts/*.mjs|ts, research data the tests read)
# Empty input prints docs.
class=docs
while IFS= read -r f; do
  f=${f%$'\r'}; [ -z "$f" ] && continue
  case "$f" in
    public/*|src/*|test/*) class=code ;;
    research/groups-sources.md) class=code ;;   # read by test/da3Warnings + nanocrays (other research .md are only written by tests)
    research/chatgpt/current.json|research/chatgpt/lanes.json|research/decisions.md) [ "$class" = docs ] && class=tooling ;;   # operational state (2026-12-04): no test or src reads them; light lane + state-validate smoke, never the train, never a deploy
    *.md) ;;
    research/stock-photos/*|research/visual/vr*|research/perf/*|research/competitors/*|research/screens/MG*) ;;   # QU1 2026-12-02: captures and notes no test or src reads (checked by grep), so they are docs, not code
    research/*.png|research/*.jpg|research/*.jpeg|research/*.webp|research/*.gif|research/*.svg|research/*.html|research/*.pdf) ;;
    handoff/*.png|handoff/*.jpg|handoff/*.webp|prompts/*) ;;
    .github/workflows/*|scripts/queue*.sh|scripts/queue-*.mjs|scripts/shard-files.mjs|scripts/vitest-report*.mjs|scripts/ship.sh|scripts/git_guard.py) [ "$class" != code ] && class=ci ;;   # QU1: CI-critical tooling
    .claude/*|scripts/*.py|scripts/*.sh|scripts/*.ps1|.gitignore) [ "$class" = docs ] && class=tooling ;;
    scripts/live-status.mjs|scripts/request-status.mjs|scripts/red-hours.mjs) [ "$class" = docs ] && class=tooling ;;   # standalone, imported by nothing
    *) class=code ;;
  esac
done
echo "$class"
