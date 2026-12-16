---
name: fish-build
description: Build, fix or take live a build-B fish model (species pick, reference photos, ChatGPT 5-row sheet, fish-new.py / fish-build.py / fish-batch.py, registration and mass checks, go live via fishLive.json). Use for any new fish model, any fish model fix Nathan reports, or a fish batch.
---

# Build-B fish models

**The runbook is `research/fish-sheets/PIPELINE.md`. Read its section 0 (rules), then only the step you are on.**
Each step there has a gate; do not skip one or invent a substitute for a step marked pending.

Fast facts, so you don't have to search:
- "The model" means build B, always: all 124 fish species are in `src/data/fishLive.json` (species id to look id, usually
  `<id>b`) and there is no other model to pick. Leftover pre-build-B plans (`src/art/fishgen.ts` PLANS) are only the pre-load
  fallback and the base for female/albino/form pictures, being deleted in stages (R267). A new fish is a build-B look; never a
  new PLANS entry or species `art` key (`test/r267-noNewOldModels.test.ts` fails on it).
- Fix a model through its spec `research/fish-specs/<look>.json` and a rebuild. Never hand-edit `public/art/fish/*`
  or `src/data/fishart/*.anatomy.json`.
- Every look starts from two or more real reference photos (one per sex), a written look, and the photo URLs recorded
  (`research/species-art-method.md`). Not cartoony, not photographic.
- No colour forms or variants until every base model is approved. Never queue a `*-f1-gen`.
- One sheet queue only (it has a lock). Builds and renders run in the background through `scripts/lowprio.ps1`; end the
  turn, no polling. Don't use the Browser pane while a build runs.
- Every correction Nathan makes becomes a row in `research/fish-model-sheet-method.md` in the same commit as the fix.
- Review pictures for Nathan: use the `fish-review` skill. Go live only after his approval (PIPELINE step 14).
- Commit with the `gb-ship` skill.
