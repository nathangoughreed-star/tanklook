# QA23 (R355): gravel looks sparse; is it an fps compromise, and is the gap colour matched?

Nathan, 12-11, phone, live: "The gravel looks kinda sparse, is that an fps compromise? If so can we at least match the underlying color better? Or is it already matched and meant to emulate the proper color just in shadow?" (screenshot: close-up from above, light grey speckled gravel, dark grey patches between stones).

Status: queued (see end). Defaults unchanged; two new flags, both off.

## Answers

1. **Is it an fps compromise? Mostly no.** The top layer aims at 1.6 stone-covers (about 80 % of the floor hidden by random stones, so about 20 % gap by design: `COVER_K`, `grains.ts topGrains`), capped at 30000 grains (`grainCap`, was a literal 30000; packedGrains has the same cap). The cap binds only for big tanks. The "New tank" default (24 x 12 x 12 in) wants 6.5k to 14.6k grains, so no cap. In the owner's screenshot, stones cover about 69 % of the picture (measured) against about 71 % in our render of the default tank, same close-up: that is the design, not a cut. No FX tier, mobile, detail or governor lowers grain counts (grep: only `FX.ground` / `FX.mix` change shapes and clumping, not the count). The gap is also not the cap, it is the 1.6-cover target plus stones sunk into the ground.
2. **Is the gap colour matched? Partly.** The gap is the painted tile (dark base colour with painted stones, blurry up close) multiplied by `gapShade()` = 0x707070 (`build.ts mk`, `grains.ts gapShade`); it is not derived from the stones' colours. Measured (Otsu split of luminance, mean sRGB): owner's screenshot, stones 168/169/164, gaps 66/67/65, ratio 0.40; our render (same view), stones 138/141/138, gaps 62/64/62, ratio 0.45. So the gap is about 40-45 % of the stone brightness and neutral grey for grey gravel: shaded stone in spirit, but with the painted-tile blobs showing, and for warm or dark-based tiles darker/dirtier than the stones' hue.
3. **Options measured.** (a) `?gapmatch`: gap = flat colour, the mean of the grains' own calm palette (x 0.8, as the stones are drawn) x `GAP_K` 0.42 (single-grain and preset grounds; blends untouched). Same stone share, gap about 117/120/116 in the same close-up (Otsu ratio 0.78, but flat gaps pull the stones' dark flecks into the "gap" class, so read the picture, not the ratio). (b) `?grainmax=60000`: lifts the cap; cost below.

## Cap table (placed top-layer grains; covers = stones x footprint / floor; 1.6 is the target)

Interior sizes from tanks.json. "binds" = wanted > 30000. Cover with cap = placedCovers.

| tank | gravel (5.6 mm) | pea (4.2 mm) | blue (4.9 mm) | custom gravel (5.7 mm) |
|---|---|---|---|---|
| 5.5 / 10 gal | 1.6 | 1.6 | 1.6 | 1.6 |
| 20 L | 1.6 | 1.36 (binds) | 1.6 | 1.6 |
| 29 | 1.6 | 1.45 (binds) | 1.6 | 1.6 |
| 40 B | 1.48 (binds) | 0.84 | 1.14 | 1.52 |
| 55 | 1.50 | 0.84 | 1.15 | 1.54 |
| 75 | 1.07 | 0.60 | 0.82 | 1.10 |
| 90 | 1.08 | 0.61 | 0.83 | 1.11 |
| 125 | 0.75 | 0.42 | 0.57 | 0.77 |

Pebbles (12-26 mm custom, solid packed beds) never hit the cap (321 to 3263 grains, cover about 0.9). Full rows (wanted, placed, covers per tank and ground): `data/QA23-gravel/cap-table.json`. Cover 0.75 = 53 % of the floor hidden; 0.42 = 34 %: a 125 gal on pea gravel really is sparse.

## Frame cost of raising the cap (30000 to 60000)

Fresh page per run, order A B B A then an A A A A control, per tank, front and close-up cameras, 240 frames each after 40 warm-up (draw + gl.finish; mean ms and p95):

| tank | A (30k cap) mean / p95 | B (60k) mean / p95 | A/A spread (4 runs) |
|---|---|---|---|
| 75 gal, 43.8k wanted | 5.6-6.1 ms / 26-38 | 8.3-9.5 ms / 47-53 | means 5.7-6.1 |
| 125 gal, 62.7k wanted | 7.4-8.3 ms / 34-57 | 12.6-13.4 ms / 65-91 | means 7.4-8.3 |

About +3 ms (+55 %) on a 75 and +5 ms (+70 %) on a 125, well outside the A/A spread (about 0.4 ms), on a laptop GPU; a phone GPU costs more. Total instance counts include the glass rows: 51.9k to 67.2k (75), 60.5k to 90.5k (125). p50 is not reported as useful: most draws return in about 1 ms (the work lands in the periodic flush), so mean and p95 carry the signal.

## Pictures (`research/screens/QA23/`)
off-close.png, on-close.png (the owner's close-up from above), off-front.png, on-front.png (normal front view). 24 x 12 x 12 in tank, custom light grey gravel, titled with flag and base.

## Measurement record
- Baseline: origin/main b6825147f; benchmarked: the QA23 branch (main plus the flag code). Flag code is off-by-default; the A runs are the shipped path.
- Scene: new default tank (24 x 12 x 12 in, items cleared, custom gravel #b9b9b5 single grain, ground shown) for pictures; perf used 75 gal (48.5 x 18.5 x 21.3 in interior-ish: L 1232 H 540 D 470 mm) and 125 gal (1829 x 559 x 457 mm). Resolution 1280 x 800 css at 1x (pictures 1000 x 700 at 1x). Quality settings: defaults (no FX overrides). Production build with `VITE_GB_HANDLE=1`, `vite preview`.
- Machine: Intel Core Ultra 7 165H, Intel Arc Pro + NVIDIA RTX 500 Ada (laptop), Edge 159 headless, ANGLE d3d11, `scripts/lowprio.ps1`.
- Raw: `data/QA23-gravel/cap-table.json`, `shots.json`, `phone-shot.json`, `perf.json` (every frame time).
- Script and commands: `scripts/qa23-gravel.mjs` (`MODE=shots|perf|jpg`, `URL=http://localhost:5441/`); cap table: `QA23_TABLE=1 npx vitest run test/qa23-cap.table.test.ts`.
- Limitations: one machine, desktop GPU, CPU-side draw + finish in headless; A/A control run, spread above. The Otsu stone/gap split is crude, especially with a flat gap. `?gapmatch` gap colour is not refreshed by a live colour edit (patchLook skips it); reload or rebuild. The phone screenshot is a JPEG at unknown gamma.

## Not validated
Phone GPU cost; other gravels' look under `?gapmatch` (only light grey checked); K 0.42 is a judgement, not a measurement of real gravel shadow; blends are untouched; whether a lower cover target (not the cap) is what Nathan wants.

## Open question for ChatGPT / Nathan
The sparse look is the 1.6-cover design plus tile gaps, not fps. Decide: ship `?gapmatch` as default, raise the cap on big tanks (cost above), or raise the cover target.
