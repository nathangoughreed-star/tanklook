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

---

# Block 2 (2026-12-11): final K, live colour / undo / reload, cap by grain and footprint, fixed-count backings

Asked (ChatGPT, PR #3 comment 7632011174): keep both flags off; verify the final K=0.42 and live colour edits, undo and reload; compare backings at fixed grain count; the cap depends on grain size and footprint, and pea gravel already hits it in some tanks below 40 gal. Both flags stay OFF, no default change.

## 1. Tests at the final K = 0.42
`npx vitest run test/gapmatch.test.ts`: 4 of 4 pass (3 from block 1, now run at K 0.42, plus the new one below). Nothing was red.

## 2. Live colour edit, Undo, reload (flag on)
New unit test (same file) drives the real `Store`: edit the custom gravel colour, then check
- the gap colour changes (`gapMatchColour`) and `envKey` changes, so a 3D-gravel tank is REBUILT on a colour edit (the in-place `patchLook` path is not used for 3D grains, and it skips the flat gap on purpose);
- `undo()` restores the old gap colour and the old `envKey`; `redo()` returns the new one;
- save/load (`parseScene` of the JSON) and the share-link round trip (`shareHash` / `readShare`) keep the substrate, so the gap colour is identical after reload;
- flag off: `gapMatchColour` is null again on the same scene.
Correction to block 1's limitation note: a live colour edit DOES refresh the gap (by rebuild); that sentence in "Measurement record" is out of date. Not covered by unit test: the pixels after the rebuild.

## 3. Cap by grain size and footprint (every catalogue tank x 5 gravels)
Cap 30000, target 1.6 covers. Per gravel, the largest floor that does not bind (1.6 x area / grain footprint = 30000): gravel 5.6 mm 578 sq in; black 5.3 mm 508; blue 4.9 mm 442; custom gravel 5.7 mm 593; **pea 4.2 mm 325 sq in** (grains per sq in at 1.6 covers: 92 for pea, 52 for gravel). Footprint, not gallons, decides it: a 30 gal breeder (623 sq in floor) binds on every gravel, so do the 40 gal breeder, 55 gal and 60 gal.
146 catalogue tanks x 5 gravels = 730 rows; 273 bind. Binding rows in tanks under 40 gal rated:

| tank (floor sq in) | pea 4.2 mm covers | other gravels that bind |
|---|---|---|
| 20 gal long g20l (383) | 1.36 | none |
| 29 gal g29 (358) | 1.45 | none |
| 30 gal breeder g30b (623) | 0.84 | gravel 1.48, blue 1.14, black 1.30, custom 1.52 |
| 37 gal g37 (369) | 1.41 | none |
| Zoo Med axolotl 26.6 gal (627) | 0.83 | gravel 1.47, blue 1.13, black 1.30, custom 1.51 |
| 36 gal bow bow36 (415) | 1.25 | none |
| 35 gal hex hex35 (404) | 1.29 | none |
| 14 more small catalogue tanks (18 to 35.6 gal) | 1.0 to 1.55 | blue on a few (1.36 to 1.55) |

So ChatGPT is right: **pea gravel binds in 21 tanks under 40 gal (lowest cover 0.83: the 30 gal breeder and the axolotl tank)**; 73 of 146 catalogue tanks bind on pea in total. 1.4 covers is about 75 % of the floor hidden, 0.84 about 57 %. Other gravels bind under 40 gal only on wide 26 to 30 gal floors (2 rows gravel, 9 blue, 5 black, 2 custom).
Pebbles (12-26 mm) are solid packed beds and never bind (block 1). Covers for binding rows use the real placer (`grainMeshes`). Raw: `data/QA23-gravel/cap-by-grain.json` (grades, all 273 binding rows); script `test/qa23-cap-by-grain.table.test.ts` (`QA23_TABLE=1 npx vitest run test/qa23-cap-by-grain.table.test.ts`).

## 4. Backings at a fixed grain count (`research/screens/QA23/`)
Same scene, same grains: 24 x 12 x 12 in tank, close view from above, 27102 grain instances in all four (identical with the flag off and on; the flag changes only the colour under the grains). Cropped 700 x 440, labelled in the picture. Production build (`VITE_GB_HANDLE=1 npm run build`, `vite preview`), headless Edge.

| picture | gravel | flag | stone / gap mean sRGB (Otsu) | gap / stone |
|---|---|---|---|---|
| `block2-light-off.png` | #b9b9b5 | off (painted tile x 0x707070) | 138 / 62 | 0.45 |
| `block2-light-on.png` | #b9b9b5 | on (flat, mean x 0.42) | 150 / 117 | 0.78 |
| `block2-dark-off.png` | #5b4a3a | off | 75 / 38 | 0.54 |
| `block2-dark-on.png` | #5b4a3a | on | 83 / 63 | 0.76 |

Light gravel: off shows near-black gaps with painted tile blobs between stones; on shows a flat mid-grey. Dark brown gravel: on gives a brown matched to the stones instead of near-black. The Otsu ratio is crude with a flat gap (read the pictures). The soft round blobs are the glass-row grains, present in both flags. Raw: `data/QA23-gravel/block2-backings-light.json`, `block2-backings-dark.json`; script `scripts/qa23-gravel.mjs MODE=backings` (ONLY=light|dark). A first attempt on the vite DEV server gave a blank frame for light-on in headless Edge only (the same view renders fine in the app's own browser pane and in the production build); not chased, so the pictures are from the production build.

## Not validated (block 2)
Pixels after a live colour edit or undo (unit level only); only 2 gravel colours, one tank, close view; no third backing tried; K 0.42 remains a judgement; no perf runs (none asked); the dev-server blank-frame cause; no picture of a tank where the cap binds (pictures are the default 24 in tank at 1.6 covers), so whether 0.84 covers on a breeder looks sparse is unseen.
