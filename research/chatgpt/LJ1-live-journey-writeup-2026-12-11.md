# LJ1: live first-use journey (Sprint 2, R351), writeup 2026-12-11

Lane LJ1 (Sonnet, medium effort, background subagent of Coordinator 39). Written by C39 from the lane's report, because the lane's Write tool refused the file. Full report: `research/qa/LJ1/REPORT.md`.

## Asked vs done
| Asked (charter, LJ1) | Done |
|---|---|
| On live, run the first-use journey and the highest-risk actions first: Apply, Undo, Save, reload, Share | Done on live 5351 with DQA cases 01A, 01B, 02A, 04C, 05A: 60 checks pass |
| Expand to other `dqa-case-*` only where results justify it | No failure nearby, so not expanded (20 cases not run) |
| Beginner-persona walkthrough of the first 5 minutes, marked friction diagnosis | Done; 5 friction points with screenshots |
| Evidence in `research/qa/LJ1/` | Done (runs, screenshots, payload JSON, `REPORT.md`) |

## Evidence
Live build 5351 (ae08b9eb); the live code equals origin/main (no src/test diff). Edge 158, fresh profiles, deployed mode, real clicks.

| Action | Result | Evidence |
|---|---|---|
| Save, reload, reopen, Undo/Redo (01A) | 13 PASS | `research/qa/LJ1/runs/01A-persistence-share/` |
| Share link in a fresh profile; export/import (01A, 01B) | PASS, payload equals the design | `runs/01A-persistence-share/`, `runs/01B-preview-save-share/share-*-payload.json` |
| Growth preview Cancel / Discard / Keep (01B) | 19 PASS, 1 harness mislabel (expects the fixed "savess" typo) | `runs/01B-preview-save-share/` |
| Discover Apply, Undo, Redo, reload, Must-use light, Kept tank (02A) | 16 PASS; reload differs only by default key `layout.comp "any"` | `runs/02A-apply-undo-redo-reload/` |
| Apply with owned filter, Must-use heater, price override (04C) | 7 PASS | `runs/04C-ownership-cost-apply/` |
| Save, reload, New/Open prompts (05A) | 5 PASS | `runs/05A-save-reload-prompts/` |
| Keep the exact roster via the UI | BLOCKED (known: no UI control) | `runs/01A-persistence-share/` |

New observation, low severity (UX): in 04C the header showed $300 during the proposal preview and $880 after Apply; the proposal swapped the chosen light for a generic "Light (10 W)" and listed "Adds 8 Neon tetra, Dwarf gourami / Removes 8 Neon tetra". Related: R348a.

Beginner friction (one automated pass; diagnosis, not comprehension evidence): red "Problem" right after "Plan a tank for these" for a betta; tiny tank in a large room; unexplained jargon (Habitat, Room used, Floor, Who fills it?, Spatial fullness, AqAdvisor); Discover's six modes and "1 kept, 2 open"; the Start sheet has no "I'm new" door. Shots: `research/qa/LJ1/beginner/`.

## Raw data
All under `research/qa/LJ1/runs/` (per-case results-summary, design JSON before/after reload, share payloads, storage-after-save JSON, screenshots) and `research/qa/LJ1/beginner/`. Script: `scripts/lj1-beginner.mjs`. Not saved: browser traces/videos.

## Not validated
20 other DQA cases; mobile/tablet; marine; keyboard and screen reader; assistant chat proposals; real users; other browsers; builds after 5351.

## Consequential claims (for the challenger, CH2)
1. Apply, Undo, Redo and reload are exact on live 5351 for the 20-long fixture (02A).
2. Save, reload and the Share link give the same design in a fresh profile (01A, 01B).
3. No false "unsaved" prompt after Save and reload; a real edit still prompts (05A).
4. Owned gear and a Must-use heater survive Apply, and the owned filter is not counted as a purchase (04C).
5. The betta flow shows "Problem" immediately (lj1-beginner).

## Open questions for ChatGPT
1. Is the 04C preview-vs-accepted header jump ($300 -> $880) acceptable given R348a's proposal, or a defect?
2. Is the reload difference `layout.comp "any"` (a default key written on reload) benign for every case, or a persistence leak to pin with a test?
3. Which of the five friction points would you put in front of real beginners first?

## Queue and status
- Evidence: `ready/lj1-0eb3df6ce` (commit 0eb3df6ce), queued 12-11.
- This writeup and `REPORT.md`: queued by C39 (docs).
- PR #3 packet: submitted by C39 once both have landed.
