# Plant propagation for at-planting pricing (PP1 unit 1, 2026-11-30)

Nathan's ask (R232): price planted tanks from what you buy at planting, not grown-in density, using how each plant propagates and whether that needs work. This is the research table; unit 2 (count and price) and unit 3 (Show at planting view) come after review.

Data: `research/plant-propagation-price.json` (full rows with source URLs and notes); raw agent rows in `research/sourcing/pp1/rows-A/B/C.json`.

**Honest limits.** Pages rarely give weeks-to-fill or planting density, so fill times and buy fractions are mostly estimates (flagged in each row's notes). A first WebFetch pass was blocked on several sites (2Hr Aquarist, UKAPS, Tropica, Hepper, Aquarium Co-Op); a second pass through Claude in Chrome read 2Hr Aquarist and Aquarium Co-Op (rotala, stems, carpet, hairgrass, anubias, buce, sword) but Tropica, UKAPS and Flowgrow gave nothing new, and no new page gave weeks-to-fill or buy fractions, so those numbers are unchanged; stemred, stem (no Hygrophila/Bacopa page), rotala, sword, ozelot, moss, frogbit and lettuce are low confidence. `buy_fraction` is deliberately conservative: where sources are silent it stays near 1 (no green-wash).

| id | method | natural / work | fill weeks low-tech | fill weeks CO2 | buy fraction low-tech | buy fraction CO2 | conf |
|---|---|---|---|---|---|---|---|
| anubias | rhizome_split | work | 52+ (estimate; sources give 6-12 months just to reach a dividable size) | 26-52 (estimate; CO2 reportedly faster but no figure) | 1.0 | 0.95 | medium |
| fern | plantlets (also rhizome_split) | work | 52+ (estimate; sources say slow) | 26-52 (estimate) | 1.0 | 0.95 | medium |
| buce | rhizome_split | work | 52+ (estimate) | 39-52 (estimate) | 1.0 | 0.95 | medium |
| moss | carpet_spread | work | 8-16 (estimate from 4-6 week patch and 6-8 week wall; Christmas moss slower) | 6-10 | 0.5 | 0.35 | low |
| marimo | none_slow (division possible) | work | never in normal time (5 mm per year) | never in normal time | 1.0 | 1.0 | high |
| crypt | runners | natural | 26-52 (estimate; 3-6 months for a pot to cluster) | 13-26 (estimate) | 0.95 | 0.8 | medium |
| balansae | runners | natural | 26-52 (Gensou: 6-12 months from single plants) | 20-40 (estimate) | 0.95 | 0.8 | medium |
| sword | runners (also plantlets on flower stalks) | natural | 26-52 (estimate) | 13-26 (estimate) | 1.0 | 0.9 | low |
| ozelot | runners (also plantlets on flower stalks) | natural | 26-52 (estimate) | 10-20 (estimate) | 1.0 | 0.9 | low |
| grass | runners | natural | 12-20 (estimate; sources say only 'a few months' for dozens of offspring) | 8-12 (estimate; CO2 reported to speed runner production) | 0.3 | 0.25 | medium |
| sagittaria | runners | natural | 6-8 (vendor estimate for 5-10 plants per 12x12 in) | 3-4 (same vendor estimate); allow up to 6 for slower real tanks (estimate) | 0.3 | 0.25 | medium |
| lotus | bulb_offsets (plantlets on runners; several described) | work | 12-24 (estimate; one leaf per 1-2 weeks, daughters later) | 6-12 (estimate; a leaf per 3-5 days) | 1.0 | 1.0 | medium |
| hornwort | floater_doubling (fragmentation / stem_cuttings) | work | 3-6 (estimate from 1-4 in/week) | 2-4 (estimate; faster with bright light) | 0.2 | 0.15 | medium |
| anacharis | stem_cuttings | work | 4-8 (estimate) | 2-5 (estimate) | 0.5 | 0.4 | low |
| stem | stem_cuttings | work | 6-10 (estimate) | 3-6 (estimate) | 0.6 | 0.4 | low |
| ludwigia | stem_cuttings | work | 8-12 (estimate from 1-2 in/week) | 4-6 (estimate from 2-4 in/week) | 0.5 | 0.35 | medium |
| rotala | stem_cuttings | work | 10-16 (estimate; leggy and slow in low light) | 4-8 (estimate) | 0.6 | 0.4 | medium |
| stemred | stem_cuttings | work | 12-20 (estimate; sources say slow and poor color without CO2) | 4-8 (estimate; fast growth with strong light and CO2, no source gives weeks to fill) | 0.7 | 0.4 | low |
| carpet | carpet_spread (runners) | work | 12-20 for Monte Carlo (earlier 3-6 months stands); HC Cuba not viable | 8-12 for HC Cuba from 1 cup per sq ft; Monte Carlo 4-8 | 0.5-1.0 (nearly all bought; fill is slow and unreliable) | 0.3-0.6 if 1 cup per sq ft is the plan | medium |
| hairgrass | runners (carpet_spread) | work | 12 (one documented 3 gal tank), range 12-24 | 4-8 (unchanged) | 0.6-0.9 | 0.5-0.8 | medium |
| redroot | floater_doubling (side shoots/division, runners) | natural | doubling about 3-4 weeks (estimate); cover from a handful roughly 8-14 weeks | doubling about 2-3 weeks; cover roughly 6-10 weeks (estimate from Gensou's 3 weeks) | 0.15 | 0.15 | medium |
| salvinia | floater_doubling (fragmentation) | natural | doubling 1-2 weeks (estimate); cover from a handful 4-8 weeks | doubling 1 week or less (estimate); cover 3-6 weeks | 0.1 | 0.1 | medium |
| frogbit | runners (floater doubling) | natural | doubling about 2-3 weeks (estimate); cover 8-12 weeks | doubling about 1-2 weeks (estimate); cover 5-8 weeks | 0.15 | 0.15 | low |
| lettuce | offsets (stolon daughters) | natural | doubling about 3 weeks (estimate); cover 10-16 weeks | doubling 2-3 weeks (estimate); cover 8-12 weeks | 0.15 | 0.15 | low |

Second Chrome pass (UKAPS, Flowgrow): found real pages but only qualitative notes; no estimate changed. Best new datum: a UKAPS report of frogbit nearly doubling a Tropica pot in under 2 weeks (fits the estimate). UKAPS/Flowgrow are poorly indexed by search engines, so further sourcing would need on-site search.

## Per-plant detail: work, start density, sources

### anubias
- Work: Keeper cuts the rhizome into pieces with 3+ leaves and re-attaches to rock/wood or plants with rhizome exposed; first division is 6-12 months out.
- Start density: buy the plant count you want to see; splitting yields roughly 1 extra plant per 6-12 months
- Notes: reduction_ok about 0.0-0.05. Sources do not discuss buying a fraction of the final count; the plant adds about 6-12 leaves per year so a sparse planting does not fill in within a normal tank-setup horizon. | Chrome pass: Two more sources agree anubias is slow and split by rhizome; effectively nothing fills in, so buy_fraction should stay near 1.0 (buy nearly everything at planting). CO2 helps but not enough to change that. Earlier Gensou figures (dividable after 6-12 months) stand.
- [Fishkeeping World](https://fishkeepingworld.com/anubias-nana): Spreads by rhizome division; cut sections with 3+ leaves and replant. Slow grower, only occasional trimming; max ~7.5 in. Keep 2 in between plants. No numeric growth rate and no start quantity given.
- [Gensou](https://gensou.sg/?p=25239): Divide once rhizome is 8-10 cm with 7-8 leaves; about one new leaf per 2-3 weeks at moderate light; nana reaches dividable size 6-12 months after purchase, petite 12-18 months. Rhizome never buried; plant pauses 2-4 weeks after division.
- [Wikipedia (via search summary only, not fetched)](https://en.wikipedia.org/wiki/Anubias_barteri_var._nana): Lists roughly one leaf per month under optimal conditions; other pages give 4-8 leaves per year.
- [2Hr Aquarist (Anubias)](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/how-to-grow-anubias-species): Slow-growing; rhizome sprouts new growth heads that can be cut off when workable, or rhizome cut into 4-5 cm (nana) or 2-3 cm (petite) segments with at least a couple of leaves. CO2 lifts growth rate significantly but not required. No weeks-to-fill; plant is attached to hardscape, not carpeted.
- [Aquarium Co-Op (Anubias Nana product page)](https://www.aquariumcoop.com/products/anubias-nana): Propagation: cut rhizome and split into two plants. Rather slow growing; can take several weeks to settle and sprout new leaves. Sold potted or bare root, attach with gel glue, never bury rhizome.

### fern
- Work: Keeper detaches plantlets or cuts the rhizome and ties the pieces to hardscape; fern does not self-plant. Fern left alone slowly widens its rhizome.
- Start density: No sourced density. Buy the finished count; each plant is already near full size, and hobbyists tie several to wood.
- Notes: reduction_ok about 0.0-0.05. Sources do not say how long plantlets take to mature.
- [Aquarium Source](https://www.aquariumsource.com/java-fern/): Slow growth, no numeric rate. Propagates by plantlets on mature leaves (take weeks) which are cut off and attached, or by splitting the rhizome. Never bury rhizome; tie to wood or rock. No quantity guidance.
- [Epic Gardening](https://www.epicgardening.com/java-fern/): Reproduces from leaf plantlets and rhizome growth; attach to rock or driftwood with thread; about 13 in tall, rhizome about 6 in wide. No growth rate in time units, no spacing or quantity.
- [Search summaries (not fetched)](https://www.hepper.com/java-fern-care/): Search summary: growth about 1 in per month, slow and steady; retailer-grade.
- [Aquarium Co-Op](https://www.aquariumcoop.com/blogs/aquarium/java-fern-microsorum-pteropus-an-easy-aquatic-plant): Slow grower; many keepers do only one big trim per year. Plantlets form on leaf edges and drop off to root themselves; a stressed leaf can make up to about 20 plantlets; leaves can be floated to start plantlets. Do not bury rhizome.
- [2Hr Aquarist](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/how-to-grow-java-fern-microsorum-pteropus): Daughter plants on mature leaves detach and replant at about 1 inch; long rhizomes can be cut and divided; grows slowly low-tech, much faster and denser with CO2. No timeline or counts.

### buce
- Work: Cut rhizome into pieces (4 cm+) and glue or tie to hardscape; opportunities come only every few months.
- Start density: No source gives plants per area. Buce is sold in small pieces at premium prices and kept as accents; buy the final count.
- Notes: reduction_ok about 0.0-0.05. Sources only say slow; leaf-rate claims conflict. | Chrome pass: Adds a numeric leaf rate (1 leaf/3 weeks to 2/week depending on conditions and substrate); still too slow to fill a space, so buy nearly everything at planting (buy fraction near 1.0 for both low tech and CO2). Warns not to plant into a brand new tank.
- [Aquarium Co-Op](https://www.aquariumcoop.com/blogs/aquarium/bucephalandra): Spread by rhizome; cut at natural bend with scissors and attach. Very slow growing compared to other species. Creeping types 2-4 in, upright 7-10 in. No growth rate, quantity or spacing given.
- [Aquarium Breeder](https://aquariumbreeder.com/bucephalandra-care-guide-planting-growing-and-propagation/): Slow grower; cut rhizome into pieces 4 cm or longer; never bury the rhizome. Rate depends on variety: 2-3 leaves/week to 1 leaf per 2 weeks claimed. No quantity advice.
- [Search summaries (not fetched)](https://gensou.sg/?p=19499): Search summary: propagation opportunities only every few months; CO2 gives more frequent new growth points; melt recovery 2-4 weeks.
- [2Hr Aquarist (Bucephalandra)](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/how-to-grow-bucephalandra): Growth slow: about 1 leaf every 3 weeks up to 2 leaves per week in good conditions (rich substrate, CO2 faster). Propagate by dividing longer rhizomes with scissors; bare rhizomes also sprout. Plant after the tank is matured (a few weeks) to avoid melt; slow growth clumps with many heads give more colour.
- [Aquarium Co-Op forum (how much to buy)](https://forum.aquariumcoop.com/topic/29151-plants-how-much-to-buy/): Buce listed among hardscape plants; no quantity guidance.

### moss
- Work: Keeper ties or glues portions to mesh or hardscape and trims; loose trimmings reattach on their own. Spread is natural once attached but initial attachment is manual.
- Start density: No sourced density. Hobbyists commonly use a portion per mesh or feature and wait weeks; estimate buying 0.3-0.5 of cover for a wait of 6-12 weeks.
- Notes: reduction_ok about 0.5-0.65 for Java moss, lower (about 0.4) for Christmas moss. Fetched pages explicitly say they give no quantity or area guidance, so the buy fractions are estimates.
- [Aquarium Source](https://www.aquariumsource.com/java-moss/): Java moss grows fast in good conditions; carpet is made by sandwiching moss between two layers of mesh tied with thread. Up to a month to anchor. No quantity per area, no weeks to fill a carpet.
- [Gensou (Java moss)](https://gensou.sg/?p=19498): A small attached portion spreads into a visible patch in about 4-6 weeks; faster in cooler water (22-25 C); no quantity or time-to-fill guidance.
- [Gensou (Christmas moss)](https://gensou.sg/?p=19922): Christmas moss is slower than Java; a new piece takes 4-8 weeks to show significant new growth; a moss wall on mesh covers in 6-8 weeks; attachment 3-4 weeks. No quantity advice.
- [Aquarium Co-Op forum (how much to buy)](https://forum.aquariumcoop.com/topic/29151-plants-how-much-to-buy/): Mod advice for hardscape plants: Anubias, ferns, buce, and start with moss if the scape suits; no moss quantity given.

### marimo
- Work: Optional: keeper cuts a ball and ties it round. Essentially no natural spread.
- Start density: No sourced density. Balls are sold at final size; buy the final count.
- Notes: reduction_ok 0.0. Division produces smaller balls, so cheaper buying means smaller balls, not fewer.
- [Aquarium Co-Op](https://aquariumcoop.com/blogs/aquarium/marimo-moss-ball-care): Grows about 5 mm (0.2 in) per year; wild balls 8-12 in, commercial 2 in or less; author prefers buying another ball over trying to speed growth. Division: cut in half, roll and tie with thread. No quantity per tank.
- [Hunker](https://www.hunker.com/12619822/how-to-propagate-moss-balls/): Propagate by cutting balls into 4-8 pieces, roll and thread-wrap each; rotate weekly. Does not give the regrowth speed of cuttings.
- [Wikipedia (search summary)](https://en.wikipedia.org/wiki/Marimo): About 5 mm per year growth; Kobe University work shows growth peaks near 22 C.

### crypt
- Work: Spreads by runners on its own once established; keeper may thin or replant runners to control it. Disturbing it causes melt.
- Start density: No sourced density. Gensou says multiple pots fill faster. Crypts are cheap and hobbyists buy a group; estimate buying 0.8-1.0 of the designed count.
- Notes: reduction_ok about 0.05-0.2. Runners begin only after 2-3 months.
- [Gensou](https://gensou.sg/?p=20824): Slow to moderate; runners expected after 2-3 months establishment; single pot takes 3-6 months to form a noticeable cluster; starting with several pots speeds filling considerably; no spacing figure.
- [TFH Magazine](https://tfhmagazine.com/articles/aquatic-plants/cryptocoryne-wendtii): Growth generally slow; full-size plant takes several months; propagate by runners or by dividing clumps; sudden change causes melt, new leaves return if undisturbed. CO2 helps but is not required.
- [Search summaries (not fetched)](https://www.ukaps.org/forum/plants/cryptocoryne-wendtii-green.45/): Search summary: runners make dense communities after several weeks; transplanting causes dieback.
- [2Hr Aquarist](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/carpeting-plants): Cryptocoryne parva is rated easy for low-tech but does not spread and must be manually propagated; shows crypts differ widely by species.

### balansae
- Work: Spreads by runners on its own; keeper may thin or separate plantlets with 4-5 leaves.
- Start density: Gensou: 3-5 plants to start, or a row of 5-10 for a background curtain; that is already the designed planting count, not a reduced one. No area-based figure.
- Notes: reduction_ok about 0.05-0.2. The 6-12 month fill is from a single retailer-type guide.
- [Gensou](https://gensou.sg/?p=20941): Runners start about 3-6 months into a new tank; slow to moderate growth; 2-4 plantlets per year per healthy mother; filling from single plants takes 6-12 months; start with 3-5 plants (or 5-10 for a curtain); crown at or just above substrate; melt recovers in 2-4 weeks.
- [Guidarium](https://guidarium.com/plants/balansae): Propagates by runners or rhizome division; slow growth; up to about 24 in tall; slow growth means little crowding; no weeks-to-fill or spacing given.
- [Search summaries (not fetched)](https://tfhmagazine.com/articles/aquatic-plants/cryptocoryne-crispatula-var-balansae): Search summary: growth ranges from slow to medium.

### sword
- Work: Spreads by itself via runners or flower-stalk plantlets; keeper can detach and replant them.
- Start density: No sourced density. A sword is a single centerpiece plant bought full size; the Shrimp Farm suggests grouping several for a fuller background.
- Notes: reduction_ok about 0.0-0.1. Sources do not give runner timing or fill time; weeks are estimates. | Chrome pass: Confirms slow, runner-based spread and that swords are sold as individual plants (one plant is the unit, not a bunch); about 1 plant per 4-6 in of tank length for background. No numeric fill time found; keep earlier estimate and treat as mostly bought-at-planting with runners adding a few over months.
- [TFH Magazine](https://www.tfhmagazine.com/articles/aquatic-plants/the-planted-tank-full): Swords form plantlets on flower stalks, which root and can also split the crown; bright light with CO2 gives fullest growth and most plantlets; heavy root feeders; replanting an established plant disturbs others.
- [The Shrimp Farm](https://www.theshrimpfarm.com/posts/amazon-sword-plant-ultimate-guide-to-growing-a-lush-planted-aquarium/): Runners bear babies; separate after they root and replant with crown exposed; add root tabs; typical 8-11 in, up to 20 in; no growth rate or per-tank quantity.
- [Search summaries (not fetched)](https://forum.aquariumcoop.com/topic/7891-how-to-encourage-swordplant-runners/): Search summary: growth rated slow; runner timing not confirmed.
- [Aquarium Co-Op (Amazon Sword product page)](https://www.aquariumcoop.com/products/amazon-sword): Easy, low-medium light (10-35 PAR), no CO2. Propagation: horizontal runner with plantlet; cut plantlet and replant (page header says side shoots). Heavy root feeder: start with 2-3 root tabs per plant at planting, monthly after. Grows 20 in or more. Newly moved plants often melt and regrow.
- [Reddit r/Aquariums via Google snippet (not opened)](https://www.google.com/search?q=amazon+sword+progression+baby+to+absolute+unit): Snippet: after 1 month little visible change, by month two a bit bigger for a store-bought baby sword.

### ozelot
- Work: Spreads by itself via runners and stalk plantlets; keeper detaches and replants them.
- Start density: No sourced density. Single centerpiece plant bought at final size.
- Notes: reduction_ok about 0.0-0.1. One leaf per week is a vendor claim; sources give no runner timing.
- [Gensou](https://gensou.sg/?p=25091): Spreads by runners with daughter rosettes on mature well-fed plants; detach at 3-4 leaves with roots; flower stalks also form plantlets; newly planted specimen grows slowly 2-4 weeks while settling; no measured growth rate; adult 12-20 in; suits 26+ gal tanks; heavy root feeder.
- [Gardening Know How](https://www.gardeningknowhow.com/ornamental/water-plants/ozelot-sword/ozelot-sword-in-a-fish-tank.htm): Propagates by rhizomes or side shoots; often a new leaf about every week; plant in 3-4 in of substrate; no spacing or mature size given.
- [Search summaries (not fetched)](https://liveaquaria.com/product/816/?pcatid=816): Search summary: growth fast to moderate, CO2 optional (sources disagree).
- [Aquarium Co-Op (Amazon Sword product page, same genus handling)](https://www.aquariumcoop.com/products/amazon-sword): Echinodorus handling: bury roots, keep crown exposed, 2-3 root tabs at planting; runners with plantlets; no numbers for fill time.

### grass
- Work: Optional: pinch off or replant runners to control or move spread; plant individually, not as a clump.
- Start density: Individual plants about 1.2-2 in apart (Gensou); Co-Op says separate pot plantlets. No source gives fraction of final count; plant count at full look not stated. Wait of a few months is implied, not stated.
- Notes: Fractions are my estimate from spacing vs runner spread; no page states a buy fraction. Fill weeks are estimates.
- [Aquarium Co-Op](https://www.aquariumcoop.com/blogs/faqs/how-to-plant-grassy-plants): Grassy plants (vallisneria etc.) send runners with plantlets at the tips; separate pot plantlets and space them out; cut a rooted plantlet off the runner to move it. Gives no counts or fill time.
- [Gensou](https://gensou.sg/vallisneria-care-guide/): Spreads almost entirely by runners; one plant can make dozens of daughters in a few months; plant about 1.2-2 in (3-5 cm) apart; needs no CO2, low-moderate light; no exact fill timeline given.

### sagittaria
- Work: Little needed to spread; trim or pinch off overgrown runners and replant to keep it in bounds.
- Start density: 5-10 plants per 12x12 in patch, 1.2-2 in apart (about 0.04-0.07 plants/sq in), per a vendor guide; other pages say 1-3 in spacing. Expect a few weeks before runners show. Final plant count not stated.
- Notes: Timelines are retailer estimates. Fractions are my estimate (buy a starter patch, runners fill the rest).
- [Gensou](https://gensou.sg/sagittaria-subulata-care-guide/): Spreads by runners with new plants every ~0.8-2 in; start with 5-10 plants spaced 1.2-2 in apart; vendor estimate 5-10 plants fill about 12x12 in in 3-4 weeks with high light/CO2/root tabs, 6-8 weeks low-tech; CO2 optional, root tabs key.
- [FishkeepingWorld](https://www.fishkeepingworld.com/dwarf-sagittaria): Spreads by runners that can be pinched off and replanted; runners appear a few weeks after planting; close planting grows taller, wide gaps keep leaves shorter; CO2 speeds growth but needs more light and ferts; no firm carpet timeline.
- [Search snippets (Cuboid plant guide, retailer FAQs)](https://cdn.shopify.com/s/files/1/0804/8748/1655/files/Cuboid_Easy_Plant_Guide_Rev_20251110.pdf): Search-result summary only (page not fetched): spacing of 1-3 in, groups of 3-5 for carpet plants. Aquarium Co-Op page returned 429 and was not read.

### lotus
- Work: Detach and replant daughters if more plants wanted; otherwise it is a single focal plant that just grows leaves and needs trimming of old leaves.
- Start density: One bulb as a focal point (Gensou); more bulbs only in tanks 47 in or wider. Daughters are optional, not needed for the designed look.
- Notes: Planting is by count of bulbs; it is not a fill-in plant, so no buy-less saving. Timings are estimates.
- [Aquarium Co-Op](https://aquariumcoop.com/blogs/aquarium/tiger-lotus-care): Parent bulb can grow daughter bulbs that are detached and replanted; plant bulb about one-third buried; medium-high light and root tabs for low-tech; no timeline or counts.
- [Gensou](https://gensou.sg/?p=20280): Mainly spreads by daughter plantlets on runners from the bulb; cut once the daughter has 3-4 leaves and roots; growth moderate-fast, a new leaf every 3-5 days with CO2/strong light, every 1-2 weeks low-tech; one bulb is usually enough as a focal point.

### hornwort
- Work: Trim and thin regularly so it does not shade or take over; float or replant cuttings.
- Start density: A bunch or two (6-12 stems) per tank; no source gives per sq in. It doubles in weeks.
- Notes: Growth figures from sources; fill weeks and fractions are my estimates. Sources imply wait of 2-6 weeks.
- [Aquarium Co-Op](https://www.aquariumcoop.com/blogs/aquarium/hornwort-care): Any segment becomes a new plant floated or planted; grows about 1-4 in per week with enough light and nutrients; no real roots, floating is best; no CO2 needed; drains nutrients; no starting amount given.
- [FishkeepingWorld](https://www.fishkeepingworld.com/hornwort): Spreads by fragments; cut a side stem and float or plant it, new plant in a couple of weeks; 'not uncommon' to grow 5+ in a week; 'a little goes a long way'; a few bunches cost about $5-10; trim regularly.
- [Aquarium Co-Op](https://www.aquariumcoop.com/blogs/aquarium/hornwort-care): Confirmed: 1-4 in per week with enough light and nutrients; any segment becomes a new plant floated or planted; best floating, no real roots; needs trimming; Co-Op does not sell it because it ships poorly.

### anacharis
- Work: Trim long stems and replant or float the cuttings; stems need thinning.
- Start density: Stems about 1 in apart, buried 1-2 in; one 6-15 stem bunch per roughly 1 ft of tank width (estimate). Sources give no fill timeline.
- Notes: Sources say 'very fast' only; all numbers beyond spacing are my estimates. Likes cooler water.
- [Flowgrow](https://www.flowgrow.de/db/aquaticplants/egeria-densa): Growth rated very fast; medium-high light; CO2 not required but speeds growth; propagates from cuttings or side shoots planted or floated; needs regular trimming.
- [FishkeepingWorld](https://www.fishkeepingworld.com/anacharis): Cut a stem 8+ in, strip bottom leaves, bury 1-2 in; store bunch is about 6-15 stems; leave at least 1 in between stems; pick quantity by tank size; trimming eventually needed.

### stem
- Work: Trim tops, replant them among the stand; remove old woody bottoms every few months.
- Start density: Not sourced. Estimate 1 stem per 0.5-1 sq in at planting for an instant look, or about 1 per 2 sq in and wait. Stems rooted in 5-10 days; trims every 2-3 weeks.
- Notes: Generic stem plants (Hygrophila/Bacopa not specifically covered by any fetched page). No source gives a number per area; all figures are estimates. Triple per trim implies a CO2 tank can multiply stems quickly, but a trim and replant is the keeper's work.
- [Aquasabi](https://www.aquasabi.de/aquascaping-wiki-en_aquatic-plants_trimming-stem-plants): Cut back to about half when long; most stems sprout two side shoots, trim again for four; replant tops among groups to thicken; trimmed plants age after a few months so replant fresh shoots. No spacing or counts given.
- [Buce Plant](https://buceplant.com/a/amp-1/blogs/aquascaping-guides-and-tips/how-to-trim-and-propagate-aquarium-plants): Trim at the surface; replanting cuttings could up to triple stem count and density with each trim; no spacing or fill times.
- [Aquatic Motiv](https://aquaticmotiv.com/blogs/news/the-ultimate-guide-to-stem-plant-propagation-how-to-trim-replant-and-double-your-plant-biomass): New leaflets from the node below a trim in 7-14 days; push each cutting 1-2 in deep; one stem often becomes 2-3 side branches; no density or starting count.
- [Aquarium Co-Op forum (how much to buy)](https://forum.aquariumcoop.com/topic/29151-plants-how-much-to-buy/): Rule of thumb in thread: one pot covers a hand-sized area; split a pot into 8 pieces planted 1 in apart = ~12.5 pots per 100 sq in.
- [Aquarium Co-Op (stem plant planting steps)](https://www.aquariumcoop.com/products/scarlet-temple): Plant stems individually with a little space, 2-3 in deep; propagate by trimming the top half and replanting; the stub keeps growing and may branch.
- [2Hr Aquarist (Rotala rotundifolia)](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/plant-guide-rotala_rotundifolia): Even for a dense bush plant stems at least 0.5 in apart so side shoots have room; trimmed stubs resprout from nodes.

### ludwigia
- Work: Top the stems every few weeks and replant the tops; thin the bottom every 2-3 months.
- Start density: 5-7 stems per tight group (Gensou); per sq in not given. Estimate 1 group per 2-3 sq in.
- Notes: Growth rates from one retailer page; fractions estimates.
- [Gensou](https://gensou.sg/?p=20937): Growth about 2-4 in per week with CO2/medium-high light, about 1-2 in per week without CO2; 5-7 stems in a tight group for background; cuttings root in 5-10 days; trim every 2-3 weeks; page gives no density or fill time.
- [Aquatic Motiv](https://aquaticmotiv.com/blogs/news/the-ultimate-guide-to-stem-plant-propagation-how-to-trim-replant-and-double-your-plant-biomass): Lists Ludwigia as fast stem plant; new growth from trimmed node in 7-14 days; plant cuttings 1-2 in deep; no counts.
- [Search-result snippet (Aquatic Plant Central / retailer)](https://aqua-fish.net/plants/ludwigia-repens): Search summary only (not fetched): plant 5-6 cuttings together as a bunch; replant tops every 2-3 months.

### rotala
- Work: Trim and replant tops, replace aging stems every few months; needs strong light for good form.
- Start density: stems ~0.5-1 in apart (2Hr minimum 0.5 in); about 1 stem per 0.5-1 sq in; ~8 stem clusters per pot
- Notes: Gensou Rotala page returned 404; no sourced density or fill weeks. Low-tech grows poorly, so lower saving. All numbers estimates. | Chrome pass: Firms up the CO2 vs low-tech split qualitatively: low tech gives thin single stems that never become a dense bush even with trimming, so low tech should need more stems bought at planting (higher buy fraction) or accept a sparse look. Tops reach 12 in in about 2 months. No explicit weeks-to-fill number found.
- [TFH Magazine](https://www.tfhmagazine.com/articles/aquatic-plants/rotala-rotundifolia): Fast with strong light and CO2; cuttings from upper stem pushed into substrate root quickly; after several trims forms a dense clump; lower stems decline so replant tops; low or medium light makes it leggy; no density given.
- [Aquatic Motiv](https://aquaticmotiv.com/blogs/news/the-ultimate-guide-to-stem-plant-propagation-how-to-trim-replant-and-double-your-plant-biomass): Rotala named as a fast stem plant; new leaflets in 7-14 days after trim; cuttings 1-2 in deep; one stem often gives 2-3 branches; no counts.
- [Aquasabi](https://www.aquasabi.de/aquascaping-wiki-en_aquatic-plants_trimming-stem-plants): Generic stem advice: cut to half, two shoots per cut; replant tops to thicken.
- [2Hr Aquarist](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/plant-guide-rotala_rotundifolia): Fast growing, easy; low-tech stays greener, thinner, single vertical stems and regular trimming does NOT give enough side shoots for a dense bush; CO2 greatly increases branching and is needed for dense bush form. Propagate by topping stems and replanting; plant stems at least 0.5 in apart even for a dense bush. Deep trim recovered in 3 weeks. Prune about every 3 days once canopy at height.
- [Aquarium Co-Op (Scarlet Temple page, generic stem planting steps)](https://www.aquariumcoop.com/products/scarlet-temple): Stem plants: plant individually with a little space between, 2-3 in deep; propagate by topping and replanting.
- [Petco via Google snippet (not opened)](https://www.petco.com/): Snippet: Rotala rotundifolia may reach up to 12 in about two months after planting. Tropica snippet: growth rate medium-fast, 15-30+ cm after two months in the tank.
- [Aquarium Co-Op forum (how much to buy)](https://forum.aquariumcoop.com/topic/29151-plants-how-much-to-buy/): One pot ~ a hand-sized area of cover; another rule: split pot into 8 pieces, 1 in apart, ~12.5 pots per 100 sq in.
- [Flowgrow](https://www.flowgrow.de/db/aquaticplants/rotala-rotundifolia): Growth rated fast, difficulty easy, medium to high light; cut-back plants throw many lateral shoots and bush; older stems replaced by replanted cuttings; no fill time or density given.
- [UKAPS forum tag page](https://www.ukaps.org/forum/tags/rotala/): Thread list only (stunted rotala threads, a thread on cutting tops and replanting after a week of submersed adaptation); no growth figures or fill times in snippets.

### stemred
- Work: Top and replant: cut stems above a node, strip lower leaves, push cuttings into substrate every few weeks; replanting is how the bush thickens.
- Start density: plant stems individually, roughly 1 in apart (pot split into ~8 pieces; ~12.5 pots per 100 sq in is one forum rule); 2Hr says at least 0.5 in apart for rotala-type
- Notes: Tropica, Flowgrow and 2Hr Aquarist pages returned 404/403, so mostly retailer snippets from search, not fetched pages. Weeks and fractions are estimates. Low-tech is a poor fit for these species (red color fades, growth slow), so buy near full count or pick another plant. | Chrome pass: New pages confirm trim-and-replant work and that CO2 is what drives branching/density (macrandra especially) but give no weeks-to-fill. Do not change earlier fill estimate; only the density hint is new. Alternanthera in low tech is poor (earlier Aquarium Breeder snippet); Co-Op says CO2 recommended.
- [Buce Plant (search snippet; page not fetched)](https://buceplant.com/collections/aquarium-plants/products/alternanthera-reineckii): Alternanthera reineckii: trim main stem tops at desired height and replant to expand coverage; medium-high light, CO2 listed as needed for best color and fast growth.
- [Aqua-Fish (search snippet)](https://en.aqua-fish.net/plants/alternanthera-reineckii): Cut just above a node, keep several leaves, trim often to stay bushy; growth listed as slow.
- [Aquarium Breeder (search snippet)](https://aquariumbreeder.com/alternanthera-reineckii-care-guide-planting-growing-and-propagation/): Growth inconsistent; without CO2 color and growth are poor and slow; not recommended for low-tech beginners.
- [TFH (search snippet, Rotala macrandra)](https://www.tfhmagazine.com/articles/aquatic-plants/rotala-macrandra): R. macrandra: up to 3-4 in/week in ideal conditions; space stems apart so lower stem gets light; cut top 3-4 in and replant.
- [Tropica via plantedaquaria.ca (search snippet)](https://www.plantedaquaria.ca/products/rotala-macrandra-tc): Tropica advice: cut longest stems 5-10 cm from substrate and replant in the group; medium growth.
- [Aquarium Co-Op (product page, Scarlet Temple)](https://www.aquariumcoop.com/products/scarlet-temple): Propagation: trim stems and replant. Plant each stem 2-3 in deep, individually with a little space between, not in one bunch. Medium-high light (20-50+ PAR), CO2 recommended, skill medium, advanced care. Cut tops and replant; original keeps growing and may branch.
- [2Hr Aquarist (Rotala macrandra)](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/how-to-grow-rotala-macrandra): Fast-growing but hard to grow well; grows best with CO2, stable CO2 and nutrients (tip stunting if they swing). Propagate by cutting top 3-4 in and replanting; after a few trim cycles uproot and replant only the best tops. Higher CO2 gives more branching. No fill weeks or density given.
- [Aquarium Co-Op forum (how much to buy)](https://forum.aquariumcoop.com/topic/29151-plants-how-much-to-buy/): Mod rule of thumb: one pot covers roughly a hand-sized area (carpet plants); linked search snippet gives another poster's rule: split a pot into 8 pieces, plant each 1 in apart = about 12.5 pots per 100 sq in.
- [Flowgrow](https://www.flowgrow.de/db/aquaticplants/alternanthera-reineckii-rosaefolia): Growth rated medium, height 8-16 in; leave a certain distance between stems when first planting; cuttings of shoot tips replanted, side shoots then bush out; 3-5 strong shoots make a background colour accent; works low light/no CO2 but never reaches full potential; wants nutrient-rich water. No weeks-to-fill figure.

### carpet
- Work: Plant many small clumps 1 in apart, then trim runners/tops periodically and replant trimmings into bare spots; wait for runners to close gaps.
- Start density: HC Cuba: about 1 tissue-culture cup per sq ft (2Hr Aquarist); Monte Carlo 2-3 cups per 60 cm run (Gensou)
- Notes: Pot-count advice conflicts (2-3 cups vs 8 pots for 60x30 cm) so a range is the honest answer. Low-tech buy_fraction is high because fill takes months and 3-6 month waits mean most people plant densely or accept a patchy look; if the model assumes HC Cuba in low-tech, set 1.0 (will not carpet). No Tropica/Flowgrow/Co-Op fetched page for this plant. | Chrome pass: 2Hr gives a firm per-area figure (1 cup per sq ft, under 3 months with CO2) that agrees with the Gensou Monte Carlo numbers, and states low-tech HC Cuba is about 95% failure.
- [Gensou (fetched)](https://gensou.sg/monte-carlo-aquarium-plant-guide/): Monte Carlo spreads by runners; 2-3 tissue-culture cups per 60 cm foreground (each about 20x20 cm); split into 1-2 cm clumps, plant 2-3 cm apart; CO2 full carpet 4-8 weeks, no CO2 3-6 months and less dense.
- [Gensou HC Cuba vs Monte Carlo (fetched)](https://gensou.sg/?p=24642): HC Cuba: 3-5 stem portions about 2 cm apart; Monte Carlo 4-8 weeks with CO2, 3-5 months without; HC Cuba will not carpet in a useful time without CO2.
- [Buce Plant (fetched)](https://buceplant.com/blogs/aquascaping-guides-and-tips/how-to-grow-carpeting-plants-in-low-high-tech-setups): Monte Carlo suits tanks without CO2 given enough light; HC Cuba needs high CO2; carpets with CO2 cover in a few months; dry start suggested. No pot counts or propagation detail.
- [Buce Plant carpet guide (search snippet)](https://buceplant.com/blogs/aquascaping-guides-and-tips/how-to-grow-carpeting-plants-in-low-high-tech-setups): One retailer snippet: 1 pot per 225 cm2 (about 35 sq in), i.e. 8 pots for 60x30 cm; Singapore shop 5-8 pots for 60 cm, 10-14 for 90 cm.
- [2Hr Aquarist](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/how-to-grow-hc-cuba): HC Cuba: one tissue-culture cup fully carpets a 1 sq ft area in under 3 months when grown well (with CO2). Without CO2 about 95% fail. Plant separate small strands, not bunches. Monte Carlo is far easier and needs much less CO2.
- [2Hr Aquarist](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/carpeting-plants): Low-tech carpets (Monte Carlo, hairgrass, microsword, marsilea) workable with strong light (50-100 umol at substrate), soil base, 2-3 week pre-cycle; spread thinly in small clumps, not big clumps. HC Cuba not advised without CO2. A 3 gal low-tech dwarf hairgrass carpet took about 3 months from scratch; microsword takes months without CO2.
- [UKAPS forum tag page (listing only)](https://www.ukaps.org/forum/tags/monte-carlo/): Tag page lists threads such as 'Will Monte Carlo grow in shade?'; no thread opened, no fill times collected.

### hairgrass
- Work: Split pots into small tufts and plant them in a 1-2 in grid, then trim (mow) occasionally to push runners; replant tufts into gaps.
- Start density: Clusters under 10 blades, 2-4 cm apart (about 2-3 per sq in is not needed; roughly 1 cluster per 3-4 sq cm gap grid)
- Notes: No source stated portions per square foot. Sources disagree on low-tech time (2-3 vs 3-6 months). Tropica, Flowgrow, Co-Op pages not fetched. Low-tech result sparser, so buy more up front. | Chrome pass: Confirms spacing (2-4 cm) and gives one real low-tech data point of about 3 months; the 12 week low-tech figure is firmer than the earlier open-ended estimate.
- [Gensou hairgrass guide (fetched)](https://gensou.sg/?p=19503): Divide into tufts of 5-10 blades, plant 2-3 cm apart; 2-3 cups per 60 cm foreground, 4-5 for fast coverage; CO2 4-8 weeks, low-tech 3-6 months or longer and sparser; underground runners about 1-2 cm/week with CO2, half or less without; trimming stimulates runners.
- [Web search roundup of vendor guides (aquaticmotiv, 2Hr Aquarist, lizplants; pages not fetched; 2Hr 403)](https://www.2hraquarist.com/en-au/blogs/freshwater-aquarium-plants-guide/how-to-grow-dwarf-hairgrass): Snippets: split mats into small portions about 1 in apart (up to 2 in grid); high light + CO2 spread in 4-8 weeks; low-tech maybe 2-3 months; dense planting fills in 4-6 weeks; wide clumps leave bare patches for months.
- [2Hr Aquarist](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/how-to-grow-dwarf-hairgrass): Plant in clusters of under 10 blades, 2-4 cm apart; big bunches do poorly. Low-tech needs about 100 umol PAR; CO2 spreads well at 40-50 umol and improves density. Describes a creeping rhizome forming mats. Trim tops; old root buildup means periodic patch removal and replant.
- [2Hr Aquarist](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/carpeting-plants): Example: a 3 gallon low-tech dwarf hairgrass carpet grown from scratch took around 3 months to fill in.
- [UKAPS forum tag page (listing only)](https://www.ukaps.org/forum/tags/hairgrass/): Tag page lists only an Amano-shrimp-nibbling thread and a shrimp-tank journal; no growth or fill data.

### redroot
- Work: Thin periodically; no replanting. Needs strong light to turn red.
- Start density: A handful (about 5-6 plants, sellers use 2-6) in a tank that will end up with partial surface cover; buy about 10-20% of the final plant count.
- Notes: Only one source gives a doubling time (about 3 weeks). Cover-time weeks are arithmetic from that doubling, not sourced. Co-Op forum threads said some stock stays tiny and does not grow; CO2 does not matter to a floater, light and nutrients do.
- [Buce Plant profile (fetched)](https://buceplant.com/a/amp-1/blogs/aquascaping-guides-and-tips/plant-profile-red-root-floaters): Spreads by runners/seed and side shoots that break off as new floaters; quick-growing; may cover whole surface so thin; 2-3 dime-sized plants called the perfect amount to begin with.
- [Gensou (fetched)](https://gensou.sg/?p=40763): Healthy plants double in number in about 3 weeks; warm 82-88 F grows fast but color slower; no start amount or cover time.
- [Aquarium Co-Op / 2Hr Aquarist (search snippets; fetch blocked)](https://www.2hraquarist.com/blogs/red-root-floaters): Minimal light needed, more light gives faster spread; fertilizer can speed it; heavy cover shades plants below; sellers ship 2-6 plants.
- [2Hr Aquarist](https://www.2hraquarist.com/blogs/freshwater-aquarium-plants-guide/how-to-make-red-root-floaters-phyllanthus-fluitansredder): Page only covers coloration (light and nitrogen), no propagation, doubling or quantity data.

### salvinia
- Work: Net out excess weekly; no planting.
- Start density: A handful (about 10-15 small rosettes, estimate) per tank; buy 10% of final count.
- Notes: No S. minima aquarium doubling time found; 1-2 weeks is an unsourced hobby figure, the 2.9 days figure is another species. Nutrient-rich water and strong light matter, CO2 does not.
- [Flowgrow (fetched)](https://www.flowgrow.de/db/aquaticplants/salvinia-minima): Spreads by fragmentation, splitting, cutting off daughters; very fast in nutrient-rich calm water; needs regular removal to avoid covering the surface.
- [Aquasabi (search snippet) and web summary](https://www.aquasabi.com/Salvinia-minima): Care pages call it a fast floater needing regular thinning; one hobby site says cover about doubles every 1-2 weeks (unsourced).
- [Wisconsin DNR (related species)](https://dnr.wisconsin.gov/sites/default/files/topic/Invasives/LR_Salvinia_species.pdf): Doubling time 2.9 days is for S. herzogii, not S. minima; a lab study of S. minima reported about 4% growth per day.
- [DuckDuckGo snippet of Reddit r/PlantedTank (page blocked, snippet only)](https://www.reddit.com/r/PlantedTank/comments/uavjcf/can_i_have_other_planted_live_plants_with_salvinia/): Keeper of both Salvinia and Limnobium says Salvinia doubles its numbers every week and frogbit is a bit slower; tanks are half to fully covered. Snippet only, not opened.

### frogbit
- Work: Pinch off and remove surplus; keep leaves dry (no spray or surface agitation).
- Start density: A handful (about 5-8 plants); buy 10-15% of final count.
- Notes: No source gave a doubling time or weeks to cover; all weeks are estimates from 'fast/very fast'. Aquasabi fetch was very short.
- [Flowgrow (fetched)](https://www.flowgrow.de/db/aquaticplants/limnobium-laevigatum): Propagates by fragmentation and runners, automatically; growth very fast; forms a carpet in calm water in a fairly short time.
- [Aquasabi (fetched)](https://aquasabi.de/Limnobium-laevigatum_1): Spreads by runners with young plants; fast; needs regular thinning.
- [Queensland govt risk assessment (search)](https://era.dpi.qld.gov.au/id/eprint/15803/1/amazon-frogbit-risk-assessment.pdf): Dense mats from runners form quickly; invasive; do not release.
- [UKAPS forum (fetched)](https://www.ukaps.org/forum/threads/frogbit-leaves-turning-brown-and-mushy.64540/): Grower with a Tropica pot of Amazon frogbit (Fluval LED, ferts in weekly water changes, 26 C, restricted to a corner by a feeding ring) reports it was 'growing loads' and had nearly doubled the original pot in just under 2 weeks before it melted. So doubling time of about 2 weeks or less in good conditions, with melt as the risk. No CO2 mentioned.
- [Flowgrow forum (fetched)](https://www.flowgrow.de/threads/schwimmpflanze-froschbiss-wird-braun.18299/): 60 L CO2 tank with frogbit and Pistia: both formed daughters and lush roots, and the owner had to remove plants regularly so light still reached the bottom. Browning began after a lighting change. Qualitative only, no numbers.
- [Aquariumforum.de (fetched)](https://www.aquariumforum.de/t/froschbiss-verbreitung.1546358/): Under ideal conditions frogbit can run rampant; in tanks where it is not thriving roots stay short, plants small and spreading clearly slower. Advice before a 3-week absence: thin to 20-30 percent surface cover.

### lettuce
- Work: Pinch off daughters weekly; no replanting.
- Start density: 3-5 rosettes (a handful) per tank; buy about 10-15% of final count.
- Notes: Numbers come from invasive-species and greenhouse sources, not aquarium tests. Weeks to cover are arithmetic estimates. Illegal to possess in some US states (FL, CA, TX per guides): flag in the app. Flowgrow and Aquasabi pages for Pistia were not obtained.
- [UF IFAS / FWC (search results)](https://plants.ifas.ufl.edu/why-manage-plants/floridas-invasive-aquatic-plants/water-lettuce/): Spreads by stolons ending in new rosettes; in the wild can double in a few weeks (under 3 weeks) in good conditions; also by seed.
- [Frontiers in Plant Science 2022 (search result)](https://www.frontiersin.org/articles/10.3389/fpls.2022.890309): Greenhouse study: daughter ramets on stolons within about 3 weeks; high nutrients increase ramet number.
- [Aquarium care guides (search roundup: fishkeepingworld, aquariumtidings)](https://fishkeepingworld.com/water-lettuce): Daughters form beside the mother on short stolons and can be pinched off; grows fast, remove a few weekly; needs humid air above water.
- [Flowgrow forum (fetched)](https://www.flowgrow.de/threads/schwimmpflanze-froschbiss-wird-braun.18299/): Pistia grown alongside frogbit in a 60 L CO2 tank formed daughters and had to be thinned regularly to keep light reaching the bottom; no numbers.
