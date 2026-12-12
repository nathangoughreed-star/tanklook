# QA33: nitrate and water-change rows in the Habitat drawer (`?nitrate`) and the three NM1 owner items (lane QA33, 2026-12-12)

Base: origin/main `4d9a97c51` (build after C41's 12-12 answers). Authorized by Nathan 12-12, recorded in `research/decisions.md` and `research/requests.md` R357 (part 1) and R358 (part 2).

## Asked vs done

| Ask | Done |
|---|---|
| R357: add the nitrate and water-change rows to the Habitat drawer behind an OFF flag; Nathan dogfoods and decides keep or drop | New flag `?nitrate` (default OFF). With it on the drawer gets a "Nitrate and water changes" block: the nitrate-only water change row, the modeled rise line and the rough-figures caveat. Flag off: DOM identical to before (pinned test). |
| Reuse the tile's data and copy, incl. the QA29 planted-tank wording | Same `waterChangeText` the tile used: "none needed for nitrate" + routine 10 % a week + the ammonia note. The rise line and caveat are the tile's own words (rise line moved into one shared helper `nitrateRiseLine`; the tile still prints the same text). |
| Decide which nitrogen path; do not turn `?nitrogen` on | The block reads `stockingMemo(S).nitrogen`, the same object the tile read and every other screen reads. It follows `?nitrogen`: the OLD nitrogen model by default, the B-18 model only when `?nitrogen` is also on. `?nitrate` never turns `?nitrogen` on (test). |
| Tests: flag off identical; flag on for planted, unplanted, marine | `test/qa33-habitat-nitrate-rows.test.ts`, 17 tests (below). |
| Screenshots flag off vs on, desktop and 412 px wide | 12 pictures in `research/screens/QA33/` (3 tanks x off/on x desktop/412 px). |
| R358 (1): keep plant rates, record the haircut | Recorded in `src/data/provenance.ts` (`RATE_100G` row, basis now `conservative-default`) and the `nitrogen.ts` header comment. No numeric change (test pins one stem plant's uptake). |
| R358 (2): overloaded-filter caveat on the water-change copy, only when the filter bar is over 100 % | `waterChangeText` appends "The filter is over its limit here: unprocessed ammonia is shown separately and is not counted in the water-change figure." when `?nitrogen` is on and `ammoniaPercent > 100`. Applies to every state of the line (routine, high, failure, source-limited, zero). |
| R358 (3): separate "source-limited" state, never failure, never Infinity | `waterChangeState` returns `state: 'source-limited'` (`uncappedPct 0`, finite) when tap nitrate is at or above the target and the weekly rise is 0, `?nitrogen` on only. Copy: "your tap water is already at or above the target; this stock adds no nitrate". Summary raises no nitrate caution for it. A stock that DOES add nitrate keeps `failure` / `why: 'tap'` / Infinity (the old rule), so no stock is hidden behind it. |

## Flag table

| Flag | Default | Window override | Where | What it changes |
|---|---|---|---|---|
| `?nitrate` (`src/scene/nitrateFlag.ts`; `0` / `off` / `false` are off) | OFF | `window.__nitrate = true/false` | Habitat drawer (`src/shell/drawers.tsx` via `HabitatView.nitrate` in `src/shell/logic/checks.ts`) | Adds the nitrate block. Absent otherwise: no key on the view, no DOM. |
| `?nitrogen` (existing, unchanged, still OFF) | OFF | `__nitrogenSet(true)` | `src/scene/nitrogen.ts` and the copy | R358 items 2 and 3 only act when it is on. With it off nothing in them changes (parity tests pass). |

Behind `?nitrate` alone (the default nitrogen model) items 2 and 3 do not show: the overload caveat and the source-limited state are `?nitrogen`-only, as Nathan's R358 says.

## Pictures

Real app (local production build `dist/`, scripted headless Chrome, fresh profile, scene preloaded from a house example, drawer opened by clicking the Habitat chip). Folder `research/screens/QA33/`, name `<tank>-<off|on>-<desktop|412>.png`; tanks: `planted` (iwagumi example, modeled rise exactly 0), `unplanted` (betta example with its plants removed), `marine` (reef example).

What "on" shows (same text on desktop and 412 px):

| Tank | Row value | Rise line |
|---|---|---|
| planted | none needed for nitrate (+ nitrate-only note, routine 10 % a week, ammonia is a separate line) | Modeled nitrate rise from the animals: 0 mg N/L a week (the plants take it). |
| unplanted | 14% a week | Nitrate rises about 1.3 mg N/L a week. |
| marine | 19% a week | Nitrate rises about 1.8 mg N/L a week. |

Desktop shots are the 340 px drawer column; the 412 px shots are the full-width drawer at 412 px (mobile emulation, tall viewport so the whole drawer shows). The block sits under the bars and the water notes, above "By topic". Off pictures have no block. `research/screens/QA33/rows.json` holds the block text read from the page and any console errors (none).

## Tests

All run with `npx vitest run <files>` (never the full suite):

- `test/qa33-habitat-nitrate-rows.test.ts`: 17 tests. Flag reads the URL, default off, `0` / `off` / `false` off, window override; `?nitrate` leaves `?nitrogen` off; **flag off: the serialised Habitat DOM of all four fixtures equals `test/fixtures/qa33/habitat-off.json`, recorded from the code BEFORE the change** (and the view has no `nitrate` key); flag on: removing the nitrate block gives exactly the same DOM as before (so nothing else moved) for planted (zero rise), planted (nonzero rise), unplanted and marine; the block text equals the engine's `waterChangeText`; QA29 wording on the zero-rise planted tank; no block for an empty tank or a dry one; the drawer caveat is the tile's caveat word for word.
- `test/qa33-nm2-nitrogen.test.ts`: 12 tests. Written first: 7 failed on the old code (source-limited state, copy, summary, overload caveat x2, provenance record), the other 5 pin what must NOT change (flag off still failure / Infinity, a stock that adds nitrate keeps failure, caveat absent at 100 % and flag off, the plant rates).
- Existing files re-run and passing: qa29-nitrate-zero, nitrogen, nitrogenLabels, nitrogenV2 (parity-off pins), nitrogenPaired, ch2-challenge, ch2b-challenge, habitat, habitatNotes, fullnessTile, evidenceNotes, shellChecks, stockSummary, ev1-examples-green, sx1Why, sx1Brief, hvNoRedAudit, sources, provenanceTankmin, qa7-fitgear, hvMethodPage: 22 files, 230 tests pass (includes the two new files).
- `npm run build` passes.

## Files

`src/scene/nitrateFlag.ts` (new), `src/shell/drawers.tsx`, `src/shell/logic/checks.ts`, `src/ui/logic/habitat.ts` (`nitrateView`, `nitrateRiseLine`, `NITROGEN_CAVEAT`, overload caveat, source-limited copy), `src/ui/fullnessTile.ts` (rise line via the shared helper; output unchanged), `src/scene/nitrogen.ts` (state, comment), `src/data/provenance.ts`, tests and fixture above, `test/helpers/qa33Fixtures.ts`, `scripts/qa33-shots.mjs`, pictures.

## Findings along the way

- `stockingMemo`'s cache key has no `?nitrogen` flag in it. In a page the flag is fixed for the whole load, so nothing breaks; only a test that flips the flag on the same tank sees the other state's cached numbers. The new test avoids it with a fresh tap value. Not changed.
- The nitrate-only copy talks about the 40 ppm freshwater hobby target and cites Camargo et al. on freshwater animals. The marine block shows the same words from the same engine numbers. Reef keepers aim far lower than 40 ppm, so the marine line is a model output in freshwater terms, not reef advice (see not validated).
- A source-limited stock gets `waterChangePct 0`, so the weekly schedule falls to the routine 10 % floor, not to a failure and not to 100 %.

## What was NOT validated

- No aquarium measurement; no calibration of any nitrogen number (unchanged from NM1).
- Marine: the drawer block is shown for marine tanks as asked, but the 40 ppm target, the Camargo sentence and the freshwater-style 10 % routine floor were not reviewed for reef or marine fish-only tanks. Nathan's dogfood is the check; a marine wording pass is a separate decision.
- The pictures are of three tanks built from house examples (one with its plants stripped), not a sweep. Real user tanks with a filter marked over 100 % were not photographed (the overload caveat is `?nitrogen`-only, covered by tests, not by a picture). The source-limited copy is covered by tests, not by a picture.
- The `?nitrogen` flag-on UI was not screenshotted.
- Item 1 (rates) is a record only: nothing was re-derived, no sensitivity re-run (NM1 section 3 stands: no effect at x0.5, large only below x0.29).
- Mobile: only the 412 px emulated width was captured (Chrome mobile emulation), not a real phone.

## Open questions

- Nathan: keep or drop `?nitrate` after dogfooding (his call, per R357). If kept: make it the default for freshwater only first, or all tanks? Marine wording?
- Whether to put the overload caveat and source-limited state on the default nitrogen path too (not asked; both are `?nitrogen`-only today).

## Measurement record

Nothing was benchmarked or timed. The pictures are screenshots of a local production build, not measurements. Build: origin/main `4d9a97c51` plus this change. Browser: Google Chrome headless (`C:/Program Files/Google/Chrome/Application/chrome.exe`), fresh profile, 1400 x 1500 and 412 x 2300 viewports. Reproduce: `npm run build`, then `SCENES_JSON=<scene-file-text json> powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa33-shots.mjs` (takes the `%TEMP%/gb-browser-c38.lock` browser lock; the SCENES file maps planted / unplanted / marine to scene file text; it was made from the house examples iwagumi, betta without plants, reef).

## Raw data

`research/screens/QA33/rows.json` (block text per picture, console messages). Not saved: the scene JSON used by the shots script (regenerable from `src/examples/scenes.ts`).

## Queue and status

Queued as a ready branch through `scripts/queue.sh` (entry name in the lane's final reply). Status: queued (not yet merged, not yet live). Nothing is on by default: `?nitrate` and `?nitrogen` are both off, so live behavior is unchanged until Nathan opens a link with the flag.
