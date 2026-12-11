# PL4 (R356): round leaf stalks behind `?roundstalk`, writeup 2026-12-11

## Nathan's words
Screenshot of a sword-type rosette: "Why do the plant stems have zero thickness here? Is that a bug or just how we model them?" Answer was modelling (the stalk is the narrow bottom of the same flat leaf sheet, 7 % of leaf width, so it vanishes edge-on). Nathan: "Start it" (round stalks, behind a flag, with pictures).

## The change
- `src/scene/roundstalkFlag.ts`: `?roundstalk` flag, default OFF (`window.__roundStalk` overrides).
- `src/render/plant3d.ts`: `plant3d.roundStalk`; `Sheets.tube()` (a 5-sided tapered tube merged into the same per-plant arrays, so no new draw call); in `leaf()`, for leaves with `pet > 0` and the flag on: a tube through the same centreline rows (0..NP) as the sheet's stalk rows, 2 rings per row segment, diameter 0.016 x leaf length x `stalkW` (about 3/16 in at the base of a 12 in sword leaf), tapering to 0.67 of that under the blade (capped at half the blade width); the sheet's stalk rows are dropped and the blade's first row is as wide as the tube end, so no gap or overlap. Growth tags per ring copy the row tags (same sway / grow behaviour). Stalk colour x brightness, no retone.
- Applies to every petiole plant (22 presets).

## Tests
`test/plantRoundStalk.test.ts`: flag-off FNV hash of all attributes + index for sword, crypt, anubias, fern, lotus, lettuce equals the hashes taken on origin/main before the change (byte-identical); flag on changes every petiole preset's geometry and every position is finite. `npm run build` passes (size budget OK).

## Vertices (one plant, height 300 mm, seed 7, off -> on)
fern 3375 -> 3284; sword 10368 -> 9760; anubias 2979 -> 2789; crypt 7920 -> 7548; buce 2115 -> 1963; ludwigia 31940 -> 33380; balansae 2560 -> 2600; ozelot 12096 -> 11640; redroot 99120 -> 98065; frogbit 31668 -> 28742; lotus 3773 -> 3640; pothos 9022 -> 8433; tropfern 33360 -> 33632; fittonia 23690 -> 22170; creeper 18785 -> 19685; peacelily 2592 -> 2475; anthurium 2240 -> 2065; calathea 2816 -> 2568; catpalm 13464 -> 13617; monstera 2592 -> 2370; begonia 2240 -> 2110; philodendron 7505 -> 6930. Mostly fewer (a tube of 35 vertices replaces 3 sheet rows x 2 sides); a few plants with many narrow leaves gain a little (ludwigia +1440, creeper +900).

## Frame cost
Predeclared: a cost = the flag-on p95 (or p50) worse than flag off by more than the A/A spread.
Scene `research/chatgpt/data/PL4-stalks/pl4-rosette-scene.json` (the planted example with sword / crypt / anubias / fern, 54 plants, 40 gal), 1280x800, default quality, headless Edge, ANGLE D3D11, Intel Arc Pro graphics, tool `scripts/perf-ab.mjs` (CPU draw submission of 15-frame blocks, 16 rounds, order reversed every round = ABBA, one tab per condition), run through `scripts/lowprio.ps1`.
| condition | p50 ms | p95 ms |
|---|---|---|
| off1 (reference) | 12.0 | 18.1 |
| off2 (A/A control) | 11.9 | 17.0 |
| on (?roundstalk) | 11.3 | 15.1 |
A/A spread: p50 -0.8 %, p95 -6 %. On vs off1: p50 -5.8 %, p95 -16.6 %. No cost detected (on is lower, as it has fewer vertices); the difference between on and the control is only slightly outside the A/A spread, so call it "no cost", not "a gain".

## Pictures
`research/screens/PL4/closeup.jpg`, `research/screens/PL4/front.jpg` (left off, right on; one ozelot sword, same camera; scene `pl4-shots-scene.json`; script `scripts/pl4-shots.mjs`).

## Measurement record
- Benchmarked SHA 228d7bb42 (flag on and off from the same build); baseline SHA = origin/main 83499d690 (parity hashes). Dev server (vite) on 127.0.0.1:5742.
- Raw: `research/chatgpt/data/PL4-stalks/perf-ab-raw.json` (every round's block medians and ratios).
- Command: `node scripts/perf-ab.mjs --builds off1=http://127.0.0.1:5742/,off2=http://127.0.0.1:5742/?aa=1,on=http://127.0.0.1:5742/?roundstalk=1 --scenes research/chatgpt/data/PL4-stalks/pl4-rosette-scene.json --rounds 16 --block 15`.
- Limits: CPU submission only, no GPU timer queries; one machine, shared with other lanes; a dev (unminified) build; 240 frames per condition.

## Not validated
Real-phone look; every preset's stalk against a photo (diameter rule is one proportion for all); GPU time; production build timing; the lily / lotus and disc leaves were only checked for finite geometry, not visually.

## Queue status
See the lane report (queued).
