#!/usr/bin/env bash
# Integration test for operational-state updates on a toy origin (no GitHub): several lanes call state-set at the SAME time, the
# light lane lands them, and every change must survive. Also proves state-only entries classify as light (never the train).
#   bash scripts/state-set-test.sh      prints PASS or the failing check
set -u
here=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); cd "$T" || exit 1
git init -q --bare o.git
git clone -q o.git seed 2>/dev/null; cd seed; git config user.name t; git config user.email t@t
mkdir -p scripts research/chatgpt src
for f in queue-classify queue-lib queue-light; do cp "$here/scripts/$f.sh" scripts/; done
cp "$here/scripts/ledger-lib.mjs" "$here/scripts/state-lib.mjs" "$here/scripts/state-set.mjs" "$here/scripts/state-validate.mjs" scripts/
node -e "
const e={};for(let i=1;i<=6;i++)e['R'+i]={stage:'implementing',next:'claude',action:'a'+i,state:'executing',verified:'2026-12-04T10:00:00Z',evidence:[]};
require('fs').writeFileSync('research/chatgpt/current.json',JSON.stringify({entries:e},null,2)+'\n');
require('fs').writeFileSync('research/chatgpt/lanes.json',JSON.stringify({lanes:[{id:'L1',title:'t',owner:'o'}]},null,2)+'\n')"
echo base > src/a.ts
git add -A; git commit -qm base; git branch -M main; git push -q origin main
fails=0; chk() { if eval "$2"; then echo "ok   $1"; else echo "FAIL $1"; fails=1; fi; }
export GITHUB_RUN_ID=local; unset GITHUB_REPOSITORY GH_TOKEN GITHUB_OUTPUT
export REMOTE=origin TMPDIR="$T"; export SMOKE_CMD="node scripts/state-validate.mjs"
for i in 1 2 3 4 5; do git clone -q -b main ../o.git ../lane$i 2>/dev/null; done
cd "$T"
# five lanes at once, five different entries
for i in 1 2 3 4 5; do (cd lane$i && git config user.name t && git config user.email t@t && node scripts/state-set.mjs R$i --next nathan --state nathan-decision --decision optional --action "decision $i" --lane L$i >"$T/ss$i.log" 2>&1) & done; wait
n=$(git -C seed ls-remote --heads ../o.git 'ready/state-*' | wc -l)
chk "five concurrent state-set calls queued five entries" "[ $n -eq 5 ]"
cd seed; git fetch -q origin
chk "state-only entries classify as light (tooling), not code" "for r in \$(git for-each-ref --format='%(refname:strip=4)' refs/remotes/origin/ready/); do [ \"\$(git diff --name-only origin/main origin/ready/\$r | bash scripts/queue-classify.sh)\" = tooling ] || exit 1; done"
git config user.name t; git config user.email t@t
bash scripts/queue-light.sh > "$T/light.log" 2>&1
git fetch -q origin
chk "light lane landed every state entry" "[ \$(git ls-remote --heads origin 'ready/state-*' | wc -l) -eq 0 ]"
chk "all five concurrent updates survive on main" "node -e \"const c=JSON.parse(require('child_process').execSync('git show origin/main:research/chatgpt/current.json',{encoding:'utf8'}));process.exit([1,2,3,4,5].every(i=>c.entries['R'+i].action==='decision '+i&&c.entries['R'+i].state==='nathan-decision')?0:1)\""
chk "the untouched entry is unchanged" "node -e \"const c=JSON.parse(require('child_process').execSync('git show origin/main:research/chatgpt/current.json',{encoding:'utf8'}));process.exit(c.entries.R6.action==='a6'&&c.entries.R6.verified==='2026-12-04T10:00:00Z'?0:1)\""
chk "main still validates" "git checkout -q origin/main 2>/dev/null && node scripts/state-validate.mjs >/dev/null"
chk "an invalid state is refused before anything is pushed" "! (cd ../lane1 && node scripts/state-set.mjs R1 --state stalled >/dev/null 2>&1) && [ \$(git ls-remote --heads origin 'ready/state-*' | wc -l) -eq 0 ]"
chk "a derived stage cannot be hand-set" "! (cd ../lane1 && node scripts/state-set.mjs R1 --stage live >/dev/null 2>&1)"
# the same entry from two lanes at once: nothing may be silently lost (landed, or visibly under failed/)
(cd ../lane1 && git pull -q origin main 2>/dev/null; node scripts/state-set.mjs R2 --action "same A" --lane L1 >/dev/null 2>&1) &
(cd ../lane2 && git pull -q origin main 2>/dev/null; node scripts/state-set.mjs R2 --note "same B" --lane L2 >/dev/null 2>&1) & wait
git checkout -q main; git config user.name t; bash scripts/queue-light.sh > "$T/light2.log" 2>&1; git fetch -q origin
chk "same-entry race: both changes landed or the loser is visible under failed/" "node -e \"const c=JSON.parse(require('child_process').execSync('git show origin/main:research/chatgpt/current.json',{encoding:'utf8'}));const a=c.entries.R2.action==='same A',n=c.entries.R2.note==='same B';const f=require('child_process').execSync('git ls-remote --heads origin \\\"failed/*\\\"',{encoding:'utf8'}).trim().length>0;process.exit((a&&n)||f?0:1)\""
# stale retry: an OLDER --wait caller must not overwrite a NEWER update to the same field (ChatGPT R301 finding)
git checkout -q main; git pull -q origin main 2>/dev/null
(cd ../lane3 && git pull -q origin main 2>/dev/null; node scripts/state-set.mjs R4 --action "old X" --lane L3 --wait > "$T/wait3.log" 2>&1) &
wp=$!; sleep 6
git config user.name t; bash scripts/queue-light.sh > "$T/light3.log" 2>&1   # X lands first
(cd ../lane4 && git pull -q origin main 2>/dev/null; node scripts/state-set.mjs R4 --action "newer Y" --lane L4 >/dev/null 2>&1)   # then a newer writer, based on main that contains X
bash scripts/queue-light.sh > "$T/light4.log" 2>&1; wait $wp; git fetch -q origin
chk "stale retry: the newer update survives (older waiter does not replay over it)" "node -e \"const c=JSON.parse(require('child_process').execSync('git show origin/main:research/chatgpt/current.json',{encoding:'utf8'}));process.exit(c.entries.R4.action==='newer Y'?0:1)\""
chk "stale retry: the older waiter reports the later update" "grep -q 'LATER' "$T/wait3.log" || grep -q landed "$T/wait3.log""
chk "partial update that would route a decision wrongly is refused" "! (cd ../lane1 && node scripts/state-set.mjs R6 --state nathan-decision >/dev/null 2>&1)"
[ $fails -eq 0 ] && echo PASS || { echo "--- light.log"; tail -8 "$T/light.log"; echo "--- state-set logs"; cat "$T"/ss*.log "$T"/wait3.log 2>/dev/null | grep -v warning | head -12; echo FAILED; }
cd /; rm -rf "$T"; exit $fails
