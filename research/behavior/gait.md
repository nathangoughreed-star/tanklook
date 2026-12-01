# Gaits (R244)

Nathan, after watching ?scene=bh1&bh: the angels are way too fast, not graceful, "jumping and darting around everywhere"; bettas too: "95% of the time they gently float in the direction they want or hover with pulses of their pectoral fins", fast only on a startle.

## What was wrong (measured, bh1 tank, 3 seeds x 300 s, no taps)
- **Startle is not the cause.** `react()` (the dart) is reached only from `startle()` (a tap / glass tap, roam.ts) and from a bolting neighbour's spread. A 15-minute logged run with no taps made **0 frights** (`frightLog`, test/behaviorGaitMeasure.test.ts). No fish startles another by merely passing within 380 mm: that radius belongs to the tap. (The tap label "startled" also shows for any moving *hide* goal; that is a label, not a dart.) What reads as darting was the clock: angel bursts of 0.4-0.9 s at peak 2.6 BL/s x 0.8-1.2, glide decaying fast (exp(-2.2)), then pauses: stop-start every 2-3 s, peaks to 3.4 BL/s, and the uneven spacing of the track in `s2/d-angel-before-1.jpg`.
- Dart numbers were large: angel dart = 3 x cruise peak = up to 9 BL/s for 5 s with a 1.5x turn rate; betta 2.6 x 3.2 = 10 BL/s.

## What changed
- `src/behavior/gait.ts`: four gaits (glider / cruiser / darter / hoverer) giving defaults for `speedBL`, `clock` (now with `ramp`, `decay`, `pulse`), `turn` and `startle` {radius, chance, dartT, dartTurn, dartSpeed, spread}. `species.json` has `gait` on every species; any number written in the species file overrides the gait (species.ts `resolve`).
- `clock.ts`: `ramp` = burst ramp seconds, `decay` = glide decay divisor, `pulse` = pectoral pulses per second while still (`pulseFan`: a ~0.4 s fan per pulse instead of a held fan). Defaults reproduce the old clock.
- `tailSim.ts`: dart length and dart turn from the gait; tap radius x gait radius and chance x gait chance (also undSim, crawlSim); hovering glider/hoverer fan in pulses (`P.fan`), with sub-2%-of-length drifting position corrections in the drawn pose only; `frightLog` debug counter.
- **For FN1 (not done by me):** the pulse is the existing `fan` pose input (0..1, ~0.4 s pulses at 0.4-0.45 Hz, 0.1 between). If the pectoral shader smooths or saturates `fan`, a dedicated `pectoralPulse` would be needed; I changed nothing in fish3d.ts / swim.ts / fin shader. Burst yaw sway (tailSim `sway`) is untouched; glider/hoverer bursts are soft but still carry it.

## Gaits and species
| species | gait | speedBL | clock (burst / glide / pause, s) | turn deg/s | startle radius x chance | dart |
|---|---|---|---|---|---|---|
| angel | glider | 1.2 | 1.5-3 / 2-4.5 / 0.5-2, ramp 0.7, decay 1.2 | 65 / 35 | 0.55 x 0.5 | 2.5x for 1 s |
| betta | hoverer | 0.9 | 1.2-2.6 / 1.8-4 / 1-3, ramp 0.6, decay 1.2, pulses 0.45 Hz | 80 / 40 | 0.5 x 0.5 | 8x for 1 s |
| kribensis | cruiser | 2.2 | 0.4-1 / 0.7-1.8 / 0.4-1.4, ramp 0.25 | 200 / 80 | 0.8 x 0.8 | 2x (file) |
| pandacory | darter | 4 (file) | file (explosive) | file (420/90) | 1 x 1.2 | 1.6x (file) |
| peacockgudgeon | darter | 3.5 | file | file | 1 x 1.2 | 2.2x (file) |
| kuhli | cruiser | 1.3 (file) | file | file | 0.8 x 0.8 | 2x (file) |
| bristlenose | cruiser | 0.6 (file) | file | file | 0.8 x 0.8 | clamp |
| oto | darter | 1.4 (file) | file | file | 1 x 1.2 | clamp |
| amano | cruiser | 0.7 (file) | file | file | 0.8 x 0.8 | tail-flip clip |
| nerite | glider | 0.3 (file) | file | file | 0.55 x 0.5 | shell-pull clip |

Species changed: **angel, betta, kribensis, pandacory, peacockgudgeon** (speed / clock / turn / dart). The other five only gained a gait name and gait startle sensitivity (the crawlers' own numbers stand).

## Cruise-speed sanity check (body lengths per second, peak of a burst; time average is about half)
| species | old | new | why |
|---|---|---|---|
| angel | 2.6 (dart 7.8) | 1.2 (dart 3.0) | slow glide Nathan asked for (0.8-1.2); angelfish swim by slow pectoral "rowing" with the tail still |
| betta | 3.2 (dart 8.3) | 0.9 (dart 7.2) | gentle float; real fast-start kept |
| kribensis | 3.0 | 2.2 | mid-water cichlid, short moves between cave and floor |
| pandacory | 6.0 (dart 9.6) | 4.0 (dart 6.4) | a cory walks the floor ~1 BL/s; 6 BL/s sustained was a burst speed (FishBase: burst ~10x sustained) |
| peacockgudgeon | 5.0 (dart 11) | 3.5 (dart 7.7) | a perching dwarf goby hops; short dashes only |
| kuhli | 1.3 | 1.3 | eel-like fish measured 0.2-2 BL/s in a search excerpt; fine |
| bristlenose 0.6, oto 1.4, amano 0.7, nerite 0.3 | unchanged | unchanged | crawlers: walking speeds; judged plausible, not measured |

## Time share and speed, before vs after (sim, bh1 tank, 3 x 300 s, per fish, 20 Hz)
Hover = under 0.15 BL/s, cruise = 0.15-2 BL/s, burst = over 2 BL/s (one threshold for all species). Body lengths used: angel 4 in, betta 2.4 in, krib 3.1 in, cory 1.8 in, gudgeon 1.4 in, kuhli 3.3 in.

| species | hover before -> after | cruise | burst | mean BL/s | peak BL/s |
|---|---|---|---|---|---|
| angel | 64% -> 58% | 33% -> 42% | 2.8% -> 0% | 0.31 -> 0.25 | 3.4 -> 1.7 |
| betta | 74% -> 62% | 23% -> 38% | 3.9% -> 0.1% | 0.30 -> 0.19 | 4.7 -> 6.2 (a one-frame spike, not a dart: no fright was logged) |
| kribensis | 57% -> 59% | 36% -> 39% | 6.7% -> 2.2% | 0.48 -> 0.36 | 4.6 -> 3.8 |
| pandacory | 53% -> 47% | 33% -> 43% | 13.4% -> 9.7% | 0.61 -> 0.55 | 17.2 -> 16.1 |
| peacockgudgeon | 74% -> 72% | 16% -> 20% | 9.8% -> 7.5% | 0.50 -> 0.40 | 9.4 -> 8.8 |
| kuhli | 84% -> 82% | 16% -> 18% | 0.1% -> 0.1% | 0.15 -> 0.16 | 2.4 -> 2.3 |

Frights per fish-minute with no taps: 0 for every species (log is empty). Betta now spends 99.9% of its time at or under 2 BL/s (target "95% gentle"); the drift speed while cruising is about 0.5-1 BL/s. Raw numbers: `s2/gait-measure-before.json`, `s2/gait-measure-after.json` (and `-before-r244.json`: same code with the old angel/betta numbers restored in memory).

## Strips (research/behavior/s2/)
`d-angel-before-1.jpg` / `d-angel-after-1.jpg` and `d-betta-before-1.jpg` / `d-betta-after-1.jpg`: side-view tracks of the two angels (and the betta) over 16 s of sim, dot every 0.25 s, dot brightness = pectoral fan. Before: bunched-then-stretched dot spacing (stop-start), peaks 3.1 BL/s. After: even spacing, never above 1.0 BL/s. These are sim tracks, not rendered frames (the shared Browser pane was switched to another chat's dev server mid-capture).

## Real-world basis (only what I read; the rest is judgement)
- FishBase manual, "The SWIMMING and SPEED Tables" (https://fishbase.se/manual/FishBaseThe_SWIMMING_and_SPEED_Tables.htm), read: sustained swimming is held more than 3 min, burst only seconds; "burst speed is about 10 times higher than sustained speed". It gives no BL/s values for single species. Used for: burst-versus-cruise ratio, and not to treat a burst speed as a cruise.
- FishBase Betta splendens page (https://www.fishbase.se/summary/4768), read: max 6.5 cm, standing waters of floodplains, canals, rice paddies, air breather. Used for: a still-water species with no need for sustained swimming.
- Wikipedia "Fish locomotion" (https://en.wikipedia.org/wiki/Fish_locomotion), read: describes labriform (pectoral) swimming, drag-based rowing; gives no BL/s numbers.
- Seen only as web-search result excerpts, **not read in full, treat as unverified**: Blake 1979 J. Exp. Biol. 82:255 (angelfish steady slow swimming by alternating pectoral rowing strokes, tail inactive); a high-speed angelfish escape study (J. Exp. Biol. 200(11):1549, turning radius ~0.065 BL; the PDF returned 403, so I could not read it); Bainbridge-type statements that many fish sustain 3-6 BL/s; bluegill labriform speed limit ~1 BL/s before the tail joins (Gibb et al. 1994 PDF listed, not opened).
- The ethograms already in this folder (angelfish.md: "gentle moves on pectorals plus small tail strokes", "bursts far faster than its cruising", "constant forward swimming" and "bursts barely faster than cruising" as generic-animation mistakes) and Nathan's own watching (2026-12-01) are the primary basis. All speeds are judgement tuned on screen, as species.json says.

## Not done / caveats
- No rendered before/after frames; the browser pane is shared and was taken over by another dev server. The dev server on port 5181 is running for Nathan's own look (`?scene=bh1&bh`).
- Peak pandacory 16 BL/s and betta 6.2 BL/s single-frame spikes come from the separation/collision push (tailSim `separate`/`collide`, up to 12 mm per frame), not from the clock; not touched.
- und (kuhli) dart length stays 5 s (undSim not wired to `startle.dartT`).
- Gait numbers for darters/cruisers/crawlers are mostly the old species numbers; only five species were actually retuned.

## R244b: betta hover with fin flicks
- Hoverer in a hover (rest, or a pause while still): tail beat 0, no idle body wafting, pectoral fan pulses as in R244, tiny position drift. Every 8-25 s (random, only while still) one stereotyped flick of 0.3-0.6 s: caudal swish (`calm` pulse), dorsal snap or anal snap (`flare` pulse), or a small body shimmy (`bend` +-0.05 at about 3-4 Hz). No flicks in a display, a dart or while travelling.
- New pose input for FN1: **`pose.finCalm` 0..1** (src/scene/swimTypes.ts, type only): 1 = fins held relaxed and still (hover), eased to 1 over about 0.5 s when it settles, and to 0 within 0.1 s on a flick or when it moves. Set for gait `hoverer` only (the betta); absent elsewhere.
- Measured, 2 x 10 min sim, bh1 tank (`s2/betta-hover.json`): hovering (under 0.15 BL/s) 62%, drifting (0.15-1 BL/s) 35%, swimming (over 1 BL/s) 2.7%; mean 0.22 BL/s; 2.2 flicks per minute (about 1.5% of the time in a flick); in non-flick hover frames the tail beat is 0 in 94% (the rest are the first frames of a start or arrival) and finCalm is above 0.9 in 84% (the rest is the ease-in); pectoral fan above 0.3 in 8.5% of hover frames (the pulses).
- Strip `s2/f-betta-hover-strip.jpg`: 5 rendered frames, about 1.5 s apart, of the betta holding station on the rock top; gudgeons swim in front of it, so its fins are partly hidden and no flick was caught in these frames. Flick and finCalm values are verified in the sim test only; the fin look is FN1's.
## Speed by activity (R255)
Speed is now hover / cruise / travel / max by activity (research/behavior/speed.md): rest 0.7, forage and explore 1, home 1.1, follow 1.6, hide 1.8 on the hover-cruise-travel scale; per-burst lognormal draw, personality and length^-0.3 scaling; the max only in a startle dart. The gait table speedBL values are now the dart scale (max = speedBL x dart multiple), not the cruise speed.
