#!/usr/bin/env bash
# Reads changed paths (one per line) on stdin; prints the strictest class: docs < tooling < code.
# Used by .github/workflows/queue.yml (what to test) and scripts/ship.sh (what the shared folder may ship).
#   docs     .md outside public/ src/ test/; images under research/ handoff/ prompts/   -> no tests, no deploy
#   tooling  .claude/**, scripts/*.py|sh|ps1, .gitignore                                -> 1-minute smoke check
#   code     everything else (src, test, public, package files, scripts/*.mjs|ts, research data the tests read)
# Empty input prints docs.
class=docs
while IFS= read -r f; do
  f=${f%$'\r'}; [ -z "$f" ] && continue
  case "$f" in
    public/*|src/*|test/*) class=code ;;
    research/groups-sources.md) class=code ;;   # read by test/da3Warnings + nanocrays (other research .md are only written by tests)
    *.md) ;;
    research/stock-photos/*|research/visual/vr*|research/perf/*|research/competitors/*|research/screens/MG*) ;;   # QU1 2026-12-02: captures and notes no test or src reads (checked by grep), so they are docs, not code
    research/*.png|research/*.jpg|research/*.jpeg|research/*.webp|research/*.gif|research/*.svg|research/*.html|research/*.pdf) ;;
    handoff/*.png|handoff/*.jpg|handoff/*.webp|prompts/*) ;;
    .claude/*|scripts/*.py|scripts/*.sh|scripts/*.ps1|.gitignore|.github/workflows/queue.yml|.github/workflows/queue-light.yml|.github/workflows/queue-train.yml|.github/workflows/deploy.yml) [ "$class" = docs ] && class=tooling ;;
    scripts/live-status.mjs|scripts/request-status.mjs|scripts/red-hours.mjs|scripts/shard-files.mjs|scripts/vitest-report.mjs) [ "$class" = docs ] && class=tooling ;;   # standalone, imported by nothing
    *) class=code ;;
  esac
done
echo "$class"
