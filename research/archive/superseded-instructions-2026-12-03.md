# Superseded instruction text (archived 2026-12-03)

Found in the instruction audit (C33 workflow lane). Nothing was deleted from memory. CLAUDE.md itself had no stale shipping text (it already describes the merge queue), so nothing was removed from it; the stale lines live in HANDOFF.md and memory and are listed here with what replaced them, for Nathan to approve edits.

| Where | Text (short) | Superseded by |
|---|---|---|
| HANDOFF.md:19-20 (Lane rules) | "...then `git push origin HEAD:main` and `git -C ... merge --ff-only origin/main`" | 2026-11-30 merge queue: no direct push to main (CLAUDE.md, gb-ship) |
| HANDOFF.md:8 / :428 | "Budget is tight: no new lanes unless Nathan asks; weekly 80% used" (C32 handoff, 12-03 9:00) | memory `behind-pace-dont-ration` (2026-12-03: tach behind pace; read live numbers, never cite a stale %) |
| memory `lane-coordinator-protocol` | "Coordinator commits ... `git push origin HEAD:main`" | merge queue; coordinator uses ship.sh / queue.sh |
| memory `push-live-is-fine` | "merge it into main and push" | merge queue (the memory's own 'Superseded' note covers only the coordinator-only wording) |
| global CLAUDE.md | "At most 3 parallel lanes" | memory `lane-cap-is-soft` (judgment, not a rule) and `behind-pace-dont-ration` |
| check skill | "The 3-lane cap is judgment, not a rule" | consistent; no change |
