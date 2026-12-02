#!/usr/bin/env bash
# Toy-repo test of the merge train scripts (queue-plan / queue-decide / queue-light), no GitHub. The "gate" is a fake: red when
# src/BAD exists, or when src/ix.ts and src/iy.ts both exist (two entries that are green alone and red together).
#   bash scripts/queue-train-test.sh      prints PASS or the failing check
set -u
here=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); cd "$T" || exit 1
git init -q --bare o.git; git clone -q o.git w 2>/dev/null; cd w
git config user.name t; git config user.email t@t; mkdir scripts src
for f in queue-classify queue-lib queue-plan queue-decide queue-light; do cp "$here/scripts/$f.sh" scripts/; done
cp "$here/scripts/shard-files.mjs" scripts/; mkdir test; echo "// t" > test/a.test.ts; echo "// t" > test/b.test.ts
echo base > src/a.ts; echo x > src/shared.ts; echo "# d" > README.md; echo "echo hi" > scripts/old.sh
git add -A; git commit -qm base; git branch -M main; git push -q origin main
entry() { local n=$1; shift; git checkout -q -B "$n" main; for kv in "$@"; do f=${kv%%=*}; mkdir -p "$(dirname "$f")"; echo "${kv#*=}" > "$f"; done; git add -A; git commit -qm "$n"; git push -q origin "$n:refs/heads/ready/$n"; }
entry good1 src/g1.ts=1; entry good2 src/g2.ts=2; entry ixa src/ix.ts=A; entry bad src/BAD=1; entry good3 src/g3.ts=3
entry iyb src/iy.ts=B; entry conf1 src/shared.ts=one; entry conf2 src/shared.ts=two; entry good4 src/g4.ts=4
entry docs README.md=new; entry tool scripts/new.sh=hi; entry ta scripts/ta.sh=1; entry tb scripts/tb.sh=1; entry cie scripts/queue-x.sh=1
git checkout -q main
export REMOTE=origin TMPDIR="$T" BATCH_MAX=4
printf '%s
' '[ -e scripts/ta.sh ] && [ -e scripts/tb.sh ] && exit 1; exit 0' > "$T/fake-smoke.sh"   # fake smoke: ta and tb are green alone, red together
export SMOKE_CMD="bash $T/fake-smoke.sh"
fails=0; chk() { if eval "$2"; then echo "ok   $1"; else echo "FAIL $1"; fails=1; fi; }

bash scripts/queue-light.sh > "$T/light.log" 2>&1
git fetch -q origin
chk "light lane landed docs + tooling" "git show origin/main:README.md | grep -q new && git show origin/main:scripts/new.sh >/dev/null 2>&1"
chk "light lane left code entries" "git ls-remote --heads origin 'ready/good1' | grep -q ."
chk "light lane left the CI-class entry for the train" "git ls-remote --heads origin 'ready/cie' | grep -q ."
chk "tooling pair that is red together: exactly one landed" "[ \$(( \$(git show origin/main:scripts/ta.sh >/dev/null 2>&1 && echo 1 || echo 0) + \$(git show origin/main:scripts/tb.sh >/dev/null 2>&1 && echo 1 || echo 0) )) -eq 1 ]"
chk "tooling pair: the other is in failed/" "git ls-remote --heads origin 'failed/ta' 'failed/tb' | grep -q ."

gate() { # sha -> 0 green
  git checkout -q -f "$1"; [ ! -e src/BAD ] && ! { [ -e src/ix.ts ] && [ -e src/iy.ts ]; }; }
for i in $(seq 1 30); do
  export GITHUB_OUTPUT="$T/out.$i"; : > "$GITHUB_OUTPUT"
  git checkout -q -f main; git fetch -q origin main; git reset -q --hard origin/main
  bash scripts/queue-plan.sh > "$T/plan.$i.log" 2>&1
  eval "$(grep -E '^(has_work|sha|base|group)=' "$GITHUB_OUTPUT" | tail -n 4 | sed -E 's/^([a-z_]+)=(.*)$/\1="\2"/')"
  [ "${has_work:-false}" = true ] || break
  if gate "$sha"; then RESULT=green; else RESULT=red; fi
  git checkout -q -f main
  RESULT=$RESULT SHA=$sha BASE=$base GROUP=$group RUN_ID=local bash scripts/queue-decide.sh > "$T/decide.$i.log" 2>&1
  unset has_work sha base group
done
git fetch -q origin 2>/dev/null
heads=$(git ls-remote --heads origin | sed 's#.*refs/heads/##' | tr '\n' ' ')
echo "heads: $heads"
for f in g1 g2 g3 g4; do chk "$f landed" "git show origin/main:src/$f.ts >/dev/null 2>&1"; done
chk "CI-class entry landed through the train" "git show origin/main:scripts/queue-x.sh >/dev/null 2>&1"
chk "BAD not on main" "! git show origin/main:src/BAD >/dev/null 2>&1"
chk "BAD in failed/ with a note" "git log -1 --format=%B origin/failed/bad | grep -q 'queue failed: bad'"
chk "interaction pair: exactly one landed" "[ \$(( \$(git show origin/main:src/ix.ts >/dev/null 2>&1 && echo 1 || echo 0) + \$(git show origin/main:src/iy.ts >/dev/null 2>&1 && echo 1 || echo 0) )) -eq 1 ]"
chk "interaction loser in failed/" "echo \"$heads\" | grep -qE 'failed/(ixa|iyb)'"
chk "one of the conflicting pair landed, the other failed" "echo \"$heads\" | grep -q 'failed/conf'"
chk "no ready/ left" "! echo \"$heads\" | grep -q 'ready/'"
chk "no train/cand left" "! echo \"$heads\" | grep -q 'train/cand'"
chk "bisect queue empty" "[ -z \"\$(git show origin/train/state:queue.txt 2>/dev/null | sed '/^\$/d')\" ]"

# main gains CODE between plan and landing: nothing lands, the group is kept and tested again on the new main
entry good5 src/g5.ts=5
export GITHUB_OUTPUT="$T/out.stale"; : > "$GITHUB_OUTPUT"; git checkout -q -f main; git reset -q --hard origin/main
bash scripts/queue-plan.sh > "$T/plan.stale.log" 2>&1
eval "$(grep -E '^(sha|base|group)=' "$GITHUB_OUTPUT" | tail -n 3 | sed -E 's/^([a-z_]+)=(.*)$/\1="\2"/')"
git checkout -q -f main; echo hand > src/hand.ts; git add -A; git commit -qm "code lands on main by another route"; git push -q origin main  # toy remote only
RESULT=green SHA=$sha BASE=$base GROUP=$group RUN_ID=local bash scripts/queue-decide.sh > "$T/decide.stale.log" 2>&1
git fetch -q origin
chk "stale candidate not landed" "! git show origin/main:src/g5.ts >/dev/null 2>&1"
chk "group kept at the front of the queue" "git show origin/train/state:queue.txt | grep -q good5"
git reset -q --hard origin/main
bash scripts/queue-plan.sh > "$T/plan.stale2.log" 2>&1
eval "$(grep -E '^(sha|base|group)=' "$GITHUB_OUTPUT" | tail -n 3 | sed -E 's/^([a-z_]+)=(.*)$/\1="\2"/')"
git checkout -q -f main
RESULT=green SHA=$sha BASE=$base GROUP=$group RUN_ID=local bash scripts/queue-decide.sh > "$T/decide.stale2.log" 2>&1
git fetch -q origin
chk "re-tested group lands on the new main" "git show origin/main:src/g5.ts >/dev/null 2>&1 && git show origin/main:src/hand.ts >/dev/null 2>&1"
rm -rf "$T"
[ $fails -eq 0 ] && echo PASS || echo "FAILED (see above)"
exit $fails
