#!/usr/bin/env bash
# Train gate verdict (QU1 2026-12-02), run by the decide job. Prints green / red / infra and exits 0. It FAILS CLOSED:
#   BUILD_RESULT, TEST_RESULT   the needs.<job>.result values (success | failure | cancelled | skipped)
#   CLASS                       the plan's class: code (full vitest must have run) or ci / tooling (build + smoke only)
#   OUT                         dir with vitest-N.json reports and manifest.json (code only)
#   code, green on paper        still infra unless the test job SUCCEEDED (not skipped), at least one report exists, and every
#                               file of the manifest ran exactly once (vitest-report.mjs --manifest)
#   ci / tooling                green on build success; no test artifacts are expected or required
# Side files (code, green): $OUT/retries.txt and $OUT/times.json (merged from $OUT/times.json if present).
set -uo pipefail
b=${BUILD_RESULT:-}; t=${TEST_RESULT:-}; class=${CLASS:-code}; dir=${OUT:-out}
if [ "$b" = failure ] || [ "$t" = failure ]; then echo red; exit 0; fi
[ "$b" = success ] || { echo infra; exit 0; }
if [ "$class" = code ]; then
  [ "$t" = success ] || { echo "::warning::code batch but the test job result is '$t'" >&2; echo infra; exit 0; }
  ls "$dir"/vitest-*.json >/dev/null 2>&1 || { echo "::warning::code batch with no vitest reports" >&2; echo infra; exit 0; }
  [ -f "$dir/manifest.json" ] || { echo "::warning::no shard manifest" >&2; echo infra; exit 0; }
  node scripts/vitest-report.mjs "$dir"/vitest-*.json --retries "$dir/retries.txt" --times "$dir/times.json" --manifest "$dir/manifest.json" >&2 || { echo infra; exit 0; }
else
  [ "$t" = success ] || [ "$t" = skipped ] || { echo infra; exit 0; }
fi
echo green
