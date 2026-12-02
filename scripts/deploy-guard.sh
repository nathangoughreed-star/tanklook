#!/usr/bin/env bash
# Deploy guard (QU1 2026-12-02), run by deploy.yml's deploy job right before publishing. Decides WHAT to publish:
#   TARGET (the commit this run was asked to deploy) is the tip of main                 -> publish it
#   main moved on, and everything since TARGET is not application code (docs, tooling, queue files:
#   queue-classify.sh says not "code")                                                  -> publish the TIP: same app, current
#                                                                                          build number. (Standing down here
#                                                                                          would strand the revision: the light
#                                                                                          lane lands docs commits without a deploy.)
#   main moved on with a newer CODE commit                                              -> stand down: that commit has its own deploy
#   TARGET is not on main at all                                                        -> do not publish
# Needs a full-history checkout with origin/main fetched. Writes go / sha / same (same=true: sha == TARGET, so a verified dist may
# be reused) to $GITHUB_OUTPUT. The classifier is read from main, so an old TARGET without it still works.
set -uo pipefail
OUT=${GITHUB_OUTPUT:-/dev/stdout}
target=$(git rev-parse HEAD); git fetch -q origin main 2>/dev/null; tip=$(git rev-parse origin/main)
go=false; sha=$target; same=true
if [ "$target" = "$tip" ]; then go=true
elif git merge-base --is-ancestor "$target" "$tip"; then
  cls=$(git diff --name-only "$target" "$tip" | bash <(git show origin/main:scripts/queue-classify.sh))
  if [ "$cls" = code ]; then echo "main moved on with application code (${tip:0:8}); its own deploy publishes it. Standing down for ${target:0:8}."
  else go=true; sha=$tip; same=false; echo "main moved on by $cls only; publishing the tip ${tip:0:8} (same application as ${target:0:8})"; fi
else echo "::warning::${target:0:8} is not on main; not deploying it."; fi
[ "$go" = true ] && [ "$sha" != "$target" ] && git checkout -q "$sha"
echo "go=$go" >> "$OUT"; echo "sha=$sha" >> "$OUT"; echo "same=$same" >> "$OUT"
exit 0
