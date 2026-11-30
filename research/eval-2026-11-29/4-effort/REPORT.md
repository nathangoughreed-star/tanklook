# Eval 4: effort vs value (2026-11-29)

Sonnet subagent, about 150k tokens. Areas are assigned by path and keyword, so the split is rough.

## Conclusions
- **Where effort went.** 1,620 non-merge commits since 10-30. Fish pipeline 445 (27%), UI shell and front door 286 (18%), research/docs 270 (17%), render/visual 258 (16%), plants/hardscape 104 (6%), tests 86, gear/prices 47 (3%), engine/verdict 29 (2%), perf/load 18 (1%).
- **Trend.** W0-W2 (10-30 to 11-19) went to the UI rebuild and render. From about 11-20 it swung to fish: 0 commits in W1, 287 in W3, 100 in the 3 days of W4. Engine and perf stay near 1-2%.
- **Requests.** Of 214 R-rows (keyword parse, approximate): about 140 live, 41 in progress, 4 merged-not-live, 3 waiting on Nathan, 4 not started, 22 unclear.
- **Churn.** About 73 commits (4.5%) have redo/revert/re-bless/again in the subject. Fish 24 (sheet redos, a reverted colour-form path, FishBase redo), UI 18, render 11 (including three calibration re-blesses for one bristlenose). The anemone lock bump shows art changes moving engine locks.
- **Strategy.** Tier 1 landed: FD units 1-2, HV units 1 and 2.3, BR2. AR, native, herps, R98, R149 and R159 together got under 2% of effort. The real overspend is fish roster growth. Fable said pause after b8; Nathan chose "no pause" on 11-26. Since 11-26, fish batches b9-b11 have 52 commits and FD/HV/BR have 25.
- **Half-finished.** `?ui=1` and the old UI are deleted, but stale comments and a "moves here in shell step N" placeholder remain. `?glbfish`, `?glball` and `?gen` flags (no-lane E-GEN) are still in the code; Plan RR is docs-only. HANDOFF.md has about 50 lane sections, mostly 11-11 to 11-18 and stale. 45 untracked prompts/ files; zero commits found for EF3, GR1, GR3, GR4, AD, CG, GX (matched on subject prefixes only).
- **Stop or freeze.** Fish batches b12+ until a size gate exists; the GLB flags; AR/herp/AD/LB/GR prompts; further render work (RR); art-driven oracle re-blesses.
- **Under-invested.** HV/engine; perf and first load (EF3, `sw.js` cache-first, size gate); cold-visitor verification; BR phase 0 and reactions; the deals sweep.

## Commits per week
W0 10/30-11/5, W1 11/6-11/12, W2 11/13-11/19, W3 11/20-11/26, W4 11/27-11/29.

| Area | W0 | W1 | W2 | W3 | W4 |
|---|---|---|---|---|---|
| Fish | 1 | 0 | 57 | 287 | 100 |
| UI | 31 | 49 | 151 | 34 | 21 |
| Render | 23 | 62 | 90 | 29 | 54 |
| Docs | 20 | 43 | 126 | 32 | 49 |
| Plants | 9 | 9 | 25 | 33 | 28 |
| Tests | 13 | 19 | 29 | 11 | 14 |
| Gear | 8 | 4 | 25 | 5 | 5 |
| Engine | 0 | 2 | 9 | 8 | 10 |
| Perf | 1 | 3 | 3 | 3 | 8 |

## Lines changed per week (thousands)
Fish lines are inflated by generated spec and anatomy json; use commits.

| Area | W0 | W1 | W2 | W3 | W4 |
|---|---|---|---|---|---|
| Fish | 0.4 | 0 | 7.7 | 232 | 88 |
| UI | 9.6 | 9.2 | 21.7 | 1.4 | 0.8 |
| Render | 4.1 | 10.2 | 11.6 | 2.8 | 6.2 |
| Engine | 0 | 0.2 | 0.4 | 0.8 | 0.4 |

## Against the 11-25 strategy
| Item | Since 10-30 | Since 11-26 (of 381) |
|---|---|---|
| FD/HV/BR lanes | 43 | 25 (7%) |
| Fish batches b9-b11 | 67 | 52 (14%) |
| Colour forms, albino, R147 | 17 | 3 |
| Herps | 12 | 2 |
| AR, TWA, native | 3 | 0 |
| R98 / R149 / R159 | 3 / 1 / 0 | 0 |

## Caveats
Area split by path and keyword; request statuses are not structured in the file; flags found by grep, not run-time; prompt-to-lane matching by commit-subject prefix only.
