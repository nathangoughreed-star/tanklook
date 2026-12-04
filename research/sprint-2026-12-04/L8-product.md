# L8 Product readiness, differentiation, strategic feature prioritization

Sprint 2026-12-04, lane L8. Read-only research at main `b168856c1` (live build 4438). No builds, tests, browsers or installs were run. Scripts used were grep-class and small node calculations over data files; each is named where its number appears.

**The five findings that matter most (detail below):**

1. **The product's saves are invisible.** The animal picker hides unsuitable species by default and, when a visitor searches for one, says only that it is "held back", never why. The moment that should be "this saved me a mistake" is rendered as an empty search result (V1).
2. **No single position wins; three tie, and they are complements, not rivals.** The scoring model puts Inspiration at 78.0, Validator at 75.0 and Priced build at 75.0 out of 100, inside the model's own noise (one cell is worth 3 points). Learning companion (47.0) and Living tank (58.0) lose under every weighting tried. The decision that matters is order of exposure and order of investment, not which one to be (section 5).
3. **Price is the cell competitors decline in writing, and it is our least durable asset.** Two competitors state on their own pages that they do not show prices or shopping lists. Our price history has 941 series but 598 of them (63.5%) hold one reading, the weekly sweep finished 53 of 399 browser-queue pages on 11-30, and the Bundles screen empties itself 30 days after the last sweep (V4, V5).
4. **Just over half of the rule fields that can raise a Problem are our own judgment** (590 of 1,077, 54.8%), and the warnings that matter most (predation, aggression) carry the on-screen tag "(our judgment: no source on file)". The method page has zero outbound links. "A verdict that shows its working" is true of the arithmetic and not yet of the evidence (V3).
5. **The growth plan runs on a link the app itself warns is too long, and nothing can be measured.** 9 of the 11 house examples produce share links over the app's own 2,000-character warning threshold (planted: about 6,300; Iwagumi: about 11,200). There is no analytics, error reporting or feedback channel of any kind (V2, V6).

---

## 1. Scope and what I read

**Brief:** real differentiator versus the competitors in `research/competitors`; what stops a first-time visitor from reaching "this saved me a mistake"; which features move activation, retention and trust most; at least three strategic positions scored with shown arithmetic; a pre-mortem; a ranked investment list.

**Read in the repo:** product-vision rules (`CLAUDE.md`, memory `product-vision`), `research/decisions.md`, `research/competitors/SUMMARY.md`, `chatgpt-report-delta.md`, `dogfood-sheet.md`, `research/feature-ideas.md`, `minutes-a-week.md`, `gear-deal-sources.md`, `price-sweep/README.md` and the five sweep folders, `roster-expansion-plan.md`, `reasonableness.md`, `share-link.md`, `research/fable/3-strategy-answer.md` (the 11-25 strategy review), `research/eval-2026-11-29/` (scorecard, first-visit and competitor reports), the open rows of `research/requests.md` that bear on product (R142, R152, R162, R166-R168, R222-R227, R281, R299), `research/chatgpt/current.json` (stage counts). `research/demand` holds one picture and no demand research.

**Read in `src/`:** `shell/boot.tsx`, `shell/logic/start.ts`, `shell/logic/animals.ts`, `shell/animals.tsx`, `ui/pickerStrict.ts`, `ui/stockSummary.ts`, `ui/startEntries.ts`, `shell/kits.tsx`, `scene/share.ts`, `data/provenance.ts`, `data/ruleStatus.ts`, `data/aqadvisor.ts`, `shell/print.tsx`, `shell/logic/print.ts`, `index.html`, `public/how-we-calculate.html`, and the data files `species.json`, `ruleStatus.json`, `deals.json`, `gear-deals.json`, `price-history.json`, `tanks.json`, `sources.json`. A Sonnet Explore agent mapped the first-visit flow across about 50 files; I re-read every line it cited that a finding below rests on, and cite only those.

**Web (competitor facts only, primary pages, fetched 2026-12-04 by fetch agents that return what the page states; I did not open the pages myself, and nothing about this project was sent in any request):**

| Product | Pages read | Facts used here |
|---|---|---|
| Aquascaper Studio | https://aquascaperstudio.com/ , https://aquascaperstudio.com/about | FAQ: "the builder does not check fish compatibility, produce shopping lists or confirm that a piece will fit a real aquarium". 8 freshwater species (neon tetra, bronze corydoras, honey gourami, kuhli loach, betta, bala shark, fancy goldfish, Amano shrimp), 8 plants, 3 tanks. Saving and sharing: "Not yet". One maker. Roadmap jobs: "Try it before you buy it" (being built), "A digital aquarium of your own", "Share the experience", "Somewhere to escape to". |
| TankMates | https://www.tankmates.io/ , /planner/ , /premium/ | Banner: "Find fish that get along. Plan your tank. See real local prices." Hero is now "Learn fish the fun way" (daily quiz, flashcards, XP). Claims 932 species, 396 plants, 111 templates, 210 equipment products. Freshwater ("Everything for a freshwater aquarium"). Premium "open for everyone while we test", price not stated. No methodology stated. iOS and Android "Coming soon". |
| Scapesome | https://scapesome.com/ , /about , /pricing | "A free account is required to use the planner." "It won't recommend a brand or a shop, and it doesn't show prices." "It won't scape for you." Desktop only. Credits: free 100, packs from $9.99, Plus $19.99 a month, Pro $39.99 a month. 462 entries. |
| App-aquatic | https://app-aquatic.com/aquascape-planner.html , / , /get-the-app.html | Planner beta, free, "There is no sign-up." Growth slider, style score out of 100, 173 plants, share link, shopping list of pots, rock weight and substrate with no prices. "4.8 out of 5 across 81 ratings" for the apps. |
| AquaCompat | https://aquacompat.com/ , /tools/stocking-calculator/ , /methodology/ | "It gives you no single magic percentage, because no published source supports one." Six weighted factors. "22 common fish, shrimp and snails". "Sources 64 documents from 19 publishers". Amazon affiliate. Freshwater only. |
| AqAdvisor | https://aqadvisor.com/ , /AqAdvisor.php , /AqHelp.php | 917 species. Filters counted at "only 65% of the manufacturer recommended capacities ... based on years of experiences". No formula or citations on the pages read. Says it "does NOT guarantee" long-run compatibility. Amazon affiliate links. No plants, no visual. (The first two pages were truncated in the fetch; quotes from AqHelp.php were read in full.) |
| Underglass | https://apps.apple.com/us/app/underglass-aquarium-planner/id6832778540 | Version 1.1 (Nov 17), 4.5 from "2 Ratings", 374 MB, coin packs $1.99 to $24.99, "Living tank grows plants over real days and weeks", stocking and compatibility warnings, "No ads and no login". |
| Scape It | https://scape-it.io/ , /upgrade | Version 3.3 released October 17, 2026. No livestock. Project Pass $8.47 one-time, Unlimited $36.03 yearly. Share and co-edit by link, community gallery. |
| Steam | https://store.steampowered.com/app/1611580/ , /app/1372150/ , /app/1339000/ | Behind Glass: 395 reviews, 95% positive, $14.99. Fish Game: 607 reviews, 92%, $24.99. Aquarium Designer: 1,099 reviews, 84%, "test yourself before having the real fish tank". |

**What is new against the repo's competitor files:** (a) Aquascaper Studio now says in its own FAQ that it has no compatibility check, no shopping list and no saving, and its roadmap points at a kept, watched "digital aquarium", not at planning; (b) TankMates has moved its hero to gamified learning and photo fish identification; (c) Scapesome and Aquascaper Studio both decline prices in writing; (d) AquaCompat attacks the lone stocking percentage by name.

---

## 2. Verified defects

Each is reproducible by reading the cited code or data.

**V1. A visitor who searches for an unsuitable animal is told it is hidden, not why.** "Fits this tank" is on by default (`src/shell/logic/animals.ts:58-59`; `src/shell/animals.tsx:33`). The filter removes rows before they are built (`animals.ts:92`). When the search then matches nothing visible, the message is "Nothing here fits this tank for that search: N more is held back. Switch off "Fits this tank" to see them." (`animals.ts:104`). The reason exists: `strictReader` already computes, for every candidate, the exact Caution or Problem line that adding it would raise (`src/ui/pickerStrict.ts:47-64`). It is thrown away for the held-back rows. The 11-29 competitor evaluation saw the same thing from outside ("94 held back", `research/eval-2026-11-29/3-competitors/REPORT.md:116`) and noted TankMates badges every card instead. Product consequence: the most common beginner mistake (an oscar, common pleco, bala shark or goldfish in a small tank; all four are in `species.json`) is caught silently. Aquascaper Studio ships bala shark and fancy goldfish with no warning at all; this is the single clearest place we are better, and we hide it.

**V2. No measurement and no feedback channel.** A grep of `src`, `index.html`, `public/*.html`, `public/sw.js` and `worker` for plausible, gtag, umami, posthog, sentry, sendBeacon, cloudflareinsights and goatcounter finds nothing (three substring false positives on "sEntry"). There is no `mailto:`, no error reporter and no "report a wrong number" link. The only outbound calls are the AqAdvisor proxy (`src/data/aqadvisor.ts:95,117`) and the opt-in local assistant. Every ranking in this document, the 11-25 strategy review and the 11-29 scorecard is therefore unfalsifiable after launch. The 11-25 review listed "a cookie-free visit counter or none" as a decision for Nathan (`research/fable/3-strategy-answer.md:165`); no decision is recorded in `research/decisions.md`.

**V3. The evidence behind the verdict does not reach the user.** `src/data/provenance.ts:1-2`: "Read only by the source audit ... never by the app". No shell or UI file imports `sources.json` (115 registered sources). `public/how-we-calculate.html` contains zero `href="http` links (grep count 0; its only link is `./`). What does reach the user is the weakness: `src/ui/stockSummary.ts:120-124` appends "(our judgment: no source on file)" to predation and aggression Problems that rest on unsourced fields. Counted from `src/data/ruleStatus.json` (node script, 167 species, 1,077 field statuses): cited 277, derived 127, researched 83 (backed: 487, 45.2%); claimed 275, assumption 314, unsourced 1 (judgment: 590, 54.8%). By field: `prey` 40 of 40 assumption, `temper` 79 of 167 assumption, `gh` 106 of 106 claimed, `guard` 11 of 11 assumption. AquaCompat, with 22 species, prints "Sources 64 documents from 19 publishers" on its home page.

**V4. The Bundles and sales door empties itself 30 days after the last sweep.** `src/ui/startEntries.ts:15` sets `FRESH_DAYS = 30`; line 26 skips any deal older than that; `src/shell/kits.tsx:101` then shows "No bundles or sales have been checked in the last 30 days. Check back soon." Gear sales use the same rule (`src/data/gearDeals.ts:30`). Current data: `deals.json` rows are dated 11-30 (30 rows), 11-26 (6) and 10-27 (1); all 75 `gear-deals.json` rows are dated 2026-11-18. So gear sales vanish on 12-18 and bundles between 12-26 and 12-30 unless a sweep lands. "Bundles and sales" is one of four doors on the first screen (`src/shell/logic/start.ts:30`). The honesty rule is right; the failure mode (a first-screen door that leads to an apology) is not.

**V5. The price history is thinner and more fragile than its headline.** `src/data/price-history.json`: 5 weekly dates (11-02 to 11-30), 941 series; point-count histogram 1: 598, 3: 11, 4: 59, 5: 273. All Buce Plant (120), Amazon (101), Aqua Forest (93), CO2Art (42), Aquarium Co-Op (26) and Walmart (14) series hold a single reading; only 172 series show any price change. `research/price-sweep/2026-11-30/browser-queue.json` lists 399 pages that need a browser; `browser-results.json` holds 53 (50 ok), 13.3%. Two of the five weeks "were restored from the backup commits" (`research/price-sweep/README.md:20`), so the series was nearly lost twice in its first month. A missed week cannot be backfilled.

**V6. Most real tanks cannot be shared in a link that survives a chat app.** `src/scene/share.ts:10`: `LONG_LINK = 2000`, "may be cut short by some chat apps". Deflating each house example and base64-encoding it (node `zlib.deflateSync`, level 9, plus the 27-character address) gives about: betta bowl 1,300; terrarium 1,600; arid 2,100; python 2,400; clown nano 2,700; rainforest 3,500; reef 3,600; paludarium 4,700; blackwater 5,600; planted 6,300; Iwagumi 11,200. Nine of eleven exceed the app's own threshold. The link is also a URL fragment, so no server or crawler ever sees it: no preview image is possible (`index.html` has no `og:` or `twitter:` tags at all), no shared tank can be indexed, and a share cannot be counted. The 11-25 plan's growth loop ("the share link is the content", `3-strategy-answer.md:198`) depends on this link.

**V7. "Every price: a guess plus an override" is not met.** Nathan's rule (memory `every-price-guess-plus-override`, 2026-11-25) asks for an override field on every price. Own-price inputs exist for the custom tank (`src/shell/maker.tsx:245`), glass and substrate only; gear rows show a price and a "Use the sale" pin (`src/shell/equipment.tsx:57,87`), with no input. `src/shell/priceChart.tsx:52` nevertheless tells the user "Your own price override still wins."

**V8. The page's identity is unsettled and partly wrong.** `index.html:6` and `src/shell/boot.tsx:36`: "TankLook: Vivarium Visualizer", while scope is aquarium-only. The description (`index.html:7`) promises true-to-scale animals and says nothing of a verdict or a price. The product is TankLook in code (`src/shell/productName.ts:2`), YourArium in coordinator documents, and "Urquarium" per Nathan on 11-26 (`research/requests.md:61`, R168: "confirm the spelling and the domain"). There is no `robots.txt`, no sitemap, and one indexable URL.

**V9. State records about product readiness are stale.** `research/requests.md:106-110` list R222-R226 as "not started (needs a lane)". EV1, EV2 (`src/shell/print.tsx:62,67`: "Incomplete" and "Not chosen yet" are in the print list), EV3 and EV4 have commits on main since 11-30. `LANDING_EXAMPLE` (`src/shell/logic/start.ts:45`) is defined and unused. Low severity, but the consolidated backlog should not re-plan finished work.

---

## 3. Hypotheses

Each names the experiment that would settle it.

**H1. Guided safety and perceived value pull against each other.** A tool that prevents every mistake silently looks like a small catalogue; a tool that lets the visitor reach for the mistake and then explains it looks expert. I expect that showing held-back animals greyed, with their reason and "what would make it fit", raises the share of sessions that see at least one reasoned warning without raising bad stockings. *Experiment:* after V2 is fixed, count sessions with one or more "reason seen" events before and after; welfare guard: the share of saved tanks with a Problem pill must not rise.

**H2. Tank owners, not planners, are the retention audience.** A new tank is planned once every few years; "can I add X to what I have?" recurs every few weeks. The owner job has no door (`start.ts:27-33`), though owned-gear tracking exists. *Experiment:* the door counter (which door is taken, return within 7 days by first door); five watched sessions that include two tank owners.

**H3. The first hundred visitors will arrive through the validator, not the front door.** The outreach plan answers "is this stocking OK?" threads with a link, so those visitors land on a shared tank and its verdict and never see the Start sheet. If so, the shared-tank landing matters more to launch than the Start sheet does. *Experiment:* count arrivals by entry (share versus bare URL) in the first month.

**H4. Experienced keepers will test with a tank they know works, and a false red ends the session.** The 11-29 evaluation found 5 of 11 published expert stockings read red (R225); EV4 has since softened bars and capped estimated minimums, with the result unmeasured by me. Forum regulars are exactly the people who answer stocking threads. *Experiment:* re-run the 11 lists on main (L2 owns this); gate outreach on at most 1 of 11 red, each with a stated reason.

**H5. Price history only becomes a moat if someone would notice its absence.** Nobody else has it and a chatbot cannot have it, but no evidence shows a user wants it. *Experiment:* count "Price history" opens and retailer-link clicks per session for a month before spending more on sweep coverage.

**H6. Nathan's 11-27 revert was about the New-tank flow, not the first visit.** His words: "I dont like this new start screen for a new tank, revert to what it was before" (commit `b32ebfbb3`). The revert also returned a first visit to an empty tank behind a text-only sheet, the state three reviews had flagged. *Settled only by asking him once, with the two first-visit pictures side by side* (`research/screens/EV1/after-desktop-1-first-frame.jpg` against `research/screens/FD/`); see section 9.

**H7 (illustrative funnel, every rate assumed).** Reaching "this saved me a mistake" needs every stage: the page loads before the visitor leaves (cold phone 26.6 s on LTE, R162, held), the visitor understands the offer, reaches a stocked tank, meets a visible warning, and believes it. With assumed rates 0.6 x 0.5 x 0.5 x 0.2 x 0.7 the product is 2.1%. The point is structural: the stages multiply, so lifting the weakest (the visible warning, 0.2 to 0.5) yields 2.5 times, more than any plausible gain at a stage already near 0.6. Which stage is truly weakest is unknown until V2 is fixed. *Experiment:* the five-event counter in R1.

---

## 4. Preferences

Labelled as taste; none is a defect.

- **P1.** The title should name the job, for example "plan, check and price an aquarium in 3D", rather than "Vivarium Visualizer". My preference; the rename (R168) is Nathan's.
- **P2.** I would retire the single headline percentage from first-contact surfaces (share card, result card) in favor of the topic pills with one reason each. AquaCompat's line "no published source supports one" will be quoted at any tool that leads with a lone number. Inside the Habitat drawer the percentage is fine: it is labelled and broken down there.
- **P3.** "Not a sponsored link" beside retailer links is an asset worth keeping visible. Every 2026 entrant read here monetizes through credits, coins, premium or affiliate tags; the absence is a differentiator while there is no monetization.
- **P4.** Nathan prefers the current Start sheet over an empty tank (revert of 11-27). Recorded as his preference; H6 asks only whether it was meant to cover a first-ever visit.

---

## 5. Competing approaches and decisions

### 5.1 What is the real differentiator?

**Approach A: one feature is the differentiator** (the verdict, per the 11-25 review's "advantage 1"). **Approach B: the differentiator is a conjunction.** I choose B, on the competitor evidence:

| Capability | TankLook | Nearest competitor, in its own words |
|---|---|---|
| Verdict with reasons and fixes | yes: five topics, reason, "what would change it", fix buttons | AquaCompat: factors and sources, 22 species, no visual. AqAdvisor: numbers, no formula. TankMates: badges, no method stated. Aquascaper Studio: "does not check fish compatibility" |
| Real prices on the same tank | yes: 573 priced tank variants, about 400 gear rows, weekly sweep | Scapesome: "doesn't show prices". Aquascaper Studio: no "shopping lists". App-aquatic: quantities, no prices. TankMates: "real local prices" claimed |
| Marine in a builder | yes | none found; TankMates is freshwater; Aquascaper Studio: "Not yet" |
| Free, no account, no credits | yes | Scapesome: account required. Scape It: login. Underglass: coins |
| Saved and shareable | yes (with V6) | Aquascaper Studio: "Not yet" |

Each single row is matched or claimed by someone. No product read here has rows 1 and 2 about the same tank, and none adds row 3. So the differentiator is: **the picture, the verdict and the price are about one and the same tank, including saltwater.** The cost of a conjunction is that it cannot be seen in a glance unless one artifact carries all three. That artifact exists (the result card: name, cost, verdict with reason, `src/shell/result.tsx:13-21`) but appears only after an example or an animal-door result, never on the first screen and never in the picker where the mistake is made.

This reframes Nathan's "code red" about Aquascaper Studio (dogfood sheet, 11-27). Their own pages now say the builder has 8 fish, no compatibility check, no shopping list and no saving, and their roadmap leads toward a tank to keep and watch. The likeness is real in chrome and staging (L6's ground); in function they are leaving the space we occupy. The competitor that overlaps in function is TankMates, and it is moving toward quizzes and photo identification, which are out of our scope by decision.

### 5.2 Strategic positions and the scoring model

**Positions.** A *Validator*: "check a tank idea and see the working". B *Priced build*: "what to buy and what it costs this week, with deals". C *Inspiration engine*: "show me tanks I could build, already checked and priced". D *Learning companion*: teach fishkeeping through the tool. E *Living tank*: a digital aquarium to keep and watch.

**Criteria, weights (sum 100) and why.** Vision fit 15 (Nathan's stated purpose and exclusions). Uncontested today 15 (the 12-04 competitor table). Chatbot-hard 15 (his own test: "hard to replicate in an AI chatbot"). Time to value for a cold visitor 15. Return reason 10. Built-in distribution loop 10. Built and true on screen today 10. Upkeep for one person 10 (5 = cheap). Cells are 1 to 5.

| Position | Vision | Uncont. | Chatbot | Time | Return | Distrib. | Built | Upkeep | Arithmetic | /100 |
|---|---|---|---|---|---|---|---|---|---|---|
| A Validator | 5 | 3 | 3 | 4 | 3 | 5 | 4 | 3 | 75+45+45+60+30+50+40+30 = 375 | **75.0** |
| B Priced build | 5 | 4 | 5 | 3 | 4 | 3 | 3 | 2 | 75+60+75+45+40+30+30+20 = 375 | **75.0** |
| C Inspiration | 5 | 4 | 4 | 5 | 3 | 4 | 3 | 2 | 75+60+60+75+30+40+30+20 = 390 | **78.0** |
| D Learning | 3 | 2 | 1 | 3 | 3 | 3 | 2 | 2 | 45+30+15+45+30+30+20+20 = 235 | **47.0** |
| E Living tank | 2 | 1 | 5 | 4 | 4 | 3 | 2 | 2 | 30+15+75+60+40+30+20+20 = 290 | **58.0** |

Score = sum(cell x weight) / 500 x 100.

**Cell reasons that carry weight.** A uncontested 3: AqAdvisor owns the "stocking calculator" slot with 917 species, and AquaCompat, Scapesome's review and TankMates' badges all occupy it. A chatbot 3: a chatbot answers "can a betta live with neons in 10 gallons" plausibly; it cannot do geometry against a real tank or re-check on every edit. A distribution 5: the stocking question is a standing forum genre (an inherited claim; see section 8). B uncontested 4, not 5: TankMates claims local prices. B chatbot 5: this week's price at a named store, summed over a fit-checked list, with history, is the one thing no model has. B built 3: EV2 made the list honest, but V4, V5 and V7 stand. B upkeep 2: the sweep is weekly and partly by hand. C time 5: one click to a stocked, lit tank. C uncontested 4: Scapesome says "It won't scape for you" and Aquascaper Studio generates nothing, but TankMates has 111 checked templates. C built 3 depends on L1 (generator quality) and L6 ("your own build looks: C-" on the 11-29 scorecard). D chatbot 1: explaining is what chatbots do best, and care guides are excluded by decision. E uncontested 1: three Steam titles with 395 to 1,099 reviews, Underglass's living tank, and Aquascaper Studio's roadmap.

**Sensitivity (same script, `l8score.mjs`, seeded).** Alternative weightings:

| Weighting | A | B | C | D | E |
|---|---|---|---|---|---|
| Activation-heavy (time 30, distribution 20) | 80.0 | 70.0 | **83.0** | 51.0 | 62.0 |
| Moat-heavy (uncontested 25, chatbot 25, return 15) | 68.0 | **80.0** | 75.0 | 42.0 | 59.0 |
| Ship-now (built 30) | **77.0** | 69.0 | 74.0 | 46.0 | 54.0 |
| Vision-only (vision 40, chatbot 20) | 81.0 | **86.0** | **86.0** | 48.0 | 57.0 |
| Equal weights | **75.0** | 72.5 | **75.0** | 47.5 | 57.5 |

Monte Carlo, 20,000 draws, weights from a Dirichlet centered on the base weights and every cell jittered by -1, 0 or +1 (probabilities 0.25, 0.5, 0.25): first place C 45.9%, A 27.7%, B 26.0%, E 0.5%, D 0.0%. Top two: C 79.8%, A 59.6%, B 58.1%, E 2.5%, D 0.0%.

**What the model does and does not say.**
- It **does** say D and E are dominated. No weighting tried and 0.5% of random draws put either first. Learning-as-content and the ambient tank should receive no strategic investment. That is consistent with parking the paid assistant (R281) and argues against treating watch mode as more than a cheap share aid.
- It **does not** separate A, B and C. Their spread (3 points) equals one cell at weight 15. Each wins under a defensible weighting: C if activation matters most, B if the moat does, A if shipping now does.
- **They are complements.** Taking the best of A, B and C on each criterion gives 5, 4, 5, 5, 4, 5, 4, 3 = 75+60+75+75+40+50+40+30 = 445, or 89.0. Each is strong exactly where another is weak: C is fastest to value but costly to keep fresh; A has the distribution loop but is the most contested and most chatbot-substitutable; B is the moat but the slowest to show and the least built.

**Decision.** Treat the three as stages of one visit, not as identities, and make two separate choices:
1. **Order of exposure: see it, check it, price it.** C carries the first ten seconds, A the first edit, B the moment before leaving. For launch traffic from thread replies the order starts at A (H3).
2. **Order of investment: inverse to how built each is, limited by upkeep.** A is nearest done and needs evidence surfaced (V3) and its saves made visible (V1). B is the moat and needs durability before features (V4, V5, V7). C needs nothing new from this lane until L1 and L6 report.

The alternative I rejected is the 11-25 review's single positioning sentence with the verdict as "advantage 1". It is not wrong, but it ranks a contested, chatbot-adjacent capability first and treats price as depth. The 12-04 evidence (two competitors declining prices in writing, a third attacking the lone percentage) moves price up and the lone number down.

### 5.3 What stops a first-time visitor reaching "this saved me a mistake"?

**Approach A: it is a front-door problem** (the 11-25 and 11-29 reviews: landing, load time, doors). **Approach B: it is a visibility-of-value problem inside the flow.** Both are true; I rank B first because it is cheaper and survives any landing decision. A "save" needs the visitor to reach for a mistake and be shown why. Today: the only fish-first door ("From an animal I want") generates a suitable tank, so no mistake arises; the picker hides unsuitable animals (V1); Discover keeps to welfare-safe results by design. The product prevents mistakes so well that a beginner never learns one was prevented. The fix is not to loosen the gate; it is to show the gate working.

### 5.4 A hash link or a readable link?

**Approach A (today):** the whole scene in the URL fragment. Exact, serverless, private, long (V6), invisible to servers and crawlers. **Approach B:** a compact plan link in the query string, for example `?t=g40b&a=cardinal.10,angel.1&f=<filterId>`, about 60 to 120 characters, that the app dresses with a generated scape. **Approach C:** hosted short links (needs storage and moderation; rejected in `share-link.md` and I agree). I recommend adding B beside A: B for "is this stocking OK?" (where the scape does not matter), A for "look at my exact tank". B is also AqAdvisor's most-copied idea (a bookmarkable setup URL), is human-readable (a reader can see the stocking in the address before clicking, which is a trust property), and is the seed format for any later search pages.

---

## 6. Self-challenge

### 6.1 The strongest argument against each top finding

- **V1, invisible saves.** *Against:* hiding unsuitable animals is the kind choice for a beginner; a greyed list of 94 "no" rows is discouraging and noisier than TankMates' badges, and "Fits this tank" was a deliberate screen-map decision. *Survives, narrowed:* keep the default filter. Change only two cases: a search that matches held-back animals shows those rows greyed with their reason, and the "N held back" hint opens a "why" list. The filter still protects the browser; the searcher, who has shown intent, gets the answer.
- **Scoring model.** *Against:* cells are one reviewer's judgment with no user data; a three-way tie is what a model built from priors should produce, and "complements" is the conclusion a tie invites. *Partly survives:* the robust output is the elimination of D and E, which holds under every weighting and 99.5% of draws. The ordering of A, B, C is not established and I do not claim it. The exposure order is a hypothesis (H3) that the door counter settles.
- **Price as the moat.** *Against:* nobody has shown a user wants price history (H5); the sweep's upkeep is the highest in the product; competitors may decline prices because they are costly and unrewarded, not because they are valuable. Scapesome's refusal could be wisdom. *Survives as a bet, not a fact:* it is the only capability that is both chatbot-hard and unbackfillable, and Nathan's vision names deals. But the recommendation is durability and measurement first (R4), not more coverage. If a month of counts shows no one opens it, cut the sweep to bundles only.
- **V3, judgment share.** *Against:* the product already handles this honestly: judgment rules are capped at Caution, the exceptions are tagged, and hobby consensus is real knowledge. Printing citations could read as false precision, and AquaCompat's citation count has not made it trusted. *Survives:* the claim is narrow. The on-screen tag "(our judgment: no source on file)" sits on exactly the warnings a skeptic screenshots, and predation facts are among the easiest in the hobby to cite. Sourcing 127 field rows removes the tag where it hurts most; it does not require citing everything.
- **V6, link length.** *Against:* modern forums and Reddit accept long URLs behind link text, and a bare stocking with no scape is short (the betta bowl is about 1,300). *Partly survives:* the threshold is the app's own, and Discord, SMS and many forum editors do cut or mangle long links. I did not verify any platform's limit (section 8). The stronger half of the finding is independent of length: a fragment can never carry a preview, be indexed or be counted.
- **V2, measurement.** *Against:* "no server, no analytics" is part of the trust story (`share-link.md` Privacy), and with fewer than 100 users conversations teach more than counts. *Survives:* a counter of five named events with no identifiers does not break a no-account promise if it is disclosed on the method page, and watched sessions do not scale past stage 0. It is Nathan's call (section 9).

### 6.2 Pre-mortem

*It is December 2027. The product has fewer than 100 weekly visitors, or work has stopped. Why?* Probabilities are my subjective estimates of each being the main cause, conditional on failure; they sum to 100.

| # | Cause | Est. | Evidence today | Earliest warning sign | Cheapest guard |
|---|---|---|---|---|---|
| 1 | **It never launched.** Polish outran exposure. | 30% | No outside user has ever used it (both reviews say so). Five launch gates named 11-25; the name is still unsettled (V8) and cold phone load is held (R162). Since 11-29, about 1,034 commits landed, of which roughly 640 are merges, queue entries and request rows. | No dated launch gate by the end of December | A dated gate list with one owner; five watched sessions before any more features |
| 2 | **Launched, nobody came.** No discovery surface. | 20% | One indexable URL, no sitemap or robots file, shares invisible to crawlers and previews (V6), self-promotion-hostile communities | Under 50 arrivals in the first month | Compact links (R3), preview tags, then generated "what fits a 20 gallon" pages |
| 3 | **Came and bounced.** | 15% | 26.6 s cold phone load; first screen is text doors over an empty tank (`boot.tsx:43`) | First-fish rate under 20% of visits | L3's front-door work; the H6 question |
| 4 | **Believed wrong once, publicly.** | 12% | 54.8% judgment fields (V3); 5 of 11 expert lists red before EV4 (H4) | A forum reply showing a false red on a known-good tank | Re-run the 11 lists (L2); source the red rules (R2); a "found a wrong number?" link |
| 5 | **The price pillar rotted.** | 10% | V4 (self-emptying door), V5 (13.3% of the browser queue done), two weeks already restored from backup | A sweep missed two weeks running | R4: stale-not-empty, shrink the queue to what a script reads |
| 6 | **A competitor shipped the conjunction.** | 6% | TankMates has reach ambitions (apps coming, premium, 932 species) and already claims prices | TankMates adds US store prices or a saltwater mode | Speed to launch; marine and price history are the hardest parts to copy |
| 7 | **A terms or rights problem at launch.** | 4% | A Cloudflare Worker scrapes AqAdvisor's result page (`worker/aqadvisor-proxy.js`, `VITE_AQ_PROXY` set in `.env.production`); retailer product photos are hotlinked (`kits.tsx:23`); FishBase is CC BY-NC (`feature-ideas.md:46-48`) | A takedown request, or a retailer blocking hotlinks (the generic tile already covers a failed image) | Ask AqAdvisor before publicity or drop the proxy to a plain link; read the retailers' terms (C7) |
| 8 | **Upkeep exhausted one person.** | 3% | 827 files in `src/`; weekly sweep; per-species onboarding | Weeks with no user-visible change | Cut D and E work; cap roster growth to species people mis-keep |

**What the pre-mortem changes in the ranking.** Causes 1 to 3 (65%) are about exposure, not capability. That moves measurement (R1), the shared-tank landing (R3) and the launch gates (R6) above any feature that deepens the engine, and it is why the investment list below contains no new simulation, behavior or roster work.

---

## 7. Recommendations (ranked)

Effort is my estimate in lane-days (one Sonnet lane, including tests), not measured. "Depends" names the sprint lane whose findings could change the item.

| # | Recommendation | Benefit | Effort | Confidence | Regression risk | Depends |
|---|---|---|---|---|---|---|
| R1 | Five-event counter and a "found a wrong number?" link | Makes every other ranking testable | 1.5 | High that it is needed; the decision is Nathan's | Low (additive) | none |
| R2 | Source the red rules and show the source | Removes "(our judgment: no source on file)" from predation and aggression | 3.5 | Medium-high | Low (data plus one link) | L2 |
| R3 | Make saves visible in the picker | Turns the hidden gate into the product's proof | 1.5 | Medium-high | Low to medium (picker density) | L3 |
| R4 | Price pillar durability | Keeps the moat alive at one-person upkeep | 3 | Medium | Low | none |
| R5 | Compact plan link, "Check a tank idea" entry, preview tags | A link that fits a forum reply and can be previewed and counted | 4 | Medium | Medium (second scene format) | L7, L1 |
| R6 | Launch gates with a date | Addresses the 30% failure mode | 1 (decisions, not code) | High | none | L3, L6 |
| R7 | Per-line price override | Meets Nathan's own rule (V7) | 2.5 | High | Medium (cost engine inputs) | L7 |
| R8 | Stop list | Frees capacity | 0 | Medium-high | none | L4, L5 |

**R1. Measurement and a feedback channel.** *Change:* one `track(name)` helper (new `src/shell/track.ts`, about 30 lines) that sends a name and the build number, with no cookie, identifier or scene content, to one endpoint. The Cloudflare Worker that already exists (`worker/`, with KV and rate limits) can host the counter, so no new vendor and no paid service; a hosted free counter is the alternative. Events: `visit`, `door:<id>` (`src/shell/logic/start.ts` door handlers), `first-animal`, `reason-seen` (Habitat drawer open or a greyed row's reason shown), `fix-used` (`src/shell/logic/lifeFix.ts` and the drawer fix buttons), `share-made` (`src/ui/logic/files.ts`), `price-link` (retailer link clicks in `kits.tsx`, `equipment.tsx`, `print.tsx`). Add a "Found a wrong number?" link in the Habitat drawer footer beside "How we calculate" (`src/shell/drawers.tsx:261`) that opens a prefilled issue or email with the plan link. Disclose both on `public/how-we-calculate.html`. *Experiment:* run for the five watched sessions and compare counts with what was observed. *Acceptance:* a dashboard read shows the seven counters per day; a test asserts no event payload contains scene data; the share-link privacy note stays true (the fragment is never sent).

**R2. Source the red rules.** *Change:* for the fields in `KEEP_RED` (`src/ui/stockSummary.ts`, prey, temper, nip, slow), backfill a citation for each species row now marked assumption: prey 40, temper 79, nip 5, slow 3, 127 rows (count from `ruleStatus.json`). Register each page in `src/data/sources.json` under the existing audit (`test/sources.test.ts`), regenerate `ruleStatus.json`. Then ship the missing half: a small app-side map of rule to source title and URL for those fields only (the audit file stays out of the bundle), shown as a "Source" link on the warning line in `src/shell/drawers.tsx`, and outbound links plus a count line on `public/how-we-calculate.html`. *Experiment:* measure one batch of 20 rows first for cost and hit rate; where no page states the fact, the tag stays. *Acceptance:* at most 15 of the 127 rows remain judgment; no Problem line for a predation or aggression pair among the 20 most common community species shows the "no source on file" tag; the method page has at least one outbound link per rule family; size budget unchanged for the first-tank bundle.

**R3. Make saves visible.** *Change:* in `src/shell/logic/animals.ts`, when `query.q` is non-empty and `hidden > 0`, return the held-back matches as a second group ("Not for this tank") built with the same `pickRow`, each carrying `fit.text` from `strictReader` and, where the reason is tank size, a "tanks that fit" action that opens the tank picker filtered to the species' minimum (`src/scene/tankMin.ts`). Replace the message at `animals.ts:104`. Make the "N held back" hint (`src/shell/animals.tsx:195`) a button that lists them with reasons. The default filter stays on. Optional second step: the result card and print list gain one line, "Checked against N rules; M changes you made after a warning", fed by the `fix-used` count. *Experiment:* H1's before and after. *Acceptance:* searching "oscar" in a 20 gallon long shows the oscar row greyed with a reason that names its adult size or minimum tank and a working "tanks that fit" action; a test asserts every held-back row has non-empty reason text; no change to which animals Add accepts.

**R4. Price pillar durability.** Four parts, in order. (a) *Stale, not empty:* in `src/ui/startEntries.ts:26` and `src/data/gearDeals.ts:30`, keep the 30-day rule for pricing but let the Bundles screen show older rows in a "last checked on <date>, may have changed" section instead of `kits.tsx:101`'s apology; hide the Start door's "sales" wording when nothing is fresh. (b) *Shrink the hand queue:* the 11-30 browser queue was 399 pages with 53 done. Rank queue entries by whether any build or bundle uses them and keep the top 50; drop or script the rest. (c) *Guard the series:* a check in `scripts/price-history.mjs` that fails when a week's raw folder is missing or the series count drops by more than 5%. (d) *Return reason:* on opening a saved tank, show "since you saved: $X" from current prices against the saved total. *Experiment:* H5's counts decide whether (b) grows or the sweep shrinks to bundles. *Acceptance:* with the clock set 45 days past the newest `asOf` in a test, the Bundles screen still lists rows, each with its date; the weekly sweep needs at most 50 browser pages; the history check fails on a deliberately removed week.

**R5. Compact plan link and a "check a tank idea" entry.** *Change:* in `src/scene/share.ts`, add `planQuery(scene)` and `sceneFromPlan(query)`: tank id (or L x D x H for custom), water type, `species.count` pairs, filter and heater ids, target under 200 characters. `boot.tsx` reads `?t=` beside `#tank=`, dresses the tank with the existing starter or scape generators, and lands on the result card. "Copy share link" offers both ("just the stocking" and "this exact tank") and prefers the short one when the long one exceeds `LONG_LINK`. Add static `og:title`, `og:description` and one default `og:image` to `index.html`. A paste box on the Start sheet ("Check a tank idea") can come second. *Experiment:* round-trip every house example's stocking through the plan link; confirm verdict pill and room-used figure match the original within the generator's variation. *Acceptance:* the planted example's plan link is under 200 characters and opens with the same Habitat pill and the same species counts; a damaged or unknown-id link gives a readable message; `test/share.test.ts` gains the round trip. *Flag:* a second scene format is an architecture decision (section 9).

**R6. Launch gates with a date.** Not code. One list, one owner, a date: (1) the name and domain (R168) and the title (V8); (2) cold phone load (R162, held); (3) the H6 question answered; (4) the 11 expert lists re-run (L2); (5) R1 live; (6) an AqAdvisor decision: ask its author before any "where we differ" publicity, or reduce the feature to a plain link (pre-mortem cause 7); (7) five watched sessions. *Acceptance:* the list exists in `research/` with a date per gate and is reviewed at each `check`.

**R7. Per-line price override.** *Change:* an optional `priceUsd` per gear row and per animal or plant line in the scene (`src/scene/types.ts`), read by the cost engine (`src/demand/engine.ts`, which already honors the tank's own figure at line 125), with an inline "my price" input in `src/shell/equipment.tsx` rows and the print list. Until it ships, correct the sentence at `src/shell/priceChart.tsx:52`. *Acceptance:* every priced line on the shopping list can be overridden; the total uses the override and marks the line "your figure"; undo restores the guess.

**R8. Stop list (no strategic investment).** Learning-as-content, quizzes, care text (position D, 47.0, and out of scope by decision). The paid assistant (R281, already parked): it is the most chatbot-substitutable surface and invites the "AI planner" hostility the 11-25 review recorded. Watch mode and ambient features beyond what a share needs (position E, 58.0). Roster growth for count: add species where people make mistakes, not to chase 917 or 932. More sweep coverage before H5 reports. Whether fish behavior and plant work continue is for L4 and L5 to argue; from this lane's evidence neither moves activation, retention or trust for a first visitor.

---

## 8. What I could not check

- **The live site.** No browser was allowed. Every first-visit claim is from code; I did not see the Start sheet, the held-back message or the Bundles screen render. The 26.6 s cold load is R162's figure, not mine.
- **Whether EV4 fixed the false reds** (H4). I saw the commits, not the re-run.
- **Discover's output quality**, on which position C's "built" score rests. That is L1's.
- **Any platform's real link-length limit.** V6 uses the app's own threshold.
- **Why all 75 `gear-deals.json` rows are still dated 11-18** when a gear step ran on 11-30 (`research/price-sweep/2026-11-30/gear.json` exists). Either no sale rows changed or the refresh was not committed.
- **TankMates' US price coverage and species counts.** Its pages claim them; the 11-29 evaluation saw UAE shop prices and estimates elsewhere. Nobody here has verified either.
- **Demand.** There is no user, survey or search-volume evidence anywhere in the repo. "The stocking question is the commonest forum post" is inherited from the 11-25 review and unverified.
- **Competitor pages were read by fetch agents**, which report page text; the two AqAdvisor form pages were truncated. I did not read forum threads or reviews this sprint.
- **Effort figures** are estimates; none was measured.
- **The pre-mortem probabilities and every funnel rate in H7** are judgment.

---

## 9. Needs independent challenge

| # | Claim | Evidence | Exact question for a second reviewer |
|---|---|---|---|
| C1 | Learning companion and Living tank are dominated positions and should get no strategic investment. | Section 5.2: 47.0 and 58.0; first place in 0.0% and 0.5% of 20,000 perturbed draws. | Re-score the 5 x 8 table independently from the same sources without seeing my cells. Does either D or E reach the top two under your cells? If yes, which cell differs and why? |
| C2 | "A verdict that shows its working" overstates today's product: 54.8% of Problem-capable rule fields are judgment and the method page cites nothing. | V3; `ruleStatus.json` counts; `stockSummary.ts:120-124`; grep count 0 on the method page. | Is "judgment" in `ruleStatus.json` a fair proxy for "unsupported", or do many claimed and assumption rows restate consensus that one citation would cover? Sample 20 `prey` and `temper` rows and report how many are citable in under five minutes each. |
| C3 | Showing held-back animals with reasons (R3) increases perceived value without harming welfare outcomes. | V1; H1. It touches a deliberate screen-map default. | Is there a recorded reason "Fits this tank" hides rather than greys (screen map section 2a, Nathan's words)? Does R3 as narrowed in 6.1 contradict it? |
| C4 | A second, lossy scene format in the query string (R5) is worth its cost. | V6; section 5.4. | With L7's persistence findings in hand: can `sceneFromPlan` reuse `parseScene` validation and versioning, or does it create a second migration path? What is the smallest format that reproduces the verdict exactly? |
| C5 | A five-event counter (R1) is compatible with the "no account, no server, no analytics on the payload" promise. | V2; `share-link.md` Privacy. | Owner decision, not engineering: does Nathan accept anonymous event counts if disclosed on the method page? If not, the fallback is watched sessions only and every post-launch ranking stays opinion. |
| C6 | The first-visit screen question (H6): was the 11-27 revert meant to cover a first-ever visit? | Commit `b32ebfbb3` message; `boot.tsx:43`; three reviews recommending a stocked first paint. | One question to Nathan with the two first-frame pictures side by side. Do not change the default without his answer (variants never silently become defaults). |
| C7 | The AqAdvisor proxy and hotlinked retailer photos are a launch risk worth resolving before publicity. | `worker/aqadvisor-proxy.js`; `.env.production`; `kits.tsx:23`; pre-mortem cause 7. | Read AqAdvisor's and the retailers' terms pages: is fetching a result page through a proxy with a 7-day cache, or hotlinking a product image beside a plain link, permitted? I did not read any terms page. |
| C8 | Price is the moat and deserves durability work before H5 is measured. | V4, V5; section 6.1. | Argue the opposite: that the sweep should be cut to bundles only now, and its effort spent on R2 and R3. Which evidence would settle it within one month of launch? |
