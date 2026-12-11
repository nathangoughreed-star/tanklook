# LJ1 live first-use journey: report (Sprint 2, R351)

Written by Coordinator 39 from lane LJ1's final report (the lane's Write tool refused this file). Evidence and runs came in LJ1's queue entry `ready/lj1-0eb3df6ce` (commit 0eb3df6ce), under `research/qa/LJ1/`.

## Build tested
Live build **5351** (sha ae08b9eb, 2026-12-10). The footer, `/version.json` and the bundle's n:/sha: stamp agree. origin/main was 5361 at the time; `git diff ae08b9eb origin/main -- src test package.json` is empty, so the live code equals main.

## Method
Existing DQA cases (`scripts/dqa-case-*.mjs`) run through `scripts/dqa-lowprio.ps1 <case> --url https://tanklook.com/ --mode deployed`: deployed mode, fresh browser profiles, real clicks, Edge 158, one page at a time under the browser lock. New helper: `scripts/lj1-beginner.mjs` (beginner walkthrough). The runs wrote into the tracked `research/qa/DQA-*` folders; LJ1 copied them to `research/qa/LJ1/runs/` and restored the originals.

## Findings (high-risk actions first)
| Case | Action | Acceptance criterion | Result | Evidence (`research/qa/LJ1/runs/`) |
|---|---|---|---|---|
| 01A | Save, reload, reopen, Undo/Redo | design identical after each step | 13 PASS | `01A-persistence-share/` |
| 01A, 01B | Share link opened in a fresh profile; export/import in a second profile | payload equals the saved design | PASS | `01A-persistence-share/` design-7/8; `01B-preview-save-share/` share-*-payload.json |
| 01B | Growth preview Cancel / Discard / Keep via Save, Share, Download, reload | preview state never leaks into the saved design | 19 PASS; 1 harness mislabel (the check expected the old "savess" typo that SG3 fixed; not a product failure) | `01B-preview-save-share/` |
| 02A | Discover Apply, Undo, Redo, reload; Must-use light and Kept tank | apply exact, undo/redo exact, reload restores | 16 PASS; the reloaded design differs only by one default key, `layout.comp "any"` | `02A-apply-undo-redo-reload/` |
| 04C | Apply with an owned filter, a Must-use heater and a price override; Undo; reload | owned gear not bought, locks survive, override kept | 7 PASS | `04C-ownership-cost-apply/` |
| 05A | Save, reload, New/Open prompts | no false "unsaved" prompt after Save + reload; a real edit still prompts | 5 PASS | `05A-save-reload-prompts/` |
| 01A | Keep the exact roster through the UI | (known gap) | BLOCKED: no UI control exists (known, waits on Nathan) | `01A-persistence-share/` results-summary |

**No new defect in the high-risk actions.**

**New observation (low severity, UX, not a failure; 04C):** during the proposal preview the header cost stayed at $300 and jumped to $880 after Apply. The proposal also replaced the chosen light with a generic "Light (10 W)" and listed "Adds animals: 8 Neon tetra, Dwarf gourami / Removes animals: 8 Neon tetra". Source: 04C results-summary, "COST: before / proposal preview / accepted headers". Related open proposal: R348a (preview header label).

## Beginner walkthrough: FRICTION DIAGNOSIS, not comprehension evidence
One automated pass as a person who has never kept fish. Shots in `research/qa/LJ1/beginner/`.
1. After "Plan a tank for these", a betta tank shows a red "Problem" (no lid or filter) next to green bars (`06--Plan-a-tank-for-these.jpg`). Bears on the `?fitgear` default decision.
2. The tank is tiny in a large empty room; the betta is a few pixels.
3. Unexplained jargon: Habitat, "Room used 34%", Floor, "Who fills it?", Spatial fullness, AqAdvisor (`07--Habitat.jpg`).
4. Discover offers six modes and "1 kept, 2 open" before the user knows what they are choosing (`09--Discover-.jpg`).
5. The Start sheet has five doors and none says "I'm new, guide me"; "Make it mine" does not say what it saves (`02-first-8s.jpg`).

## Reproduction
- 02A: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dqa-lowprio.ps1 02A --url https://tanklook.com/ --mode deployed` (01A, 01B, 04C, 05A the same way).
- Beginner betta flow: `node scripts/lj1-beginner.mjs path --steps '<json>'`.

## Not validated
The other 20 DQA cases (no nearby failure justified them); mobile and tablet; marine tanks; keyboard and screen reader; assistant chat proposals (only Discover Apply was run); real-person comprehension; browsers other than Edge 158; builds after 5351.
