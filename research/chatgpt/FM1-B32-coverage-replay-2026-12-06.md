# FM1 B-32: offline coverage replay (R324), 2026-12-06

Status: measured, nothing built. No rotation (L1-R2) and no structured distance (L1-R1) was written. The replay ran on the B-31 generator (branch `claude/fm1-r324`, queued as `ready/fm1-r324-8687fcaee`; B-31 is not yet on main, see "Queue entry").

## What was asked vs done

Asked (BACKLOG row 32): an offline node replay over at least 20 briefs x locks x world types that records pairwise distance, look coverage@k and repetition, with per-brief IQR / coverage@5 / reach, and a written go/no-go for L1-R1 and L1-R2 from the pre-set thresholds (ChatGPT 7444356570). Done: 22 briefs x 3 world types (`unsure`, `freshwater`, `saltwater`) x 3 locks (`none`, `tank`, `animals`) on a stocked 36 x 18 x 16 in project, plus 3 control sessions on a new (empty) project: 183 sessions, 5 rounds each, 0 errors.

## Verdict (short)

**No-go on both, on the evidence collected. Two things stay unmeasured, so this is "not shown", not "shown absent".**
- L1-R2 (rotation): criterion (b) wants a repeatable coverage@5 or repetition deficit in predeclared representative strata. The deficit is there in two strata only (see "Where the deficit is"), and neither is a case rotation addresses: tank-locked sessions (the generator is only allowed to vary the one tank) and saltwater (a small look set). Unlocked freshwater and `unsure` sessions sit at coverage@5 0.59 and repetition 0.47, with 3.2 distinct looks in 5 rounds. The "improvement at a matched real-time budget" half of (b) was not measured (clock neutralised, see limitations).
- L1-R1 (structured distance): criterion (a) (how often candidates sit on the same side of the active target; whether sweeping the target changes the chosen contender) was **not collected**. This replay does not address it. Without it L1-R1 cannot be a go. Pairwise distance IQR is a screening trigger at most (ChatGPT's own wording); the IQR here is 0.53 overall, which is wide, not narrow, but it is wide because the tank-locked sessions are bimodal against the rest (see below).

## Measurement record

1. **Commit benchmarked:** worktree HEAD `3221800b7` ("B-32 replay: look identity by title, smaller cell grid") on `claude/fm1-r324`, which contains B-31 (`8687fcaee` merge and the generator changes, queued as `ready/fm1-r324-8687fcaee`) and B-30 (`db6d056f3`, queued separately as `ready/fm1-r324-db6d056f3`). Baseline: none. This is a single-build measurement, no A/B of generator versions, because nothing was changed for B-32. Origin/main at the time: build 4762 (does not contain B-31).
2. **Test configuration:**
   - Project: 36 x 18 x 16 in tank, water on at level 0.9, glass lid, layout `nature` (freshwater) or `reef` (saltwater), seed 7, filled by `regenerate(t, 'all', 1)`; `stocked` keeps the fish, `new` clears them (3 control sessions only: brief `none`, lock `none`, one per world type).
   - Briefs (22): `none`; `size-small`, `size-medium`, `size-large`; `fw-like-1`..`fw-like-6` (one interested card each, the habitat's own `quickArchetypes`); `sw-like-1`, `sw-like-2`; `fw-like-pair`; `fw-like-avoid`; `fw-avoid-two`; `no-snails`; `no-live-plants`; `small-like`; `large-like`; `sw-none-small`. `size-small` and `sw-none-small` carry identical answers (21 distinct answer sets in 22 ids; every brief is crossed with every world, so the two are duplicate cells and give identical numbers, which is why the replay's real brief count is 21). Answers applied through `applyQuickPrefs(emptyBrief(), answers)`, the live path.
   - World types: the session `direction` (`unsure`, `freshwater`, `saltwater`); the project's own water type follows `saltwater` only for the `saltwater` direction.
   - Locks: `none`; `tank` (`lockObject(tank, 'tank')`); `animals` (the animals are the project's own, as in the live Lock animals case; in the data this behaves like `none`).
   - Session: `nextPair` 5 times with a **fixed chooser**: the champion alternates A, B, A, B, A, so a session sees both the "improve the champion" and the "out of family" paths. Looks drawn per session = 2 for the first pair plus 1 challenger per later round = 6 at most.
   - Clock: `now: 1e12`, `budgetMs: 600000`. The generator stops on `coverage` or when its sources run out, never on a deadline. This is a stubbed/neutralised clock: it diagnoses RANKING and REACH, not latency.
   - Look identity = the candidate's `facts.title` (a catalogue look is named, e.g. "Dutch Garden"; a variation of the project is "Freshwater tank: <animals>"). Layout id is not used, since every variation of the project shares the project's layout id. "Same look, other size" = the same title at a different gallon figure.
   - Hardware / browser: the author's Windows 11 Pro box, run through the machine-load rule (`scripts/lowprio.ps1`, background), node + vitest, no browser. Duration 3372 s for 183 sessions.
3. **Individual measurements:** every round of every session (both looks, pair distance, strategy, stop reason, pool and usable counts, ms) is in `research/chatgpt/data/FM1-B32/sessions.json`. `summary.json` holds the per-group aggregates, including per-brief and per-stratum (world/lock/state) ones.
4. **Reproduce:**
   ```
   node scripts/fm1-b32-replay.mjs run --rounds 5     # ~56 min; writes research/chatgpt/data/FM1-B32/sessions.json
   node scripts/fm1-b32-replay.mjs analyze            # writes summary.json and prints the tables below
   ```
   `--limit N` and `--only <text>` (matches `brief/world/lock/state`) restrict the cells. The test is `test/fm1-b32-replay.test.ts`; it runs only when `FM1_B32=1` is set, so the normal suite never runs it.
5. **Known limitations:** see "Not measured / not validated". No A/A run was made (the chooser is deterministic and the generator seeded, so a re-run reproduces the same sessions, but run-to-run noise from a different seed or clock was not measured). 5 rounds, not 6; the BACKLOG note says a live session "reaches 6-9 distinct looks", which this replay's 6 drawn looks cannot reach, so the two are not comparable.

## Results

Definitions: **pair distance** = the generator's `pairDistance` metric (0 identical, 1 fully different) for each round's pair. **coverage@5** = distinct looks / looks among the first 5 drawn (1.0 = no repeats). **repetition** = 1 - distinct looks / looks drawn. **distinct looks** = per session, of at most 6 drawn.

### All sessions (183)

| group | sessions | distance Q1 / median / Q3 (IQR) | share >= 0.9 | coverage@5 | repetition | distinct looks mean (range) | same look other size | non-catalogue |
|---|---|---|---|---|---|---|---|---|
| all | 183 | 0.438 / 0.857 / 0.972 (0.534) | 0.456 | 0.518 | 0.543 | 2.743 (1-4) | 0.312 | 0.400 |

### By world type

| world | sessions | distance Q1 / median / Q3 (IQR) | share >= 0.9 | coverage@5 | repetition | distinct looks | same look other size | non-catalogue |
|---|---|---|---|---|---|---|---|---|
| unsure | 61 | 0.434 / 0.917 / 0.990 (0.556) | 0.574 | 0.554 | 0.505 | 2.967 (2-4) | 0.295 | 0.374 |
| freshwater | 61 | 0.434 / 0.927 / 0.976 (0.542) | 0.587 | 0.521 | 0.522 | 2.869 (2-4) | 0.311 | 0.391 |
| saltwater | 61 | 0.438 / 0.815 / 0.873 (0.435) | 0.207 | 0.479 | 0.601 | 2.393 (1-4) | 0.331 | 0.435 |

### By lock

| lock | sessions | distance Q1 / median / Q3 (IQR) | share >= 0.9 | coverage@5 | repetition | distinct looks | same look other size | non-catalogue |
|---|---|---|---|---|---|---|---|---|
| none | 63 | 0.854 / 0.948 / 0.985 (0.131) | 0.679 | 0.594 | 0.468 | 3.190 (2-4) | 0.463 | 0.109 |
| tank | 60 | 0.253 / 0.390 / 0.434 (0.181) | 0.000 | 0.363 | 0.692 | 1.850 (1-3) | 0.000 | 1.000 |
| animals | 60 | 0.851 / 0.944 / 0.985 (0.134) | 0.677 | 0.593 | 0.472 | 3.167 (2-4) | 0.467 | 0.106 |

### By project state

| state | sessions | distance Q1 / median / Q3 | coverage@5 | repetition | distinct looks |
|---|---|---|---|---|---|
| stocked | 180 | 0.434 / 0.851 / 0.970 | 0.517 | 0.545 | 2.728 |
| new | 3 | 0.891 / 0.964 / 0.981 | 0.600 | 0.389 | 3.667 |

Only 3 `new` sessions, so no claim about new projects beyond "not obviously different".

### By brief (all 22; 9 sessions each except `none` = 12)

Distance IQR is 0.48-0.67 for every brief, coverage@5 0.467-0.600, repetition 0.463-0.611, distinct looks 2.3-3.2. The full per-brief table is in `summary.json` (`byBrief`) and the analyzer output; the spread across briefs is small compared with the spread across locks. In particular, answering cards does not visibly move coverage: `none` 0.533, `fw-like-pair` 0.600, `fw-like-avoid` 0.511, `sw-like-1/2` 0.467.

## Where the deficit is

1. **Tank-locked sessions (60 of 183).** Distance median 0.39, no pair at or above 0.9, coverage@5 0.363, repetition 0.692, 1.85 distinct looks, 100 % non-catalogue. This is by construction: with the tank locked the generator may only vary the animals and other scope, so every candidate is a variation of the project and the "look" (title) set is small. Whether this is a defect or the correct behaviour of a lock is a product call, not something a coverage metric settles. It is the only stratum with a large, repeatable deficit, and rotation across catalogue looks does not apply to it, since catalogue looks replace the tank.
2. **Saltwater direction (61).** Median distance 0.815 (vs 0.92 for the other two), share of pairs >= 0.9 only 0.207 (vs 0.57-0.59), repetition 0.601, 2.39 distinct looks. The saltwater look set is smaller than the freshwater one, so repeats come sooner. This stratum is a candidate for "more saltwater looks" (data), not for a rotation mechanism.
3. **Unlocked freshwater / `unsure`, and the `animals` lock (the typical first visit).** Coverage@5 about 0.59, repetition about 0.47, 3.2 distinct looks in at most 6 drawn, median pair distance 0.95. Roughly half of the draws are repeats of a look already seen (usually at another size: "same look, other size" 0.46 of draws), which partly reflects the B-31 change that makes tank-size variants in the same size class count as 0 apart. Whether that is a "deficit" depends on whether a same-look-other-size draw is meant to be a distinct experience; the metric treats it as a repeat.

Variation within the typical case is small across briefs, so there is no single "representative stratum" where the typical session fails and another succeeds: the briefs behave alike, which says the saturation is not driven by what the person answered. That is some support for "global", but it is global in the sense of "every brief reaches about 3 looks in 5 rounds", which can equally mean the look catalogue is small, not that ranking saturates.

## Go / no-go against the pre-set criteria (ChatGPT 7444356570)

| criterion | measured? | result |
|---|---|---|
| (a) how often candidates sit on the same side of the active target; whether sweeping the target changes the chosen contender | **No** | Not collected. L1-R1 cannot be a go on this replay. |
| (b) repeatable coverage@5 / repetition deficit in predeclared representative strata | Partly | Deficit in tank-locked and saltwater strata only; typical unlocked freshwater / `unsure` sessions sit at coverage@5 0.59. |
| (b) improvement reported at a matched real-time budget | **No** | No rotation exists to compare, and the clock was neutralised. |
| IQR as a screening trigger | Yes | Wide (0.53) overall, but bimodal by lock; within unlocked strata the IQR is 0.13, i.e. narrow and high (median 0.95). Not a trigger on the unlocked strata. |

Verdict: **L1-R1 no-go (not measured)**, **L1-R2 no-go (deficit is not where rotation helps)**. If Nathan wants either pursued, the next measurement is criterion (a): replay the same cells while sweeping the active target and recording, per round, the sign of each candidate relative to it and whether the chosen contender changes. That needs a hook in `propose`/`nextPair` I did not add (this lane measures only).

## Not measured / not validated

- Criterion (a), above. Not collected.
- Latency and any matched-real-time-budget comparison (clock neutralised with a huge `budgetMs`; generator stopped on coverage).
- More than 5 rounds per session. A real session can last longer; the "6-9 distinct looks" in the backlog note is a live-session figure over more rounds and is not reproduced here (this replay tops out at 6 drawn looks).
- A/A noise, other tank sizes, other seeds, other fixed choosers (e.g. a chooser that always takes B, or a random one). The alternating chooser is one choice among several.
- A real person: nothing about whether the looks drawn felt different, only title identity and the generator's own distance metric.
- New projects: 3 control sessions only.
- The `animals` lock behaves like `none` here, so it is not a separate stratum in practice.
- Nothing was saved from the intermediate generator internals (`pooled`/`usable`/`families` per round are in `sessions.json`; nothing else).

## Raw data

- `research/chatgpt/data/FM1-B32/sessions.json` (about 468 KB): one entry per session with every round.
- `research/chatgpt/data/FM1-B32/summary.json` (about 20 KB): aggregates overall and by world, lock, state, brief and stratum.

## Queue entry and status

- B-32 (this writeup, raw data, harness `test/fm1-b32-replay.test.ts` and `scripts/fm1-b32-replay.mjs`): docs + harness, to be queued with the B-31 branch's later commits; status below is updated when it lands.
- B-31: `ready/fm1-r324-8687fcaee` queued, not yet landed at the time of writing.
- B-30: `ready/fm1-r324-db6d056f3` queued, not yet landed at the time of writing.

## Open questions for ChatGPT

1. Is a tank-locked session, where every candidate is a variation of the project, meant to be measured against catalogue-look coverage at all? If not, drop that stratum from the criterion.
2. Should "same look, other size" count as a repeat for coverage@5? If not, coverage@5 for unlocked sessions rises from 0.59.
3. Is criterion (a) still wanted? If yes, which hook: record in `propose`, or an offline re-scoring of the saved candidates against swept targets?
