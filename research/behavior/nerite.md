# Nerite snail (Neritina / Vittina natalensis): ethogram (R208)

Source: a ChatGPT answer to the scoped prompt, gathered by Nathan on 2026-11-28. This is a digest; the full answer is in the C25 chat transcript.

**Character:** "a surface-bound, persistent grazer with long, irregular activity and resting cycles." It moves according to **where the algae and biofilm are**, not toward arbitrary destinations: it works one patch, slowly uses it up and **leaves visible clean trails**. Hardly any social awareness. Long periods without moving are normal.

**Movement:** glides on muscular waves along a broad flat foot, the shell carried smoothly with little rocking. Turns by steering the head and the front of the foot, the rest following. Climbs vertical surfaces and crawls upside down the same way. **Corner transition**: reaches the front of the foot onto the next surface, then shifts its body across. Disturbed: pulls in its antennae, head and foot, and closes the operculum if threatened. **Flipped over, it reaches for a nearby surface to lever itself up; it can stay stuck on open flat substrate.**

**Ethogram:** glides on any surface (very often); grazes glass in winding paths with clean tracks (very often); grazes rock and wood following the contours (very often, often); works back and forth over one patch (often); climbs up and down (very often); crawls upside down under wood or rock (sometimes); crosses substrate (sometimes); grazes sturdy leaves without harming them (sometimes); feels around with its antennae (often); eats prepared food (some individuals). Rests stuck to a surface (very often); stays still for very long, sometimes closed up (sometimes); rests in shelter (sometimes); grazes at night (often); **explores along the waterline, rests above the water, may climb out of the tank** (normal, not a water-quality sign). Passes other snails, grazes near them, climbs over shells; shrimp pick at its shell and it doesn't care; ignores fish; mating contact; females leave white egg capsules on hard surfaces (they don't hatch in freshwater). Pulls in when touched, closes up when harassed, falls off, tries to right itself, gets stuck upside down; stress = staying closed or not attaching.

**Generic-animation mistakes (its list):** always moving; random paths ignoring the algae; sliding without the foot and shell following the surface; the shell rolling like a wheel; long waving antennae; treating the waterline as a wall; always flipping upright after a fall; hiding every time a fish passes; snails following each other; mystery-snail behaviors (siphon, floating).

## Crawl speeds, real values (R245, Nathan 2026-12-01: "snails move far far too fast")

Stored as **inches per minute while actually moving** (`inPerMin` in `src/behavior/species.json` for the ?bh nerite, `inPerMin` in `src/scene/crawlPace.ts` for every snail on the old sim). The time-averaged speed is far lower: snails stop and rasp for tens of seconds to minutes and are stationary 80-90 % of the time. No hops, no bursts; a pull-in only on a direct startle (glass tap, sudden approach), never from a tank-mate bolting past.

| species | in/min moving | confidence | basis |
|---|---|---|---|
| nerite | 1.5 | medium | Neritina punctulata migrating upstream in aggregates moved 0.08-0.17 cm/s (about 2-4 in/min), Pyron and Covich 2003 (research.fs.usda.gov/treesearch/30177): a purposeful migration peak, so a grazing glide is set below it |
| mystery / apple | 1.8 | guess | no measured Pomacea crawl speed found (only field telemetry of daily displacement, USGS, and feeding-current papers). Bigger foot than a nerite, so a little above it |
| ramshorn | 0.8 | medium | Helisoma anceps averaged 0.34 +/- 0.08 mm/s (0.8 in/min) before stimulation, SICB meeting abstract (sicb.org/?p=21441); one abstract, sample details unavailable |
| trumpet (Melanoides) | 1.0 | guess | only activity (time moving vs resting) data found, Parasites & Vectors 2013, 6:92, no speed; set near the ramshorn |
| turbo (marine) | 1.5 | guess | no source; same as nerite |

Cross-check: Britannica "How Fast Are Snails?" (britannica.com/science/How-Fast-Are-Snails): most prosobranchs under 8 cm/min (3 in/min); garden snail 1-5 cm/min. Every value is under that ceiling. Caveat: the pages were read through search summaries and page fetches that returned abstracts only (the Pembury Smith 2021 garden-snail paper gave no usable numbers). Replace guesses when a measured aquarium value turns up.

Before / after (headless sim, 30 min; raw lines in `research/behavior/s2/e-snail-before-measure.txt` and `-after-measure.txt`): ?bh nerite 6.5 in/min mean, 59 % stationary, jumps over 100 in/min -> 0.16 in/min mean, 88 % stationary, peak 1.8. Old sim nerite 3.0 -> 0.19 in/min mean (stationary 31 -> 82 %); mystery 8.0 -> 0.31; ramshorn 6.4 -> 0.14; trumpet 5.5 -> 0.13; turbo 8.9 -> 0.19.
