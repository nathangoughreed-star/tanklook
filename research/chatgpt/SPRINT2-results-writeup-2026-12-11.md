# Sprint 2 results (R351), 2026-12-11

Charter: `research/sprint-2026-12-11/CHARTER.md` (proposal + ChatGPT Revision 1: `research/chatgpt/SPRINT2-proposal-writeup-2026-12-10.md`). Run by Coordinator 39 (lanes FC1 to PL4) and Coordinator 40 (QA24 to QA31, finish). Deadline: weekly reset 2026-12-12 04:00 UTC. Ledgers (outside the repo, in C34's shared notes folder): `C39-sprint2-ledger.md`, `C40-sprint2-ledger.md`.

**Status of this file:** drafted by C40 at ~19:50 UTC, completed at ~01:55 UTC on 12-12 (final queue state below).

## 1. Asked vs done

| Charter item | Asked | Done | Verdict |
|---|---|---|---|
| FC1 fix completeness | 5-8 live R302/R312 fixes, every entry point, gaps as failing tests | Gaps G1 kit swap stale gear, G3 kit swap beats Must-use lock, G4/G4b Guided-sheet owned flags vs gear model, G5 printed plan rows vs total; 7 it + 8 it.fails | Done; G1/G3/G4 fixed by QA19 (3 blocks); G5 open (low) |
| LJ1 live journey | first-use journey + Apply / Undo / Save / reload / Share on live | 60 checks pass on live 5351; no new defect; beginner walkthrough as friction diagnosis | Done |
| DP1 decision packets | top 2-3 owner decisions with pictures | `?fitgear` (split into A picker / B auto gear after ChatGPT 7622152488), CO2 mist look; `?nitrogen` left out (keep off); block 2 smoke | Done; both decisions with Nathan |
| NM1 nitrogen | paired fixtures, units, provenance, verified vs calibrated | Tests + fixtures + writeup, no model change; rec: keep `?nitrogen` OFF | Done; 3 owner items for Nathan (section 5) |
| CH2 challenger | independent re-check of every consequential claim | Block 1 (A1-A6, N1-N7), block 2 (L1-L6, V1-V3, new N1/N2/N3) | Done; drove fix lanes QA19, QA24, QA25, QA28, QA29 |
| PX6 perf (Wave 2) | 1-2 PX4/PX5 candidates, fresh-page ABBA + A/A | trim / tier: no GPU effect beyond A/A noise; fidelity fails lotus31 / mixed8 | Inconclusive; ChatGPT 7625478776 INFO: close |
| Fix lanes | confirmed, authorized defects only; failing test first | QA19 (3 blocks), QA21 (2), QA22 (3), QA24, QA25 (2), QA29, QA31 | Done (see section 2) |
| Nathan's asks during the sprint | R352 card flash, R353 gudgeon ghost fin, R355 sparse gravel, R356 round stalks, R354 rooted plant on no substrate | QA21, QA22, QA23 (2 blocks), PL4; R354 ON HOLD (Nathan) | Done / held |
| Housekeeping found on the way | disk filled to 0 B by leaked screenshot profiles | QA22 b2 (fish-autoshot), QA26 (215 scripts + stale sweep); C: free 134 -> 311 GB | Done |

## 2. What changed for users (default path, live once landed)

| Lane | Change | Evidence |
|---|---|---|
| QA19 | Generic "I have this" owned flag; kit swap keeps Must-use / owned gear; Equipment "Use" on a kit tank asks first (breakNote), one undo | `QA19-owned-and-kit-fixes-writeup-2026-12-11.md`; 974 tests at block 3 |
| QA21 | Animal cards show a neutral placeholder, never an old model's still, while the approved model loads; race fix (look + readiness from one snapshot) | `QA21-card-model-flash-writeup-2026-12-11.md`; live picture `research/screens/QA27/qa21-animals-picker-slow4g-live.jpg` (12 frames, no old still, by eye) |
| QA22 | Flank line on fish without mouth anatomy removed (uMoY.w default 0); 5 models ghost-cleaned | `QA22-ghost-fin-writeup-2026-12-11.md`; `research/screens/QA27/qa22-*-before-vs-live.jpg` |
| QA24 | Marine default total prices the inferred skimmer by size (same path as explicit gear): 16 gal $664 -> $498, 40 gal $826 -> $746, 90 gal $1,247 -> $1,274; freshwater unchanged; example pins: reef $3,673.97 -> $3,664.22, clownnano $1,606.36 -> $1,456.82 (only the skimmer line moves) | `QA24-marine-skimmer-price-writeup-2026-12-11.md`, `data/QA24-skimmer/before-after.json`; live check QA32: skimmer $136, setup $498 on the 15.9 gal 2-ocellaris door tank (`research/screens/QA32/QA24-skimmer-total.png`) |
| QA25 | Kit tank: "I have this" records ownership only (never installs, never asks); "Must use" of a non-kit item asks, Yes leaves the kit in one undo | `QA25-kit-owned-mustuse-writeup-2026-12-11.md` |
| QA29 | Planted tank with zero modeled nitrate rise: "none needed for nitrate" + routine 10 % a week + ammonia note. **Correction (QA32, 02:30 UTC): NOT user-visible.** The rows are drawn only by `attachFullnessTile` (src/ui/fullnessTile.ts), mounted only by `attachSideOverlays`, which nothing in src calls; the Habitat drawer shows no nitrate or water-change text. CH2 N3 was confirmed in the model, not on screen. Surfacing the nitrogen rows in the Habitat drawer is new UI: Nathan's call | `QA29-nitrate-zero-maintenance-writeup-2026-12-11.md`; `research/screens/QA32/` |
| QA31 | Installing a filter of another kind (e.g. hang-on in place of a kit's internal) survives reload; Tech menu product pick now changes the row kind | `QA31-kit-leave-filter-reload-writeup-2026-12-11.md` |

## 3. New behaviour behind flags (all default OFF; defaults change only on Nathan's decision)

| Flag | Lane | What | State |
|---|---|---|---|
| `?propcost` | QA20 (+b2), QA28 | Discover proposal cost shown before Apply, priced by the same `prepareProposal` as Apply; phone chip "$80 -> $886"; cost drawer keeps the idea | experimental (ChatGPT 7624197494) |
| `?fitpick` / `?fitstart` / `?fitgear` | QA30 (split of QA7's `?fitgear`) | A: picker ignores unchosen gear; B: animal door starts a freshwater tank with lid / filter / heater; `?fitgear` = both, every tank kind | waiting on Nathan (A rec yes; B rec freshwater only; marine B held) |
| `?roundstalk` | PL4 | 5-sided tapered stalks for rosette leaves; fewer verts for most presets; ABBA no cost (CPU only) | **REJECTED by Nathan 12-11** on the close-up `research/screens/QA27/pl4-roundstalk-off-vs-on-z4.jpg`: "vastly inferior to the existing method". Stays off; removal of the code awaits his answer |
| `?gapmatch`, `?grainmax=60000` | QA23 (+b2) | Gravel gap colour matched to the stones; higher grain cap | keep off (ChatGPT 7632011174); +3 to +5 ms mean at 75 / 125 gal |
| `?nitrogen` | NM1 | v2 nitrogen numbers | keep off pending calibration |

## 4. Evidence and lane cost

All lanes ran as background `lane` subagents on **Sonnet** (no allow-opus file existed, so the charter's Opus / Fable rows fell back per its own rule). Coordinators: C39 Sonnet, C40 Opus 5.5 (session model; Nathan's rule says Sonnet is the default for coordinators). Subagent tokens are what the harness reported at each report; "n/r" = not recorded by C39.

| Lane | Effort | Wall time | Subagent tokens | Tool calls |
|---|---|---|---|---|
| FC1 | high | 12 min | ~238k | 93 |
| NM1 | high | 9 min | ~186k | 47 |
| LJ1 | medium | 16 min | ~125k | 36 |
| DP1 / b2 | medium | 2.5 min / n/r | ~113k / n/r | 27 / n/r |
| CH2 b1 / b2 | high | 11 min / n/r | ~205k / n/r | 86 / n/r |
| QA19 b1 / b2 / b3 | medium | 9.5 / 4.5 / n/r min | ~107k / ~143k cumulative / n/r | 25 / n/r |
| PX6 | medium | 99 min (95 holding the browser lock) | ~146k | n/r |
| QA20 / b2 | medium | 14 min / n/r | ~132k / n/r | n/r |
| QA21 / b2, QA22 / b2 / b3, QA23 b1, PL4 | medium | n/r | n/r | n/r |
| QA24 (+ requeue fix) | default | 9.4 + 2.6 min | 120k cumulative | 49 |
| QA25 / b2 | default | 2.6 + ~4.6 min | 109k cumulative | 19-21 |
| QA26 b1 / b2 | default | ~25 / ~16 min | 150k / 202k cumulative | 52 / 51 |
| QA27 | default | 31 min | 172k | 107 |
| QA28 (+ requeue fix) | default | 25 + 1 min | 124k cumulative | 71 |
| QA29 | default | 5.5 min | 106k | 27 |
| QA30 | default | 3.6 min | 92k | 25 |
| QA31 | default | 3.7 min | 92k | 24 |
| QA23 b2 (+ conflict fix) | default | ~20 + 1 min | 143k cumulative | 59 |

**Weekly usage (all models):** 65 % at 12-11 01:09 UTC (C38), 69 % at C39 start, 72 % mid-run, 74 % at C40 start (19:15 UTC), 76 % at 19:47 UTC, 76 % at 01:45 UTC on 12-12. Sprint 2 total: about 7 points of the weekly bucket. Fable bucket 4 % -> 8 % (not used by lanes). Paid usage: $0.00. The 93 % step-down and 95 % stop were never close. (C39's ledger clock read ~2-4 h ahead of UTC in its later entries; order is reliable, absolute times are not.)

## 5. Decisions and questions for Nathan (not decided by any AI)

1. `?fitpick` (A) default on? Rec yes. `?fitstart` (B) default on for freshwater? Rec yes; marine B stays held (ChatGPT: skimmer fix addresses one artifact, not marine suitability).
2. CO2 mist look: still dots / mist / denser (default stays off).
3. After leaving a kit, drop the Must-use lock on the old kit filter? (QA19 / QA25 leave it.)
4. `?roundstalk`: REJECTED by Nathan (12-11). Open: remove the code, or leave it off?
5. NM1 owner items: plant uptake rates (0.7 / 0.5 / 0.5x of the research note), an overloaded filter lowering nitrate, tap nitrate >= target treated as failure.
6. R354 rooted plant with no substrate: on hold by Nathan.
7. Gravel: pea gravel hits the 30k grain cap in 21 catalogue tanks under 40 gal (cover 0.83 on the 30 gal breeder vs 1.6 normal); `?grainmax` costs +3 to +5 ms. Likely the cause of R355's sparse look.

## 6. Not validated

- No real phone; 412 px emulation only (QA21, QA28, CH2 V1).
- QA24 sized skimmer prices ($136 / $223 / $329) come from existing catalogue parts, not re-sourced. Remaining flag-off vs flag-on gaps (filter, heater, lid; 90 gal filter $471 vs $119) untested.
- QA25 / QA31: no live click of the confirms; only the Fluval Flex 9 kit.
- QA29: rendered tile not seen (no screenshot; the Browser pane needed an app approval).
- QA26: 4 of 215 converted scripts executed; a hard kill on Windows leaves the profile until the next sweep.
- QA23: no picture of a tank where the cap binds; K = 0.42 is a judgement.
- QA30: no live browser; land / mixed doors only "unchanged"; saved project checked at parse level.
- LJ1 / CH2 L1: Save + Share in a fresh profile and the false "unsaved" prompt.
- PX6: lotus31 pacing signal 2 of 3 reps (misses the rule).

## 7. Open questions for ChatGPT

1. QA24: no-tech marine tanks over 60 gal infer a hang-on skimmer, never in-sump. Right default? And which is right for a 90 gal: the $471 flag-off filter or the $119 flag-on hang-on?
2. QA31: picking a product of another kind in the Tech menu now changes the row kind. Acceptable, or should the Tech menu refuse cross-kind picks?
3. QA29: should the routine 10 % be a headline figure beside the nitrate-only row?
4. QA28: the phone chip drops "now" and the deltas (they live in the tooltip and drawer). Enough?
5. FC1 G5 (printed plan rows vs total): fix now or with the print rework?

## Raw data

- `research/chatgpt/data/QA24-skimmer/before-after.json`
- `research/chatgpt/data/QA23-gravel/` (cap-table.json, perf.json, shots.json, phone-shot.json, cap-by-grain.json, block2-backings-light.json, block2-backings-dark.json)
- `research/chatgpt/data/PL4-stalks/` (perf-ab-raw.json, scenes)
- `research/chatgpt/data/PX6-perf/` (GPU runs)
- `research/screens/CH2/`, `research/screens/QA27/`, `research/screens/QA28/`, `research/screens/QA23/block2-*`
- NOT saved in the repo: per-lane token figures beyond the table (harness reports only); C39's usage readings between 15:13 and 19:15.

## Final queue state

State at 01:50 UTC 12-12: origin/main = live = build 5482.

| Entry | Lane | State |
|---|---|---|
| dp1b, pl4, qa22, qa21b, qa23, ch2b, qa22b, qa22c | C39 lanes | landed before C40 (build 5447) |
| QA25 b1 / b2 | kit own / Must-use | live |
| QA30 | fitgear split | live (flags off) |
| QA29 | nitrate-zero wording | live |
| QA31 | cross-kind filter reload | live |
| QA26 b1 | profile helper, 215 scripts | live |
| QA27 | pictures | live (docs) |
| QA24 | marine skimmer price | failed once (example pins), fixed, live |
| QA28 | `?propcost` phone | failed once (test used node:fs), fixed, live; flag-off markup no longer covered by a test |
| QA23 b2 | gravel verify | failed once (conflict), fixed, live |
| QA26 b2 | owned profile root + lease (ChatGPT 7636970896 High) | failed once on Linux CI (adopted pid not reaped after an unlocked dir delete; zombie pids), fixed, landed 2e046ce5f before 04:00 |

**ChatGPT reviews received during C40:** 7632011174 (DP1 + CH2 + QA23, ACTION, acted on: QA24 scope, QA25 b2, QA29, QA30, QA23 b2), 7636970896 (QA26, ACTION, acted on: QA26 b2). No review yet for QA22, PL4 (watchers timed out after 240 min; PL4 moot after Nathan's rejection), QA24, QA25, QA28, QA29, QA30, QA31 (packets submitted; QA24 / QA28 packets follow this writeup).

**Tooling note:** `scripts/dep-watch.mjs queue --entry` timed out twice (QA24, QA26 b2) although both entries landed: it does not detect a landing. Fix before relying on it.

**Coordinator note:** C40's landing watcher on QA24 timed out instead of firing when the entry landed, so C40 sat idle ~22:45-01:45 UTC; nothing was lost (all entries landed by themselves), but the final writeup and summary came ~3 h later than they could have.
