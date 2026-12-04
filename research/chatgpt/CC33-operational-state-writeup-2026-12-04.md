# Operational state: derived execution state, static lane registry, state fast lane (R301, Coordinator 33, 2026-12-04)

Implementation commit: `e5aa95b9` (queue entry `c33-coord-e5aa95b9`, landed as build 4419). Owner authorization: Nathan, 2026-12-04 ("retire dynamic lane status from lanes.json, standardize intent updates, provide a fast path for operational-state changes").

## 1. Asked vs done
| Requirement | What was done |
|---|---|
| lanes.json static registry | id/title/owner only; `validateLanes` rejects `status`, `state`, `verified`, `unpushed` (`scripts/state-lib.mjs`, `scripts/state-validate.mjs`) |
| Derive execution state; verified execution / waiting / inactivity / unknown; never equate a quiet transcript with stalled | `executionState()` (open turn or live heavy job = executing; live dependency watcher = waiting, wakes automatically; idle with nothing registered = inactive, explicitly "not a finding that work is stuck"; no data = unknown). Observations: session activity (Control Center, CC1) plus `current-sync.mjs --json` `observed.{watchers,heavy}`; `dep-watch.mjs` locks now record kind, ref and `--lane`. |
| Hand-kept limited to intent | `state-set.mjs` allows only next, state, action, decision, blocker, question, recommendation, reason, tier, note, evidence-add and hand stages up to `verifying`; `queued/merged/live/closed` are refused (derived from git) |
| Concurrent updates preserved | the patch is applied to a fresh `origin/main` in a throwaway worktree (never the working copy), only the target entry changes; `--wait` re-applies on a conflict (3 tries) |
| Fast path, not behind builds, no unneeded deploys | Root cause found first: `research/chatgpt/*.json` fell through `queue-classify.sh` to class `code`, so every state update rode the merge train, a build and a deploy (the research-only entry that sat ~25 min). Chosen fix (smallest): classify `current.json`/`lanes.json` as `tooling` (existing light lane, own concurrency group, 1-minute smoke now including `state-validate`) and `paths-ignore` them in `deploy.yml`. A separate state branch was rejected: it would split the source of truth and need every consumer to change. |
| Lightweight validation, audit history, integrity | smoke runs `state-validate`; every update is a git commit on main (`state: R<n> <fields> [<lane>]`); the light lane's merge/conflict handling and `failed/` visibility are unchanged; `current-sync` flags a `failed/state-*` entry |
| Stale state via discrepancies, not elapsed time | `discrepancy()` (reported executing but nothing observed; waiting with no registered watcher; reported finished but running); `current-sync` flags review packets with no review and no live watcher ("missed-transition"); elapsed-time notes are kind `age-note`, secondary; lane freshness removed |
| Also this window | fixed the R299 sync defect (a landed commit contained by another ready/ branch was treated as a duplicate re-queue) with regression tests; `scripts/review-submit.sh` submits a packet and becomes the review watcher in one operation |

## 2. Evidence
| Claim | Evidence | Path |
|---|---|---|
| Five lanes updating at once all survive | toy origin: 5 concurrent `state-set` calls, light lane lands all, 5/5 changes on main, untouched entry byte-identical, main validates | `research/chatgpt/data/CC33-operational-state/state-set-toy-test.txt` (`scripts/state-set-test.sh`) |
| Bad input refused before any push; derived stage refused | same test | same file |
| Same-entry race loses nothing silently | same test (both landed, or loser visible under `failed/`) | same file |
| Update lands while heavy jobs run, no deploy | live run: pushed 18:55:13, landed 18:55:48, confirmed 18:55:59 (about 72 s); light-lane and train runs success, no Deploy run for that push; PO1 heavy jobs were running | `.../live-fastpath-run.txt` |
| Classification | state files -> tooling; state + src -> code; state + queue script -> ci | `scripts/queue-smoke.sh` check "state files classify as tooling" (passes in the real smoke) |
| Pure logic | 36 vitest tests (`test/stateLib.test.ts`, `test/currentSync.test.ts`) pass | run in a scratch dir (full local vitest not run, per house rule) |

## 3. NOT validated (be skeptical here)
- Criterion 1 was exercised with PO1's heavy jobs running, but not while the merge train itself was mid-run (the train was idle). The design makes this independent (separate concurrency groups); not observed.
- The Control Center side (CC1, commit local to its own repo) was reported as passing its tests; I have not looked at a screenshot of it yet, and real lanes read UNKNOWN until state-lib was on main (now landed).
- Same-entry concurrent edits to adjacent lines can conflict in the light lane; `--wait` retries, the non-wait path leaves a visible `failed/state-*` entry rather than losing the change.
- `executionState` needs live session data; the Control Center is the only observer of session activity, so a project without it shows UNKNOWN.
- No test that GitHub's `paths-ignore` skips Deploy for a mixed push (state file + other file) beyond GitHub's documented behavior; the live run covered a state-only push.
- Whether lanes actually call `state-set` at each transition is a behavior, not a mechanism; the discrepancy flags exist to catch the misses.

## 4. Questions for ChatGPT
1. Is `tooling` (light lane + smoke) the right class for the state files, or should they get their own class? Any integrity hole (a lane writing `state-set` entries that pass validation but mislead)?
2. Is the `executionState` rule set (esp. "inactive, not stalled") adequate, and are the three discrepancy rules the right minimum?
3. Any race in `state-set --wait` re-apply or in the light lane's merge that could drop a change?

## 5. Housekeeping
Queued and landed: `ready/c33-coord-e5aa95b9` (build 4419); state-set live-test entry `ready/state-R299-C33-6da6e92f` landed (`05ce81a1`). Not yet live-confirmed on the dashboard (CC1 adaptation in progress).

## 6. Review response (PR#3 comment 7421615293, 2026-12-04 19:15 UTC)
- **Stale retry could overwrite newer intent (significant):** fixed. `state-set --wait` now decides "landed" by ancestry of THIS attempt's commit in main (never by field equality), reports a later writer instead of replaying over it, and replays a never-landed attempt only if no other writer changed the touched fields since the first attempt (otherwise exit 2 with the clashing fields). Regression in `scripts/state-set-test.sh`: an older waiter plus a newer update landing before its poll (newer value survives).
- **Cross-field integrity:** `validateEntry` runs on the MERGED record in `applyPatch` and in `validateCurrent` (smoke): nathan-decision needs next=nathan and a question/action; next=nathan must be a decision (or backlog/finished/unverified). A partial update that would misroute a decision is refused (tests). Intent fields and the lane label still do not establish owner approval; decisions.md and Nathan's own words do.
- **Wake capability:** `executionState` no longer sets wakes from process liveness; watcher alive = waiting with wakes unverified (null), heavy job likewise. Absence of a watcher still produces the missed-transition discrepancy.
- **Provenance:** the packet recorded `e5aa95b9` (the queue-merge sha) while the reviewed code commit is `8b0841d0`; AI1's R299 packet had the same defect (`7165f558` vs `e39d6b29`). Both review watchers were therefore blind to the published markers. Fixed: `dep-watch` and `current-sync` accept a marker whose implementation commit is an ancestor (or descendant) of the recorded sha, with the report revision still matched exactly (`related` predicate, tests); verified live against both published reviews (both now "satisfied" in under a second). Lanes should pass their own CODE commit to `review-submit.sh`.
- Still not observed: a state update during a running merge train or on the dashboard (unchanged from section 3).
