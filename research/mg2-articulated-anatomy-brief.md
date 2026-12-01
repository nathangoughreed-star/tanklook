# MG2 brief for C28: articulated fish anatomy (mouth, jaw, gills), gated spike

From MG1 (feasibility spike, `research/mouth-gills-spike.md`, queued 203fb1f8) plus Nathan's external review (`Yourarium_Fish_Anatomy_Review.docx`) and a second round of tightening Nathan relayed on 2026-12-01.
Nathan's decision: approve the spike and write this brief. Not yet started; no lane assigned.

## Why MG1's idle-breathing prototype failed (do not repeat)
Mouth and gill seam are paint on one lofted surface. A vertex shader only stretches skin: no aperture, no dark interior, no gill slit. Idle gape is 1-2 % of length, and the gill flare is sideways (invisible from the side). Prototype code is uncommitted in worktree gifted-knuth-bd9134 (breath.ts, swim.ts branch `uBr2`, scene `?scene=gills1`); reuse the idea of a per-fish phase and `__breathSet` flag, nothing else.

## Goal
A reusable anatomical animation layer between the fish reconstruction pipeline and the behavior engine: anatomy landmarks per fish, one generic construction function, standard animation channels. Same function must make an oscar, a betta and a neon work, changing parameters only. Success is that, not one beautiful oscar.

## Data model: three categories (keep them separate in the schema)
| Type | Examples | Source |
|---|---|---|
| Measured | lip contour, mouth width, mouth angle, operculum edge | sheet side + front views (`fish-build.py`; sheets are drawn mouth closed) |
| Inferred | jaw pivot, operculum pivot, deformation weights | family rules relative to snout / eye; improvable later without remeasuring |
| Configurable | max gape, protrusion distance, max flare | per species, from photos |

Mouth family (terminal, superior, inferior, tubular/picking, sucker, beaked) sets defaults only; it must not rigidly dictate mechanics. Protrusion is an independent parameter. Landmarks are stored independent of the rendering technique, so the render choice stays reversible.

## Animation channels (shared pose-input style with FN1 / BH2)
`gape`, `protrusion`, `oper` (gill flare), `throat`, plus `branchio` (betta beard, extended branchiostegal membrane; operculum rotation alone does not make the betta display). Per-fish numbers on `root.userData`, read in `hookCalm` into `SWIM.uX` uniforms, applied in `SWIM_VERT`; same pattern as `uFlare` / `headWhip`. Breathing, feeding, threat, resting are just channel mixes (review's illustrative matrix: breathing gape 12 %, feeding 85 %, threat flare 95 %). Suction feeding channels need not peak together. Agree names with FN1 and BH2 before code. `swim.ts` is FN1's: do not queue until their entries land.

## Rendering approach (preferred, not required)
Shader aperture: discard fragments inside a mouth-slit shape that grows with gape, over an enclosed dark interior mesh. Requirements, developed together with the jaw deformation:
- defined in fish-local anatomical coordinates, spanning the real 3D mouth width;
- follows the deforming lips as the jaw moves;
- reveals an enclosed cavity, never see-through;
- holds from front, side, underside and three-quarter views;
- check shadow and depth passes for the discard.
Operculum: generate an overlapping flap from the existing body surface and its UVs (keeps scales and pattern), recess or mask the body beneath, dark interior. If artifacts appear at large gape or oblique angles, procedural mesh splitting of only the mouth region (not the whole body) stays on the table.

## Gates (stop at each; report once)
1. **Oscar, 3-4 lane-days.** Landmarks marked by hand on the oscar sheet; construction function; aperture, cavity, movable jaw, opercular flap; breathing, feeding strike, aggression from the same anatomy. Closed mouth visually indistinguishable from today (diff test). Stills and short clips from side, front, 3/4, below.
2. **Betta + neon, 2 lane-days.** Same function, parameters only; betta includes the beard. Show it works across proportions and size.
3. **Other mouth families, about 2 lane-days.** Upturned (clown killifish), downturned (corydoras), protrusible / picking (copperband butterflyfish). Sucker and beaked mouths deferred. Decide shader vs mouth-region mesh here if not already forced.
4. **Library rollout, 3-4 lane-days, not committed.** Schema final, batch regenerate of the 143 anatomy files, LOD, perf validation.
Total about 8-10 lane-days; rollout cost is not established until gate 2 and 3 pass. Do NOT regenerate the anatomy files before the schema survives gate 3.

## Level of detail
Fidelity by projected head size in pixels: distant full tank skips facial motion; normal view gets simple breathing and prominent mouth actions; zoomed or inspect mode gets full animation (a neon inspected up close deserves oscar fidelity).

## Priorities
High: procedural mouth, feeding integration, operculum. Medium-high: idle breathing (matters most on stationary fish: lionfish, hawkfish, pleco, corydoras, betta, gudgeon, oscar). Medium: protrusion, barbels, sucker mechanics. Low: internal gill detail. Very low: teeth, tongue.

## Check and measure
GPU A/B per frame alternating (`scripts/mg1-shots.mjs` has the timer harness); size against `scripts/size-budget.mjs` (first tank 1339 / 1350 KB: new code must be lazy or a few hundred bytes); US units; references photos for look claims; no hand edits to generated files.
