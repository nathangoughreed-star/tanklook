# LM1: plant-light model vs published PAR (R229, 2026-11-30)

Validation only: nothing in the model was tuned. Sim = `lightEnv` (generic fixture, no PAR override), run by `test/lm1-check.test.ts` from `research/light/lm1-reference.json` (inputs and every source URL there; script `scripts/lm1-build-ref.cjs`). PAR in umol/m2/s, depths in inches. Error = (our / expected - 1); negative = our model reads LOW. Expected = the centre reading or the published point; the range column is the source's own spread (centre to 6 in off-centre for aquariumpardata.com). Many scenarios share a source (aquariumpardata.com, Seneye meter, conditions partly unstated): read fixture-level spreads as one-source evidence.

| id | scenario | W | lamp | in/depth | expected (range) | ours | error | conf |
|---|---|---|---|---|---|---|---|---|
| apd-chi60-12 | Chihiros RGB 60 (50 W, 22 in), 12 in | 50 | led-planted | 12 | 87 (65-87) | 116.2 | +34% | B |
| apd-chi60-18 | Chihiros RGB 60, 18 in | 50 | led-planted | 18 | 54 (50-54) | 67.4 | +25% | B |
| apd-chi60-24 | Chihiros RGB 60, 24 in | 50 | led-planted | 24 | 36 (34-36) | 42.8 | +19% | B |
| apd-bw60-12 | BeamsWork DA FSPEC 60 (30 W, 25 in), 12 in | 30 | led-planted | 12 | 96 (71-96) | 64.8 | -33% | B |
| apd-bw60-18 | BeamsWork DA FSPEC 60, 18 in | 30 | led-planted | 18 | 64 (53-64) | 38.6 | -40% | B |
| apd-bw60-24 | BeamsWork DA FSPEC 60, 24 in | 30 | led-planted | 24 | 42 (39-42) | 24.9 | -41% | B |
| apd-ts900e-12 | Twinstar 900E (60 W, 35 in), 12 in | 60 | led-white | 12 | 159 (68-159) | 101.7 | -36% | B |
| apd-ts900e-18 | Twinstar 900E, 18 in | 60 | led-white | 18 | 117 (66-117) | 65 | -44% | B |
| apd-ts900sa-12 | Twinstar 900SA v3 (65 W, 35 in), 12 in | 65 | led-white | 12 | 218 (119-218) | 112 | -49% | B |
| apd-ts900sa-18 | Twinstar 900SA v3, 18 in | 65 | led-white | 18 | 165 (101-165) | 71.3 | -57% | B |
| apd-ts90b-12 | Twinstar 90B (33 W, 30 in), 12 in | 33 | led-white | 12 | 126 (75-126) | 63.2 | -50% | B |
| apd-sky16-12 | NICREW SkyLED (16 W, 15 in), 12 in | 16 | led-white | 12 | 81 (38-81) | 74.1 | -9% | B |
| apd-hl3040-12 | NICREW HL-3040 (18 W, 14 in), 12 in | 18 | led-white | 12 | 77 (39-77) | 87.6 | +14% | B |
| apd-classic11-12 | NICREW ClassicLED (11 W, 16 in), 12 in | 11 | led-white | 12 | 80 (46-80) | 48.6 | -39% | B |
| apd-bright18-12 | NICREW BrightLED (18 W, 16 in), 12 in | 18 | led-white | 12 | 151 (71-151) | 79.6 | -47% | B |
| apd-chi30-12 | Chihiros RGB 30 (25 W, 10 in), 12 in | 25 | led-planted | 12 | 132 (71-132) | 152.1 | +15% | B |
| apd-fugeray5-12 | Finnex FugeRay Planted+ (5 W, 10 in), 12 in | 5 | led-planted | 12 | 21 (17-21) | 15.2 | -28% | B |
| apd-aqueon12-12 | Aqueon Planted clip (12 W, 8 in), 12 in | 12 | led-planted | 12 | 87 (63-87) | 37.7 | -57% | B |
| por-sky30 | Nicrew SkyLED Plus (30 W, 34 in), 12 in in air | 30 | led-planted | 12 | 95 (86-105) | 52.5 | -45% | C |
| por-stingray | Finnex Stingray 3 (35.6 W, 48 in), 12 in in air | 35.6 | led-planted | 12 | 90 (81-99) | 46.9 | -48% | C |
| por-satpro | Current Satellite Plus Pro (65 W, 48 in), 12 in in air | 65 | led-planted | 12 | 155 (140-171) | 85.6 | -45% | C |
| jbl68-3.9 | JBL LED Solar Natur (68 W, 45 in), 3.9 in below the surface | 68 | led-white | 3.9 | 346 (329-363) | 133 | -62% | A |
| jbl68-7.9 | JBL LED Solar Natur (68 W, 45 in), 7.9 in below the surface | 68 | led-white | 7.9 | 230 (219-242) | 121.8 | -47% | A |
| jbl68-15.7 | JBL LED Solar Natur (68 W, 45 in), 15.7 in below the surface | 68 | led-white | 15.7 | 131 (124-138) | 84.8 | -35% | A |
| jbl68-23.6 | JBL LED Solar Natur (68 W, 45 in), 23.6 in below the surface | 68 | led-white | 23.6 | 101 (96-106) | 63.4 | -37% | A |
| fluval22-3.15 | Fluval Plant 3.0 (22 W, 24 in), 3.15 in below | 22 | led-planted | 3.15 | 442 (420-464) | 73 | -83% | B |
| fluval22-5.9 | Fluval Plant 3.0 (22 W, 24 in), 5.9 in below | 22 | led-planted | 5.9 | 227 (216-238) | 81.8 | -64% | B |
| fluval22-11.8 | Fluval Plant 3.0 (22 W, 24 in), 11.8 in below | 22 | led-planted | 11.8 | 80 (76-84) | 49.6 | -38% | B |
| fluval32-3.15 | Fluval Plant 3.0 (32 W, 34 in), 3.15 in below | 32 | led-planted | 3.15 | 453 (430-476) | 76.1 | -83% | B |
| fluval32-5.9 | Fluval Plant 3.0 (32 W, 34 in), 5.9 in below | 32 | led-planted | 5.9 | 252 (239-265) | 87.1 | -65% | B |
| fluval32-11.8 | Fluval Plant 3.0 (32 W, 34 in), 11.8 in below | 32 | led-planted | 11.8 | 107 (102-112) | 56.9 | -47% | B |
| fluval46-3.15 | Fluval Plant 3.0 (46 W, 46 in), 3.15 in below | 46 | led-planted | 3.15 | 470 (447-494) | 81.4 | -83% | B |
| fluval46-5.9 | Fluval Plant 3.0 (46 W, 46 in), 5.9 in below | 46 | led-planted | 5.9 | 267 (254-280) | 93.9 | -65% | B |
| fluval46-11.8 | Fluval Plant 3.0 (46 W, 46 in), 11.8 in below | 46 | led-planted | 11.8 | 112 (106-118) | 63.8 | -43% | B |
| fluval46-w18 | Fluval Plant 3.0 (46 W, 46 in) at 18 in water depth (Hagen via UKAPS) | 46 | led-planted | 18 | 66 (66-66) | 66.4 | +1% | C |
| fluval46-w24 | Fluval Plant 3.0 (46 W, 46 in) at 24 in water depth (Hagen via UKAPS) | 46 | led-planted | 24 | 40 (40-40) | 54.4 | +36% | C |
| gen-vivid2-45 | Chihiros Vivid II 45 cm (~35 W), 11.8 in water | 35 | led-planted | 11.8 | 120 (110-130) | 150 | +25% | B |
| gen-wrgb2-60 | Chihiros WRGB II 60 cm (~75 W), 14.2 in water | 75 | led-planted | 14.2 | 140 (130-150) | 238.1 | +70% | B |
| finnex-hlc-5 | Finnex Planted+ 24/7 HLC (19 W, 24 in), 5 in below the surface | 19 | led-planted | 5 | 155 (155-155) | 130.8 | -16% | B |
| finnex-hlc-9.5 | Finnex Planted+ 24/7 HLC (19 W, 24 in), 9.5 in below the surface | 19 | led-planted | 9.5 | 127 (127-127) | 89.8 | -29% | B |
| t5-2x54-30 | 2 x 54 W T5HO, 30 in above the substrate | 108 | t5-refl | 20 | 60 (50-70) | 48.2 | -20% | B |
| t5-1x54-24 | 1 x 54 W T5HO at the top of a 24 in tank | 54 | t5-refl | 22 | 40 (35-45) | 41 | +3% | B |
| t5-2x55-20 | 2 x 55 W T5HO, 20 in from the substrate (45 gal 36 x 18 x 12) | 110 | t5-refl | 12 | 45 (35-50) | 80.8 | +80% | B/C |
| t5-2x35-25 | 2 x 35 W T5HO (29 in), 32 x 18 x 25 in, 3 in above water | 70 | t5-refl | 25 | 80 (80-80) | 65.4 | -18% | C |

## Bias
All: n=44, median -38%, in the source range 5/44.

### By source group
| bucket | n | median error | range |
|---|---|---|---|
| aquariumpardata | 18 | -37% | -57% to 34% |
| portland-in-air | 3 | -45% | -48% to -45% |
| jbl | 4 | -42% | -62% to -35% |
| fluval | 11 | -64% | -83% to 36% |
| gensou | 2 | +48% | 25% to 70% |
| fishtanksetups | 2 | -22% | -29% to -16% |
| t5 | 4 | -7% | -20% to 80% |

### By lamp
| bucket | n | median error | range |
|---|---|---|---|
| led-planted | 27 | -40% | -83% to 70% |
| led-white | 13 | -44% | -62% to 14% |
| t5-refl | 4 | -7% | -20% to 80% |

### By depth (in)
| bucket | n | median error | range |
|---|---|---|---|
| 7-13 | 22 | -38% | -57% to 80% |
| 14-19 | 7 | -35% | -57% to 70% |
| 20+ | 7 | -18% | -41% to 36% |
| <=6 | 8 | -65% | -83% to -16% |

### By watts
| bucket | n | median error | range |
|---|---|---|---|
| >40 W | 22 | -35% | -83% to 80% |
| 21-40 W | 14 | -46% | -83% to 25% |
| <=20 W | 8 | -28% | -57% to 14% |

## Reading the table
- Beyond 6 in (36 scenarios): median -36%, only 12 within +-30%. LED alone: median -38%, 9 of 32 within +-30%.
- The in-WATER / substrate scenarios the plant gate actually uses (JBL, Hagen 18 and 24 in, Gensou, Finnex, T5; n=12): median -9%, so the model is roughly right where plants live, and low mainly on the air-gap, near-field and Seneye (aquariumpardata) rows. Those rows are one source with unstated water/air and a different meter; treat the -37% there as probable meter/geometry mismatch as much as model error.
- Within 6 in of a bar (Fluval chart 3 and 6 in, JBL 4 in): -62% to -83%. Real bars are a dense strip of lenses; ours is two rows of up to 24 points. Nobody grows plants at 3-6 in, so this affects only the PAR-at-surface readout.
- Spread between similar fixtures is large (Chihiros RGB 60 +34%, Twinstar 900E -36%, same model of lamp): the watts-only estimate carries about +-40% per fixture whatever the tuning. Rated watts are often not wall watts either (Chihiros "50 W" for a 22 in bar is doubtful).
- T5 HO: median -7%, but one +80% (2 x 55 W with 18-month-old bulbs, 36 x 18 x 12 in tank: old bulbs).
- No scenario of ours has a depth-trend problem: error does not grow with depth in water (JBL -62/-47/-35/-37% shrinks with depth, i.e. the shortfall is near the lamp).

## Proposed fixes, ranked by error removed (NOT applied; Nathan decides)
1. Raise the generic LED wall efficacy (TECHS led-planted / led-white ppe x eta, now 1.15) by about 1.4x (to ~1.6). Removes the -35 to -38% median on 32 LED scenarios beyond 6 in; raises the in-water group from -9% to about +30%, so it overshoots there. A compromise of about 1.2x (1.4) leaves the in-air rows at -25% and the in-water rows near +8%. This reverses part of the 2026-10-27 audit (which lowered it against Fluval 46 W / Gensou): the evidence conflicts, since Gensou reads +25 to +70% here while Seneye rows read -37%. Decide which evidence the gate should follow.
2. Model the LED bar as a denser, narrower-source strip (more rows / points, or an area source) so near-field (under 6 in) stops reading -60 to -83%. Only matters for the surface readout, not the plant gate.
3. Give rated vs wall watts a note in the light product notes: error per fixture is +-40% whatever the global factor; the UI's PAR override field (every-price-guess-plus-override rule applies to PAR too) is the real remedy for a known fixture.
4. T5: leave alone (median -7%); add an age/bulb note instead.

Gaps: no 2Hr Aquarist, UKAPS, Reef2Reef or Apogee planted-tank tables reachable (blocked); no bare T5 / T8 / CFL / MH planted data; two or more sources per scenario only for a few (Chihiros RGB 60, FugeRay, JBL, Fluval).
