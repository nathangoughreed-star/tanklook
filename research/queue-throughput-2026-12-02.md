# Merge queue throughput: investigation and proposals (lane QU1, 2026-12-02)

Data: GitHub Actions API for `queue.yml` (last 294 runs, 2026-11-30 18:51 to 2026-12-02 16:17 UTC), jobs and check-run
annotations for 21 runs, `git ls-remote` for ready/ and failed/, the two workflow files. No workflow or script was changed.
Limits: unauthenticated API (60 calls/hour), so failure causes are a sample (18 of 26 failed/ entries, 14 with annotations),
and there are no log texts. The runner-slot limit is inferred (I could not read the plan), see section 1.

## Headline

1. **The queue is not serialized. It is over-parallel, and the clog is runner slots plus re-testing.** Every ready/ branch
   has its own concurrency group, so all 28 entries test at once, each as 8 jobs (prep, smoke, 6 test shards) plus land.
   Jobs sit "queued" waiting for a free runner (measured pickup waits up to 52 min; a docs entry's prep waited 6.5 min).
2. **A third of the work is re-testing.** When main gains code while an entry tests, land re-queues the entry for a full
   new run (up to 2 extra, then a landing with a 4th 6-shard verify). 90 of 294 runs are these re-queues; 31 of the 88
   entries that landed needed 1 or 2 re-queues. Under a backlog main always moves, so the re-queue rate rises with load.
3. **Failures are mostly real or noisy test reds, not infrastructure**, with one repeat offender: `test/rockBudget.test.ts`
   times out at 120 s on shard 4 (3 of 14 sampled failures), and shard 4 is twice as long as the others.

## 1. How it runs

- `concurrency: group: queue-${{ github.ref }}, cancel-in-progress: true`: one group per ready branch. A newer push to the
  same branch, or the land job's own re-queue dispatch (same ref), cancels the older run. Nothing orders different entries.
- No workflow-level or test-job limit across entries. The only cross-entry ordering is git's atomic push to main in land.
- Per entry: prep (1 slot) -> smoke (1) + 6 test shards (6, `fail-fast`) -> land (1) -> maybe verify (6) -> deploy dispatch,
  which starts `deploy.yml` on main: **another** 6 test shards plus a build (deploy.yml re-tests main; groups coalesce
  to one running plus one waiting per shard).
- Runner math (inferred): GitHub's free tier allows 20 concurrent jobs. One code pass is about 47 runner-minutes
  (shards measured: 1 ~5 min, 2 ~9, 3 ~7, 4 ~**16**, 5 ~6.5, 6 ~6; plus npm ci and prep/smoke ~1.5). 28 entries x 6 shards =
  168 shard jobs on 20 slots is ~8 rounds. Slots are handed out FIFO across entries, so one entry's six shards start up
  to 47 min apart (run 265: shards started 15:20 to 16:07), which stretches the test window, which makes main move, which
  triggers the re-queue. That loop is the positive feedback behind the pile-up.

## 2. Cancelled runs: never abandoned, but expensive

- 84 of 294 runs are cancelled. **83 are superseded by a later run on the same ref** (a replacement, not a drop); only 1
  has no later run (run 168, `fn2-relaxed-dorsal-1f1dc9ba`, no longer in ready/ or failed/). No timeout cancels.
- 53 of them are *push* runs cancelled by their own land job's re-queue dispatch; 30 are dispatch runs cancelled by a
  newer dispatch. Median cancelled run had run 25 min first. So a cancel is usually "tests finished, then thrown away
  because main moved", not a stuck entry.
- Cancelled shards also leave the cleanup jobs behind: e.g. run 281's `failed` job sat queued behind the pool.
- All 28 ready/ entries right now have a live queued or in-progress run (27 queued, 1 running). Nothing is orphaned;
  they are waiting for slots. Oldest was queued 75 min.

## 3. Time

- Successful runs: docs/tooling-only median 1.1 min (28 runs, max 1.9); code runs median 16.9 min (64 runs, p75 ~19, max 68).
- Entry first push to final success: median 13 min (mixed), p75 48, p90 100, max 121.
- Landings per hour (success runs): 12-01 16:00-17:59 UTC 7 and 9 per hour, 12-02 13:00 UTC 12 (2 docs), 14:00 4, 15:00 3. The
  rate falls as the backlog builds.
- **Docs-only fast path works when a slot is free**: prep + land, 1 to 2 min, tests skipped (runs 178, 230). Under load
  the same path needs two slots and waits in the same FIFO as test shards (run 294, docs, prep waited 6.5 min)
  . Docs entries do not wait behind a *specific* entry; they wait behind the whole pool.
  Caveat: entries titled HANDOFF/docs (e.g. 281) ran the full test matrix because they touched a code-class path
  (`research/*.json`, `scripts/*.mjs` etc. count as code). Worth checking what they touched.

## 4. Why 26 entries are in failed/ (sample of 18 distinct entries, last run each)

| Cause | n of 18 | Detail (failing test files from annotations) |
|---|---|---|
| Test assertion in an entry's own area | 9 | behaviorClip (angel ratio), calibv4 (bias deep-equal), origin (copperband), behaviorMouthGap (oto 12.2 vs 3), sf.test x2 (same assertion on 2 sq1 entries), finishedRange + compatgates, behaviorJitter (0.06007 vs limit 0.06; 0.643 vs 0.5), ab1 (10368 vs 10000) |
| **rockBudget.test.ts, 120 s timeout, shard 4** | 3 | runs 83, 195, 204: three different entries, all shard 4, all line 19 |
| `npm run build` (type error or size budget; no detail without logs) | 2 | runs 216, 219 |
| land step failed (main moved and conflicts on re-merge, or push rejected) | 3 | runs 88, 92, 220 |
| prep: merge conflict with main | 1 | run 224 |

Observations: no failure was `cancelled` or a timeout other than rockBudget. Four chats produced 12 of the 26 entries
(`elated-haibt-453c86` x4, `om1-delete-pre-b` x3, `sq1-stand-bay` x3, `tv1-test-vessel` x2): the same chat re-queues a red
change several times without the earlier failed/ entry telling it why. behaviorJitter and ab1 look like thresholds that
a neighbouring change nudged, so they fail on an entry that did not touch them.

## 5. Is rockBudget.test.ts flaky?

- It loops over every archetype with a look; each `it` (line 19) builds 3 tanks + the minimum tank x all densities with
  `recipeBase`/`sceneAt`. The global timeout is 120 s (`vite.config.ts`: tests that take seconds on a quiet machine, "2-core CI runner").
- 3 timeouts in 3 different entries (runs 83, 195, 204), always on shard 4, in the sample of 14 annotated failures.
  Shard 4 passes also take 10 to 17 min (other shards 5 to 9), so it is the longest pole and its tests share 2 cores
  with other heavy files. A test that normally takes tens of seconds crossing 120 s under CPU pressure is load-dependent
  flakiness, not a logic failure. I could not get pass/fail history per test (needs logs) and did not time it locally
  (this worktree has no node_modules). Confirm with `npx vitest run test/rockBudget.test.ts --reporter=verbose`, which
  prints per-archetype times; whichever archetype is slowest is the one to trim.

## 6. Proposals, ranked (smallest change, biggest effect first)

**P1. Stop re-testing on "main moved"; land and let verify cover it.** In `queue.yml` land step, drop the re-queue branch
(`ATTEMPT -lt 3` ... `gh workflow run`) and always take the existing late-landing path (`verify=true`, revert on red).
Effect: removes the 90 dispatch runs (31% of all runs), the 53 "tested then cancelled" runs, the
re-queue feedback loop, and most "main moved and conflicts" land failures. Risk: a red change can sit on main until its
verify finishes (deploy already waits for verify, so live stays safe) and a revert moves main under other entries. Soften
it: group verify in `concurrency: verify-main, cancel-in-progress: true` so one verify covers a burst, and keep the
revert. Files: `.github/workflows/queue.yml` (land, verify, revert).

**P2. Cap how many entries test at once (admission control).** Today 28 entries x 6 shards fight for ~20 slots and finish
nobody. Run 3 to 4 entries at a time so each completes in ~20 min. Smallest way: a `ready/` entry's `test` job waits on
a cheap `gate` job that exits if more than N queue runs are past prep (checked via the API with GITHUB_TOKEN), and a
`workflow_dispatch` or a `schedule: */10` promoter starts the oldest waiting entry as slots free. Effect: wall time per
entry falls to a single ~20-min pass; throughput near the 25 passes/hour the slots allow minus re-tests. Risk: gate/
promoter bugs strand entries (mitigate with the existing queue-wait 90-min check). Files: `queue.yml`, a new
`scripts/queue-promote.sh` or workflow. Bigger and better alternative (P2b): a batch train, one run merges every
ready/ entry that merges cleanly together, tests once, lands all, and bisects on red. Highest effect (one pass per batch)
and highest risk and effort; do P1 and the rock/shard fixes first.

**P3. Fix shard 4 and the rockBudget timeout.** (a) Rebalance: vitest `--shard` hashes files, so move/split the slow
files, or time-balance with a fixed file list per shard (shard 4 ~16 min vs ~7 for the rest shortens every pass to
the slowest shard, ~8 to 9 min). (b) Make `rockBudget` cheap: sample densities or tanks (the test only asserts a budget)
and/or lower `maxWorkers` contention. Do not add per-test timeouts in the file (vite.config.ts note: they silently
override the global). (c) Add `--retry=1` to the `vitest run` step in test and verify: absorbs load timeouts and
threshold flickers at the cost of a rerun of failing tests only. Effect: removes ~17% of sampled failures and cuts the
critical path. Risk: retry can mask a genuinely flaky logic test (it prints "retried" in the log). Files: `queue.yml`,
`vite.config.ts` or `test/rockBudget.test.ts`, optional `scripts/shard-list`.

**P4. Make the light jobs not wait for a test slot.** Docs/tooling entries need prep + land (2 jobs) but queue FIFO behind
test shards. Cheapest: skip the `land` job for docs/tooling by doing the push to main inside prep (single job), cutting
a second wait. Medium: put smoke/prep/land of docs entries in a separate workflow file with its own concurrency, which
does not change slot sharing but halves docs wait; only a self-hosted or larger runner pool truly isolates them.
Effect: docs entries land in ~2 to 8 min under load instead of waiting the whole pool. Risk: low, but changes the
trust path for main pushes, so keep `scripts/git_guard.py` and the guard steps. Files: `queue.yml`, `scripts/queue-classify.sh`.

**P5. Tell the chat why it failed, once.** In the `failed` job, run `gh run view --log-failed` (GITHUB_TOKEN works
in-workflow), write the failing job, first `FAIL`/`AssertionError` lines and the run URL into a file committed on
`failed/<name>` (e.g. `QUEUE-FAILED.md`) and make `scripts/queue-wait.sh` print it. Add the commit author/branch
prefix as owner in that file so `check` can group failed/ by chat; also have the failed job delete earlier `failed/`
branches of the same ready prefix. Effect: ends blind re-queueing of the same red change (12 of 26 entries) and the
"who owns this" hunt; no throughput change itself. Risk: none to main. Files: `queue.yml` (failed job), `scripts/queue-wait.sh`,
the `check` skill.

**P6. Cheaper per-pass cost.** deploy.yml re-runs all 6 shards on main after every code landing (the entry was
already tested, or verified). Let `deploy.yml` take a `skip_tests` input that the queue's deploy dispatch sets, so a
landing costs build + deploy only (~7 runner-min instead of ~54). Risk: manual pushes by Nathan keep tests (default
unchanged). Files: `deploy.yml`, `queue.yml` deploy job.

Suggested order: P1 (one edit, biggest drop in load), P3 (shard 4 + retry), P5, then P2 or P6, P4 last.

## 7. The failed/ entries (as of 2026-12-02 ~18:00 UTC, 30 entries)

Owner = branch prefix (every commit is authored 'Nathan Reed' or 'merge-queue'). 'On main' compares file contents of the entry's own changes (vs its merge base) with origin/main; 'ancestor of main' means the commit itself is already in main's history, so nothing to re-queue. Causes marked 'not read' were not fetched (API rate limit).

| failed/ entry | owner chat | last commit | class | cause | work on main? | subject |
|---|---|---|---|---|---|---|
| awesome-tu-52d161-00acca98 | awesome-tu-52d161 | 12-02 07:29 | docs | test: rockBudget 120 s timeout (shard 4) | YES: branch is an ancestor of main | SD1 pass 2: fish contact shadow fitted to the animal's curre |
| bh3-clip-0f4eba41 | bh3-clip | 12-02 10:51 | code | not read (no annotation fetched) | 0/38 files identical on main; rest differs or is not on main | BH3: behaviorClip angel ratio 10x (CI measured 0.0042 guard- |
| bh3-clip-ab66c827 | bh3-clip | 12-02 10:02 | code | test: behaviorClip.test.ts:59 (ratio 0.0739 vs >0.0840) | 0/38 files identical on main; rest differs or is not on main | Merge remote-tracking branch 'origin/main' into bh3-clip |
| c29-r267-53125a15 | c29-r267 | 12-02 08:03 | docs | not read (no annotation fetched) | 0/1 files identical on main; rest differs or is not on main | requests: R267 delete pre-build-B fish models (Nathan 12-02) |
| c29-r269-63839d85 | c29-r269 | 12-02 08:33 | docs | prep: merge conflict with main | 0/1 files identical on main; rest differs or is not on main | requests: R269 stock photos of 10 diverse tank setups (Natha |
| elated-haibt-453c86-c5b5c300 | elated-haibt-453c86 | 12-01 09:49 | docs | not read (no annotation fetched) | YES: branch is an ancestor of main | R242: verdict concerns are one short tappable line (full tex |
| elated-haibt-453c86-d78b7d57 | elated-haibt-453c86 | 12-01 09:50 | docs | test: finishedRange + compatgates | YES: branch is an ancestor of main | R242: pie colours strongly distinct (name-ordered palette),  |
| elated-haibt-453c86-e9f73f80 | elated-haibt-453c86 | 12-01 10:03 | docs | not read (no annotation fetched) | YES: branch is an ancestor of main | R242: a species keeps one colour in every pie of the tank |
| elated-haibt-453c86-f2b7014e | elated-haibt-453c86 | 12-01 09:34 | docs | not read (no annotation fetched) | YES: branch is an ancestor of main | SX1 (R152): Who fills it? per-species working under the Habi |
| gallant-lehmann-4d9bbf-9266de9f | gallant-lehmann-4d9bbf | 12-02 13:22 | code | npm run build (type or size budget; log not read) | 17/18 files identical on main; rest differs or is not on main | Merge remote-tracking branch 'origin/main' into HEAD |
| heuristic-lamport-ef9054-0013c9ca | heuristic-lamport-ef9054 | 12-01 09:32 | code | test: ab1.test.ts:48 (10368 vs <10000) | 0/3 files identical on main; rest differs or is not on main | R156: size line shows juvenile size (estimate) beside adult; |
| intelligent-chandrasekhar-ad2c74-3746acea | intelligent-chandrasekhar-ad2c74 | 12-01 17:06 | code | land step (main moved + conflict, or push rejected) | 19/32 files identical on main; rest differs or is not on main | Merge remote-tracking branch 'origin/main' into HEAD |
| nice-murdock-b6f719-1320a2af | nice-murdock-b6f719 | 12-01 16:47 | code | test: rockBudget 120 s timeout (shard 4) | 0/3 files identical on main; rest differs or is not on main | Merge remote-tracking branch 'origin/main' into HEAD |
| om1-delete-pre-b-09b1de26 | om1-delete-pre-b | 12-02 09:56 | code | not read (no annotation fetched) | 1/117 files identical on main; rest differs or is not on main | R267 queue fix 2: hold moves from SPECIES to scope.ts specie |
| om1-delete-pre-b-23bc6936 | om1-delete-pre-b | 12-02 08:30 | code | not read (no annotation fetched) | 1/108 files identical on main; rest differs or is not on main | R267: delete the pre-build-B fish models; hold the two unapp |
| om1-delete-pre-b-25a44f4a | om1-delete-pre-b | 12-02 10:58 | code | not read (no annotation fetched) | 1/118 files identical on main; rest differs or is not on main | Merge remote-tracking branch 'origin/main' into om1-delete-p |
| om1-delete-pre-b-d245c9f5 | om1-delete-pre-b | 12-02 09:10 | code | test: origin.test.ts:16 (copperband) | 1/110 files identical on main; rest differs or is not on main | R267 queue fix: held fish stay valid rows in fishBehavior te |
| s2c-on-combined-780d8b7c | s2c-on-combined | 12-01 17:12 | code | land step | 20/33 files identical on main; rest differs or is not on main | Merge remote-tracking branch 'origin/main' into HEAD |
| s2c-r2-b9c26615 | s2c-r2 | 12-02 09:07 | code | test: behaviorMouthGap.test.ts:65 (oto wood suck 12.2 vs <3) | 0/6 files identical on main; rest differs or is not on main | Merge origin/main into S2c |
| sq1-stand-bay-74d52873 | sq1-stand-bay | 12-02 08:46 | code | test: sf.test.ts:116 (stand fit) | 0/25 files identical on main; rest differs or is not on main | R268: gear in an open-shelf cabinet or shelved frame stand f |
| sq1-stand-bay-b0cddc37 | sq1-stand-bay | 12-02 08:59 | code | not read (no annotation fetched) | 0/24 files identical on main; rest differs or is not on main | R268: drop the budget bump (OM1's deletions freed room; firs |
| sq1-stand-bay-f0c6cc8c | sq1-stand-bay | 12-02 09:00 | code | test: sf.test.ts:116 (stand fit) | 0/25 files identical on main; rest differs or is not on main | R268: keep the 1352 KB first-tank budget (Nathan 12-02: 'kee |
| tv1-5cca | tv1 | 12-02 08:00 | docs | not read (no annotation fetched) | YES: branch is an ancestor of main | TV1 (R265): the test dish also offers 'Pour it with the brus |
| worktree-agent-a394d4ac7629e6ef3-e8d28ce7 | worktree-agent-a394d4ac7629e6ef3 | 12-01 16:31 | code | test: behaviorJitter.test.ts (0.06007 vs <0.06; 0.643 vs <0.5) | 0/37 files identical on main; rest differs or is not on main | R253/R259: shape-aware collision vs hardscape, glass, water  |
| worktree-agent-afb850f6e7b9c96f5-5c2b5391 | worktree-agent-afb850f6e7b9c96f5 | 12-01 16:39 | docs | not read (no annotation fetched) | YES: branch is an ancestor of main | swim.ts: keep uPelvAmp in SWIM after merging main |
| worktree-elegant-cooking-bubble-96a07e2c | worktree-elegant-cooking-bubble | 12-02 10:49 | code | not read (no annotation fetched) | 29/36 files identical on main; rest differs or is not on main | HANDOFF: visual review cross-review outcome (ChatGPT Phase 2 |
| worktree-tv1-test-vessel-41ba2a9e | worktree-tv1-test-vessel | 12-02 07:53 | code | test: rockBudget 120 s timeout (shard 4) | 4/9 files identical on main; rest differs or is not on main | requests: R265 TV1 test dish queued (99206175), per-tick num |
| worktree-tv1-test-vessel-5cca750f | worktree-tv1-test-vessel | 12-02 08:00 | docs | not read (no annotation fetched) | YES: branch is an ancestor of main | TV1 (R265): the test dish also offers 'Pour it with the brus |
| worktree-tv1-test-vessel-cbc559b5 | worktree-tv1-test-vessel | 12-02 13:27 | code | land step | 7/9 files identical on main; rest differs or is not on main | Merge remote-tracking branch 'origin/main' into HEAD |
| xenodochial-fermi-6bb603-a6f99dde | xenodochial-fermi-6bb603 | 12-02 13:27 | code | npm run build (log not read) | 1/2 files identical on main; rest differs or is not on main | Merge remote-tracking branch 'origin/main' into HEAD |

## 8. Merge train (Nathan approved the architecture 2026-12-02; full vitest stays a gate, run once per batch)

Design: `.github/workflows/queue.yml` (train) + `queue-light.yml` (docs and tooling lane), scripts `queue-plan.sh`, `queue-decide.sh`,
`queue-light.sh`, `queue-lib.sh`, `shard-files.mjs`, `vitest-report.mjs`, toy test `queue-train-test.sh` (runs in the smoke check).
Batch of up to 6 code entries (repo variable `TRAIN_BATCH_MAX`) merged on a pinned main into one candidate; smoke + `npm run build` +
6 time-balanced vitest shards on the candidate; green lands exactly that candidate; red splits in halves (left first, each half on the
current main) until one entry is left, which goes to `failed/<name>` with the failure lines. Bisect queue, shard times and the retry log
live on branch `train/state`. Tests that pass only on retry are warnings + job summary + `train/state:retries.log`.

Migration: phase A (landed first) adds everything inert (dormant `queue-train.yml`, dispatch-only `queue-light.yml`, deploy.yml inputs).
Phase B swaps `queue.yml` for the train and gives the light lane its triggers. Every train run first cancels queued or running runs of
`queue.yml` that are not train runs (display title does not start with `train`). A cancelled old run never deletes its `ready/` ref (only
a landing or a move to `failed/` does), so the entry stays and the train takes it in a batch.

### Revert to the old queue (one command)
From a worktree on current main, with `<B>` = the sha of the phase B commit (printed in the phase B report and in `git log --oneline -3 -- .github/workflows/queue.yml`):

    git revert --no-edit <B> && bash scripts/queue.sh

The reverted branch carries the old `queue.yml`, so the old per-entry pipeline processes that entry itself (a ready/ branch runs the workflow
file it carries). It restores the old `queue.yml` triggers and turns off the light lane (its push/schedule triggers go with phase B).
Emergency, if the train is misbehaving and nothing can land: Nathan can disable "Merge queue" and "Merge queue (light lane)" under
GitHub Actions, then push the reverted queue.yml to a `ready/` branch. `train/state` and `train/cand-*` branches can be left alone.

## 9. Phase B activation log (2026-12-02/03)

- Phase B commit: `158be8df47f35725ed9ad0dbbf924d5070220f4d`. Revert: `git revert --no-edit 158be8df47f35725ed9ad0dbbf924d5070220f4d && bash scripts/queue.sh` (emergency: disable the two queue workflows in Actions).
- Until B is on main, the train exists only on ready branches that carry the new queue.yml. Its continuation (`gh workflow run queue.yml`) dispatches main's OLD workflow, and its migration step cancels old `Merge queue` runs: both are why old runs show `cancelled` and why the train does not keep going by itself. Fix = B on main.
- First two train batches (runs 46947369117: 5 entries red, 427 s; 46962155421: 2 entries red, 467 s) both failed on shard 4 only; fail-fast cancelled the rest. Shard 4 (87 files, size-estimated manifest) passes locally with 0 failures / 0 retries, so the CI red is Linux- or load-specific; annotations from the B2 reporter (failed tests named as annotations) will name it.
- Both red batches contained B (class ci) plus jovial-borg-2329372c (code). Bisect queue now holds B alone first (ci class: build + smoke only, no shards).
