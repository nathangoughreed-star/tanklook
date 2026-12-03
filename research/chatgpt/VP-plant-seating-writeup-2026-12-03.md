# VP plant-seating writeup for ChatGPT (2026-12-03)
Lane VP, request R271, from the visual review roadmap (V01 rhizome plank, V34 Malawi plants, plant seating). Worktree `.claude/worktrees/bold-lehmann-8a56a4`, session local_e91a8412-937c-4e63-8bf7-cbb821a473b9.

## Asked vs done
| Item | Done | Commit |
|---|---|---|
| V01: fern, anubias, buce rhizome drawn as a 4-sided plank | `src/render/plant3d.ts`: rhizome tube raised from 4 to 8 radial segments and drawn as a short round stub sunk into its host. Goldens re-recorded for it (`test/fixtures/anchor-baseline.json`, `test/growth.test.ts`, `test/plantvariety.test.ts`). | `bc8788a5` |
| V34: Malawi at plant density 0 planted anubias | `src/scene/items.ts`: density 0 plants nothing in the Malawi layout; test added in `test/density.test.ts`. Harness got a `pre=` hook (`scripts/vr0-shots.mjs`). | `bc8788a5` |
| Seating on substrate change | `supportSig` (`src/scene/items.ts`) now includes the substrate corners, so a substrate change re-seats hardscape, corals and tied plants; test for substrate and terrain invalidation in `test/density.test.ts`. | `d5d5e7ba` |
| Hypothesis that plants are not seated at load | WITHDRAWN: `parseScene` seats through `src/scene/validate.ts:423`, so a loaded scene is already seated. No change made for it. | n/a |

## Evidence
| Check | Result |
|---|---|
| Before/after strips | `research/visual/vp/strip-0.png` to `strip-4.png` (committed in `bc8788a5`) |
| Tests touched | density, growth, plantvariety, anchor baseline (re-recorded, not newly failing); run per file, not the full suite |
| Build | not recorded in a file this writeup could read |

## Not validated
- The alternating-frame GPU A/B was NOT run: 4 to 8 radial segments adds triangles on every rhizome plant, cost unmeasured.
- The UI load-then-edit capture (load a saved tank, edit the substrate, see re-seating on screen) was NOT run; the re-seating claim rests on the unit test only.
- Nothing rendered on a second device.
- Only the 5 strips; no full-scene before/after for every scene.
- Goldens were re-recorded, so they prove stability going forward, not correctness of the new shape.

## Open questions for ChatGPT
1. Is an 8-segment round stub the right answer to V01, or should a rhizome keep a flat creeping form with softened edges?
2. Which load-time seating symptom prompted the hypothesis that was withdrawn? If a real case exists, we need the scene file.

## Queue and status
Entries `ready/bold-lehmann-8a56a4-bc8788a5` and `ready/bold-lehmann-8a56a4-d5d5e7ba`: both commits are MERGED to main (checked 2026-12-03, no ready/ or failed/ branch left for this worktree). origin/main build 4254, live build 4244, so whether they are live was not individually confirmed.

## Raw data
Linked, not copied: `research/visual/vp/strip-0.png` ... `strip-4.png`. No JSON or CSV measurements exist for this lane, so `research/chatgpt/data/` has no VP folder. NOT saved: any timing, triangle counts or A/B numbers (none were taken).

## Housekeeping
Worktree clean at `d5d5e7ba`.
