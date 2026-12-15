## Outcome by approach (59 URLs: 47 unreadable, 12 dead on 12-14)

| approach | set | price found | dead confirmed | no price | blocked | robots-disallowed / host skipped | error | median ms (page read, excl. blocks) |
|---|---|---|---|---|---|---|---|---|
| a: HTML extraction (plain fetch) | unreadable (47) | 5 | 0 | 27 | 5 | 10 | 0 | 556 |
| a: HTML extraction (plain fetch) | dead (12) | 0 | 10 | 0 | 1 | 1 | 0 | 472 |
| b: headless Chrome render | unreadable (47) | 12 | 0 | 15 | 2 | 9 | 9 | 8110 |
| b: headless Chrome render | dead (12) | 0 | 9 | 0 | 1 | 1 | 1 | 7186 |

## Extraction layer that produced the price (unreadable set)

| approach | layer | URLs |
|---|---|---|
| a | state | 3 |
| a | meta | 1 |
| a | ld | 1 |
| b | visible-selector | 10 |
| b | ld | 2 |

## Does the extracted price match the page's visible price? (needs Chrome to have read the page: unverified otherwise)

| approach | price found | verified primary visible | verified among visible `$` figures only | contradicts visible | unverified (Chrome blocked or no figures) |
|---|---|---|---|---|---|
| a | 5 | 1 | 0 | 0 | 4 |
| b | 12 | 12 | 0 | 0 | 0 |

## Per retailer (unreadable set): price found by approach

| retailer | URLs | a price | a blocked | b price | b blocked | b no price |
|---|---|---|---|---|---|---|
| amazon.com | 9 | 0 | 0 | 9 | 0 | 0 |
| petco.com | 9 | 0 | 0 | 0 | 0 | 0 |
| bulkreefsupply.com | 8 | 0 | 0 | 0 | 0 | 7 |
| walmart.com | 3 | 3 | 0 | 0 | 0 | 1 |
| aqueon.com | 2 | 0 | 0 | 0 | 0 | 2 |
| fluvalaquatics.com | 2 | 0 | 1 | 0 | 0 | 0 |
| joshsfrogs.com | 2 | 0 | 0 | 0 | 0 | 1 |
| marineland.com | 2 | 0 | 0 | 0 | 0 | 2 |
| sc10cdn.spectrumbrands.com | 2 | 0 | 0 | 0 | 0 | 1 |
| chewy.com | 1 | 0 | 1 | 0 | 1 | 0 |
| eventswholesale.com | 1 | 0 | 0 | 0 | 0 | 0 |
| glassvasesdepot.com | 1 | 0 | 1 | 1 | 0 | 0 |
| petsupermarket.com | 1 | 0 | 1 | 0 | 1 | 0 |
| reptiledeli.com | 1 | 1 | 0 | 0 | 0 | 0 |
| tetra-fish.com | 1 | 0 | 0 | 0 | 0 | 1 |
| thatpetplace.com | 1 | 1 | 0 | 1 | 0 | 0 |
| vasemarket.com | 1 | 0 | 1 | 1 | 0 | 0 |

## (d) search recovery on the dead set

| id | retailer | catalogue query | result | top candidate (score) | candidate price |
|---|---|---|---|---|---|
| 1 | amazon.com | EVIEUN 2.2 Gallon Small Glass Fish Tank Kit 1.8 gallon | no-candidate |  () |  |
| 13 | bulkreefsupply.com | Glasscages 72 in Rimless (180 gal) 210 gallon | robots-disallowed-search |  () |  |
| 24 | fishtanksdirect.com | Clear-For-Life Quadra 60 gal quarter-cylinder acrylic (rated 60) 50 gallon | robots-disallowed-search |  () |  |
| 25 | fishtanksdirect.com | SeaClear 50 gal rectangle acrylic (not a breeder footprint) 50 gallon | robots-disallowed-search |  () |  |
| 26 | fishtanksdirect.com | SeaClear 72 gal bow front acrylic 72 gallon | robots-disallowed-search |  () |  |
| 34 | petco.com | Aqueon Standard Open-Glass Tank 20 gal long 20 gallon | blocked |  () |  |
| 35 | petco.com | Aqueon Standard Open-Glass Tank 40 gal breeder 40 gallon | blocked |  () |  |
| 45 | petsmart.com | Clear-For-Life 35 Gallon Hexagon (acrylic) 35 gallon | robots-disallowed-search |  () |  |
| 46 | petsmart.com | Tetra 10 Gallon STEM Aquarium Kit 10 gallon | robots-disallowed-search |  () |  |
| 47 | petsmart.com | Marineland Contour Aquarium Kit 3 gallon | robots-disallowed-search |  () |  |
| 52 | shop.reptifiles.com | Zoo Med Naturalistic Terrarium 18x18x18 25.2 gallon | no-candidate | Zoo Med (0.17) |  |
| 59 | zenhabitats.com | Zen Habitats Zen Habitat 3.0 4x2x2 (wood) 119.7 gallon | no-candidate | 4'x2'x2' Reptile Enclosure - The Zen Habitat 3.0 Pro (120 Ga (0.31) |  |

## (c) feeds, sitemaps, public JSON per retailer

| host | robots | sitemap | URLs in first sitemap | lastmod | Shopify .js |
|---|---|---|---|---|---|
| www.amazon.com | 200 | 500 |  |  |  |
| www.aqueon.com | 200 | 200 | 325 | True |  |
| www.bulkreefsupply.com | 200 | 200 | 1931 | True |  |
| www.chewy.com | 200 | 200 | 15 (index) | False |  |
| www.eventswholesale.com | 200 | 404 |  |  |  |
| fishtanksdirect.com | 200 | 404 |  |  |  |
| fluvalaquatics.com | 200 | 403 |  |  |  |
| www.glassvasesdepot.com | 200 | 403 |  |  |  |
| joshsfrogs.com | 200 | 200 | 3499 | False |  |
| www.marineland.com | 200 | 200 | 421 | True |  |
| www.petco.com | 403 | 403 |  |  |  |
| www.petsmart.com | 200 | 200 | 8 (index) | True |  |
| www.petsupermarket.com | 200 | 403 |  |  |  |
| reptiledeli.com | 200 | 200 | 6 (index) | False | 200 |
| sc10cdn.spectrumbrands.com | 404 | 404 |  |  |  |
| shop.reptifiles.com | 200 | 200 | 5 (index) | False | 404 |
| www.tetra-fish.com | 200 | 200 | 426 | True |  |
| www.thatpetplace.com | 200 | 404 |  |  |  |
| vasemarket.com | 403 | 403 |  |  |  |
| www.walmart.com | 200 | 200 | 3835 | True |  |
| www.zenhabitats.com | 200 | 200 | 6 (index) | False | 404 |

## (d) second pass: catalogue brand + line as the query, Shopify suggest.json where applicable

| id | retailer | query | result | top candidates |
|---|---|---|---|---|
| 1 | amazon.com | EVIEUN 2.2 Gallon Small Glass Fish Tank Kit | no-parse |  |
| 13 | bulkreefsupply.com | Glasscages 72 in Rimless (180 gal) | robots-disallowed-search |  |
| 24 | fishtanksdirect.com | Clear-For-Life Quadra 60 gal quarter-cylinder acrylic (rated 60) | robots-disallowed-search |  |
| 25 | fishtanksdirect.com | SeaClear 50 gal rectangle acrylic (not a breeder footprint) | robots-disallowed-search |  |
| 26 | fishtanksdirect.com | SeaClear 72 gal bow front acrylic | robots-disallowed-search |  |
| 34 | petco.com | Aqueon Standard Open-Glass Tank 20 gal long | blocked |  |
| 35 | petco.com | Aqueon Standard Open-Glass Tank 40 gal breeder | blocked |  |
| 45 | petsmart.com | Clear-For-Life 35 Gallon Hexagon (acrylic) | robots-disallowed-search |  |
| 46 | petsmart.com | Tetra 10 Gallon STEM Aquarium Kit | robots-disallowed-search |  |
| 47 | petsmart.com | Marineland Contour Aquarium Kit | robots-disallowed-search |  |
| 52 | shop.reptifiles.com | Zoo Med Naturalistic Terrarium 18x18x18 | candidates | 96"x24"x24" / 8'x2'x2' Premium PVC Reptile Enclosu; 36"x24"x18" Premium PVC Reptile Enclosure; 72"x36"x36" / 6'x3'x3' Premium PVC Reptile Enclosu |
| 59 | zenhabitats.com | Zen Habitats Zen Habitat 3.0 4x2x2 (wood) | candidates | 4'x2'x2' Reptile Enclosure - The Zen Habitat 3.0 P; 4'x2'x2' Cabinet Stand - The Zen Habitat 3.0 Pro; 2'x2'x2' Cabinet Stand - The Zen Habitat 3.0 Pro |

## Price found vs the stored price (b, where a price was read)

| id | retailer | stored | b price | change |
|---|---|---|---|---|
| 2 | amazon.com | 79.15 | 79.15 | 0.0 % |
| 3 | amazon.com | 49.99 | 49.99 | 0.0 % |
| 4 | amazon.com | 69.99 | 69.99 | 0.0 % |
| 5 | amazon.com | 53.99 | 53.99 | 0.0 % |
| 6 | amazon.com | 62.99 | 63.99 | 1.6 % |
| 7 | amazon.com | 99.99 | 79.99 | -20.0 % |
| 8 | amazon.com | 135.99 | 135.99 | 0.0 % |
| 9 | amazon.com | 115 | 115 | 0.0 % |
| 10 | amazon.com | 69.99 | 69.99 | 0.0 % |
| 29 | glassvasesdepot.com | 78 | 28 | -64.1 % |
| 54 | thatpetplace.com | 1239.99 | 1239.99 | 0.0 % |
| 55 | vasemarket.com | 47 | 23.5 | -50.0 % |

## B2 (exploratory, 2 Bulk Reef Supply pages, up to 25 s wait for the price)

| id | result | price | visible figures |
|---|---|---|---|
| 16 | no-price | None | [49, 179] |
| 21 | no-price | None | [49, 179] |
