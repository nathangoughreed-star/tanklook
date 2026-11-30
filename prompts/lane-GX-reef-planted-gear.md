Read HANDOFF.md first ("Start here" and the current-lanes table), then research/tech-audit.md (today's gear audit: the
product list and Amazon evidence for your lane) and research/gear-popular/{filters,heaters,lights}.md (how the earlier lanes
researched and entered products: copy their pattern). Code to read: src/data/gear-catalog.json, src/data/gearCatalog.ts
(filterProduct / heaterProduct / listedPrice), src/data/tech.json (rows + gear parts), src/scene/tech.ts, src/ui/techMenu.ts,
src/render/gear3d.ts, src/data/gear-deals.json. Memory: shared-folder-commits.md, push-live-is-fine.md,
real-gear-true-colours.md, us-units-in-chat.md.

You are lane GX: real reef and planted-tank gear. Add named products for protein skimmers, UV sterilizers, CO2 kits, auto
top-off (ATO) units and chillers, about 35 in all. These rows are generic today (tech.json gear: skimmerhob, skimmer, uv,
co2kit, ato, chiller).

Skimmers (~9): Coralife Biocube, M-50 mini hang-on (53 gal), AQQA HOB, IOAOI HOB and in-sump, MagTool DC N100 / N130 / N170
Plus, OASE CrystalSkim 350 / 600 (freshwater surface skimmers, a new kind: `surface`), plus Reef Octopus Classic 110-INT by
hand.
UV (~8): internal green-water-killer pump, hygger UV with timer, Fluval in-line UVC, 13 W clarifier. The 158 / 200 GPH
filter-with-UV products are filters with a UV flag: enter them under `filters` and tell the coordinator; do not double-list.
CO2 (~8): FZONE CGA320 dual-stage, FZONE single-stage, FZONE mini dual-stage, FZONE mini kit, 45 g / 80 g disposable-cartridge
desktop kits, 2 L DIY generator.
ATO (~6): the Useek-style dual-sensor unit, FZONE QST2.0, FZONE dual optical, MagTool. Record sensor count and pump type (the
model's flood-risk note names single-sensor units).
Chillers (~6): the two PAIZOO / generic chiller fans (evaporative cooling is a few degrees only: model it so), 1/10 HP 42 gal
and 1/3 HP 79-110 gal compressor units. Tie them to the existing heatLoss / offerChiller maths in scene/tech.ts.

Model: each product sets price, watts, rated gallons (skimmers are rated at about 1.5 to 2 times the tank, so state the real
tank size), consumables where they exist (UV bulb yearly, CO2 refill) and the tank range it suits. The Tech menu gets a picker
per row like heater / filter. A product too small for the tank shows in the existing under-sized warnings, no new system.

Files you own: the skimmer / uv / co2 / ato / chiller entries of tech.json gear, new `skimmers`, `uv`, `co2`, `ato`, `chillers`
sections of gear-catalog.json with lookups in gearCatalog.ts, those parts in render/gear3d.ts, those rows of ui/techMenu.ts.
Running at the same time: GP (pumps) and GL (lights): keep out of their sections. A shared helper in gearCatalog.ts /
techMenu.ts goes in its own small commit first, with a note to the coordinator.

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
