# GC1: cheaper CO2 options (R376), 2026-12-13

Asked (Nathan 12-13): "we need to add cheaper CO2 options. I got one from amazon that used baking soda and citric acid and it worked great for like $25. Lets do some research and add options. This method will require more maintenance and that should be reflected in its downsides (addition to upkeep time/cost wherever applicable)."

## Research (evidence class: D = documented in a page we opened, E = our estimate, U = user-reported)
The search index never surfaced an Amazon page, and desertcart returned 403, so NO Amazon listing was opened. Nathan's $25 kit is U. Everything below is hobby pages and retailer pages.

| Option | Upfront | Monthly consumable | Chore | Stability / limits | Class | Sources |
|---|---|---|---|---|---|---|
| Baking soda + citric acid reactor kit (two 2 L bottles, check valve, bubble counter) | $15-25 for a build (D), $25 Nathan's kit (U); branded generator kits list higher (Hygger $90-170, FZONE 2.5-5 L $100) | powders not in the kit (reviews: citric acid not included). About $4 a charge, weekly = about $17 a month (E: commodity powder prices, not a read listing) | mix, fill, clean the line, swap the bottle: about 10-15 min on charge day (E) | Charge lasts "4-8 weeks" in one guide (D), about a week in a forum report on a 40 gal (D), "within a month" in a review (D), a bottle of acid a day on a bad kit (D): the spread is wide. More consistent and adjustable than yeast, but no solenoid: cannot be shut off at night, output falls as the charge is used. Hygger: not for tanks over about 40 gal (150 L). Guides: 5-29 gal. Never close a valve against the reaction (pressure) | D/E/U | tropicaltreasureswyo.com DIY CO2 page; fishlore.com ratio thread and "Ever tried a co2 generator?"; hygger-online.com generator kit page; desertcart Clscea G200 listing (search snippet) |
| DIY yeast + sugar (2 L bottle) | $5-30 | about $3 (sugar, yeast) | new mix every 2-4 weeks; line film cleaned weekly (D) | 1.5-3 weeks per mix in one guide (D); uneven, fades as the mix fouls; cannot be shut off; sealed bottle can burst; weak above about 30 gal; a bottle diffuser adds about 12 ppm a day to 10 gal (author estimate) | D | aquariumscience.org low-tech CO2; qsl.net DIY CO2 treatise; ukaps yeast thread |
| Small disposable cartridge kits (20-95 g) | $30 (Fluval mini 20 g, 15 gal), $48 (FZONE 45 g), $73 (FZONE 80 g with solenoid), $90 (Fluval 88 g, 15-40 gal) | cartridge refill (NOT priced in our data: the existing co2cart part has no monthly, a gap) | about 1-3 min a week; cartridge lasts 50-90 days at 1 bubble a second, 8 h a day (D, listing) | real regulator; stable; small tanks only | D | existing catalogue (src/data/gear/co2.json: Amazon and saltwaterfish listings, 2026-10-27 and 10-29) |
| Liquid carbon (Flourish Excel and similar) | about $11-18 a bottle | about $2 a month (existing data: 500 mL, about 8 months on 20 gal) | 2-6 min a week | It is NOT CO2. Seachem says its active is a polycyclic organic molecule; independent guides call it polymerised glutaraldehyde, a biocide (algae). Seachem FAQ: large doses melt Vallisneria; says it is safe for fish and inverts at label dose, shrimp reports mixed (overdose kills). Seachem concedes results are "not as dramatic" as injection. Cannot serve plants that NEED CO2 | D | seachem.com FAQ pages; aquariumcoop forum (liquid CO2); fishforums.net (shrimp) |
| Pressurized 5 lb rig (the existing option) | about $230-250 with regulator, solenoid, cylinder (existing data), plus drop checker $20 | refill $15-30 about every 80 gal-months (existing data) | 1-3 min a week | steady, shut off at night with a solenoid, serves high light; overdose risk if mis-tuned | D (existing) | src/data/demand-items.json gear:co2-kit, gear:co2-refill |
| Other seen: paintball-tank systems, in-line diffusers | $30-150 | refill every 1-2 days for a small paintball tank (D, aquariumscience) | high | not added | D | aquariumscience.org |

What the data says about "worked great": plausible for a small tank with plants that only like CO2, but the weekly recharge, the unregulated night output and the wide spread in how long a charge lasts are real. The kit price is low; the monthly cost (about $17) and the weekly 10-15 minutes are what make the total honest. After about 3 months the pressurized rig's refill-only running cost is lower per month ($4-7) than the powders; the cheap kit wins on the first year only when the cylinder purchase is not otherwise needed.

## What was added (additive; no existing option, part or price changed)
- `src/data/tech.json`: new CO2 option `bscit` "Baking-soda + citric-acid reactor kit" (parts: new `co2bscit` + the drop checker; strength 1; risk 0.2). New gear part `co2bscit`: kit price key `gear:co2-bscit-kit` ($18 / $25 / $35), powders `gear:co2-bscit-charge` ($2.50 / $4 / $6 a charge, weekly, so about $17 a month), 8 / 12 / 18 minutes a week, `rechargeDays: 7`. Capability data on each CO2 option (`cap`: largest tank, highest plant demand it serves, recharge interval, autoPick): bscit 20 gal, serves "needed", every 7 days; yeast 30 gal, "helps", every 14 days, never auto-picked; cartridge 20 gal, "needed"; pressurized unlimited, "needed-high". Liquid carbon is not a CO2 candidate.
- `src/data/demand-items.json`: the two new price rows (sourced default; the user override field is the existing price override on the cost line).
- `src/data/gear/co2.json`: catalogue product `bscit-generic-2bottle` (kind `reactor`, price marked as an estimate so the generic part price applies). Colours are ESTIMATES (clear bottle, black cap): not verified against a photo.
- `src/scene/tech.ts` (types, REEF_PARTS, drawn-part lists), `src/render/gear3d.ts`, `cabinetGear.ts`, `plumbing.ts`: the new part draws as the generic CO2 gear (bottle plus diffuser); no new geometry was built.
- `src/demand/tech.ts`: the cost-drawer row for CO2 now reads, e.g., "CO2: Baking-soda + citric-acid reactor kit, fresh charge every 7 days", with the extra minutes and monthly in the totals (they flow through the existing demand engine, so Habitat time and the cost drawer show them).
- `src/scene/co2Pick.ts` (new): `co2DemandOf`, `co2Candidates`, `co2Pick`. `src/shell/logic/plantNeeds.ts`: the Plants card uses it.
- `src/shell/plantNeedsCard.tsx`: alternative buttons and an optional boost row.
- `src/data/provenance.ts`, `test/reefgear.test.ts` (date regex allows 12-13): bookkeeping.

## What the picker chooses when
Demand = strongest plant need in the tank: "helps" (CO2 recommended: stems, ludwigia, sagittaria), "needed" (required, not high light: none exist in the library today), "needed-high" (required, high light: red stems, carpet).
| Tank / plants | Plants card button |
|---|---|
| CO2 required, high light (red stem, carpet), any size | "Add CO2 system (+$N)" (the pressurized rig, exactly as before); no cheap kit offered |
| Plants that only like CO2, tank up to 20 gal, no CO2 | optional row: "Optional: add a baking-soda CO2 kit (+$N, recharge weekly)", with alternatives "Or add a cartridge CO2 kit" and "Or add a yeast CO2 bottle (recharge every 2 weeks)"; the hover text says minutes a week, powder cost a month, no night shut-off, tank limit |
| Same plants, 20-30 gal | nothing optional (the yeast bottle is the only one in range and is never auto-picked) |
| Over 30 gal, or salt, or dry | no cheap kit; only the rig where a plant needs it |
Behaviour change to flag: before, a required-CO2 plant in a tank up to 30 gal was offered the yeast DIY option (via the older `co2Option`, a catalogue kit at $86); now the Plants card offers the pressurized rig there, because the data says yeast cannot serve high-light CO2 plants. `co2Option` itself (used by the plant-needs generator in setupNeeds) is NOT changed, so generated scenes and prices of existing tanks do not move. QA38's Habitat fix buttons do not carry a CO2 button today (writeup: "not wired to the Habitat row"), so nothing there was touched; this lane did not edit needFix.ts or noteFixes.ts.

## Tests
`test/gc1-cheap-co2.test.ts` (13): data shape, existing options untouched, minutes and monthly higher than the rig, cost-drawer label, demand from plants, cheapest adequate by size and demand, high-demand never gets a cheap kit even at 5 gal, big tank none, salt none, card labels. Also run and green: pl2-plantneeds, reefgear, setupNeeds, tech, gearCatalog, provenanceTankmin, qa38-fixit, p4-tech, techUnits, kittech, sources, demand, priceoverride (162 tests). `npm run build` green.

## Pictures
research/screens/GC1/ (scripted headless Chrome, `scripts/gc1-shots.mjs`, lock held): see the report for the list and what each shows.

## Not verified
No Amazon listing opened (price, colours and the included parts of Nathan's kit are not confirmed). The powder cost and the weekly interval are estimates. The ppm a kit reaches was not found in any source (guides give no figure; one author's estimate is 12 ppm a day in 10 gal), so the app states no ppm. No new 3D shape. A manually chosen bscit in Equipment next to red stems still reads "met" on the Plants card (the card judges by the tank's feed level, as it does for the yeast bottle): not changed. The cartridge option has no refill cost in the data (existing gap).

## Open questions for Nathan
1. Offer a yeast DIY option at all? It is in the data and listed only as an alternative, never the cheapest pick; its notes say weak, uneven, cannot be shut off.
2. Send me the Amazon link or a photo of your kit: I will set its real name, price, colours and what is in the box (the catalogue entry is generic).
3. The optional boost button appears even when every plant is "met" (plants that like CO2). Keep it, or show it only after a "grow faster" action?
4. How long does your charge actually last? The app assumes weekly; if yours lasts two weeks, the monthly cost halves (one number: `months` on `co2bscit.monthly`).
5. Include the drop checker ($20) in the kit price? It is included, because an unregulated rig needs it, so the button reads about $45 rather than your $25.
