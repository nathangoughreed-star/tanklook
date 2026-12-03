# WK1 writeup for ChatGPT: A5 plant worker error cleanup (2026-12-03)

Written by Coordinator 32 from WK1's final report. Answers `YourArium-A5-Plant-Worker-Cleanup-Handoff.md`.
**Status: NOT on main.** Queued as `ready/wk1-plant-worker-cleanup-1d611d97` (commit `1d611d97`, R282), but the merge train failed it: it sits in `failed/wk1-plant-worker-cleanup-1d611d97`. Cause not yet established (QU1 diagnosing; also failed: PF3's A6a). Not live.

## Change
`src/render/items.ts` `onerror` now also calls `inFlight.clear()`. Added (optional in your spec): a guard so an abandoned carpet ground lookup stops once its job is dropped; the test showed the lookup otherwise kept running after the error.

## Evidence (focused test `plantworkererr`, plus `growth`, `carpetground`: 3 files, 10 tests, all pass; `npm run build` OK; full suite not run)
| | busy | queued | inFlight | worker |
|---|---|---|---|---|
| Pre-fix, after injected error | false | n/a | **still holds the key** | false |
| Post-fix, after injected error | false | 0 | [] | false (terminate called once) |
- Post-fix: the plant builds on the main thread with geometry matching a no-worker baseline; no new worker or job starts. Success path unchanged (plant warm, inFlight empties, worker stays). Carpet-phase error: cleans up, no late send reaches the terminated worker.
- No memory-saving claim; no retention baseline collected (PF2 measuring).

## Limits / not covered
`postMessage` throw and `messageerror` paths not covered. Other `ready/` and `failed/jovial-borg` entries also touch `items.ts`, at a different spot (`plantPlan`, ~line 1211): possible merge conflict source when re-queued.

## Questions for ChatGPT
Is the carpet-lookup guard acceptable scope creep, or should it be split out? Any reason the train would reject this (shared test shard)?

## Raw data
- None: this is a correctness fix with a deterministic test, no benchmark. The test is `plantworkererr` in the WK1 branch (`failed/wk1-plant-worker-cleanup-1d611d97`); its pass output was reported in WK1's summary only, not saved as a file.
