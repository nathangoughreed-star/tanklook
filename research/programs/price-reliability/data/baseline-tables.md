### Per sweep (report header; tanks only)

| sweep | variants | unchanged | changed | dead | held | unreadable | plain read ok | Chrome queue | read by Chrome | Chrome coverage |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-11-02 | 667 | 456 | 61 | 21 | 3 | 116 | 318 | 332 | 216 | 65 % |
| 2026-11-09 | 667 | 312 | 22 | 20 | 4 | 299 | 318 | 329 | 30 | 9 % |
| 2026-11-16 | 667 | 313 | 23 | 19 | 5 | 297 | 318 | 330 | 33 | 10 % |
| 2026-11-23 | 667 | 180 | 145 | 19 | 11 | 303 | 317 | 331 | 28 | 8 % |
| 2026-11-30 | 704 | 239 | 44 | 21 | 11 | 342 | 286 | 399 | 53 | 13 % |
| 2026-12-07 | 704 | 175 | 79 | 20 | 17 | 367 | 264 | 422 | 48 | 11 % |
| 2026-12-14 | 704 | 172 | 82 | 21 | 16 | 366 | 263 | 422 | 49 | 12 % |

### Unreadable by reason (tanks + bundles, recomputed from raw results)

| sweep | total | HTTP error 403 | HTTP error 412 | HTTP error 503 | needs Chrome (petco/chewy) | no price in page source |
|---|---|---|---|---|---|---|
| 2026-11-02 | 116 | 22 | 0 | 0 | 31 | 63 |
| 2026-11-09 | 299 | 22 | 0 | 28 | 96 | 153 |
| 2026-11-16 | 297 | 22 | 0 | 0 | 93 | 182 |
| 2026-11-23 | 303 | 22 | 0 | 90 | 98 | 93 |
| 2026-11-30 | 346 | 22 | 0 | 0 | 95 | 229 |
| 2026-12-07 | 374 | 22 | 0 | 96 | 97 | 159 |
| 2026-12-14 | 373 | 22 | 11 | 0 | 96 | 244 |

### Unreadable by retailer domain

| sweep | amazon.com | petco.com | bulkreefsupply.com | walmart.com | aqueon.com | fluvalaquatics.com | sc10cdn.spectrumbrands.com | marineland.com | tetra-fish.com | joshsfrogs.com | chewy.com | all other |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-11-02 | 4 | 30 | 0 | 3 | 20 | 17 | 17 | 9 | 6 | 0 | 1 | 9 |
| 2026-11-09 | 103 | 95 | 0 | 11 | 20 | 17 | 17 | 9 | 6 | 5 | 1 | 15 |
| 2026-11-16 | 103 | 92 | 0 | 11 | 20 | 17 | 17 | 9 | 6 | 5 | 1 | 16 |
| 2026-11-23 | 104 | 97 | 0 | 11 | 20 | 17 | 17 | 9 | 6 | 5 | 1 | 16 |
| 2026-11-30 | 103 | 90 | 47 | 11 | 20 | 17 | 17 | 9 | 6 | 5 | 5 | 16 |
| 2026-12-07 | 107 | 92 | 69 | 11 | 20 | 17 | 17 | 9 | 6 | 5 | 5 | 16 |
| 2026-12-14 | 106 | 91 | 69 | 11 | 20 | 17 | 17 | 9 | 6 | 5 | 5 | 17 |

### Where the unreadable ones are read by Chrome (read / queued), by retailer

| sweep | amazon.com | petco.com | walmart.com | joshsfrogs.com |
|---|---|---|---|---|
| 2026-11-02 | 99 / 104 | 95 / 125 | 8 / 11 | 5 / 5 |
| 2026-11-09 | 0 / 103 | 30 / 125 | 0 / 11 | 0 / 5 |
| 2026-11-16 | 0 / 103 | 33 / 125 | 0 / 11 | 0 / 5 |
| 2026-11-23 | 0 / 104 | 28 / 125 | 0 / 11 | 0 / 5 |
| 2026-11-30 | 3 / 106 | 39 / 131 | 6 / 17 | 1 / 6 |
| 2026-12-07 | 0 / 107 | 37 / 131 | 6 / 17 | 1 / 6 |
| 2026-12-14 | 0 / 106 | 38 / 131 | 6 / 17 | 1 / 6 |

### Bulk Reef Supply plain reads (the one host that decayed)

| sweep | variants | plain read ok | no price in source |
|---|---|---|---|
| 2026-11-02 | 216 | 215 | 0 |
| 2026-11-09 | 216 | 215 | 0 |
| 2026-11-16 | 216 | 215 | 0 |
| 2026-11-23 | 216 | 215 | 0 |
| 2026-11-30 | 216 | 168 | 47 |
| 2026-12-07 | 216 | 146 | 69 |
| 2026-12-14 | 216 | 146 | 69 |

### Dead links by retailer and kind (every sweep; the same list repeats)

| sweep | total | 404/410 | redirect to home page | can't find page (h1) | other |
|---|---|---|---|---|---|
| 2026-11-02 | 21 | 11 | 6 | 0 | 4 |
| 2026-11-09 | 20 | 14 | 6 | 0 | 0 |
| 2026-11-16 | 19 | 13 | 6 | 0 | 0 |
| 2026-11-23 | 19 | 13 | 6 | 0 | 0 |
| 2026-11-30 | 22 | 13 | 6 | 2 | 1 |
| 2026-12-07 | 21 | 12 | 6 | 2 | 1 |
| 2026-12-14 | 22 | 13 | 6 | 2 | 1 |

12-14 dead links by retailer and kind:

| retailer | kind | count |
|---|---|---|
| fishtanksdirect.com | 404/410 | 10 |
| petsmart.com | redirect to home page | 4 |
| petco.com | can't find page (h1) | 2 |
| shop.reptifiles.com | redirect to home page | 2 |
| bulkreefsupply.com | 404/410 | 1 |
| tractorsupply.com | other: product URL now lands on the Reptile Hab | 1 |
| amazon.com | 404/410 | 1 |
| zenhabitats.com | 404/410 | 1 |

### Held for review: what the next reading said

79 hold events over 7 sweeps on 28 distinct URLs.

| next reading | events |
|---|---|
| page value persists | 52 |
| no later reading | 23 |
| back to stored | 3 |
| other | 1 |

### Jump-and-revert (moved >= 15 %, then back within 3 % of the old price inside two sweeps)

66 events on 62 URLs (of 483 URLs with a price series; 217 changed price at least once).

| retailer | events | weeks of the jump |
|---|---|---|
| petsmart.com | 14 | {'2026-11-23': 5, '2026-12-07': 4, '2026-11-16': 5} |
| bulkreefsupply.com | 46 | {'2026-11-23': 39, '2026-11-16': 6, '2026-11-09': 1} |
| petco.com | 6 | {'2026-11-23': 3, '2026-11-30': 3} |
