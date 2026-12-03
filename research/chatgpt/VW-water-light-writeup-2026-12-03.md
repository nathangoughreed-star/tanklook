# VW water-light writeup for ChatGPT (2026-12-03)
Lane VW, request R272, from the visual review roadmap (V16 cave streaks, V18 depth colour, V19 glass edge). Worktree `.claude/worktrees/amazing-cray-df51a3`, session local_cb10c6d8-bf16-47b5-aa74-caa2bd39a4ef. A reconciliation docs commit from this lane is `cccf89a4`.

## Asked vs done
| id | Done | Commit | Status |
|---|---|---|---|
| V19 bright green glass edge | Edge strips follow the scene light with a 35 % floor (`src/render/build.ts`, `src/render/lighting.ts`). Sheet `research/visual/vw/v19-glass-edge.png` | `6bb4639e` | MERGED |
| V16 black hatch streaks on the front sand near caves | Isolated by flag tests (not contact, shadows, berm, spill grains or caves) to the embed stone sink: stones sunk 35 mm drew the streaks. Sink capped at 6 mm. Reduced, not removed. Sheet `v16-cave-streaks.png` | `d9e93260` | FAILED in queue |
| V18 depth colour | `?fx=absorb` experiment, flag off: per-channel `exp(-sigma*path)` replaces the VF6 depth shift and the flat filter + veil (`src/render/fx.ts`, `fxPrefs.ts`, `lighting.ts`, `waterTint.ts`). Sheet `v18-absorb-off-vs-on.png`. It failed screening, so a hybrid was built: a path-dependent in-scatter veil is added and the empty-water pass uses the same path formula (`5b3e2dae`, sheets `v18-hybrid-off-vs-on.png`, pale-stone depth test; `cc1ed81d` re-shot the clear-community ON row which had drawn an empty tank). | `bb30a400`, `5b3e2dae`, `cc1ed81d` | FAILED in queue |
| Hybrid on by default | `FX_DEFAULT.absorb: true`, "GPU within noise", first-tank bundle 1240 KB | `55917340` | FAILED in queue |

State note: the experiment was meant to stay flag-off, but the branch tip flips the hybrid ON (`55917340`). Because the entries failed, main still has `absorb: false` and no `?fx=absorb`.

## GPU A/B
From the commit message only: 60 alternating-frame pairs, 3 scenes, within plus or minus 0.5 ms; first-tank bundle 1240 KB (budget 1350 KB). The per-scene table is not recorded in any file I could find.

## Queue failures
Failed branches `failed/amazing-cray-df51a3-`: `01075c31` (V16), `d0ceec22` (V18 flag), `01b97648` (hybrid), `614f3cdb`, `ad2ace65`, `15df0b6a` (CI run 47146793358, tested on main c988e08d) and `6c19c76e` (CI run 47160590296, tested on main a53b46bd). The two with readable CI text both report the same red test: `test/ds2-pirate.test.ts`, "the six existing looks are unchanged draws every other archetype exactly as origin/main did" (deep-equal, line 101). Cause given by the lane: the 6 mm sink cap moves recipe-seated epiphyte positions, so `test/fixtures/ds2-looks-main.json` (hash and ordered axis) changes; item counts and substrates unchanged. The golden regeneration commit `f6f466af` is at the worktree tip but NOT queued (no ready/ or failed/ branch carries it). HANDOFF also records that ds2-pirate fails under load and passes alone, so some reds may be load flakes; not separated. CI text for the other five was not found.

## Not validated
- V16 is reduced, not removed; no numeric streak metric, stills only.
- V18 judged on OFF/ON stills; no moving-water or caustics check; one PC, no second device.
- GPU numbers are on a shared PC with a drifting baseline.
- The regenerated golden is justified only by "positions moved, counts equal".
- The V19 floor of 0.35 is a taste choice, not checked at every time of day.

## Open questions for ChatGPT
1. Is a 6 mm cap on the stone sink acceptable, or should stones keep their real depth and the shadow or contact pass be fixed?
2. Is per-channel absorption plus an in-scatter veil an acceptable V18 answer, or should the VF6 depth shift stay?
3. Is re-recording the ds2 golden acceptable, or should the sink cap leave recipe-seated epiphyte positions untouched?

## Queue status summary
V19 merged. V16 and V18 not on main (failed). Golden fix unqueued. Live build 4244, origin/main 4254 (`node scripts/live-status.mjs`, 2026-12-03).

## Raw data
Linked, not copied: `research/visual/vw/v16-cave-streaks.png`, `v18-absorb-off-vs-on.png`, `v18-hybrid-off-vs-on.png` (these three are on the VW branch only), `v19-glass-edge.png` (on main). NOT saved: GPU A/B raw numbers (no file found), CI logs.

## Housekeeping
Worktree at `f6f466af`; it needs main merged in and a re-queue to land V16 and V18.
