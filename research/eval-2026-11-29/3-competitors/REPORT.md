# Eval 3: competitor head-to-head (2026-11-29)

A Sonnet subagent ran this (about 150k tokens). It could not write files, so the parent chat saved its report here.

**Method:** one 800x600 browser pane, shared with two other agents. No accounts or sign-ups.
**Jobs:** J1, stock a 20-gal freshwater community. J2, a small reef. J3, a planted scape.
**Scores:** 1-5, where 5 is best. One reviewer's judgment after short sessions.

## Score grid
Columns: time to answer / trust / visual / gear+prices / breadth / friction (5 = none)

| Tool | J1 | J2 | J3 |
|---|---|---|---|
| TankLook | 3/5/4/4/5/3 | 3/4/4/4/3/3 | 3/4/5/4/5/3 |
| Aquascaper Studio | 2/1/3/1/1/3 | 1/1/2/1/1/2 | 3/1/4/1/2/3 |
| AqAdvisor | 4/3/1/3/4/3 | 2/2/1/2/1/3 | 1/1/1/1/1/1 |
| TankMates | 5/3/4/4/4/4 | 1/1/1/1/1/1 | 4/2/4/3/3/4 |

- TankLook wins on trust and breadth.
- TankMates beats TankLook on time to first answer.
- Aquascaper Studio has no verdict at all.
- The J2 and J3 scores rest partly on lists and labels, not full builds.

## TankLook
**J1**
- The default tank is a 30-gal breeder with an angelfish already in it.
- Swapping to a 20-gal long (812 commercial tanks to pick from) did not register after several tries, so every number below is on 31.7 gal.
- Adding 8 cardinal tetras gave Caution / $340 / 79 F / fits right away.
- The Habitat check is the best explanation of any tool tested:
  - room used 27%, with marks at 75% and 100% and a tank-minimum line
  - five ratings, one per topic
  - a "Fix it" button on the one Caution (no filter)
  - an AqAdvisor cross-check link and a "How we calculate" page
- Discover > Whole tank offers ready setups (Dutch Garden, Blackwater Creek) and lists the exact adds and removes before Apply.

**J2**
- Saltwater is a toggle in the Tank section.
- 33 animals, each with a specific reason. Examples: chromis "wants about 35.5 in long, this one is 24 in"; clownfish "heater not chosen, wants 75-81 F".
- Coral placement and reef lighting were not tried.
- Possible bug: in saltwater mode the Plants list still showed 55 plants, freshwater ones included.

**J3**
- 55 plants in 7 groups, with light and care labels.
- A growth-over-time slider, a PAR overlay and a printable shopping list.
- Placing and sculpting were not tried.

**Friction:** a dense first screen on a small pane, and panels that shift under your clicks.

## Aquascaper Studio
**Since 11-25:** new Freshwater, Saltwater, Plants, Creatures, Materials and Guides pages, and the builder is now labelled "Early access".
- Saltwater is guide content only: four reef styles, eight species and chemistry targets. No stocking check, sizes, gear or prices.

**J1**
- 7 freshwater fish plus a shrimp tab. Add puts in 8 at a time.
- 16 neons gave no warning and no volume figure.
- The tank stays drained until you fill it under Tools.
- Metric only (182 L, 90x45x45 cm).
- It cannot say whether a stocking is OK.

**J2:** not possible in the builder.

**J3** is their strength:
- brush-sculpted substrate
- hardscape: dragon stone, lava rock, spiderwood, driftwood
- plants, carpets and moss
- Tools for water, light and filter
- But no prices or shopping list, and the plant thumbnails were placeholder icons.

**Fish:** the thumbnails are flat illustrations that read fine. The tank was drained, so the agent never saw fish swim and can't confirm or refute "weak fish models".

### Concrete likenesses to TankLook
1. **Layout:** a dark teal-navy UI with a left rail of icons over labels (their Tanks / Substrate / Hardscape / Planting / Fish against our Tank / Hardscape / Plants / Animals / Equipment), a panel beside or below the 3D view, and a camera button top-right.
2. **A "Live" label:** a "Live" chip in their header; our "Live: edits change your tank now".
3. **Picking animals:** a selected-item card with an Add button and an "In the tank" list with - / + counts.
4. **The tank view:** a glass tank with an overhead light bar on a soft grey backdrop, and the same double-click camera hints.
5. **Setup nudges:** "Next: pour the substrate" against our "1 of 5 setup steps done".
6. **Schools:** schooling fish added in groups of 8.

The likeness is in information architecture and chrome, not the engine. They are metric-only, early and low-poly, and their builder has no verdict, gear, prices or reef.

## AqAdvisor
- Fast and tiny: 90 tank presets, 367 filters, 917 species.
- Test: 6 panda cory, 8 harlequin rasbora and 1 honey gourami in a "20g long" (30x12x12 in, 18.7 gal) with an Aqueon QuietFlow 30.
- It returned:
  - stocking 61%
  - filtration 205%
  - water change 22% a week
  - 22-25 C, pH 6-7.8, 5-15 dH
- The setup is bookmarkable by URL. The verdict is numbers with little reasoning.
- No visual, no prices, no scape. A shoe-ad strip sits at the top of the page, and the plain form is rough on a phone.
- A Saltwater Advisor tab exists (not tried).

## TankMates
- It opens on a populated 3D tank (60x30x30 cm, 54 L) with substrate, rock and a swimming fish.
- Every species card is already badged Compatible / With conditions / Not recommended, for the current tank and group size. Example: neon tetra "groups of 8+" came up Not recommended in 54 L.
- One tap on Panda corydoras added a group of 6.
- Costs panel:
  - $299.60 for the small tank
  - prices for 40+ countries, with "tap any price to put in your own"
  - tank and equipment prices come from real UAE shops; the rest are estimates
- 883 animals, an AI helper and fish ID from a photo.
- Visually good for freshwater.
- No saltwater or reef.
- A badge per card rather than a breakdown by topic.
- Sign in to save.

## Where we win
- **The verdict explains itself:** a rating per topic, numbers, a fix button, a method page and the AqAdvisor cross-check.
- **Reef:** the only builder with a saltwater mode and reasons per species.
- **Gear and prices:** a real catalogue, the light overlay, a shopping list, US units.
- **Plant depth:** the growth slider, care labels and Discover.

## Where we lose
- **Time to first answer:** TankMates opens already stocked and badged. Ours opens on a 30-gal with an angelfish, and swapping the tank was clumsy.
- A dense first screen on a small pane.
- Unsuitable species are hidden behind a "Fits this tank" toggle (94 held back) instead of each card being badged.
- AqAdvisor's single form is quicker for a user who already knows what to type.

## Where we look the same
- **Aquascaper Studio:** the chrome is close enough that side-by-side screenshots could confuse a casual viewer, and our real differences don't show in a screenshot. A more distinct visual identity would help.
- **TankMates:** the same pitch of a 3D plan, compatibility, a price list and sharing. They have the bigger encyclopedia, plus games.

## What to copy
1. **TankMates:** open on a populated example and badge every card for the current tank; prices per country.
2. **TankMates:** an AI helper, and fish ID from a photo.
3. **AqAdvisor:** a bookmarkable URL that carries the whole setup, a juvenile-size mode, and filtration capacity as a headline number.
4. **Aquascaper Studio:** the "Next:" hints, look toggles in one row (Fit tank / Glass / Grid), and guide pages that link into the builder (good for search traffic).

## Caveats
- J2 and J3 were partly read from lists, not full builds.
- All TankLook stocking numbers are on the 30-gal breeder.
- The build number was not checked.
