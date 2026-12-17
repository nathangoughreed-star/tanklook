# R397 albino sold-check (2026-12-17)

Why: Nathan 12-17 confirmed the R56 wording ("Albino forms as an option for species commonly sold albino"): "yes this is the intended use for them". R397 may therefore build replacement albino looks only for species commonly sold albino. This is the prerequisite check for the 7 held species (`albinoHeld` in src/data/species.json). Records only; no product change.

Method and limits: retailer listings found by web search on 12-17 (several independent US sellers per species, each a current "albino <species>" product page with a price). Search-result summaries, not full-page reads, except where marked "read". Stock and prices change; no price is recorded here. The single `albinoHeld` URL on file was unreadable for several species (noted), so retailer listings replace it.

| Species | Commonly sold albino? | Basis |
|---|---|---|
| angel (Pterophyllum scalare) | yes | Albino listings at Aquatic Arts (tank-bred), PetZoneSD, Live Fish Store (buylivefishonline.com), Aqua Imports, Angel's Plus, Garage Aquatics, Dan's Fish. Held URL aquaticarts.com/products/albino-angelfish-pterophyllum-scalare-tank-bred returned HTTP 429 on direct fetch; the same product appeared in search. |
| bristlenose (Ancistrus) | yes | Albino listings at Aquatic Arts (locally bred), The Shrimp Farm, Razz Aquatics, Live Aquaponics, PetZoneSD, eBay and Aquabid sellers. Held URL aquariadise.com/albino-bristlenose-pleco/ read: a care guide, not a listing, so it does not show sale. |
| bronzecory (Corydoras aeneus) | yes | Albino listings at Aquatic Arts, AzGardens, Wet Spot, Splashy Fish, LiveAquaria (via FishyHub), KGTropicals, That Pet Place. Held URL thetropicaltank.co.uk/Fishindx/cory-aen.htm returned HTTP 525; not read. |
| oscar (Astronotus ocellatus) | yes | Albino (red tiger / tiger / red) listings at Quinn's Fins, AquariumFish.com, iFish Store, Imperial Tropicals, Azgardens, Anchor Aquarium, Lone Star Rare Exotic. Held URL (Springer article) redirects to a login handshake; not read, and a journal article would not show trade anyway. |
| pepperedcory (Corydoras paleatus) | yes, but less common than albino C. aeneus | Albino listings at Quinn's Fins, Aqua Imports, Magnolia Aquatics, eBay; Quinn's notes it is not the more common albino C. aeneus. Held URL tropco.co.uk/-p-7184.html returned 404. Flag for review: fewer sellers than the other six. |
| rainbowshark (Epalzeorhynchos frenatum) | yes | Seriouslyfish species page (read) calls the albino "widely-available" and "extremely popular in the hobby"; albino listings at Petco, Aquatic Arts, Quinn's Fins, AzGardens, Aqua Huna, Bay Bridge, PetZoneSD. |
| tigerbarb (Puntigrus tetrazona) | yes | Wikipedia Tiger barb page (read) lists albino as a commercially produced morph; albino listings at Petco (6-pack), Dan's Fish, Quinn's Fins, AzGardens, LiveAquaria, PetZoneSD, Cuboid. |

Result: all 7 held species pass; one (pepperedcory) is a thinner market. This does not decide which other species may get albino looks: any species not in the held list needs the same check before an albino look is generated.
