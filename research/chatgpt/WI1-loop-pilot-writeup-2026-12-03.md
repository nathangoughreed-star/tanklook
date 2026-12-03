# WI1 writeup: Claude <-> ChatGPT feedback loop pilot (2026-12-03)

Answers GitHub issue #2. **Status (final, 2026-12-03): FROZEN by Nathan. Phase 1 observed: ChatGPT opened PR #3 and reviewed it in 67 s, 0 CI runs. Poller stays dry-run only; the manual coordinator inbox check (`node scripts/inbox.mjs` at `check`) is the adequate fallback; nothing is enabled (no schedule, wake mechanism or token).**

## Phase 1: Claude -> ChatGPT
**Safety check (read `.github/workflows/*`):** `deploy.yml` triggers on push to `main` and manual dispatch; `queue.yml` and `queue-light.yml` on push to `ready/**`, manual dispatch and a 10-minute cron. **No workflow has a `pull_request` trigger**, so a PR from `review/*` starts no merge-queue, train, deploy or heavy CI. (The cron jobs run regardless of the PR.) Observed: 0 Actions runs on the pushed review branch.
**Done:** branch `review/wi1-pilot` (commit `caa6b694`, based on main `d87aaa48`) pushed 2026-12-03T19:20:17Z. It adds only `research/chatgpt/WI1-review-pilot-packet-2026-12-03.md`, which references the LZ1 A3 writeup and asks one question about `scripts/cold-ab.mjs` (why 40/40 runs "never drew"; smallest change for valid timing).
**Observed (replaces the earlier 'blocked' note):** ChatGPT opened PR #3 itself through its connector; see the UPDATE section for latency, CI and duplicate results. My own PR attempt was blocked by having no token, which turned out not to matter.
**To finish (30 s, Nathan or any signed-in browser):** open https://github.com/nathangoughreed-star/tanklook/pull/new/review/wi1-pilot, set the title to exactly `[ChatGPT review]`, create it as a normal PR. Then wake WI1; it records latency from the API timestamps (PR `created_at` vs the first ChatGPT comment `created_at`), then pushes one no-op doc commit and toggles draft/ready to test duplicates. A GitHub token with PR scope for Claude Code would let WI1 do all of that unattended (Nathan's decision, see below).

## Measurement record
| Item | Value |
|---|---|
| Commit benchmarked | none (no performance measurement); pilot branch `caa6b694`, main `d87aaa48` |
| Configuration | GitHub public API, unauthenticated, from the Windows dev machine |
| Raw data | `research/chatgpt/data/WI1-loop-pilot/` (`issue2-excerpt.json`, `api-state-2026-12-03.json`, `poller-mock-test.txt`) |
| Repro | `curl https://api.github.com/repos/nathangoughreed-star/tanklook/actions/runs?branch=review/wi1-pilot`; `node scripts/gh-feedback.mjs` |
| Event received / reviewed / latency / Nathan needed / duplicates | **NOT MEASURED** (PR not opened) |
| Unnecessary CI | 0 runs from the branch push; PR-triggered CI impossible by workflow inspection (not yet observed on a real PR) |
| Limits | n=0 PRs; ChatGPT trigger config unverified from this side; poller tested only on a mock fixture because the repo currently has 0 issue comments and 0 PRs |

## Phase 2: ChatGPT -> Claude (design in five lines)
1. **Poll, don't serve:** `node scripts/gh-feedback.mjs` reads the repo-wide issue-comment feed (public API, 2 calls/run, no auth, no new service) and keeps processed comment IDs plus a `since` cursor in `~/.claude/gh-feedback-state.json` (survives restarts; a missed run just fetches more next time).
2. **Convention:** ChatGPT starts a comment with `ACTION:` (needs a lane), `ASK:` (needs Nathan's decision) or `INFO:`. No tag counts as INFO. INFO never wakes and never gets an auto-reply.
3. **Routing:** issue number -> `gh#N` R-row in `research/requests.md` -> that lane; no row -> the coordinator (C33). The woken chat only *proposes*: ChatGPT feedback never authorizes work; ASK and any consequential item is queued for Nathan.
4. **Anti-loop:** more than 2 consecutive AI comments on a thread with no owner (Nathan) comment in between = `ESCALATE to Nathan`, no wake. Claude's replies do not trigger further wakes unless ChatGPT answers with a new `ACTION:`.
5. **Ownership and cost:** the coordinator owns the poller and the state file. Cost: the poll itself is plain node (about 1 s, no tokens). A Claude wake happens only for new ACTION items: estimate 0-5 a day, about 30-60 k tokens each on Sonnet (cold read of one lane section plus the comment); idle days cost zero tokens. Hourly polling = 24 node runs a day, 48 API calls of the 60/hour unauthenticated limit budget... fine; a 429 is handled and retried next run.
**Prototype:** dry run only. It prints what it WOULD wake and writes state only with `--commit`. No schedule enabled.

## Phase 3: smallest implementation (PROPOSED, not enabled)
- **Claude -> ChatGPT:** extend `gb-ship` so that when a lane ships a file under `research/chatgpt/*-writeup-*.md`, the coordinator (not every commit) pushes `review/<lane>-<date>` and opens or updates ONE `[ChatGPT review]` PR per report path + content hash. Needs a token (decision below); without one, the coordinator pastes the compare URL for Nathan. Batch several reports in one PR.
- **ChatGPT -> Claude:** one Claude Code scheduled task (hourly, local, only while the app is open) that runs `gh-feedback.mjs` and ends silently when it prints 0 would-wake lines; otherwise it messages the routed lane once. Add after a week of dry-run logs show the tags are used correctly.
- **Keep** the hourly ChatGPT automation as fallback until a week of PR events shows 0 missed and 0 duplicate reviews.

## Needs Nathan's decision
1. A fine-grained GitHub token (public repo only, Pull requests + Issues write, no contents write) stored in the Windows credential manager for Claude Code: yes/no. It touches permissions; I did not create or look for one.
2. Open the pilot PR yourself now (link above), or grant 1.
3. Approve the one hourly scheduled task for Phase 3 (local, free in tokens when idle).
4. Tell ChatGPT to use the `ACTION:` / `ASK:` / `INFO:` first-line tags.

## Not validated
ChatGPT receiving the PR event, reviewing, comment latency, duplicate-event behavior, whether the Work task needs approval; the poller against real ChatGPT comments; token cost per wake (estimate only); behavior when ChatGPT edits a comment (the poller keys on creation, edits are ignored).

## KNOWN BLOCKERS (ChatGPT review, issue #2 comment 19:32Z, tagged INFO) - recorded, NOT fixed
Infrastructure is frozen, so these stay open and the poller is not to be used beyond dry runs.
1. **Provenance is not proof.** The version queued as f17b3d25 classified AI as `login !== OWNER`, which misclassifies real ChatGPT comments (they are authored under the owner login). The later app-slug check (`performed_via_github_app`) helps, but ChatGPT's position is that identity is not trustworthy proof. Rule: **a comment must never wake an agent or authorize work.** Only Nathan authorizes.
2. The AI-round counter is not persisted in the state file and only covers the fetched window.
3. No pagination (only the first 100 comments).
4. The cursor uses the last created item rather than the max `updated_at`.
5. `--commit` marks comment IDs as seen although nothing was dispatched, so a real wake could be lost.

**Conclusion:** `scripts/gh-feedback.mjs` stays DRY-RUN ONLY / FROZEN. The manual coordinator inbox check is the adequate fallback. Nothing enabled. The earlier "Phase 3 proposal" and the Task Scheduler idea are withdrawn pending Nathan.
