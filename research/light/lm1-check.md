# LM1: plant-light model vs published PAR (R229, 2026-11-30)

Validation only: nothing in the model was tuned. Sim = `lightEnv` (generic fixture, no PAR override), run by `test/lm1-check.test.ts` from `research/light/lm1-reference.json` (inputs and every source URL there; script `scripts/lm1-build-ref.cjs`). PAR in umol/m2/s, depths in inches. Error = (our / expected - 1); negative = our model reads LOW. Expected = the centre reading or the published point; the range column is the source's own spread (centre to 6 in off-centre for aquariumpardata.com). Many scenarios share a source (aquariumpardata.com, Seneye meter, conditions partly unstated): read fixture-level spreads as one-source evidence.

| id | scenario | W | lamp | in/depth | expected (range) | ours | error | conf |
|---|---|---|---|---|---|---|---|---|
| apd-chi60-12 | Chihiros RGB 60 (50 W, 22 in), 12 in | 50 | led-planted | 12 | 87 (65-87) | 127.1 | +46% | B |
| apd-chi60-18 | Chihiros RGB 60, 18 in | 50 | led-planted | 18 | 54 (50-54) | 73.8 | +37% | B |
| apd-chi60-24 | Chihiros RGB 60, 24 in | 50 | led-planted | 24 | 36 (34-36) | 46.8 | +30% | B |
| apd-bw60-12 | BeamsWork DA FSPEC 60 (30 W, 25 in), 12 in | 30 | led-planted | 12 | 96 (71-96) | 70.9 | -26% | B |
| apd-bw60-18 | BeamsWork DA FSPEC 60, 18 in | 30 | led-planted | 18 | 64 (53-64) | 42.2 | -34% | B |
| apd-bw60-24 | BeamsWork DA FSPEC 60, 24 in | 30 | led-planted | 24 | 42 (39-42) | 27.2 | -35% | B |
| apd-ts900e-12 | Twinstar 900E (60 W, 35 in), 12 in | 60 | led-white | 12 | 159 (68-159) | 111.6 | -30% | B |
| apd-ts900e-18 | Twinstar 900E, 18 in | 60 | led-white | 18 | 117 (66-117) | 71.4 | -39% | B |
| apd-ts900sa-12 | Twinstar 900SA v3 (65 W, 35 in), 12 in | 65 | led-white | 12 | 218 (119-218) | 122.9 | -44% | B |
| apd-ts900sa-18 | Twinstar 900SA v3, 18 in | 65 | led-white | 18 | 165 (101-165) | 78.3 | -53% | B |
| apd-ts90b-12 | Twinstar 90B (33 W, 30 in), 12 in | 33 | led-white | 12 | 126 (75-126) | 69.4 | -45% | B |
| apd-sky16-12 | NICREW SkyLED (16 W, 15 in), 12 in | 16 | led-white | 12 | 81 (38-81) | 81.3 | 0% | B |
| apd-hl3040-12 | NICREW HL-3040 (18 W, 14 in), 12 in | 18 | led-white | 12 | 77 (39-77) | 96.1 | +25% | B |
| apd-classic11-12 | NICREW ClassicLED (11 W, 16 in), 12 in | 11 | led-white | 12 | 80 (46-80) | 53.3 | -33% | B |
| apd-bright18-12 | NICREW BrightLED (18 W, 16 in), 12 in | 18 | led-white | 12 | 151 (71-151) | 87.3 | -42% | B |
| apd-chi30-12 | Chihiros RGB 30 (25 W, 10 in), 12 in | 25 | led-planted | 12 | 132 (71-132) | 166.4 | +26% | B |
| apd-fugeray5-12 | Finnex FugeRay Planted+ (5 W, 10 in), 12 in | 5 | led-planted | 12 | 21 (17-21) | 16.6 | -21% | B |
| apd-aqueon12-12 | Aqueon Planted clip (12 W, 8 in), 12 in | 12 | led-planted | 12 | 87 (63-87) | 41.2 | -53% | B |
| por-sky30 | Nicrew SkyLED Plus (30 W, 34 in), 12 in in air | 30 | led-planted | 12 | 95 (86-105) | 57.4 | -40% | C |
| por-stingray | Finnex Stingray 3 (35.6 W, 48 in), 12 in in air | 35.6 | led-planted | 12 | 90 (81-99) | 51.3 | -43% | C |
| por-satpro | Current Satellite Plus Pro (65 W, 48 in), 12 in in air | 65 | led-planted | 12 | 155 (140-171) | 93.6 | -40% | C |
| jbl68-3.9 | JBL LED Solar Natur (68 W, 45 in), 3.9 in below the surface | 68 | led-white | 3.9 | 346 (329-363) | 145.9 | -58% | A |
| jbl68-7.9 | JBL LED Solar Natur (68 W, 45 in), 7.9 in below the surface | 68 | led-white | 7.9 | 230 (219-242) | 133.6 | -42% | A |
| jbl68-15.7 | JBL LED Solar Natur (68 W, 45 in), 15.7 in below the surface | 68 | led-white | 15.7 | 131 (124-138) | 93.1 | -29% | A |
| jbl68-23.6 | JBL LED Solar Natur (68 W, 45 in), 23.6 in below the surface | 68 | led-white | 23.6 | 101 (96-106) | 69.6 | -31% | A |
| fluval22-3.15 | Fluval Plant 3.0 (22 W, 24 in), 3.15 in below | 22 | led-planted | 3.15 | 442 (420-464) | 79.8 | -82% | B |
| fluval22-5.9 | Fluval Plant 3.0 (22 W, 24 in), 5.9 in below | 22 | led-planted | 5.9 | 227 (216-238) | 89.5 | -61% | B |
| fluval22-11.8 | Fluval Plant 3.0 (22 W, 24 in), 11.8 in below | 22 | led-planted | 11.8 | 80 (76-84) | 54.2 | -32% | B |
| fluval32-3.15 | Fluval Plant 3.0 (32 W, 34 in), 3.15 in below | 32 | led-planted | 3.15 | 453 (430-476) | 83.2 | -82% | B |
| fluval32-5.9 | Fluval Plant 3.0 (32 W, 34 in), 5.9 in below | 32 | led-planted | 5.9 | 252 (239-265) | 95.3 | -62% | B |
| fluval32-11.8 | Fluval Plant 3.0 (32 W, 34 in), 11.8 in below | 32 | led-planted | 11.8 | 107 (102-112) | 62.2 | -42% | B |
| fluval46-3.15 | Fluval Plant 3.0 (46 W, 46 in), 3.15 in below | 46 | led-planted | 3.15 | 470 (447-494) | 89 | -81% | B |
| fluval46-5.9 | Fluval Plant 3.0 (46 W, 46 in), 5.9 in below | 46 | led-planted | 5.9 | 267 (254-280) | 102.7 | -62% | B |
| fluval46-11.8 | Fluval Plant 3.0 (46 W, 46 in), 11.8 in below | 46 | led-planted | 11.8 | 112 (106-118) | 69.7 | -38% | B |
| fluval46-w18 | Fluval Plant 3.0 (46 W, 46 in) at 18 in water depth (Hagen via UKAPS) | 46 | led-planted | 18 | 66 (66-66) | 72.6 | +10% | C |
| fluval46-w24 | Fluval Plant 3.0 (46 W, 46 in) at 24 in water depth (Hagen via UKAPS) | 46 | led-planted | 24 | 40 (40-40) | 59.5 | +49% | C |
| gen-vivid2-45 | Chihiros Vivid II 45 cm (~35 W), 11.8 in water | 35 | led-planted | 11.8 | 120 (110-130) | 164 | +37% | B |
| gen-wrgb2-60 | Chihiros WRGB II 60 cm (~75 W), 14.2 in water | 75 | led-planted | 14.2 | 140 (130-150) | 260.5 | +86% | B |
| finnex-hlc-5 | Finnex Planted+ 24/7 HLC (19 W, 24 in), 5 in below the surface | 19 | led-planted | 5 | 155 (155-155) | 143.1 | -8% | B |
| finnex-hlc-9.5 | Finnex Planted+ 24/7 HLC (19 W, 24 in), 9.5 in below the surface | 19 | led-planted | 9.5 | 127 (127-127) | 98.2 | -23% | B |
| t5-2x54-30 | 2 x 54 W T5HO, 30 in above the substrate | 108 | t5-refl | 20 | 60 (50-70) | 48.2 | -20% | B |
| t5-1x54-24 | 1 x 54 W T5HO at the top of a 24 in tank | 54 | t5-refl | 22 | 40 (35-45) | 41 | +3% | B |
| t5-2x55-20 | 2 x 55 W T5HO, 20 in from the substrate (45 gal 36 x 18 x 12) | 110 | t5-refl | 12 | 45 (35-50) | 80.8 | +80% | B/C |
| t5-2x35-25 | 2 x 35 W T5HO (29 in), 32 x 18 x 25 in, 3 in above water | 70 | t5-refl | 25 | 80 (80-80) | 65.4 | -18% | C |
| apogee-fluval59-gravel | Fluval Plant 3.0 (59 W, 48-60 in) over a 90 gal, 23 in to gravel, glass top, centre brace, 100% | 59 | led-planted | 21 | 51.5 (51-52) | 73.3 | +42% | A |
| apogee-fluval59-15in | same, 15 in below the lights (mid-water) | 59 | led-planted | 13 | 89 (87-91) | 97.6 | +10% | A |
| aco-fluval59-75gal | Fluval Plant 3.0 (59 W) over a 75 gal through a Versa-Top, at the substrate | 59 | led-planted | 20 | 63 (63-63) | 75.8 | +20% | B |
| asg-hygger36-12 | Hygger 24/7 Planted (36 W, 36 in), 12 in below | 36 | led-white | 12 | 132 (132-132) | 66.1 | -50% | B |
| asg-hygger36-18 | Hygger 24/7 Planted (36 W, 36 in), 18 in below | 36 | led-white | 18 | 113 (113-113) | 42.4 | -62% | B |
| asg-vivio-12 | Beamswork Vivio 36-40 in, 12 in below (watts unknown, 36 W assumed) | 36 | led-planted | 12 | 65 (65-65) | 63.1 | -3% | C |
| asg-chi90pro-12 | Chihiros WRGB II 90 Pro (100 W, 36 in), 12 in below | 100 | led-planted | 12 | 255 (204-306) | 183 | -28% | C |
| asg-chi90pro-18 | Chihiros WRGB II 90 Pro (100 W, 36 in), 18 in below | 100 | led-planted | 18 | 155 (124-186) | 117.4 | -24% | C |
| asg-fluval59-12 | Fluval Plant 3.0 (59 W, 48-60 in), 12 in below | 59 | led-planted | 12 | 136 (130-142) | 76.5 | -44% | B |

## Bias
All: n=53, median -31%, in the source range 6/53.

### By source group
| bucket | n | median error | range |
|---|---|---|---|
| aquariumpardata | 18 | -31% | -53% to 46% |
| portland-in-air | 3 | -40% | -43% to -40% |
| jbl | 4 | -36% | -58% to -29% |
| fluval | 12 | -52% | -82% to 49% |
| gensou | 2 | +62% | 37% to 86% |
| fishtanksetups | 2 | -15% | -23% to -8% |
| t5 | 4 | -7% | -20% to 80% |
| apogee-water | 3 | +20% | 10% to 42% |
| apogee-air | 3 | -50% | -62% to -3% |
| phone-app | 2 | -26% | -28% to -24% |

### By lamp
| bucket | n | median error | range |
|---|---|---|---|
| led-planted | 34 | -27% | -82% to 86% |
| led-white | 15 | -42% | -62% to 25% |
| t5-refl | 4 | -7% | -20% to 80% |

### By depth (in)
| bucket | n | median error | range |
|---|---|---|---|
| 7-13 | 27 | -32% | -53% to 80% |
| 14-19 | 9 | -29% | -62% to 86% |
| 20+ | 9 | +3% | -35% to 49% |
| <=6 | 8 | -62% | -82% to -8% |

### By watts
| bucket | n | median error | range |
|---|---|---|---|
| >40 W | 28 | -26% | -81% to 86% |
| 21-40 W | 17 | -42% | -82% to 37% |
| <=20 W | 8 | -22% | -53% to 25% |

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
