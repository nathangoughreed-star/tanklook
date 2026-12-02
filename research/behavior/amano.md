# Amano shrimp (Caridina multidentata): ethogram (R208)

Source: a ChatGPT answer to the scoped prompt, gathered by Nathan on 2026-11-28. This is a digest; the full answer is in the C25 chat transcript.

**Character:** a surface-oriented, opportunistic forager that is "almost always fiddling with something". **Plants, wood, rock and glass are one connected terrain at any angle**, and swimming mostly links one surface to the next. **The antennae and feeding claws keep up nearly continuous secondary motion.** Social contact only happens when shrimp converge on food: no bonds, no territory.

**Movement:** walks on alternating thin legs, body steady, antennae sweeping ahead. Climbs by gripping uneven spots: sideways, up, upside down. Swims with rhythmic swimmerets, body stretched out, walking legs tucked loosely. When still it grips the surface while its mouthparts and antennae keep moving. **Escape: a sudden abdomen curl and tail fan launches it backward**, then it rights itself and swims off or grabs a surface. The tail is never used for normal forward swimming.

**Ethogram:** walks while grazing (very often, nearly anywhere); walks briskly to food or cover (often); climbs stems and leaf edges (often); **walks upside down under leaves and overhangs** (often); walks on glass (sometimes); swims forward (sometimes, brief); hops between surfaces (often); rests stuck to a surface (sometimes); shelters in plants or under hardscape (sometimes); forages at night (often). **Picks fast with alternating claws** (very often); tugs and gathers algae strands (often); picks over individual substrate grains (often); grazes wood, rock and moss (often); heads for food that goes in (often); **swarms food from all sides** (often); **grabs a piece and carries it somewhere quieter** (often); holds a big piece under its head and picks at it (often); takes food at the surface, flipped over (occasionally reported); scavenges dead tissue. Loose clusters on rich surfaces; antennae touch on meeting; steps around others; big shrimp shove in at food; tug-of-war over a piece; steals fish food; moves away from fish. Grooms its legs and antennae (often); freezes when startled; tail-flick escape, sometimes several in a row; frantic swimming (stress, or males searching for a female, which looks similar); climbs out of the water (occasionally); stress stillness. Molt: withdraws beforehand, sheds (rarely seen), hides afterwards, the empty shell gets eaten. Females fan carried eggs.

**Generic-animation mistakes (its list):** swimming too much instead of walking and climbing; body kept horizontal on every surface; claws still while grazing; symmetrical or looping antennae; tail flicks used for normal swimming; coordinated groups; food fights as long combat; never hanging under leaves; fresh molts out in the open; treating the floor as the main habitat instead of every surface.

## Walking speeds (R258, Nathan 2026-12-01: "shrimp are too fast when crawling, tune them down a lot")

Stored as **inches per minute while walking** (`inPerMin` in `src/behavior/species.json` for the ?bh Amano; `inPerMin` in `src/scene/crawlPace.ts` for every shrimp on the old sim). A walk is a few seconds of edging along while grazing, then a pick pause of 15-45 s (?bh) / roughly 30 s (old sim) with the claws working; the shrimp is stationary 80-90 % of the time. The tail-flip escape (`flip` clip) and the fast startle bolt are untouched. Swimming hops between surfaces (a real behaviour) are separate and are not slowed here.

| species | in/min walking | body length | confidence | basis |
|---|---|---|---|---|
| cherry / cajun dwarf (Neocaridina) | 5 | 0.8-1 in | guess | no measured walking speed found for any Neocaridina or Caridina |
| Amano (Caridina multidentata) | 8 | 1.5-2 in | guess | same; scaled up with body length |
| CPO dwarf crayfish | 4 | 0.8 in | guess | same |
| cleaner shrimp | 6 | 1.6 in | guess | same |
| ghost / glass shrimp | not on the crawler (no entry in crawlPace.ts) | | none | unchanged: not modelled as a crawler |
| crabs / crayfish | unchanged (0.7-1 in/s) | | n/a | not asked; they walk briskly in bursts, left alone |

Searches done (nothing usable found): Neocaridina / Caridina walking speed in cm/s or BL/s; Neocaridina davidi video-tracking velocity (PeerJ 12442 on N. palmata reports distance and freezing, not speed); Palaemonetes walking speed. Related numbers found are for other animals and do not apply: red swamp crayfish walking 18.5 cm/s (a different genus, likely a driven walk), kuruma shrimp swimming about 3.3 BL/s, mysid swimming up to 12 BL/s, marsh grass shrimp swimming gait (arXiv 2504.04236). The values are therefore set from the coordinator's brief (a slow few body lengths per minute while grazing, brisk only in short bursts), not from a measurement: replace them when a measured aquarium value turns up.

Before / after (headless sim, 30 min, crawling only; raw lines in `research/behavior/s2/e-shrimp-before-measure.txt` and `-after-measure.txt`): ?bh Amano 8.5 -> 1.9 in/min mean, stationary 77 -> 82 %. Old sim mean in/min / stationary: cherry 1.48 / 29 % -> 0.55 / 50 %; cajun 1.48 -> 0.55; Amano 1.85 / 26 % -> 0.87 / 37 %; CPO 1.33 -> 0.44; cleaner 1.63 -> 0.65.
