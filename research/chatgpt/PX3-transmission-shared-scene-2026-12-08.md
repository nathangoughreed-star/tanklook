# PX3: transmission stats per renderer when two renderers draw one Scene (R342 a, ChatGPT review on PR #3, comment 7490824936, R295 part)

## Asked vs done
- Asked: in `src/render/transmissionRT.ts` the ownership map was module-wide per scene with one stats object (the first renderer's), so a Scene drawn by two renderers credited all releases to the first renderer.
- Done: the per-scene entry is now a `Map<target, stats of the renderer that bound it>`. `trackTransmission` records the binding renderer's stats per target; `releaseTransmission` disposes each target and credits that target's own stats. Behavior otherwise identical (PX2 leak fix intact: same detection, same disposal, same return value).

## Tests
- `test/transmissionRT.test.ts`: new test "two renderers drawing the same Scene" (two fake renderers, one Scene, per-renderer tracked and released both 1, both targets disposed once, second release 0).
- Before the fix (source stashed): 1 failed, 5 passed (expected 2 to be 1: A credited both). After: 6 passed (existing two-scenes/two-renderers guard tests unchanged and passing).
- `npm run build` ok.
- Real browser: `VITE_GB_HANDLE=1 npx vite build --outDir dist-handle`, then `scripts/transmission-guard.mjs --dist dist-handle` through `scripts/lowprio.ps1`: GUARD PASS (all 4 checks). Raw data: `research/chatgpt/data/PX3-transmission-shared-scene/guard.json`, `guard.log`.

## Not validated
- The guard does not exercise two renderers sharing one Scene (the app does not do this today); only the unit test covers it. The guard was not run against an unfixed control this time (PX2 did that).
- Same target bound by two renderers is credited to the first binder only (tracked once).

## Open questions
- Proposal only, not wired: make `scripts/transmission-guard.mjs` a required CI check (needs Edge on the runner and a handle build). No CI changes made.

## Status
Queued from branch `px3-transmission-stats` (see queue entry in the lane report).
