Read HANDOFF.md first ("Start here" and the current-lanes table), then research/tech-audit.md (today's gear audit: the
product list and Amazon evidence for your lane) and research/gear-popular/{filters,heaters,lights}.md (how the earlier lanes
researched and entered products: copy their pattern). Code to read: src/data/gear-catalog.json, src/data/gearCatalog.ts
(filterProduct / heaterProduct / listedPrice), src/data/tech.json (rows + gear parts), src/scene/tech.ts, src/ui/techMenu.ts,
src/render/gear3d.ts, src/data/gear-deals.json. Memory: shared-folder-commits.md, push-live-is-fine.md,
real-gear-true-colours.md, us-units-in-chat.md.

You are lane GL: real lights. Extend `lights` in gear-catalog.json (18 today) by about 20 products and make the light check
use them for reef.

Reef LEDs (~10): NICREW HyperReef Gen 2 100 / 150 / 200 W, NICREW NavaReef 65 / 135 W, NICREW ClassicLED Marine 48 W,
VIPARSPECTRA 165 W, Pawfly 48 W saltwater (48-54 in), the 95 W and 140 W sunrise / moonlight generics, the 60 W programmable.
Add AquaIllumination Prime 16 HD and Kessil A80 by hand as the premium references (they were not on the first search page).

Freshwater fill-in (~10): NEOAQLUX 24/7 12-18 in, AQQA 24/7 (both), Pawfly 5 W 8 in and 6 W clip, MQ 8 in submersible, COVOART
15 in, AQUANEAT 7.5 in submersible, SEAOURA 27 in and 11 in submersible, Novique 8 W clip, hygger 8 W submersible, hygger
multi-channel clip.

Model: see how src/scene/lightproduct.ts, lightcheck.ts, lightneeds.ts and kitlight.ts use a product today (length vs tank
length, watts, spectrum, PAR if present). Reef products need what the coral check wants: watts per gallon is a poor proxy, so
use published PAR at a stated depth only when the maker or a measured source gives it, else mark the field "unknown" and let
the check say so. A light that is too short for the tank, or too weak / strong for the corals in the tank, must be named in
the existing light warnings, not a new system.

Files you own: the `lights` section of gear-catalog.json, src/scene/lightproduct.ts, lightcheck.ts, lightneeds.ts, the light
part of render/gear3d.ts and the light picker in ui/techMenu.ts. Running at the same time: GP (pumps) and GX (reef and planted
gear): keep out of their sections. A shared helper in gearCatalog.ts / techMenu.ts goes in its own small commit first, with a
note to the coordinator.

Method per product (no model calls for data; use the built-in browser on amazon.com, one page per product): read the product
page for exact name, brand, watts / dimensions, price, rating count and "bought in past month", and save a photo reference for
the colours. Never invent a spec: a spec you cannot read stays out and the product is listed as "needs spec" in your notes.
Entries carry the Amazon URL and the date seen, like the heater rows do.

Rules: add a product row only where the tool can use it (the picker must change a number: price, watts, flow, coverage, noise
or a check). Parts are drawn in their real per-part colours (geometry may stay simple). No scene version bump; an old file
without the new field must load and price exactly as before (check the anchor baseline and existing tests: run tsc and the
full test suite; any fingerprint or baseline that moves is explained to the coordinator before you touch it). Questions to
Nathan about a drawing or a screen come with pictures (SendUserFile), per CLAUDE.md. Report ONCE to the coordinator: the
commit sha(s) on your branch, the product count added, what is "needs spec", and screenshots of the picker and one 3D part.
Do not push; the coordinator pushes. Commit by path only (never -a). US units in every chat message. Hand off at about 12 %
context. Update research/tech-audit.md (your section's status line) at the end.
