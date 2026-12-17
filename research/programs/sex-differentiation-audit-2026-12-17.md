# Sex differentiation audit, 2026-12-17

Nathan 12-17: "we only differentiate animal sex (warnings, different visual models) when the species is often sold sex-specific ... They arent going to just sell, kill, or otherwise get rid of animals that they bought mixed sex even if they CAN visually sex them at home after the fact." This extends the 11-06 DA4 rule (`src/data/soldSex.ts`, `SOLD_BY`; `soldBySex(id)` is true for 'sexed' and for a species with no entry). Pairing questions and group-size minimums are not sex differentiation and are out of scope. This unit changed no behavior except adding four data rows (below); everything in the recommendation section is a proposal that needs Nathan's yes.

## Counts (verified from the code, not the brief)

- Species with a `female` field in `species.json`: 29. By SOLD_BY: 12 sexed (6 sure: cherrybarb, guppy, endler, kribensis, cockatoo, peacock; 6 provisional: platy, molly, swordtail, dwarfgourami, gbr, kadango), 10 unsexed (4 sure: cpd, boesemani, peacockgudgeon, yellowlab; 6 provisional: convict, gourami, auratus, peapuffer, greenanole, brownanole), 7 with no entry (neonrainbow, clownkilli, betta, honeygourami, mandarin, regaljumper, chacogoldenknee). Four have their own female drawing (regaljumper, chacogoldenknee, greenanole, brownanole; the rest share the species art with a different size, R267 E1 `sharedArt`).
- Species with a `sexed` ratio in `groups.ts`: 38. By SOLD_BY: 15 sexed (8 sure or by-sex: cherrybarb, endler, guppy, kribensis, cockatoo, peacock, cpo, scarletbadis; 7 provisional: platy, molly, swordtail, kadango, bristlenose, cajundwarf, agassizii), 23 unsexed (6 sure: cpd, boesemani, peacockgudgeon, yellowlab, jackdempsey, dartfrog; 16 provisional; plus cherryshrimp, a breeding-only tip). None lack an entry. `males:` rule: 3 species (cpd unsexed; dwarfgourami, cockatoo sexed).
- Herp sex rules (`herpstock.ts` HERP: leopardgecko, crestedgecko, crestedharlequin, ballpython, treefrog, firetoad, firenewt, adf, axolotl, plus the anoles and dartfrog): leopard gecko, crested geckos, ball python, treefrog, fire toad, fire newt, ADF and axolotl have no SOLD_BY entry (the anoles and dartfrog do).

## Where sex is differentiated, and whether it is gated

| # | Place | What it does | Gated by soldBySex / SOLD_BY | Still affects (SOLD_BY unsexed, or no entry) |
|---|---|---|---|---|
| 1 | `stockPlanLogic.notesOf` ratio line (CARE.sexed) | "Kept 1 male to 3 females", "Your mix is short on females", "no males" | Yes: unsexed-sold gets only the grey tip "Tip: usually sold unsexed; if you can sex them, aim for about ..." | Unsexed species still get the grey tip (23 groups rows); the "Kept N male to M females" wording is a tip, not a verdict. Breeding-only rows are tips already. |
| 2 | `stockPlanLogic.overWarn` males-fight line (`males:` rule) | "X males fight: ..." | Yes (`ratioAdvised`) | Nothing red; cpd gets none |
| 3 | `territory.ts` fight warning (line 33) | appends "(keep 1 male to N females)" | Yes (`soldBySex`) except a `territory.note` that itself mentions sex (not gated, text is fixed) | territory notes naming sex: firemouth, electricblueacara, convict, peapuffer, jackdempsey (unsexed); dwarfgourami, kribensis, cockatoo, agassizii (sexed) |
| 4 | `territory.ts` males count (line 18) | counts males against the males rule | Partly: an animal with no recorded sex counts as male only if sold by sex; an animal with `gender: 'm'` counts regardless | A recorded male of an unsexed species (set by the Sex button or the stocking screen) still counts |
| 5 | `needFix.ts` "Add N females" fix (line 129) | one-click fix for the ratio | Yes (strict: requires `by === 'sexed'`) | none |
| 6 | `needFix.ts` line 94 | skip rule for dimorphic / pair / solo | n/a (skip list) | n/a |
| 7 | Stocking screen rows (`stockRows.ts`, `isSexed`) | Males / Females / Unsexed steppers on the roster | No: shown for every species with CARE.sexed | all 23 unsexed species show Males / Females / Unsexed steppers |
| 8 | `startPick` / `pickerStrict.startGroup` (default adds) | adds the minimum group as a ratio split (cpd 6 becomes 2 males + 4 females) | No | all 23 unsexed species start as an invented male/female split, and `sexFish` marks the animals `gender` m / f |
| 9 | `animalsLive.ts` count step (line 32) | +/- keeps the count near the ratio | No | all 23 |
| 10 | Editor Sex buttons (`panels.ts` 962-970, 2086-2088, `animals.ts setSex`) | per-animal male/female toggle and "Add females" in the picker, shown for every species with `female` | No: shown for any species with a `female` field | 10 unsexed species + 7 with no entry (betta, regaljumper and mandarin are in fact sold by sex, see below) |
| 11 | Female drawn look and size (`species.ts` `female`; `~fem` form plans; `sharedArt`, R267 E1) | a female is drawn at the female length (and, for 4 species, with her own art) | No | the same 10 unsexed species; for fish she is the male look at the female size only until R397 |
| 12 | `starter.ts` Shuffle (lines 173-176) and `litresPerAnimal` (43-49) | every second dimorphic animal is drawn female; sizes use the female length | No | all 10 unsexed species with a female field (tank sizing and bioload use the female size) |
| 13 | `reeval.ts sexFish` and `brief.ts` (f, u) | writes sexes from the picks; brief keeps the split | No (data plumbing) | follows rows 7-8 |
| 14 | `herpcheck.ts` (lines 61-66; HERP `males2`, `females2`, `mixed`) | "N males: males fight", "A male and a female together will breed", "N animals not sexed yet: how to sex" | No (herps are not in the SOLD_BY gate) | leopard gecko, crested gecko x2, ball python, treefrog, fire toad, fire newt, ADF, axolotl (no entry); anoles and dartfrog (unsexed) |
| 15 | `careNeeds.ts` lines naming sex | e.g. "males are territorial ... keep one male" | No | threespot, peacockgudgeon, paradisefish, frontosa (unsexed); bluedamsel, bumblebeegoby, congotetra, neonrainbow (no entry); agassizii, scarletbadis (sexed) |
| 16 | `groups.ts` group messages (`msg`) mentioning male / female | 44 rows | No (data text) | roughly half are unsexed or no-entry species, for example convict, gourami, auratus, afra, greenanole, brownanole, mandarin, betta, crestedgecko |
| 17 | Species review sheet `species-data.ts` | "Sex ratio M : F" column | n/a (dev sheet) | n/a |

## Rows added to `src/data/soldSex.ts` (data only; no species with a groups.sexed row, so no visible change)

None of the four has a `groups.ts` sexed or males rule, so `soldBySex`, `notesOf`, `overWarn` and `needFix` behave as before. Evidence was read mostly as web-search result summaries; several retailer pages returned 403, 404 or 429 (Petco, Aquatic Arts, Aqua Huna, Live Aquaria, Josh's Frogs tarantula page timed out), so only one page was read in full.

- `betta`: sexed, sure. Petco and PetSmart each list male and female veiltail / halfmoon / dragon-scale bettas as separate products (petco.com/shop/en/petcostore/product/female-veiltail-betta and .../male-veiltail-betta, petsmart.com .../female-betta-fish-4031750.html, .../male-betta-fish-18583.html; search-result titles, Petco page 403 on direct fetch); nuaquashop.com/products/betta-female sells a female.
- `regaljumper`: sexed, sure. joshsfrogs.com/sp/male-regal-jumping-spider-phidippus-regius-captive-bred-jfc81574, read in full: "this product is for one MALE Regal Jumping Spider!"; search results show Bugs In Cyberspace male, female and sexed-pair pages and Roach Crossing male, female and unsexed prices; spiderlings are sold unsexed.
- `mandarin`: sexed, provisional. Live Aquaria "red mandarin male" (page 404 on direct fetch); Aquatics Unlimited, Biota, Daphne Oram and Masterfisch list male / female pairs or separate sexes (search results only). Many shops still sell an unsexed single.
- `honeygourami`: unsexed, provisional. Aqua Huna picks the sex at random; Petco, Live Aquaria and eBay list no sex (search results only).

Not added, evidence unclear: `neonrainbow` (LiveFishDirect offers Male / Female / Unsexed variants; Petco, Aquatic Arts and others list no sex; mixed, leave for a decision), `clownkilli` (one seller says it does not guarantee sex, hobbyist pairs exist, no clear retailer sex option; pages unread), `chacogoldenknee` (slings sold unsexed, a 2 in juvenile at Petco; the Josh's Frogs page timed out; no sexed listing seen). All three still behave as 'sexed' (absent entry returns true), so they keep every gate above open.

## Proposed gates (each needs Nathan's yes; nothing here is implemented)

Species affected below means "has CARE.sexed or a `female` field and SOLD_BY says unsexed", 23 and 10 respectively.

1. **Hide the Males / Females / Unsexed steppers for unsexed-sold species** (row 7): show one count. User-visible effect: stocking a cpd, convict or yellow lab shows one number, not three. The owner never has to guess a sex the shop would not sell. Risk: an owner who did sex theirs loses the place to say so; keep the grey tip as the only trace.
2. **Start picks without an invented split** (rows 8, 9): `startPick` / `startGroup` return a plain count and `sexFish` writes no `gender` for unsexed-sold species. Effect: a default cpd 6 no longer reads as 2 males + 4 females, and the ratio line becomes the one tip with no unsexed-count prompt.
3. **Hide the per-animal Sex buttons, the picker's male / female preview and "Add females" for species sold unsexed** (row 10). Effect: 10 species (cpd, boesemani, peacockgudgeon, yellowlab, convict, gourami, auratus, peapuffer, anoles). Pair with 4.
4. **Female looks and sizes only where sold by sex** (rows 11, 12; R397 note): generate no replacement female looks for unsexed-sold species, and size every animal of such a species with one length (the male or a mean) in tank sizing and Shuffle. Effect: the female-size bioload and the female look disappear for those species; stocking percent for cpd, convict and others shifts slightly. This is the open design question: whether an unsexed-sold species keeps any sexual difference as a visible detail, since the owner may still own a mixed bag and the tank shows what they bought.
5. **Gate the sex-naming text in `territory.note` and `careNeeds`** (rows 3, 15) for unsexed species (firemouth, electricblueacara, convict, peapuffer, jackdempsey, threespot, peacockgudgeon, paradisefish, frontosa). Effect: "keep at least 2 females per male" style notes would read as generic temperament advice. These are mostly about aggression, so some may be worth keeping as "males are aggressive" without a ratio.
6. **Herps**: add SOLD_BY rows for leopard gecko, crested gecko, ball python and the amphibians, then decide whether herpcheck's male/female lines follow the gate. Real trade splits here (leopard geckos and ball pythons are often sold sexed; crested geckos and anoles mostly unsexed), so this needs its own search.
7. **Decide the three unresolved rows** (neonrainbow, clownkilli, chacogoldenknee) with a fuller search before gating them.

Out of this rule: the pairing question (PAIR_FORMERS) and every group-size minimum.

## Verification

`npx vitest run test/da4SoldSex.test.ts` and `npx tsc --noEmit` on this branch; `node scripts/state-validate.mjs` for the records.
