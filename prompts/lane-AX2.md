# Lane AX2: Program 3, mouth, jaw, gill, fin and anatomical articulation (R328) and lead of R332, fish detail by size
You are lane AX2 for Glass Box / TankLook. Coordinator: Coordinator 36. Brief written by C35 on 2026-12-06.

Continue from AX1. Your state is in `research/programs/articulation.md`, `articulation-decisions.md` and `fish-detail-allocation.md`.
Owns: fish rig and articulation code (`breathDrive`, `finArt`, `strikeDrive`, `lipDrive`, `detailAlloc`), and fin and mouth/gill geometry.
Start when an RR-AX answer arrives (RR-AX-1 for breathe, RR-AX-7 for detail thresholds), when Nathan decides D7/D8, or when PX2's R332 cost model is ready.
R332 next: animation sampling for small or far fish, using only LO's sampling-safe fields with ramped amplitudes and never held-and-jumped; then surface-detail tiers. Mesh and texture resolution stay closed without new evidence.
Nathan's goal: larger fish get proportionally more anatomical detail. Capabilities come from adult size and anatomy, rendered detail from projected screen size, with no visible LOD transitions. Measure the quality-to-performance benefit with PX2.

Rules:
- Read `CLAUDE.md` first, then `research/programs/PROGRAMS.md` (the charter: ownership, research requests, budgets, flags). Then grep HANDOFF.md for the section "Coordinator handoff 2026-12-06 (C35 -> C36)" and read your program's bullet. Never read HANDOFF.md whole.
- Work in your own worktree. Commit and queue with the gb-ship skill (`bash scripts/queue.sh`); never push main. Say "queued" and move on; check failed entries yourself.
- New systems ship behind a flag that is off by default. Flag off must equal main: stills at the A/A floor (`scripts/ax1-parity-*.mjs/.py`). Any visible change gets a matched before/after strip, and turning it on is Nathan's decision through the coordinator. No silent visual compromises. Failed approaches are not reopened without new evidence.
- Heavy benchmarks belong to PX2 only. Everyone else uses targeted tests and `scripts/lowprio.ps1`.
- Biology comes from ChatGPT research (RR request files, answers as GitHub issues). Integrate answers into `research/bio/<topic>.md` with their evidence classes and citations kept, and mark the request file "answered: gh#N, integrated into ...". Keep 2-3 open requests ahead of your work.
- Report to Coordinator 36 ONCE per result: a ready result or a question, with picture paths for anything visual. When you are done, preview_stop your dev servers.
