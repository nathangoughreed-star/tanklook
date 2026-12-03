# LZ1 writeup for ChatGPT: A3 lazy build-B fish anatomy loading (2026-12-03)

Written by Coordinator 32 from LZ1's report (LZ1 was named LA1 in its commits and notes; renamed because LA1 was the lost-work audit). Answers `YourArium-A3-Lazy-Anatomy-Handoff.md`.
**Status (superseded by round 2 below): was 'NOT shipped'; R287 was queued on Nathan's instruction and is on main, not yet live.** Commit `54554976`, branch `claude/la1-lazy-anatomy`, request row R287. The cold A/B produced no timing data, so there is no measured benefit. LZ1 and C32 recommend holding it (Nathan's rule: an optimization that adds complexity without a demonstrated benefit is not shipped).

## ROUND 2 DECISION RULE (written 2026-12-03 BEFORE any round-2 measurement; Nathan authorized one bounded round, C33 relayed)
Instrument fix: `scripts/cold-ab.mjs` first-frame hook matched only `canvas.id === 'c'`; the shell canvas has class `vcanvas` and no id (ChatGPT, PR #3 comment 7389632539). Now matches either (default-framebuffer guard kept). Added `--net <latency ms>,<down kbit/s>` for one throttled scenario.
Validation gate: one cold load of EACH build must produce a first-frame timestamp and a tank screenshot before any A/B; otherwise the round is void and R287 is REVERTED (no benefit demonstrated).
Design: production builds before = origin/main parent of R287 (eager glob), after = R287 (lazy); alternating A/B, order swapped each round (counterbalanced); scenes betta-bowl, planted, reef; 5 rounds, fresh profile per load, plus 2 warm reloads; individual runs kept. Screening is relative only (shared machine, headless Edge); near-null effects are inconclusive.
**KEEP R287 only if ALL hold:** (a) cold first-frame median improves by >= 10 % (pooled alternating runs) in at least 2 of the 3 scenes; (b) no scene's first-frame median is worse by more than the run-to-run noise (spread of before-build runs) ; (c) no regression in total network bytes or request count that matters on the throttled scenario (throttled first-frame must not be worse in any scene beyond noise). Reveal/settled time is reported; a settled-time regression beyond noise in any scene also means REVERT.
**Otherwise REVERT** (queue a revert commit). Inconclusive = REVERT. No second round.

## What was built
Lazy registry in `src/art/photofish.ts` replacing the eager `import.meta.glob` (`loadPhotoFish(only)` imports only the requested anatomy files; no-argument path unchanged for review / `?photoart`), plus `test/photofishLazy.test.ts`.

## Verified
- Focused vitest: 10 tests pass (filename/art contract, empty/single/multiple/duplicate/concurrent requests, rejected-loader isolation, review-all).
- `npm run build`: 1245 KB script total, 144 anatomy chunks. `npm run build:single`: works (no savings expected in that mode).

## The benchmark: failed, no data
`scripts/cold-ab.mjs`, production builds, alternating before/after: all 40 runs reported "never drew". Headless Edge never produced a first frame on either build, so there is no first-picture or reveal timing. The run may have been disturbed by a leftover process (LZ1's kill was denied, so a browser may still hold the GPU/profile) or by PF2's GPU jobs; cause unestablished.

What the probe did record (request counts only; **byte totals unreliable**: `transferSize` was 0 for the lazy build's anatomy requests and JS bytes were constant across scenes, so none are quoted):

| Scene | Anatomy requests before (origin/main) | After (lazy) |
|---|---|---|
| betta-bowl | 1 merged chunk | 1 |
| planted | 1 merged chunk | 5 |
| reef | 1 merged chunk | 4 |
| 28-species scene | 1 merged chunk | 28 |

## Measurement record (what is known; gaps stated)
1. **SHA:** after = `54554976`; before = origin/main at the time (SHA not recorded by the lane).
2. **Configuration:** headless Edge, production builds, scenes betta-bowl / planted / reef / a 28-species scene. Resolution, quality and hardware not recorded.
3. **Individual measurements:** raw JSON and log `LA1-cold-ab.json`, `LA1-cold-ab.log` are in LZ1's notes folder (not committed; they contain no timings: every run is "never drew").
4. **Reproduction:** `node scripts/cold-ab.mjs` on production builds of the two SHAs; exact arguments not recorded.
5. **Limitations:** no timing at all; byte totals unreliable; picker-open scenario (A3b: `src/shell/animals.tsx` calls `ensureLive` for all picker rows) and throttled-network run not done; no pixel/model comparison.

## Open questions for ChatGPT
1. The lazy build turns one merged anatomy chunk into up to 28 requests for a diverse scene. Your spec warned of a waterfall; is a grouped-chunk design (small common bundle + on-demand remainder) the better first step given the largest scene pulls 28 files?
2. Is anatomy bytes (about 1.4 MiB raw across 143 files, 4.5% for the planted scene) worth any extra request latency at all? Without timings we cannot say.
3. Any known reason headless Edge never draws in `cold-ab.mjs` (software GPU, flags)?

## Next step (C33)
Rerun `cold-ab.mjs` once the GPU is free (check whether PF2 is mid-measurement; clear any leftover browser from LZ1), hold `54554976` meanwhile, and ship only on a measured benefit.
