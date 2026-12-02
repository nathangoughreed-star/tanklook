# FA1 (R266): fin fold audit, 2026-12-02

Nathan: "we went too far with the 'fins folded down' thing ... audit the fishes' default look ... matches their original cards."

## Method
- 122 approved build-B fish (`src/data/fishLive.json`). `audit/<species>.jpg` = tank render (72 in tank, side-on, swim shader, calm 1, no behavior override) | card (`public/art/fish/<look>.webp`).
  97 drift/hover fish rendered; the 25 bottom/cling fish (cory, loach, pleco, sae, kuhli, jackdempsey, mandarin, ...) are driven by the crawl/cling sims, so their `audit/` tank half is empty (checked live instead: pepperedcory, clownloach, pleco, jackdempsey in `scratch/fa1/crawl`, fins up, not folded).
- Live sim probe (`scratch/fa1/stats.mjs`): 117 roam fish in one tank for 60 s, mean/max of `userData.dfold`, finCalm, contact, flare per species.

## Findings
| result | fish |
|---|---|
| matches card (static default) | every fish in `audit/` except the oscar |
| fins lower than card | **oscar**: DORSAL_REST oscar = 0.5, so the dorsal/anal sat half-folded ALL the time (live probe: dfold 0.50 for 100 % of samples). Every other species: dfold 0.00. |
| other | none from the fold machinery. Oscar's own dorsal is also shorter than its card when raised (a card-to-model shape issue, not fold). |

Live probe, 60 s, before: only oscar folded; finCalm, contact and flare 0 for all (hover/perch folds were not entered in 60 s). After: no fold anywhere.

## Causes
1. `fishBehavior.ts DORSAL_REST = { oscar: 0.5 }` (33e82698, narrowed to oscar by 1f1dc9ba): a permanent default fold on the oscar.
2. `tailSim.ts` pose.dorsalFold block (R254): `df = 0.5` for any `hide` goal not at a cover place, and for a hoverer swimming fast (`thr > 0.5`): half-folded while just getting about.
3. Not causes (checked): R258 finCalm only scales fin ripple (no height change); R240/R241 contact/restY only act while `contact > 0` (resting on a surface) and ease out (6/s); uDFold = 0 unless a behavior or DORSAL_REST sets it.

## Fix
- `DORSAL_REST = {}` (machinery kept; add a species only with Nathan's ask + a photo).
- tailSim: removed the two partial-fold defaults. Kept: dart 1, hide at a cover place 1, squeeze ramp, display 0, kuhli/loach sift. The renderer eases back to the card pose (erect 0.4 s).
