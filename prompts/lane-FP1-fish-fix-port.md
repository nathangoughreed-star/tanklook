# Lane FP1: port the two unmerged fish fix branches (R218)

Nathan 2026-11-29 approved ("Yes, start it") after C26's sweep found two fish-fix branches from 2026-11-26 that never reached main. Live fish still draw with the pre-fix models (ocellaris live as `ocellarisb`).

Read first: `research/fish-sheets/PIPELINE.md` (the runbook), the "Fish models" rules in CLAUDE.md, `research/fish-model-sheet-method.md`, and `research/fish-sheets/lessons.json` (the lesson ratchet, merged 2026-11-29 in eab676a3: `fish-build.py` stamps applied lessons, `fish-gate.py --live` lists each live fish's missing lessons). Grep HANDOFF.md by section; never read it whole.

## Source branches (both backed up on GitHub; port from them, never merge them whole)
1. `claude/ocellaris-b7-fix` (61fd03b7, 4 commits): ocellaris pectoral polygon wraps the rim and fringe, fins opaque, amber eye, dorsal-notch spines erased, wider chin ramp; cutout fixes (no masked paste, colour bleed, colour kept under alpha 0, faint outline on pale fin edges); b7 catch-up rebuild of the 20 other b7 live fish (soft root band, clean fin edges), autosat, bristlenose eye 1.5x; fin-opacity photo check for 23 live fish (classes, per-fin overrides, sources).
2. `fish-fixes-pre-b7` (24c5d1d6): gourami / dwarf / three-spot feelers widened in the renderer + honey pelvic, danio barbels (sheet_fix), neon rainbow dorsal spike, cardinalc / bluetangc fin class, gate reads drawn width and mass median, autosat prints hue. The platy part is superseded by 9766cdc6: skip it.

Do NOT merge `fish-merge-45` or the `../Glass-Box-fishmerge` worktree: they were a Nov 26 attempt that differs from main in every file.

## Method
- Own worktree and branch off current origin/main; push the branch after every commit.
- Port the TOOL changes (scripts/*.py, src/art/photofish.ts renderer tweaks, specs in `research/fish-specs/<look>.json`) onto current code, then REBUILD the affected looks through the pipeline. Never hand-copy generated files from the old branches (main has moved: the 25-fish rebuild 37247951 and later batches). Where a fix is already on main, say so and skip it.
- Add each fix as a lesson in `lessons.json` so the ratchet keeps it; `fish-gate.py --live` must show no missing lessons for the rebuilt fish.
- Gates: `python scripts/fish-gate-test.py`, `npm run build`, your own tests. Renders through `scripts/lowprio.ps1`.
- Review (memory fish-review-in-chat): per fish a 4-view sheet beside its reference photo plus one tank shot, sent to Nathan in YOUR chat with SendUserFile; he approves or lists issues. Record every correction in `research/fish-model-sheet-method.md` in the same commit. fishLive.json changes only for fish Nathan approves.
- Report each ready sha once to the coordinator (Coordinator 27); the coordinator merges. No colour forms (memory no-colour-forms-yet).
