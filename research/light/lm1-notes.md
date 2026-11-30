## Chrome pass (2026-11-30)
Claude in Chrome read pages the automated fetch could not (plantedtank.net, Aquarium Co-Op forum, AquascapeGuide; 2Hr Aquarist's PAR post and the ACO Easy Plant 48 OP readings did not turn up, UKAPS gave only a mid-thread page). It added 9 scenarios: Apogee MQ-510 readings in water (Fluval Plant 3.0 59 W over a 90 gal and a 75 gal), the Hygger 24/7 Apogee readings and a few AquascapeGuide aggregate rows. AquascapeGuide's "Online Data" rows are the same Seneye/aquariumpardata numbers, so they are not independent evidence.

## Reading the table (53 scenarios)
- All: median -37%, 6 in the source range. Beyond 6 in (45): median -34%, 16 within +-30%.
- **In water at the substrate or at depth, with a meter (Apogee, JBL, Gensou, Hagen chart, Finnex; 15 scenarios): median +1%, 9 within +-30%.** The three Apogee in-water Fluval 59 W readings fit at +30 / 0 / +10% (gravel 51.5 vs 67, 15 in down 89 vs 89, 75 gal 63 vs 69). This is the case the plant gate uses, and the model holds there.
- It reads low on the in-AIR and distance-below-the-fixture rows: Seneye (aquariumpardata) -37%, Portland -45%, Hygger Apogee in air -54 / -66%, phone app -32%, Fluval chart -56%. Those are small-sample, water-or-air-unstated, different-meter data. The Apogee in-water Fluval 59 W reads +0..+30% on the model while the AquascapeGuide row for the same lamp in air (136 at 12 in) reads -49%: the same lamp differs by 2x between the in-air chart and the in-water Apogee readings in the model's frame. So the gap is mostly the air/water and meter basis of the reference, not a missing efficacy.
- Within 6 in of a bar: -62 to -83% (our strip is two rows of points; real bars are denser). The surface readout only.
- Spread between similar fixtures is large (Chihiros RGB 60 +34%, Twinstar 900E -36%): about +-40% per fixture from watts alone.
- T5 HO: median -7% (one +80%: 18-month-old bulbs).

## Proposed fixes, ranked by error removed (NOT applied; Nathan decides)
1. **Do not raise the global LED efficacy.** An earlier draft of this note proposed x1.4. With the Apogee in-water data it would push the in-water cases (the ones that matter) to about +40%. Keep 1.15, or at most a small nudge (x1.1) to centre the in-water scenarios; both leave the in-air rows low.
2. Label PAR readouts as water-at-substrate estimates with about +-40% per fixture (TECHS `unc` is 0.3 for LED, the data say 0.4): widen it.
3. Model the LED bar as an area source so the near-field (under 6 in) stops reading -60 to -83%. Surface readout only, not the gate.
4. Rated vs wall watts: the PAR override field is the per-fixture remedy.
5. T5: leave alone; an age note for old bulbs.

Gaps: no UKAPS / Reef2Reef / 2Hr Aquarist tables found; no bare T5, T8, CFL or metal halide planted data; the ACO Easy Plant 48 Apogee thread's first page did not load.

## Applied (Nathan 2026-11-30 "lets do these"), and re-run
Numbers above the "Chrome pass" heading are from the model AFTER these changes; the pre-change run was: all 53 median -37%, in-water meter-grade median +1% (15), beyond 6 in median -34%.
- Fix 1 DONE: generic white / planted LED bar x1.1 (eta 0.72 -> 0.79, 0.64 -> 0.70; 1.15 -> 1.26 umol/J at the wall). After: all 53 median -31%; beyond 6 in median -28% (18 of 45 within +-30%); in-water scenarios (13) median +10%, 6 within +-30%.
- Fix 2 DONE: LED uncertainty +-30% -> +-40% (white, planted, reef); the confidence text and the product note follow it. Tests pinned to +-30% moved (kitlight.test.ts).
- Fix 3 NOT DONE, on purpose: tested narrower beams (cos^m, m = 2 and 3) and a denser source. The near-field (within 6 in) stays at -61/-62% either way, while the in-water scenarios go to +19% / +32%. The near-field gap is lens concentration and flux, not source shape, so an area source would not remove it; it affects only the surface readout. Left as is.
- Fix 4 DONE: the product note says a meter reading entered as the PAR replaces the estimate (the override itself already existed).
- Fix 5: T5 untouched.
- BAR_CHECK (9 published bars in air) is now 36-37% below (was 42%), pinned in test/lightfollowups.test.ts.
