# EV3: saltwater credible (R224), 2026-11-30

Build test (dev server, clean profile): Blank tank > Saltwater > 20 gal high (23.9 x 12.1 x 16.6 in) > 2 ocellaris clownfish, turbo snail, blue-leg hermit crab, skunk cleaner shrimp (the cleanup crew) > mushroom coral, zoanthids, leather coral.

1. `01-animals-corals.jpg`: Animals in a saltwater tank, the new Corals group (10 corals, each with care level, light PAR range and where on the rock it goes).
2. `02-20gal-high-clowns-corals-crew.jpg`: the 20 gal high with the clownfish pair, crew and corals in the scene.
3. `03-notes-coral-light-unset.jpg`: Notes: with corals in the tank and no light set the verdict now says so (before: nothing).
4. `04-plants-saltwater-macroalgae-only.jpg`: Plants in saltwater: only macroalgae, with the reason; corals are under Animals.

Not screenshotted: Discover > Whole tank (unit test `test/ev3-saltwater.test.ts` covers it: every candidate over a saltwater tank is saltwater stock, no freshwater plants), the 23.9 in vs 24 in line (test covers it).

## What a nano reef is still missing (item 5, no art added in this lane)
Only inverts today: hermit crab, cleaner shrimp, turbo snail, bubble-tip anemone.
- Cleanup crew breadth: nassarius snails, astraea / cerith snails, emerald crab, peppermint shrimp, brittle / serpent stars, sea hare. One species each for algae, sand and detritus is the usual crew; turbo + hermit leave sand and detritus uncovered.
- Hosts and anemone partners: no second anemone (rock flower, condy), no porcelain crab, no maroon / pink skunk clownfish pair variants beyond ocellaris.
- Corals have no species rows: they are placed pieces, so no stocking load, no sting reach, no coral-vs-coral spacing check, and no price per frag (they cost like a generic coral class).
- Clams (maxima, derasa) and feather dusters / tube worms: planned in `research/design/sessile-livestock.md`, not built.
- Gear: EV2 (build 3463) already added the salt kit, rock and RO/DI and fixed the refractometer double count; dropped from this list.
- The "Soft coral" / "LPS" / "SPS" kit chips on Equipment apply a generic light with no power set, so the coral-light check stays "not set" until a real reef light is chosen.
- Reef example lid: fixed in the follow-up (open top -> mesh lid; the royal gramma, firefish, watchman goby and turbo snails need a lid).
