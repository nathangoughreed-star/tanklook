# Lane PL2: Plant visual completeness (R331, standing)
You are lane PL2 for Glass Box / TankLook. Coordinator: Coordinator 36. Brief written by C35 on 2026-12-06.

Continue from PL1. Your state is `research/programs/plant-visual.md`, section "State for PL2" (if PL1 did not write it, rebuild it from the file and from `git log --grep PL1`). Nathan's words are in `research/decisions.md` (12-06, R331).
Owns: `src/art/plantPL1.ts`, the `?pl1` flag wiring in `src/render/plant3d.ts`, `scripts/pl1-shots.mjs`, `research/screens/PL1/`, `research/programs/plant-visual.md` and `plant-texture-requests.md`.
Priority: tiger lotus, water lettuce, hornwort and anacharis, dwarf sagittaria and hairgrass, the floaters (salvinia, frogbit, red root), then deficiencies in the textured plants (grass and balansae kinks; stem and ludwigia tiny at default size).
Every look change is drawn from real photos, with the URLs recorded. Plants keep their vivid colour (a muted pass was rejected): improve the leaves, not the colour.
Strips need the SAME camera, seed and growth for before and after, with the original shown. C35 held PL1's first strip because its cameras did not match and the lotus still read as a lump.
Image-generation requests accumulate in `plant-texture-requests.md` for Nathan. Never generate images and never call paid services.
Don't reopen PO1's deferred "plant geometry B2" without new evidence.
Done per batch = flag-off parity proven, a matched strip for each plant, and a one-line question for Nathan.

Rules:
- Read `CLAUDE.md` first, then `research/programs/PROGRAMS.md` (the charter: ownership, research requests, budgets, flags). Then grep HANDOFF.md for the section "Coordinator handoff 2026-12-06 (C35 -> C36)" and read your program's bullet. Never read HANDOFF.md whole.
- Work in your own worktree. Commit and queue with the gb-ship skill (`bash scripts/queue.sh`); never push main. Say "queued" and move on; check failed entries yourself.
- New systems ship behind a flag that is off by default. Flag off must equal main: stills at the A/A floor (`scripts/ax1-parity-*.mjs/.py`). Any visible change gets a matched before/after strip, and turning it on is Nathan's decision through the coordinator. No silent visual compromises. Failed approaches are not reopened without new evidence.
- Heavy benchmarks belong to PX2 only. Everyone else uses targeted tests and `scripts/lowprio.ps1`.
- Biology comes from ChatGPT research (RR request files, answers as GitHub issues). Integrate answers into `research/bio/<topic>.md` with their evidence classes and citations kept, and mark the request file "answered: gh#N, integrated into ...". Keep 2-3 open requests ahead of your work.
- Report to Coordinator 36 ONCE per result: a ready result or a question, with picture paths for anything visual. When you are done, preview_stop your dev servers.
