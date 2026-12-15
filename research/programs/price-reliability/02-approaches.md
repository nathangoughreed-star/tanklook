# PV1 part 2: candidate approaches compared on one sample (2026-12-15)

Everything here is measured by `scripts/probe.mjs` on `data/sample.json`; raw per-URL records are in `data/probe-raw.json`, tables in `data/probe-tables.md` (made by `scripts/analyze.py`). No file in `src/` or the sweep scripts was touched.

## Sample

59 URLs (cap was 60), drawn with a fixed seed (`scripts/sample.py`, seed 1214) from the 12-14 sweep: **47 unreadable** and **12 dead**, stratified by retailer and failure reason. Unreadable: Amazon 9, Petco 9, Bulk Reef Supply 8, Walmart 3, Aqueon 2, Fluval 2, Josh's Frogs 2, Marineland 2, Spectrum Brands 2, one each at 9 other shops. Dead: fishtanksdirect 3 (404), PetSmart 3 (redirect to home), Petco 2 ("can't find that page"), one each Amazon (404), Bulk Reef Supply (404), ReptiFiles (redirect), Zen Habitats (404). The sample is stratified, not proportional: Amazon, Petco and Bulk Reef Supply are 74 % of the real unreadable list and 44 % of the sample. **Population estimates below are weighted back by retailer and are rough (small cells; Amazon dominates).**

## Rules the probe followed

Public product pages only; no login; no CAPTCHA or bot-wall bypass (a wall is recorded `blocked` and **that host is stopped for that approach**); `robots.txt` (User-agent `*`) honoured for every URL and every search path (disallowed = not requested); one request per URL per approach; at least 4 s between requests to one host; scripted headless Chrome only, under `browserSlot()`, never the Browser pane; default Chrome headless identity, no stealth settings. Run through `scripts/lowprio.ps1`.

## Results, one table

"Success" for an unreadable page = a price was returned; for a dead page = it was confirmed dead. Times are per page (Chrome includes a fixed 5 s settle wait).

| approach | unreadable (47): price | blocked or timed out | no price | dead (12): confirmed | median time | verified correct |
|---|---|---|---|---|---|---|
| **a** HTML extraction, plain fetch: JSON-LD, meta tags, embedded-state regex | 5 | 5 blocked (HTTP 403/429), 10 skipped after a block | 27 | 10 | 0.5 s | 1 of 5 verifiable; **3 of the 5 look wrong** (see below) |
| **b** headless Chrome render, then the same extractors plus visible price element | **12** | 2 blocked + **9 navigation timeouts (30 s)**, 9 skipped after a block | 15 | 9 | 8.1 s | 12 of 12 agree with the page, but 10 of the 12 are circular (price taken from the visible element) |
| **c** feeds, sitemaps, public JSON (21 hosts) | 0 | n/a | n/a | n/a | 3 requests per host | no host exposes prices |
| **d** dead-link recovery by retailer search (12) | 0 verified | 3 blocked or unparseable, **7 search paths disallowed by robots.txt** | | | 0.5 s | 1 plausible lead of 12 |

### (a) HTML extraction: reading by layer

- JSON-LD found 1 price (ThatPetPlace, $1,239.99, equals the stored price and the page's visible price: verified). Meta tags found 1 (Reptile Deli, $179.99: the sweep's meta regex requires `property` before `content`; this page writes `content` first. Equals the stored price; Chrome timed out on that page, so unverified).
- **Embedded-state regex (the `"price":` style keys inside scripts) found 3, all Walmart, and they look wrong**: $1,197 for a variant stored at $199.99, $132.99 for one stored at $21.28, $95.99 for one stored at $83.14. The regex returns the first price-like key on the page, which on Walmart is not necessarily the product's. Chrome could not read those pages, so they are unverified, but two are off by 5x to 6x. **Dominated: do not adopt this layer.**
- Bulk Reef Supply: 200 OK, 530 KB, **no price anywhere in the HTML** (`class="price"` spans are empty, `"final_price":0`, JSON-LD has no Product). This is the real decay found in the baseline: the price now arrives by script. Plain HTML cannot read it.

### (b) Headless Chrome: where it works and where it does not

| retailer | unreadable sampled | price read | what happened |
|---|---|---|---|
| **Amazon** | 9 | **9 of 9** | each in 6 to 41 s (median 8 s); price element visible, no wall |
| Petco | 9 | 0 | the first Petco request (a dead-link page) got HTTP 403 and `robots.txt` is also 403. **Host stopped**, all 9 unreadable pages skipped |
| Chewy | 1 | 0 | 403, blocked |
| Bulk Reef Supply | 8 | 0 | 1 navigation timeout, 7 pages load but show no price (only the "$49 / $179" shipping banner); a follow-up with a 25 s wait on 2 pages (extra, exploratory) also found none. Cause unknown (price may need an interaction or is withheld from headless Chrome; not diagnosed) |
| Walmart | 3 | 0 | 2 navigation timeouts, 1 loads without a price (the plain fetch returns HTTP 412 for these) |
| Vase Market, Glass Vases Depot, ThatPetPlace | 3 | 3 | read (403 to plain fetch). **Two look like multi-size pages**: $28 against a stored $78, $23.50 against $47 (exactly half) |
| Aqueon, Marineland, Tetra, Spectrum | 6 | 0 | pages load; no price shown, none stored (maker pages) |
| Fluval, Josh's Frogs, Reptile Deli, Events Wholesale, Spectrum, Pet Supermarket | 8 | 0 | 6 navigation timeouts, 1 blocked (403), 1 loaded without a price |

Amazon's 9 readings against the prices stored on 11-02 (43 days earlier): 7 identical, 1 up 1.6 % ($62.99 to $63.99), 1 down 20 % ($99.99 to $79.99). Old Amazon prices are mostly still right, which says staleness is a labelling problem more than a correctness crisis there.

**Caveat on "matches the page's visible price".** For the 10 Chrome readings taken from the visible price element, "matches visible" is true by construction. The only independent checks are the 2 JSON-LD readings (both match the visible figure). The honest accuracy number for (b) is therefore not measured; it needs the human-read sample in the plan. The two multi-size-looking cases show the failure mode that sample must catch: picking the first price on a page that lists several sizes.

Population estimate (weighted to the 12-14 unreadable list, hosts in the sample): about **109 of 361** unreadable variants (30 %), or about 38 % of those that have a stored price (109 of about 290), would be read by scripted headless Chrome with no model in the loop, **almost all of it Amazon (about 100 pages)**. It cannot read Petco (91), Bulk Reef Supply (69), Walmart (11) or Chewy (5), and polite scripted use against Amazon at 107 pages a week must still stop on the first wall.

### (c) Feeds, sitemaps, public APIs: nothing that carries a price

21 hosts checked (robots.txt, first sitemap, Shopify `.js`). Sitemaps answered at 11 hosts (Bulk Reef Supply 1,931 URLs, Walmart 3,835, Josh's Frogs 3,499, Aqueon 325, Marineland 421, Tetra 426 and others), several with `<lastmod>`; **none carries prices**. Of the three Shopify-like hosts in this sample, Shopify `.js` returned product JSON for none (the sweep already uses it where it works). robots.txt or sitemap are refused (403) at Petco, Fluval, Glass Vases Depot, Pet Supermarket and Vase Market, which are the shops that actively refuse automation. Amazon's sitemap request returned HTTP 500. Useful leftovers: sitemap membership is a free dead-link signal for big sitemap hosts (a URL missing from a 1,931-URL sitemap is probably gone), and the existing gear step already uses the Bulk Reef Supply sitemap. **For prices, (c) is dominated.**

### (d) Dead-link recovery by retailer search: dominated

Of 12 dead URLs: 7 searched on hosts whose robots.txt disallows the search path (Bulk Reef Supply 1, fishtanksdirect 3, PetSmart 3), so a polite script may not do it; 2 Petco searches were refused (403); Amazon's search returned a page the parser could not read; 2 Shopify shops (ReptiFiles, Zen Habitats) answered through the public suggest endpoint: ReptiFiles returned unrelated PVC enclosures, Zen Habitats returned "Zen Habitat 3.0 **Pro** 4x2x2 (120 gal)" for a dead "Zen Habitat 3.0 4x2x2 (wood)": a plausible successor but a different product line that a human must accept. Verified recoveries: **0 of 12**. Separately, 13 of the 21 dead variants sit in a model that still has other priced variants, so retiring the dead one costs the catalogue no price; 8 are in models with no other priced variant (fishtanksdirect-only models and singletons).

### (e) Staleness policy and (f) fixtures: not network approaches

Evaluated on the baseline numbers (`data/exposure.json`) rather than the sample:
- (e) is the only approach that makes every unreadable case honest, because every other approach leaves 60 to 70 % of unreadable variants unread. Today (with 12-07 and 12-14 not landed) 229 of 570 priced variants (40 %) would carry a "last verified" label at a 30-day threshold, and all 570 at 14 days. If scripted Chrome reads Amazon (104 priced variants) every week, the labelled share falls by about that much; the pilot re-measures it.
- (f) is an engineering change with no measurement needed: the two 12-14 failures are a price assertion against a live file. See the plan.

## Which approaches are dropped, on what evidence

| approach | verdict | evidence |
|---|---|---|
| a: embedded-state regex layer | **dropped** | 3 of 3 readings implausible (5x to 6x off stored); no verified correct read |
| a: JSON-LD + meta (as now, with the meta attribute-order fix) | **keep as stage 1** | cheap (0.5 s); correct where it reads (2 plausible of 47; they are not the problem) |
| b: scripted headless Chrome | **keep for hosts where it works** (Amazon) | 9 of 9 Amazon, ~100 pages, no tokens; fails everywhere a wall exists, and 9 timeouts; accuracy not independently verified |
| c: feeds/sitemaps/APIs for price | **dropped for prices** | zero price-bearing feeds at 21 hosts; sitemap membership kept as a dead-link hint |
| d: search recovery | **dropped** | 0 of 12 verified; robots.txt forbids it at 3 of 7 dead-link hosts; wrong or ambiguous elsewhere; recovery stays human, one-off |
| e: stale-aging policy | **keep** | the only approach that covers the ~60 % no script can read |
| f: frozen fixtures | **keep** | removes a class of failure outright |

## What was not measured

- **Accuracy against a human read.** No ground truth. (b)'s accuracy is untested apart from 2 independent checks; (a)'s Walmart readings are unverified.
- Sustained use: 59 pages once, not a weekly 107 Amazon pages. A wall appearing mid-run is the main risk; the probe's stop-on-wall rule is untested at volume.
- Petco: only one page was requested (403 on it and on robots.txt). Why Claude in Chrome reads Petco and headless Chrome does not (real profile, sign-in, fingerprint) is not diagnosed. I did not try to get past it.
- Bulk Reef Supply: the cause of the missing price in Chrome is unknown (three attempts, two settle times).
- 9 Chrome navigation timeouts (30 s) are counted as errors, not as blocks; whether they are walls or slow pages is unknown.
- Recall of the sweep's own Chrome pass (the model-driven one) was not re-measured against this sample.
- Variation across days: one run, one day.
