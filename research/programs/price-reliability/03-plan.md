# PV1 part 3: draft plan (plan phase, for review before any implementation)

Status: DRAFT for ChatGPT plan review (RR-PV-1) and then Nathan. Nothing here is built. Evidence: `01-baseline.md`, `02-approaches.md`, `data/`. Objective R381 (Nathan, 12-15). Release authorization and default changes stay with Nathan.

## What the evidence says, in four lines

1. ~72 % of the unreadable growth is the manual Chrome step doing 12 % of its queue instead of 65 %; ~27 % is Bulk Reef Supply moving its price into script. Dead links are a fixed list of about 21 that nobody retires.
2. No single reader fixes it. Plain HTML reads about 37 % of variants (263 of 704) and is not the problem. Scripted headless Chrome reads Amazon (about 100 pages, 9 of 9) and nothing behind a wall (Petco, Chewy, Walmart mostly, Bulk Reef Supply unknown). Feeds carry no prices. Search recovery fails and is partly forbidden.
3. About 60 to 70 % of unreadable variants will therefore stay unread by any script. The app presents those as current prices with no date (sales alone age out at 30 days).
4. Several tests assert against live prices, so a correct sweep can break the build.

So the plan is: make the unreadable honest first (cheap, no scraping), stop the breakage, then add the one reader the evidence supports, and put a human-read accuracy check around all of it.

## Chosen approaches

| approach | role |
|---|---|
| (e) staleness policy | **primary**: covers every variant a script cannot read |
| (f) frozen fixtures | **primary**: removes the test-breakage class |
| (a) JSON-LD and meta only (+ attribute-order fix) | stage 1 reader, stays as is (embedded-state regex dropped) |
| (b) scripted headless Chrome, Amazon first | stage 2 reader, shadow-run before it replaces anything |
| sweep triage (dead, held, permanent-unreadable lists with owners and dates) | maintainability |
| human-read audit sample | accuracy verification |
| (c) sitemap membership as a dead-link hint | optional, last |
| (d) search recovery | dropped |

## Phases

Each phase is its own branch and queue entry; a phase starts only after the previous one is merged and, for anything visible, looked at live.

**Phase 0: price-independent tests (code, tests only).** Freeze the price inputs of every price-dependent test into `test/fixtures/prices/*.json` (a dated snapshot of the rows each test needs); tests import fixtures, never `src/data/tanks.json`, `deals.json` or `gear-deals.json` prices. Add one guard test that fails if a test file outside an allowlist imports those three files for a price assertion. Files: `test/drydeals.test.ts`, `test/p8-gear-own.test.ts` (PS1 owns the immediate fix; this phase makes the pattern the rule), `test/pricesweep.test.ts`, `test/tanks.test.ts`, `test/dl1deals.test.ts`, `test/kits.test.ts`, `test/demand.test.ts`, `test/pricehistory.test.ts`. App change: none. Default change: none.

**Phase 1: honest sweep (scripts and report only; app untouched).** In `scripts/price-sweep.mjs` apply and the report:
- Header line "read by method: plain N, scripted N, manual Chrome N, not read N (permanent N)" and "Chrome pass read X of Y queued", so a 12 % pass is visible on the day. The sweep exits non-zero when a host that is readable (Amazon once Phase 3 exists) falls below 80 % coverage.
- Permanent-unreadable: maker pages and spec-sheet PDFs (about 75, no stored price) get `price_source: "none"` and leave the unreadable count.
- Dead links: record `dead_since` and a consecutive count; after 3 sweeps dead, list as "retire candidate" (with whether the model has other priced variants: 13 of 21 do). The sweep never deletes; a human approves retirement.
- Held items: `held_since`, count of weeks, and the next reading beside the stored one (28 URLs, 12 held three or more weeks, none resolved).
- Meta-tag regex accepts either attribute order. Embedded-state regex is not added.
- Price series records a price that moved 15 % or more with no struck-through list price as "observed" (not base) until a second sweep confirms it (the Black Friday case: 46 Bulk Reef Supply and 6 Petco prices were written as the new base and reverted).
Default change: none visible to users (`tanks.json` gains optional fields).

**Phase 2: staleness in the app (behind a flag, default off).** A `?stale` flag (name for review). Reuses the existing `checked` date. Rules (thresholds are Nathan's, see decisions): a price last verified more than 30 days ago shows "last verified Nov 2" next to the number; more than 60 days shows "price may be out of date" and is dropped from "cheapest", "deal" and budget roll-up ranking unless the user has overridden it (a user override already wins everywhere). Dead-link variants show "link no longer works, last price Nov 2". Sale price logic (`saleLive`, 30 days) unchanged. Files touched: `src/data/tanks.ts` (an `ageDays` helper beside `saleLive`), the places that render a variant price (`src/shell/kits.tsx`, `src/shell/logic/deals.ts`, tank picker). Tests: unit tests on the helper and the three thresholds with a fixed `now`; a render test with a frozen fixture. The flag turns on by default only on Nathan's yes after he sees it live.

**Phase 3: scripted Chrome reader, Amazon first, shadowed.** New `scripts/price-read-chrome.mjs` (headless Chrome under `browserSlot()`, one page per host at a time, 4 s minimum gap, `robots.txt` honoured, stop-and-record on any wall or 403/429, no stealth settings, no login). Output is `browser-results.json` in today's schema plus `source: "scripted"`. It is **off by default**: the sweep uses it only with `--reader scripted`. Shadow period: three consecutive weekly runs where it reads Amazon in addition to whatever the manual pass does, compared per URL. Adoption gate (Phase 5 numbers): at least 98 % of its readings within 2 % of the audit sample, no wall in the three runs, under 30 minutes a week. If it fails, it is dropped and Phase 2 carries Amazon. Reading rule change that ships with it: the reader returns the page's own primary price, and the sweep **records both** that and the offer nearest the stored price, applying the primary one (today's "nearest the stored price" lets a stale number confirm itself). Petco, Chewy, Walmart, Bulk Reef Supply are not attempted by script in this phase.

**Phase 4: two bounded spikes, no commitment.** (i) Bulk Reef Supply: why the price is absent in headless Chrome (interaction, withheld, wait); 69 variants depend on it. (ii) Petco: whether any compliant route exists; the answer is allowed to be "no", in which case the manual Claude-in-Chrome pass stays for the 91 Petco pages (a model-token cost) or those pages age under Phase 2. Both report back; neither changes the sweep by itself.

**Phase 5: accuracy audit (verification, runs from Phase 1 on).** Each quarter and after any reader change, a stratified sample of 40 variants (by retailer and reader) is read by a person and stored in `research/price-sweep/audit/<date>.json` with the page screenshot path. Metrics reported per retailer and reader: share of stored prices within 2 % of the audit read; share of dead-link calls confirmed; share of held items that were real. Targets proposed: 95 % within 2 % overall, no retailer under 90 %. Phase 3 is gated on this.

## What changes in the app, and what stays default-off

| change | where | default |
|---|---|---|
| last-verified label, out-of-date label, ranking exclusion | Phase 2 | **off** (`?stale`) until Nathan approves on live |
| optional fields (`price_source`, `dead_since`, `held_since`) | data only | no visible effect |
| scripted reader | sweep script | **off** (`--reader scripted`) until the gate passes |
| fixtures and guard test | tests | n/a |

## Tests

Phase 0: the guard test and the rewritten price tests (run only those files). Phase 1: extend `test/pricesweep.test.ts` with fixtures for coverage line, permanent-unreadable, dead streak, held streak, observed-not-base. Phase 2: helper thresholds, render test, no-flag snapshot equals today's output. Phase 3: reader parser tests on saved Amazon HTML (fixture), wall-detection test (a 403 and a captcha page both stop the host), schema equality with the manual pass. Build and the touched test files only, per house rules.

## How accuracy is verified

1. The audit sample (Phase 5) is the ground truth; nothing is called accurate without it. Today there is no accuracy number, only consistency.
2. Shadow comparison in Phase 3: scripted against audit and against the manual pass.
3. The two failure shapes seen in this investigation become named test cases: first price on a multi-size page (Glass Vases Depot $28 against $78, Vase Market $23.50 against $47), and a reading far from the stored price (Walmart $1,197 against $199.99).

## Risks

- Amazon may start walling scripted reads at volume (107 pages a week; the probe made 10). Mitigation: stop-on-wall, 4 s gap, shadow period, fall back to labels.
- A price labelled "may be out of date" or removed from rankings changes what users see for about 40 % of variants on day one; hence the flag and Nathan's look.
- Bulk Reef Supply and Petco may stay unreadable for good (160 variants, 44 % of today's unreadable). The plan accepts that and ages them honestly.
- Human audit costs Nathan or a reviewer time; undersized samples give wide error bars (40 per quarter gives about plus or minus 15 points per retailer).
- Observed-not-base delays a real price move by one sweep.
- The probe measured one day; retailer behaviour changes (Bulk Reef Supply did on 11-30).

## What Nathan must decide (tradeoffs only; techniques are settled by the evidence above)

1. **How an old price is shown**: label only, or label plus remove from "cheapest/deal" rankings after 60 days (recommended), or hide it. Trades honesty against how complete the catalogue looks.
2. **Thresholds**: 30 days (matches the sale rule) and 60 days proposed.
3. **Petco (91 pages, about 13 % of the sweep)**: keep paying for a model-driven Chrome read every week, or let those prices age under the labels.
4. **Audit standard**: who reads the 40-variant sample each quarter (him, or a Claude-in-Chrome read with his spot check of 10 %), and whether 95 % within 2 % is the bar.
5. **Retiring dead variants**: approve "3 sweeps dead and the model has other priced variants" as a standing rule, or keep approving each one.

## Not in this plan

Search-based dead-link recovery, embedded-state reading, price feeds (none exist), attempts to read behind a wall, any change to gear-deals. R382 (whether the review transport can be automatic) is separate; this plan assumes the manual card until Nathan decides.
