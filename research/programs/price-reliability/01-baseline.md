# PV1 part 1: baseline (measured from the weekly sweep files, 2026-12-15)

Objective R381 (Nathan 12-15): reliability, accuracy and maintainability of product research and price verification. Route: SWP 0.2.1 investigation. Data class: public repo, public product pages. Nothing in `src/` or the sweep scripts was changed.

## Sources and method

- Seven weekly sweeps: 11-02, 11-09, 11-16, 11-23, 11-30 (all in `research/price-sweep/`), plus 12-07 and 12-14. **12-07 and 12-14 were not on main when this ran** (three 12-14 queue entries exist as `failed/price-sweep-2026-12-14-*` branches; 12-07 has no folder on main). Their raw files were read from the sweep worktrees `.claude/worktrees/price-sweep-2026-12-07` and `-12-14`. Consequence: **main's `src/data/tanks.json` still carries `checked` dates no newer than 11-30** (see Exposure).
- Every number below is recomputed from each sweep's `results.json` + `browser-results.json` + `report.md` by `scripts/baseline.py`, `scripts/stability.py`, `scripts/exposure.py`, `scripts/tables.py` (all re-runnable; outputs in `data/baseline.json`, `data/stability.json`, `data/exposure.json`, `data/baseline-tables.md`). The recomputed unreadable count equals the report header exactly for 11-02 through 11-23. For 11-30 to 12-14 it is 4 to 7 higher because the report headers count tanks only and my recomputation includes the 7 unreadable bundles.
- Sweep size: 667 variants (11-02 to 11-23), 704 from 11-30 (37 added: PetSmart +15, Petco +6, Walmart +6, Chewy +4, Amazon +3, others).

## Headline numbers

| sweep | variants | unchanged | changed | dead | held | unreadable | read by plain fetch | queued for Chrome | actually read by Chrome |
|---|---|---|---|---|---|---|---|---|---|
| 11-02 | 667 | 456 | 61 | 21 | 3 | **116** | 318 | 332 | **216 (65 %)** |
| 11-09 | 667 | 312 | 22 | 20 | 4 | **299** | 318 | 329 | 30 (9 %) |
| 11-16 | 667 | 313 | 23 | 19 | 5 | 297 | 318 | 330 | 33 (10 %) |
| 11-23 | 667 | 180 | 145 | 19 | 11 | 303 | 317 | 331 | 28 (8 %) |
| 11-30 | 704 | 239 | 44 | 21 | 11 | 342 | 286 | 399 | 53 (13 %) |
| 12-07 | 704 | 175 | 79 | 20 | 17 | 367 | 264 | 422 | 48 (11 %) |
| 12-14 | 704 | 172 | 82 | 21 | 16 | **366** | 263 | 422 | 49 (12 %) |

Full tables (unreadable by reason and by retailer, per retailer Chrome coverage, dead links by retailer and kind, held, jump-and-revert) are in `data/baseline-tables.md`.

### Unreadable by reason (tanks + bundles)

| sweep | total | no price in page source | needs Chrome (Petco, Chewy) | HTTP 403 | HTTP 503 | HTTP 412 |
|---|---|---|---|---|---|---|
| 11-02 | 116 | 63 | 31 | 22 | 0 | 0 |
| 11-09 | 299 | 153 | 96 | 22 | 28 | 0 |
| 11-23 | 303 | 93 | 98 | 22 | 90 | 0 |
| 12-14 | 373 | 244 | 96 | 22 | 0 | 11 |

The "no price in source" and "HTTP 503" columns swap places between weeks (Amazon: 90 x 503 on 11-23, 96 on 12-07, none on the others, same 104 pages each time). So the *reason* label is noise from the retailer's throttling that day; the *page* is unreadable by plain fetch in every week.

### Unreadable by retailer (12-14)

Amazon 106, Petco 91, Bulk Reef Supply 69, Aqueon 20, Fluval 17, Spectrum Brands CDN 17, Walmart 11, Marineland 9, Tetra 6, Josh's Frogs 5, Chewy 5, all others 17. About 75 of the unreadable variants (maker pages and spec-sheet PDFs: Aqueon, Fluval, Spectrum, Marineland, Tetra) **have no stored price at all** (`exposure.json`: 75 unreadable and unpriced, 292 unreadable and priced). On 11-02 the Chrome pass itself skipped 56 "maker page, no price shown" and 17 "spec-sheet PDF" pages: those can never become readable and should leave the unreadable count.

## The 116 -> 299 -> 366 trend: mostly a change in how the sweep reads, plus one real decay

Net change 11-02 to 12-14 (tanks + bundles): +257 unreadable (116 to 373).

| cause | variants | share | evidence |
|---|---|---|---|
| **Chrome pass shrank** (reading method) | Amazon +102, Petco +61, Walmart +8, Josh's Frogs +5, Chewy +4, ThatPetPlace +3, ReptileDeli +3 = **186** | 72 % | The 11-02 Chrome pass read 216 of 332 queued pages (Amazon 99 of 104, Petco 95 of 125, Walmart 8 of 11). Every later pass read 28 to 53 and **never read Amazon again** (0 of 103 to 107 every week except 3 on 11-30), so Amazon price readings are all dated 11-02. Same pages, same code path, same retailers: nothing decayed, the pass was not done |
| **Bulk Reef Supply source change** (real decay) | **+69** | 27 % | BRS plain reads were 215 of 216 through 11-23, then 168 (11-30), then 146 (12-07, 12-14). 47 then 69 pages now return HTML with no price in it. Plain-fetch read count fell 318 to 263, all of it BRS (-69; new PetSmart variants +15 offset the rest) |
| New variants / other | +2 | <1 % | |

So: the rise is **both**, but ~three quarters is a method change (the Chrome step done with one-sixth of the coverage), ~one quarter is a real source change at one retailer. Dead links did not rise: 21, 20, 19, 19, 21, 20, 21, and it is **the same list every week** (fishtanksdirect 10, PetSmart 4 redirects to home, Petco 2, ReptiFiles 2, one each at BRS, Amazon, Zen Habitats, Tractor Supply). Nobody repairs or retires them, so they are counted again every Monday.

## Dead links (12-14), by retailer and kind

| retailer | kind | count |
|---|---|---|
| fishtanksdirect.com | HTTP 404 | 10 |
| petsmart.com | redirects to home page | 4 |
| petco.com | h1 "Sorry! We can't find that page" | 2 |
| shop.reptifiles.com | redirects to home page | 2 |
| bulkreefsupply.com, amazon.com, zenhabitats.com | HTTP 404 | 1 each |
| tractorsupply.com | lands on a category page | 1 |

Four kinds: HTTP 404, redirect to the home page, a 200 page that says "can't find that page" (Petco, only visible in Chrome), and a 200 page that is a different product or a category (not detected automatically; a human noticed on 11-02 and 11-30).

## How reading works today (read from `scripts/price-sweep.mjs`, `research/price-sweep/README.md`, `task-prompt.md`)

1. `price-sweep.mjs fetch`: plain `fetch` of every catalogue variant URL and bundle URL (`tanks.json` variants with a url, `deals.json` rows), one request at a time per host, 700 ms apart, hosts in parallel. Per page: Shopify `<url>.js`, else JSON-LD `Product` offers (the offer **nearest the stored price** is taken), else `product:price:amount` or `itemprop=price` meta. No price found, HTTP error or Petco/Chewy host: the variant goes to `browser-queue.json`.
2. The weekly scheduled task (Sonnet, "never spawn subagents") reads each queue entry in **Claude in Chrome** in batches of 3, 7 s wait, `javascript_tool` for h1 + first five `$` figures, and writes `browser-results.json` by hand. This is a model-driven manual step, with no code and no test; a page that freezes the renderer is skipped; Chewy is blank (bot wall) and skipped. Coverage is whatever the model finishes.
3. Gear step (`scripts/gear-deals.py`): Shopify `products.json` for four stores and the BRS sitemap + embedded price JSON. Separate, works, not part of this problem.
4. `apply`: merges, writes `report.md`. A price outside x0.55 to x1.6 of the stored one is **held** and not applied; a variant with no stored price is never filled; dead links and unreadable pages are only listed; `checked` is stamped only on a successful reading.
5. Display: `variantUsd()` shows a sale price only while `saleLive()` (reading <= 30 days old, `sale_ends` not past), else the list price. **A non-sale price is shown as current at any age**, with no date. Only the Bundles/deals cards print "checked <date>".

Accuracy-relevant properties of that design (from the code, not tested):
- Choosing "the offer nearest the stored price" means a page that now shows only a different price (a size change, a new kit) can still return the old number if any offer is near it. It also means the reading is not independent of the thing it is verifying.
- Unreadable and dead results leave the old price in place with its old `checked` date and no marker.
- The Chrome step has no pass/fail check at all: nobody is told the pass read 12 % of the queue except by counting the report header.

## Did a read price later prove wrong?

From the stored price series (483 URLs with at least one reading; 217 changed price at least once). Method and limits: see `scripts/stability.py`; this is consistency over time, not a comparison against a human read.

- **Held for review: 79 hold events on only 28 distinct URLs**; 12 URLs were held three or more weeks running, one seven weeks. Next reading of the same URL: the held page value **persisted** in 52 events (so the stored price is the stale or wrong one, or the page is a stable different offer: PetSmart multi-offer pages dominate, 45 of 52), **returned to the stored value** in 3 (artifacts), 23 had no later reading. The hold has no resolution step: items sit in the report every week with no owner. I could not tell real from artifact without a human read; the sample in part 2 includes a few.
- **Jump and revert: 66 events** (moved >= 15 %, back within 3 % inside two sweeps): Bulk Reef Supply 46 (39 of them on 11-23 and back on 11-30: the Black Friday 25 % off event, **a real price that was recorded as the new base price because the BRS reader sees no struck-through list price**, then reverted a week later), PetSmart 14 (offer flips such as $44.99 to $71.99 and back on a page listing two offers; promotions), Petco 6 (the 25 % event, real). So transient real prices are written into `price_usd` as if permanent; `sale` fields are not set for BRS.
- Wrong-size or wrong-product reads: not measurable from the files (no ground truth).

## Exposure today: how old are the prices the app shows?

`src/data/tanks.json` on main, as of 12-15 (`data/exposure.json`): 694 variants with a url, 570 priced. Age of the last good reading of the 570: **341 are 15 to 30 days old, 229 are 31 to 60 days old, none newer** (12-07 and 12-14 are not on main). All 104 Amazon prices are from 11-02 (43 days). 292 priced variants are in the unreadable list right now, so they will stay at their current age until the reading method changes: 219 of them are already 31 to 60 days old.

## Tests that depend on live prices

- `test/drydeals.test.ts`: `buildsFor(...)` for the leopard gecko kit asserts `b.listUsd - b.setupUsd > 100` and an exact saving identity against the live bundle price in `src/data/deals.json`. A sweep that moves the kit price breaks it. (PS1 is fixing it.)
- `test/p8-gear-own.test.ts`: `suggestSetups` with a $5,000 cap and `own.saved > none.saved`, i.e. outcomes that depend on live gear catalogue prices. (PS1 is fixing it.)
- Same family, not broken on 12-14: `test/pricesweep.test.ts` (asserts a >100-variant list from the live catalogue, and has fixtures for bundle prices), `test/tanks.test.ts`, `test/dl1deals.test.ts`, `test/kits.test.ts`, `test/demand.test.ts`, `test/pricehistory.test.ts`, `test/priceoverride.test.ts`, `test/fixtures/matrix/fixtures.json`. Part 2 (f) covers a fixture policy.

## What this baseline does not measure

- Accuracy against a human read: no ground truth exists in the repo. Planned in part 3.
- The 12-07 / 12-14 `report.md` "held" and "unchanged" counts are taken from the report header, not recomputed (the apply logic needs `tanks.json` at that moment).
- Whether any of the 28 repeatedly-held URLs is right on the page.
- The gear step's own reliability (`gear.json`, Shopify and BRS sitemap): it is outside the unreadable counts and the 12-14 run reported no failures.
