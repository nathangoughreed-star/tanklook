# Lost-work audit, 2026-12-02 (read-only; nothing merged, deleted or queued)

Method: 924 local branches (non-ready/failed) and 61 remote backup/* branches. For each: `git cherry` (patch-equal commits), then a content check (share of the branch's added lines found verbatim in main's file, share of its new identifiers found anywhere in main, and whether files it adds exist on main). Heuristic: a branch whose features were rewritten after landing can read low, so "ON MAIN" below means "feature present, lines refactored"; the REAL rows were each spot-checked by name. origin/main = build 3897 at audit time.
Skipped as owned elsewhere: failed/ and ready/ entries and the local branches of R242, SX1, R156, R230, R253/R259, SD1, SD2, S2c, TV1, OM1, SQ1, FA1, MG4, GB1.

## Counts
- Local branches with patch-unique commits: 204 (of 924). Owned (skipped): about 30. 17 are copies of one "stonecap" commit (Oct 28; stonecap.ts is on main) = ON MAIN. About 55 more are Oct-Nov feature branches with 85%+ of their lines on main, or only modified files and all new files on main = ON MAIN.
- Remote backup/2026-11-30/* (61): 21 are empty or only generated shots/pyc (NOISE), 28 are 85%+ on main or only image/pyc differences (ON MAIN), 12 hold something not on main (rows below). Local backup/* (6): 4 are on main (about 90% lines; only fin-check PNGs absent), 2 are R147 colour-form work (deliberately paused).
- Dirty worktrees (20): 16 NOISE (galleryLooks.json, trail-after.json, speeds.txt, lm1-sim.json, hv-pair-severity.md, CRLF-only items.ts), 2 owned (gb1-goby, om1-pre-b), 2 REAL (below).
- **REAL, NOT ON MAIN: 11 items (3 need a decision from Nathan, the rest are small).**

## REAL, NOT ON MAIN
| Item | What the work is | Req | Verdict | Proposed action |
|---|---|---|---|---|
| c29-r267 | request row R267 (delete pre-build-B fish models). Not in main's requests.md | R267 | REAL (docs) | queue the row with ship.sh (OM1 branch may also carry it: check first) |
| c29-r269 | request row R269 (stock photos of 10 tank setups). Not on main | R269 | REAL (docs) | ship the row |
| worktree-elegant-cooking-bubble | R269 SP1: 10 stock photos at 1920x1080, scene JSON, plan.md, shots script, sheet.py. Unqueued, not in the owned list | R269 | REAL | ask the owner chat to finish and queue; do not delete the worktree |
| claude/charming-fermi-673043 | R195 row "saturated red-orange rendered red (flame angel hue)". Main's R195 is a different row (harlequin rasbora too orange): id collision | R195 | REAL (docs) | renumber the row and add it |
| worktree-agent-a6881fed59aed96f9 | WIP R261/R262 crawler belly priority at rest and crawl (crawlSim, behaviorRestFlag test, belly debug). Marked not finished | R261, R262 | REAL, unfinished | coordinator decides: assign a lane to finish, or archive deliberately. Overlaps S2c's crawlSim |
| .claude/worktrees/confident-williamson-a08c02 (bh3-clip, uncommitted) | undSim.ts: carry the clip height with the sand skin so an unbury ends on the surface (fl2 - fl). tailSim.ts: R253 line "vertical part of the avoidance steer is slower" plus NOPUSH/NOAV/NOBW/NOB0 debug toggles and a peacock-gudgeon trace (junk). The 6 research/behavior/s2 JSON files are regenerated NOISE | R253 | REAL (undSim fix, R253 line), debug toggles are junk | give the two real hunks to the R253/R259 owner; do not commit the toggles |
| ecstatic-dirac-2c45e9 worktree + stash@{0} fn1tmp | scripts/fn1-shots.mjs: adds `${opt('pre','')}` hook before the shot. Same one-line change in both. Not on main | FN1 | REAL (tiny) | ship.sh the one line, then drop the stash |
| claude/pf1-frame-rate-bd6c54 + backup/2026-11-30/ecstatic-dirac-2c45e9 | PF1 fish LOD work: coarseBody/coarseOf, __fishLod hook in fish3d.ts, research/perf ablod.js, hid.js, pf1-baseline.md and HANDOFF state. Identical content in both | PF1 | REAL | a lane re-checks against current fish3d.ts and ports or closes PF1 with a note |
| claude/fp1-fish-fix-port-07235e | R220(a): bristlenose refresh prompt, one file (research/fish-sheets/prompts/bristlenose-r220-5row.md). Absent on main | R220 | REAL (docs) | ship.sh the file if R220 is still open |
| mg1-prototype-reference | MG1 breathing shader prototype (breath.ts, gills1Scene.ts, setBreathing). "Reference only, not queued" | MG1 | REAL, parked on purpose | keep branch; confirm with Nathan whether MG1 is still wanted |
| rr3-refs | RR3 candidate room reference photos list (refs.md), unreviewed | RR3 | REAL (docs) | ship as research, or Nathan reviews first |
| claude/fervent-agnesi-dabc03, claude/color-types, backup/fervent-agnesi-R147-pre-rebase, backup/2026-11-30/fervent-agnesi-dabc03 | R147 colour forms: f1 five-row prompts, refs, formLooks tests, FormLookEntry, ~120 art files | R147 | REAL, paused on purpose ("no colour forms yet", Nathan 11-27) | keep; do not queue *-f1-gen |

## Unsure, needs a human glance (superseded or experimental, not on main)
| Item | What | Verdict | Action |
|---|---|---|---|
| enclosure, backup/Glass-Box-enclosure | Oct 16 equipment-piece items (heater, HOB filter, nozzle, light bar) as src/scene/equipment.ts + render/equipment.ts. Not on main; later kit lanes (KA/KB/KC) likely replaced it | probably superseded | Nathan or coordinator: confirm EN lane is closed |
| sb2, backup/sb2 | Oct 21 source combining (combine-sources.ts). Main has source-combine.mjs instead | probably superseded | archive |
| wizard | Oct 19 DS lane wizard.ts. wizard.ts is not on main; lane closed "expected-cost number on main" | probably superseded | archive |
| claude/labelmap-build-8b4a9b | Nov 22 gourami label-map scripts (fish-labelmap.py, e5-seg4/score4). Not on main | experiment, method later replaced by 3-view sheets | archive |
| backup/Glass-Box-python, -spider, -tarantula | snake-lab.html, spider-lab.html, tarantula-lab.html sandboxes | experiments | keep if the arthropod/snake models still matter |
| claude/wonderful-benz-07dd5e, gs2-solver | GS2 discussion mocks mock.html, mock2.html (the solver itself is on main) | design mocks | archive |
| su, backup/su | test/_probe/*.test.ts probe scripts ("preserve untracked test probes") | scratch | archive |
| backup/s165 | research/q2-shallow-tray.svg kuhli tank diagram | docs | ship if Q2 answer is wanted |
| backup/unruffled-pike | research/fish-specs/lionfishb.json; the lionfish build failed in b11 | failed attempt | archive |
| backup/keen-ishizaka, backup/priceless-gould | scratch/pm1 hood scripts, scratch cov/base | scratch | archive |
| backup/Glass-Box-coord | lane briefs (prompts/lane-BG1, SD1, SV1 ...) and model-sheet jpgs; HANDOFF edits | docs, mostly stale | grep prompts/ for any lane brief still unique |
| backup/c26b | research/calib/tables/v4-notes.json | data | archive |
| claude/species-backup-mine, claude/elegant-yonath (ab9.test.ts), min-comfort-reason, px, ui2-new-tank-menu | small Oct-Nov UI/species changes, files modified later on main | ON MAIN (refactored) | none |
| gv1-guided-shell, gv5-look-after-stocking | Guided v1 stepper and "look for this tank" | ON MAIN then retired by VD5 on purpose | none |
| a3-candidate | arthropod polish, labelled superseded | superseded | none |

## ON MAIN or NOISE (no action)
- All claude/* branches of Oct 27 - Nov 26 not listed above (AB*, PL*, SP1, GS*, VD*, OG1/LB1, FS1, HB1, WS*, R91 ...): 85%+ of lines on main, or only modified files with every new file on main.
- stonecap family (17 identical branches, e.g. admiring-banach, zen-shirley): stonecap.ts and its items.ts use are on main.
- c28-r249, c28-r257, c28-r258: rows R249, R247, R256, R257, R258 are on main.
- backup/2026-11-30/*: 21 empty or generated-only; calib-v4-notes, compassionate-thompson, heuristic-jang, price-sweep-*, wonderful-benz, objective-curran, musing-mestorf, practical-poitras, s228, vf2b-base and others 85-100% on main. *.pyc backups (brave-bhaskara, kind-bhabha, quirky-wing, glbfish-e5 ...) are committed bytecode = NOISE.
- Worktrees: distracted-williams-398418 (now 6 files, regenerated behavior-measure JSON), agent-a* (galleryLooks.json, trail-after.json), ev4-verdict (lm1-sim.json), jovial-shaw and Glass-Box-fable (R88 speeds.txt, 2-line jitter), quizzical-gould (hv-pair-severity.md regenerated report), wizardly-euler-ffdafa (items.ts differs by line endings only), vibrant-spence, Glass-Box-cherryclaws (galleryLooks.json), shared folder (source-baseline.json, source-coverage.md: regenerated by the source scripts, not checked here).
- stash@{1} autostash (2026-10-19): plant3d mushroom sphere, betta in starters, items.ts: all already on main. Safe to drop.
- stash@{0} fn1tmp: see ecstatic-dirac row.

## Caveats
Owned lanes were not examined. The content test cannot prove a rewritten feature is complete; the REAL rows are the ones where a named file, function or row is absent from main.
