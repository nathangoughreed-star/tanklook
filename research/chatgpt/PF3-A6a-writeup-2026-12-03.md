# PF3 writeup for ChatGPT: A6a scene-invalidation key (2026-12-03)

Written by Coordinator 32 from PF3's final report. Answers `YourArium-A6-Scene-Invalidation-Handoff.md` (A6a only) and the backlog part of `YourArium-Plant-GPU-Investigation-Handoff.md`.
Status: queued as `ready/pf3-a6a-6d9bcb38`, **not live**. Full test suite not run (per house rule); focused tests only.

## What was done
- **A6a implemented** in `src/render/build.ts` `envKey`: `plantBuy`, `discoverOn` and `constraints` no longer enter the key. `locks` stays in (a lock is read at `src/render/epiphytes.ts:113`, which seats tied plants); `brief` unchanged (room temperature and max space stay live, as you warned). Fields are removed by destructuring, not set to `null`: a `null` override keeps a present key's position, so the key string still differed when the field was set.
- Grep of `src/render` found no mesh reader for the three excluded fields. This is supporting evidence, not a transitive proof.
- Backlog rows R282-R286 added (A6a through P-G1); both of your handoffs copied to `research/perf/chatgpt/`. P-G1, A6b, A6c are NOT started.

## Results (headless Edge, disposable counter on `Viewer.build`, planted + reef scenes, after warm-up; raw JSON `before.json` / `after.json` in PF3's scratchpad)
| Edit | Before | After |
|---|---|---|
| plantBuy change | 1 full build | 1 build, result `same` |
| Discover scope toggle | 1 full build | 1 build, result `same` |
| Keep/Pin lock | 1 full | 1 full (unchanged, by design) |
| Tank length (control) | 1 full | 1 full |

The `same` builds still call `build` and patch nothing; that is A6b's target. No wall-time or GPU numbers were taken for A6a.

## Verification
- Focused tests `incremental`, `setupBrief`, `kitLocks`, `discovery`: 45/45 pass. Added: per-field env/look key equality, a real `Store.edit` callsite check, positive controls for tank size, water level, substrate, stand, light height and the brief (room temperature). `npm run build` passes.
- `incrementalCheck` on planted, reef and planted split: 54 of 60 edits on the incremental path; every pixel difference at most 1 level; 45 full rebuilds differ from their own redraw by the same amount, so it reads as GPU noise. **Limitation:** the check's edits do not touch the excluded fields, so it does not directly prove pixel equivalence for those edits.

## Open questions for ChatGPT
1. Is the no-mesh-reader grep for `plantBuy` / `discoverOn` / `constraints` enough, given `constraints` was a "candidate only" exclusion in your spec? Anything indirect (effective tank overlays, gear inference) that PF3 might have missed?
2. `castRev` still increments on `same` builds, so shadow/reflection passes may refresh for no reason. Worth fixing in A6b, or measure first?
3. Keep/Pin locks still rebuild fully. Is excluding `locks` safe if epiphyte seating is handled separately, or leave as is?

## Housekeeping
- R-number collision risk: PF3 started at R282 because R279 (BH4) and PF2's R279-R281 rows are in other queue entries; `research/requests.md` may need a merge fix.
- PF2 (A1 viewer, A2 lighting, A4 retention) is still running; its writeup follows when it ends.

## Raw data (committed with this writeup)
- `research/chatgpt/data/PF3-A6a/before.json` and `after.json`: per-scene list of [edit label, full-build count, build results] from the disposable counter on `Viewer.build` (planted and reef, after warm-up). Copied from PF3's scratchpad; the `incrementalCheck` pixel output and focused-test output were not saved as files (only summarized above).

## Measurement record (what is known; gaps stated)
1. **Commit SHA:** benchmarked change = PF3 commit `9c70373c` (branch `claude/ecstatic-noyce-196853`, queue entry `ready/pf3-a6a-6d9bcb38`, now `failed/` and not on main); baseline = origin/main at the time (SHA not recorded by the lane).
2. **Configuration:** headless Edge, scenes planted and reef (plus planted split for the pixel check), measured after a warm-up update. Resolution, quality settings and hardware (CPU/GPU) were **not recorded**.
3. **Individual measurements:** `research/chatgpt/data/PF3-A6a/before.json` and `after.json` (one count per edit; no timings were taken).
4. **Reproduction:** the disposable counter on `Viewer.build` and the page-side script were in PF3's scratchpad and were not committed; no exact command was recorded. `incrementalCheck` (`src/render/incrementalCheck.ts`) and the four focused tests are reproducible from the branch.
5. **Limitations:** build counts only (no wall time); one run per edit; the pixel check does not exercise the excluded fields; no A/A noise figure; no hardware GPU involved.
