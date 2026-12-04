# LM2: plant-light model tuning (R229) writeup, 2026-12-04

Full report: `research/light/lm2-tuning.md`. Predeclared criterion: `research/light/lm2-criterion.md`.

## Asked vs done
Asked (Nathan 2026-12-04, took the recommendation): tune the light model against Seneye in-water readings (primary), Gensou as a cross-check; hold rows out; predeclare success; report downstream changes; queue only if clearly more accurate. Done: evidence tiered; structural cause found (wall mirror-image light flattens the depth falloff and over-reads enclosed tanks); two data-driven values changed (`src/data/lightTune.json`: `wallW` 0.7 -> 0, `led` 1 -> 1.15); tests added; downstream counted. **One predeclared criterion failed** (leave-one-lamp-out).

## Evidence table (median / worst absolute error, before -> after)
| set | n | before | after |
|---|---|---|---|
| primary: Seneye in water (5 lamps) | 20 | 29% / 53% | 15% / 49% |
| held-out water-meter rows, never fitted | 11 | 29% / 58% | 10% / 52% |
| Gensou cross-check | 2 | 61% / 86% | 18% / 32% |
| anecdotal / in air / unstated (not tuned) | 35 | 40% / 82% | 35% / 79% |
| all rows | 68 | 36% / 86% | 31% / 79% |
| leave-one-lamp-out, pooled held-out (primary) | 20 | n/a | **39% / 51% (criterion 25%: NOT met)** |

Per-lamp held-out: SkyLED 3%, HL-3040 17%, ClassicLED 42%, BrightLED 47%, Chihiros 30 43%. The fitted LED multiplier varies 1.15-1.4 across folds; wallW 0 in 4 of 5.

Downstream (40 catalogue light x tank combinations, 24 plants): substrate PAR median x0.71; band changes 24/40; plant gate 81 flips, all gray -> fits; allowed 249 -> 330 of 960. Table in the report.

## Raw data
`research/chatgpt/data/LM2-light-tuning/`: `lm1-reference.json` (every row, tier, source URL, inputs), `lm1-sim.json` (per-row model output with shipped values), `lm2-scan.json` (54 parameter combinations x 4 tiers), `lm2-loo.json` (leave-one-lamp-out folds), `lm2-result.json` (criterion numbers), `lm2-impact.json` (per light x tank, per plant flips). NOT saved: the downloaded aquariumpardata page JSON (readings copied into the reference rows).

## Measurement record
1. Commit: baseline `43212778` (origin/main at start); implementation SHA recorded in the queue entry / review packet.
2. Configuration: not a timing benchmark. Model run via vitest (Node 24, Windows 11), generic fixture, no PAR override, tank sizes per row in `lm1-reference.json` (`sim`); reference readings: Seneye (aquariumpardata.com), JBL, Apogee MQ-510, Gensou, Hagen chart. No GPU or browser involved.
3. Individual measurements: every row in `lm1-sim.json` (`ours`, `expected`, `errPct`), not averages only.
4. Reproduce: `npx vitest run test/lm1-check.test.ts test/lm2-fit.test.ts`; `LM2_SCAN=1 npx vitest run test/lm2-fit.test.ts` for the scan; `LM2_IMPACT=1 npx vitest run test/lm2-impact.test.ts` for the downstream count; rows built by `node scripts/lm2-build-ref.cjs <dir>`.
5. Limitations: the model is deterministic (no noise); the evidence is the limit: 5 Seneye lamps from one site (parfinderaqua.com is its mirror), Seneye lacks a cosine corrector and no Seneye-to-Apogee factor was found (ReefCentral thread 404); assumed tank sizes for open-depth rows; rated-watts uncertainty about +-40% per lamp is not reducible by global parameters; LED multiplier not identified better than +-20%; tuning scan was run once coarsely before the criterion was written (noted in the criterion file).

## Open questions for ChatGPT
1. Is wallW 0 acceptable for the viewer's light map (edge brightening disappears) given the evidence, or should a small nonzero value (0.1: primary 15%, held-out 17%, Gensou 28%) be kept for visual continuity?
2. Is there an independent in-water Seneye or Apogee table for 3+ more lamps to identify the LED multiplier?

## Queue entry and status
Queued via `bash scripts/queue.sh` from branch `claude/stoic-noyce-5ebfde` (merge/live state in `research/chatgpt/current.json` R229). Queued because the held-out and real-tank rows (Apogee Fluval, Gensou) all moved toward the measurements; the failed criterion is disclosed above.
