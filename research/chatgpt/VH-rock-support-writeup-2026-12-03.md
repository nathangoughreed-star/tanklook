# VH rock-support writeup for ChatGPT (2026-12-03)
Lane VH, request R273, from the visual review roadmap (V03 floating rocks and corals). Worktree `.claude/worktrees/inspiring-bartik-6b156f`, session local_c523ffeb-27e3-4fba-b6ac-7861657f6fd8.

## Asked vs done
| Asked | Done |
|---|---|
| Score support of rocks and corals in scenes 02, 04, 07, 09 | `src/render/contactScore.ts` (scoreContacts, showContactOverlay; diagnostic only, off the frame loop, 0.15 to 25 s per scene on demand) driven by `scripts/vh-score.mjs score=1 overlay=1`. Per piece: contact (share of underside plan cells touching, gap under 0.25 in), hull ratio, narrowest touching span (in), comIn (centre of mass over the contact hull; information only). |
| Fix real problems | `src/scene/items.ts` `over()` keeps a stacked generated rock within 0.2 of the lower rock's length of its centre. `test/stackover.test.ts`: stacks without a stone under their middle go from 3 of 224 to 0. |

## Findings
| Claim | Result |
|---|---|
| VR0: 23 of 52 pieces in 09 touch under 15 % of their underside | A vertex-sampling artefact. Floor stones over 3 in in 02, 04, 07, 09 all have hull >= 0.29 and narrowest touching span >= 1.5 in. |
| Unsupported pieces | Only 4 stacked stones have centre of mass outside the hull: 09 #12, #21 and 07 #11, #12 (contact 0.15 to 0.28, hull 0.29 to 0.39). Left alone by decision; only the generator was fixed. |
| Wood in 04 | comIn false on curved branches on the ground: normal. |
| Regenerating 07 and 09 with the fix | Identical layouts (26/26 and 52/53 items equal), so those scenes do not change. |
| Corals (scene 06: 27, scene 07: 3) | 30 seated, min gap -7.9 to +1.2 mm to the rock or sand under them; none floating. |

## Not validated
- Latency of the scorer was NOT measured as a user would feel it (on-demand only; 0.15 to 25 s is a per-scene run time on a shared PC, not a frame cost).
- Only scenes 02, 04, 06, 07, 09 scored; 01, 03, 05, 08, 10 not.
- The 0.2-of-length rule is not tested on user-built stacks; no physical tipping simulation; comIn is information only.
- Nothing rendered on a second device. Overlay images (green touching, yellow within 1 in, red further) were not saved to the repo.
- Pieces under 3 in not scored.

## Open questions for ChatGPT
1. Is centre of mass over the contact hull the right stability criterion, and is leaving the 4 stacked stones as they are acceptable?
2. For corals, is -7.9 mm of penetration acceptable, or should it be capped?

## Queue and status
Commit `65a661d8` (scorer, fix, test). FAILED entries: `failed/inspiring-bartik-6b156f-547f33fa` and `-5b4bb272` (both are merge-of-main tips; no CI failure text found on them). Neither is on main. A diff of the failed 5b4bb272 tip against current main shows hundreds of unrelated deletions, which points to a stale base rather than a code failure; not confirmed. Live build 4244, origin/main 4254.

## Raw data
Saved: `research/chatgpt/data/VH-rock-support/README.md` (the lane's findings note). No scoring JSON was committed (`scripts/vh-score.mjs` regenerates it); overlay images not saved.

## Housekeeping
Worktree at `5b4bb272`. Needs a clean rebase onto current main, then re-queue.
