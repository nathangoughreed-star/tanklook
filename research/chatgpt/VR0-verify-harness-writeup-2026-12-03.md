# VR0 verify-harness writeup for ChatGPT (2026-12-03)
Lane VR0, started from the ChatGPT visual review roadmap (V01-V38, `research/visual-review-qa-2026-12-02.md`). Worktree `.claude/worktrees/peaceful-haslett-44ce7f`, session local_dc2ccee7-3d92-4392-bf4e-2445721dda70.

## Asked vs done
| Asked | Done |
|---|---|
| V35: a repeatable harness that renders saved scenes so review claims can be checked | `scripts/vr0-shots.mjs` (saved-scene renderer, water clock frozen at 12 s, sway and swim off) and `scripts/vr0-sheet.py` (contact sheets). The 10 R269 scenes are saved as `research/visual/vr0/scenes/*.json`. Output goes to `research/visual/vr0/render/` (PNG per scene and view, `manifest.json` with commit and fx flags, `gaps.json` per-piece contact gaps in inches). |
| Verify V34, V19, V03 against the source | Verdicts below. V20 also checked: no work needed (tang colour is intended, R196). |

## Verdicts
| id | verdict | evidence |
|---|---|---|
| V34 (Malawi shows anubias in a plant-free spec) | REAL | The Malawi layout plants anubias by design (`src/scene/items.ts` near line 1428); plant density 0 was not treated as "none". Fixed afterwards by lane VP (see VP writeup). |
| V19 (bright green glass edge) | REAL | Edge strip is an unlit `MeshBasic` 0x3f8f72 (`src/render/build.ts` 368 / 867), same colour day and night. Fixed afterwards by lane VW (`6bb4639e`). |
| V03 (floating rocks) | PARTLY | No piece hangs free: largest per-piece minimum gap 0.04 in. 23 of 52 pieces in scene 09 touch on under 15 % of their underside; lane VH later showed that figure is a vertex-sampling artefact (see VH writeup). |

Known probe caveat: scene 04 shows 2 in "gaps" for dragon stones sunk below the ground mesh; the probe does not handle buried pieces, so ignore those rows.

## Not validated
- Run on one PC only (Edge, shared Windows PC); nothing rendered on a second device, a different GPU or a mobile browser.
- Gaps are from the live item list sampled by the probe, not from an independent physical model.
- Only the 10 saved scenes; no scenes saved from user-built tanks.
- `render/*.png` in the worktree show modified (re-rendered) in git status: the committed PNGs are from `1fa87ad5`; later re-renders were not committed by this lane.
- No tests were added for the harness (it is a dev script).

## Open questions for ChatGPT
1. Is "touch share under 15 % of the underside" the right definition of floating for V03, or should centre-of-mass over the contact hull be the criterion (what lane VH ended up using)?
2. For V19, was the intended look "dimmer at night" or "no coloured edge at all"? Lane VW chose "follows the scene light with a 35 % floor".

## Queue and status
Commit `1fa87ad5`: MERGED to main (ancestor of origin/main, checked 2026-12-03); no ready/ or failed/ branch left for this worktree. origin/main build 4254, live build 4244, so whether it is live was not individually confirmed. It is docs and dev scripts only, nothing in `src/`.

## Raw data
Saved in `research/chatgpt/data/VR0-verify-harness/`: `README.md`, `manifest.json.md` (JSON, wrapped in .md so the docs-only ship accepts it; commit 4c3bbfcc, fx flags).
Linked at existing paths (not copied): `research/visual/vr0/render/gaps.json` (47 KB, per-piece gap inches for all scenes), `research/visual/vr0/scenes/*.json` (saved scenes, 10 to 63 KB each), PNG sheets `research/visual/vr0/render/*.png`.
NOT saved: the PNGs (too large) and the full gaps.json (47 KB).

## Housekeeping
Worktree has uncommitted re-rendered PNGs under `research/visual/vr0/render/`; not part of this entry. Nothing else outstanding.
