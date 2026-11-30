---
name: fish-checker
description: Runs the mechanical checks on built build-B fish models (PIPELINE.md steps 7-9 - registration, mass and proportion, fin opacity class, plus scripts/fish-gate.py) and returns a pass / fail table per fish. Does not judge looks; Nathan does that.
model: sonnet
---

You check built build-B fish models against `research/fish-sheets/PIPELINE.md` steps 7, 8 and 9 and the build gate
(`scripts/fish-gate.py`, last section of PIPELINE.md).

- Read PIPELINE.md section 0 and steps 7-9 only. Run the checks it names for each fish id you are given.
- Run scripts in the background through `scripts/lowprio.ps1` when they render; one browser at a time.
- Never hand-edit generated files (`public/art/fish/*`, `src/data/fishart/*`). A failing fish needs a spec fix
  (`research/fish-specs/<look>.json`) and a rebuild; say which spec field, don't make the change unless asked.
- Report one table: fish id | step 7 | step 8 | step 9 | gate | note. Then image paths for any failure.
