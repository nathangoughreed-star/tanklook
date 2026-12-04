#!/usr/bin/env bash
# One-minute smoke check for tooling changes in the merge queue (Fable review 2026-11-30: the guard and queue scripts
# must not be the least-tested code). Runs on Linux in GitHub Actions and in Git Bash locally.
set -u
fail=0
ok() { echo "ok    $1"; }
bad() { echo "FAIL  $1"; echo "::error title=queue smoke::FAIL $1"; fail=1; }   # the ::error line is readable through the API without log access
py=$(command -v python3 || command -v python || echo "py -3.12")

for f in scripts/*.sh; do bash -n "$f" 2>/dev/null || bad "shell syntax: $f"; done; ok "shell syntax"
$py -m py_compile scripts/*.py 2>/dev/null && ok "python compiles" || bad "python compile"
$py -c "import json; json.load(open('.claude/settings.json'))" 2>/dev/null && ok "settings.json" || bad "settings.json is not valid JSON"
[ -f .claude/launch.json ] && { $py -c "import json; json.load(open('.claude/launch.json'))" 2>/dev/null && ok "launch.json" || bad "launch.json is not valid JSON"; }

for f in scripts/live-status.mjs scripts/request-status.mjs scripts/red-hours.mjs scripts/shard-files.mjs scripts/vitest-report.mjs scripts/vitest-report-selftest.mjs; do
  [ -f "$f" ] && { node --check "$f" 2>/dev/null || bad "node syntax: $f"; }
done; ok "standalone node scripts"
$py -c "import yaml; yaml.safe_load(open('.github/workflows/queue.yml')); yaml.safe_load(open('.github/workflows/queue-light.yml')); yaml.safe_load(open('.github/workflows/deploy.yml'))" 2>/dev/null && ok "queue.yml parses" \
  || { $py -c "import yaml" 2>/dev/null && bad "queue.yml is not valid YAML" || ok "queue.yml (no PyYAML here; skipped)"; }

guard() { printf '{"cwd": "%s", "tool_input": {"command": "%s"}}' "$1" "$2" | $py scripts/git_guard.py; }
W="C:/Users/nreed/Glass Box/.claude/worktrees/smoke"
guard "$W" "git push origin HEAD:main" | grep -q '"deny"' && ok "guard refuses a push to main" || bad "guard no longer refuses git push origin HEAD:main"
[ -z "$(guard "$W" "git push -q origin HEAD:refs/heads/ready/smoke")" ] && ok "guard allows ready/ pushes" || bad "guard refuses ready/ pushes"
[ "$(printf 'src/a.ts\nREADME.md\n' | bash scripts/queue-classify.sh)" = code ] && [ "$(printf 'HANDOFF.md\n' | bash scripts/queue-classify.sh)" = docs ] \
  && [ "$(printf 'scripts/queue-plan.sh
' | bash scripts/queue-classify.sh)" = ci ] && [ "$(printf 'scripts/foo.sh
' | bash scripts/queue-classify.sh)" = tooling ] && ok "queue-classify" || bad "queue-classify gives wrong classes"
[ "$(printf 'research/chatgpt/current.json
research/chatgpt/lanes.json
' | bash scripts/queue-classify.sh)" = tooling ] && [ "$(printf 'research/chatgpt/current.json
src/a.ts
' | bash scripts/queue-classify.sh)" = code ] && ok "state files classify as tooling (light lane, no train)" || bad "state-file classification"
[ -f scripts/state-validate.mjs ] && { node scripts/state-validate.mjs >/dev/null 2>&1 && ok "state files valid" || bad "state files fail scripts/state-validate.mjs"; }
printf '{"session_id":"smoke","transcript_path":"","cwd":"x","prompt":"hi"}' | $py scripts/workflow_guard.py >/dev/null && ok "workflow_guard runs" || bad "workflow_guard crashes"

# The toy-repo train test. Its output is captured and every non-ok line is surfaced as an annotation (job logs are not readable
# without admin rights, annotations are). Blocking (the runner's GITHUB_* variables were the cause of its first Linux failure; TRAIN_TOY_BLOCKING=0 makes it a warning).
toy=$(bash scripts/queue-train-test.sh 2>&1); echo "$toy" | grep -v warning | tail -n 40
if echo "$toy" | grep -q "^PASS"; then ok "merge train toy test"
else
  echo "$toy" | grep -v "^ok " | grep -v "^warning" | head -12 | while IFS= read -r l; do echo "::warning title=toy test::${l:0:230}"; done
  if [ "${TRAIN_TOY_BLOCKING:-1}" = 0 ]; then echo "::warning::toy test failed (not blocking yet)"; else bad "merge train toy test"; fi
fi

exit $fail
