Read HANDOFF.md first ("Start here" and the current-lanes table), then research/tech-audit.md (today's gear audit: the
product list and Amazon evidence for your lane) and research/gear-popular/{filters,heaters,lights}.md (how the earlier lanes
researched and entered products: copy their pattern). Code to read: src/data/gear-catalog.json, src/data/gearCatalog.ts
(filterProduct / heaterProduct / listedPrice), src/data/tech.json (rows + gear parts), src/scene/tech.ts, src/ui/techMenu.ts,
src/render/gear3d.ts, src/data/gear-deals.json. Memory: shared-folder-commits.md, push-live-is-fine.md,
real-gear-true-colours.md, us-units-in-chat.md.

You are lane GP: real pumps. Add named products for the three pump rows that are generic today: air pump (gear:air-pump),
powerhead (gear:powerhead) and wavemaker (gear:wavemaker). Target about 35 products, in this order.

Air pumps (~12): Uniclife dual outlet 5-200 gal, Pawfly dual 10-200 gal, NICREW nano piezo (10 gal), AQUANEAT 20-210 gal and
300 GPH, Pawfly nano 1.3 W and 15-40 GPH, HITOP dual and 2 W single, AQQA 3 W / 3.5 W, Tetra Whisper (to 40 gal), hygger 1.5 W
mini and 4/7/11 W, AquaMiracle all-in-one.

Powerheads / wavemakers (~23): AQUANEAT 800 GPH circulation pump, hygger Mini Wave Maker (15-40 gal), hygger cross-flow 18 W
with LED controller, hygger 5-10 gal DC wave maker, DaToo 800 GPH, AquaMiracle 135 GPH, Marineland Maxi-Jet 600, Sicce Syncra
Silent 0.5, FREESEA magnetic-mount, plus aquarium-labelled VIVOSUN / PULACO / GROWNEER submersible pumps only where the
listing says aquarium or wave maker.

Model: each product sets watts, GPH (air pumps: outlets and depth rating), price, noise class, size for the 3D part and the
tank range it suits. The Tech menu gets a product picker for these rows like the heater and filter pickers (a chosen product
replaces the generic part's price / watts; the generic option stays the default). Flow rows feed the reef flow tier
(tech.ts reefFeedOf) from real GPH per gallon: check that the turnover numbers shown agree with it.

Files you own: the pump entries of src/data/tech.json gear, a new `pumps` section in gear-catalog.json and its lookups in
gearCatalog.ts, the pump part of render/gear3d.ts, the pump rows of ui/techMenu.ts. Running at the same time: GL (lights) and
GX (skimmer / UV / CO2 / ATO / chiller): keep out of their sections. If gearCatalog.ts or techMenu.ts need a shared helper,
add it in its own small commit first and tell the coordinator.

Method per product (no model calls for data; use the built-in browser on amazon.com, one page per product): read the product
page for exact name, brand, watts / GPH / dimensions, price, rating count and "bought in past month", and save a photo
reference for the colours. Never invent a spec: a spec you cannot read stays out and the product is listed as "needs spec" in
your notes. Entries carry the Amazon URL and the date seen, like the heater rows do.

Rules: add a product row only where the tool can use it (the picker must change a number: price, watts, flow, coverage, noise
or a check). Parts are drawn in their real per-part colours (geometry may stay simple). No scene version bump; an old file
without the new field must load and price exactly as before (check the anchor baseline and existing tests: run tsc and the
full test suite; any fingerprint or baseline that moves is explained to the coordinator before you touch it). Questions to
Nathan about a drawing or a screen come with pictures (SendUserFile), per CLAUDE.md. Report ONCE to the coordinator: the
commit sha(s) on your branch, the product count added, what is "needs spec", and screenshots of the picker and one 3D part.
Do not push; the coordinator pushes. Commit by path only (never -a). US units in every chat message. Hand off at about 12 %
context. Update research/tech-audit.md (your section's status line) at the end.
