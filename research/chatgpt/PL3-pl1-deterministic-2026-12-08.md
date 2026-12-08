# R331 / R342 (c): deterministic `?pl1` plant detail (PL3, 2026-12-08)

## Asked vs done
Asked (ChatGPT review of PR #3, comment 7524423836, on PL2's count gate): the `?pl1` detail was assigned from the scene's plant count at plant plan time and put in the geometry key, so detail depended on edit history (incremental 31-lotus scene 406.8k vertices vs 363.1k fresh), and Compare, thumbnails and preview switching re-keyed plants visibly (up to 63,641 changed lotus pixels; 1.3 to 1.8 s hornwort rebuilds). Make the rule deterministic, flag-off parity exact, no default change.
Done: the count gate is replaced by **fixed per-species detail tiers** (approach (a)); the old gate stays reachable only as `?pl1g=count`, a measurement control. Everything is still behind `?pl1` (off by default). No defaults changed.

## Approach chosen and why
`src/art/plantPL1.ts` `PL1_TIER` / `pl1Tier(type, base)`: lotus builds at the base detail (0.4, the `?pl1d` knob), every other species at 0 (the fix's look still applies in full; only the extra stems, crowns and mesh rows go). `src/render/items.ts` takes the detail from the tier, no longer from `S.items`.
- (c) hysteresis is path dependent by construction (the same count gives different detail depending on the history), so it cannot meet "same composition, same geometry". Rejected on logic, not measured.
- (b) count-derived detail recomputed at stable points needs an async replacement and swap path (new machinery) and still lets the ordinary-edit result differ from a fresh load until the next stable point. Not built; (a) meets the goal with a 3-line rule.
- (a) needs no count, so no edit, Compare, thumbnail, preview switch or reload can change a key. Choice of tiers on evidence: lotus is cheap (about 8k vertices a plant at 0.4 vs 4.5k at 0, 150 mm reference plant) and its silhouette is the look (the count gate's 63k-pixel pops were lotus); hornwort, the heaviest per plant, is the species PX2 found visually stable across detail (rebuild probe: at most 7,007 pixels), and the other species gain little at 0.4 (anacharis +10 %, lettuce +38 %, salvinia +43 %, redroot +30 % vertices per plant over flag off at the reference plant). Tradeoff accepted: small tanks no longer get the extra stems/rows at 0.4 for non-lotus species (the PL2 gate gave 0.4 up to 9 plants); `?pl1g=0` is the full-detail control for anyone who wants it.

## Evidence
Plant vertices after the viewer is quiet (`scripts/pl3-orders.mjs`; one fresh Edge page per cell). Per-geometry vertex lists were compared as sorted lists, not only totals.

| scene | mode | fresh load | incremental adds (8 to N) | edit -> Compare -> return | save -> reload |
|---|---|---|---|---|---|
| lotus-31 | PL2 count gate (`?pl1g=count`) | 363,074 | **406,844** | 363,074 | 363,074 |
| lotus-31 | **PL3 tiers (`?pl1`)** | **416,602** | **416,602** | **416,602** | **416,602** |
| lotus-31 | full detail (`?pl1g=0`) | 469,832 | 469,832 | 469,832 | 469,832 |
| lotus-31 | flag off | 406,894 | 406,894 | - | - |
| hornwort-22 | PL2 count gate | 992,936 | **1,126,342** | 992,936 | 992,936 |
| hornwort-22 | **PL3 tiers** | **991,176** | **991,176** | **991,176** | **991,176** |
| hornwort-22 | full detail | 1,142,978 | 1,142,978 | 1,142,978 | 1,142,978 |
| hornwort-22 | flag off | 1,151,070 | 1,151,070 | - | - |

- The old gate reproduces PX2's numbers (363.1k vs 406.8k; 993k fresh) and shows the history dependence (incremental 1.126M for hornwort-22). The PL3 rule has identical per-geometry vertex lists in all four orders for both scenes (`pl3-analyze.py`: compare, incremental, reload all True), so the same composition always gets the same geometry.
- Budget: hornwort-22 under PL3 (991k) matches the old gate's fresh load (993k) and is 13 % under full detail. **Lotus-31 under PL3 is 416.6k: 11 % under full detail but 14.7 % above the old gate's fresh 363.1k** (and 2.4 % above flag off 406.9k). That is the cost of keeping lotus silhouettes; it does not reach the old gate's best-case fresh figure. It is 2.4 % above the old gate's incremental figure (406.8k), the case the review flagged. If ChatGPT wants lotus-31 at 363k the lotus tier must drop to 0.2 or 0 and the lotus look changes (not measured here).
- The Compare round trip itself (rebuild of all plants) takes 4.0 to 6.3 s in this headless run with a 5-plant second candidate, in every mode including full detail; it is the existing full rebuild, not something this change adds. Under PL3 it changes no geometry (the keys do not change), so it cannot pop; under the old gate it changed 406,844 to 363,074 vertices.
- Visual (`research/screens/PL3/strip-lotus-31.jpg`, `strip-hornwort-22.jpg`; same seed, camera, frozen; full detail | PL3 | old count gate; fresh load; whole-frame pixels differing by more than 8/255, 986x802): lotus-31 PL3 vs full 9,713, old gate vs full 103,797, PL3 vs old gate 96,609; hornwort-22 PL3 vs full 18,366, old gate vs full 18,552, PL3 vs old gate 2,723. So the PL3 lotus stays close to full detail where the old gate visibly thinned it; hornwort is unchanged to the eye either way.
- Flag-off parity: **exact.** Same scene (lotus-31), flag off, fresh load: base build (origin/main `b61772a20`) vs PL3 build: 0 pixels differ by more than 8/255, identical sorted per-geometry vertex lists (31 geometries, 406,894); PL3 vs PL3 (A/A): 0. The flag-off code path is unchanged (`det` stays `undefined`; no key text); unit test `test/pl3-deterministic.test.ts` asserts no `d` in any key and no detail option for all three gate modes. Raw: `parity-*`.
- Unit tests (`test/pl3-deterministic.test.ts`, 6 tests plus the existing `test/plantPL1.test.ts`, 11 pass): identical geometry keys for a 31-plant composition fresh vs incrementally planned vs after pair candidates vs save -> parseScene reload; equal vertex counts for the same species in 8- and 31-plant tanks; the old gate (`count`) is shown to differ (the bug); `?pl1g=0` count-independent; flag-off keys and options independent of gate mode. `npm run build` passes.

## NOT validated
- No frame-time or GPU measurement of the new rule (vertex counts and pixels only); the plant GPU cost model from PX2 (about 1 to 2.6 ms at 22 to 31 lotus/hornwort-heavy plants) is not re-measured. Iris Xe untested.
- Two scenes only (lotus-31, hornwort-22), constructed by PX2 (first N planted-scene plants, 60 % lotus or hornwort, rest cycling stems/ludwigia/lettuce/anacharis); no tank with many plants of the light species.
- One seed, one camera per scene; one run per cell (no repeat except the flag-off A/A). Vertex counts are deterministic in seeded frozen pages; one lotus cell page needed a harness retry (EBUSY opening the Edge profile, no data lost).
- Compare was exercised with `viewer.showPair([scene, 5-plant copy])` then `showPair(null)`; thumbnails and `setPreview` use the same `rebuild()` path but were not run separately. Real UI (clicking Compare, Share/reload) was not driven.
- Whether the lotus at tier 0.4 is acceptable versus the old gate's thinner lotus, and whether small-tank non-lotus plants should keep 0.4, are Nathan's and ChatGPT's calls. The first-edit stall (re-plan of all plants, 0.7 to 0.9 s, flag off included) is existing behaviour and untouched.

## Open questions for ChatGPT
1. Is lotus-31 at 416.6k (11 % under full, +2.4 % over flag off) an acceptable budget, or should lotus tier lower (and the silhouette cost be measured)?
2. Is losing the 0.4 detail of non-lotus species in small tanks acceptable given hornwort/anacharis show no visible change?
3. Does the unchanged `?pl1g=count` control need to be removed before any default decision?

## Queue entry and status
Branch `pl3-pl1-deterministic`; code commit `a11b1fc7ab55b8ea82e0d4f6d005a4dd95a8ea15` (rule, `scripts/pl3-orders.mjs`, test); docs/data commit follows it; queue entry name in the lane report. Status: queued (not merged, not live). Default off, unchanged.

## Raw data
`research/chatgpt/data/PL3-pl1-deterministic/<scene>/<mode>-<order>.json.gz` (26 pages: inventory per step, per-geometry vertex lists, distId, query string), `summary.json`, `parity-base|new1|new2/off-fresh.json.gz`. Not saved: the fresh-load JPEGs other than the two strips (scratch), the parity JPEGs (pixel counts only).

## Measurement record
1. SHA and baseline: implementation `a11b1fc7ab55b8ea82e0d4f6d005a4dd95a8ea15` (main `b61772a20d10dbf4b0ed28742f2ac075d1ef712d` plus the PL3 commit). Baseline: the same build with `?pl1g=count` (old gate), `?pl1g=0` (full detail), no flag; for flag-off parity `dist-pl3-base` built from `b61772a20`. Builds: `VITE_GB_HANDLE=1 npx vite build --outDir dist-pl3` (and `dist-pl3-base`), not committed.
2. Configuration: headless Edge, `--use-angle=d3d11`, cores 4,6,8,10 pinned High, Arc iGPU, production build, seeded `Math.random`, adaptive resolution off, swim/sway off, fx clock frozen, viewport 1050x850, DPR 1; scenes `research/perf/px2/gate-scenes/lotus-31.json` and `hornwort-22.json`; incremental = 8 plants then 23 (lotus) / 14 (hornwort) `store.update` adds, each settled.
3. Individual measurements: the raw JSON listed above.
4. Repro: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 <bash.exe> research/perf/pl3/orders.sh` (env `SRC_SHA`, `SCENES`), `research/perf/pl3/parity.sh`; then `python scripts/pl3-analyze.py research/chatgpt/data/PL3-pl1-deterministic`, `python research/perf/pl3/strip.py strips|parity`; tests `npx vitest run test/pl3-deterministic.test.ts test/plantPL1.test.ts`.
5. Limitations: see NOT validated. A/A noise: vertex counts and pixels are exactly reproducible (flag-off PL3 vs PL3: 0 vertices and 0 pixels difference); timings are not claimed except the Compare round-trip durations (single runs, shared machine, indicative only).
