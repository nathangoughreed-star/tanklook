# R267: delete the pre-build-B fish models (plan, 2026-12-16)

Nathan 12-02: "im tired of agents getting confused about which models to use. We need to delete all pre-version B animal models."
Nathan 12-16 (species-card thumbnails): "those are old models in the pic, first of all they should never be relevant so shouldnt be shown to me, second of all I thought we deleted them all?"

Status of this document: step 1 (read-only inventory and plan) plus section 9 (Stage E, C1, C2 detail, 2026-12-16). Stage 0 is queued; Stage B is built and held; everything else is a plan. Measured on origin/main 5792da0d6 (build 5889).
Prior art: lane OM1's four failed entries (`failed/om1-delete-pre-b-23bc6936`, `-d245c9f5`, `-09b1de26`, `-25a44f4a`, last one is the most complete: 118 files, +333/-14,726 lines),
and its inventory `research/pre-b-models-inventory.md` (only on that branch, read it with `git show origin/failed/om1-delete-pre-b-25a44f4a:research/pre-b-models-inventory.md`).
That branch is 14 days stale and cannot be merged; the plan below re-does it as small stages, taking file groups from it.

## 1. Findings that change the picture

1. **Nothing OM1 did is on main.** All four OM1 entries failed in the queue; none of its commits is an ancestor of origin/main. So "I thought we deleted them all" is simply false:
   every old model, plan and image is still in the repo. (`git merge-base --is-ancestor 23bc69366 origin/main` is false for every OM1 commit.)
2. **What Nathan actually saw is not the 3D model, it is the baked species-card stills.** `public/gallery/<species>.webp` are baked pictures (scripts/bake-gallery.mjs) that the
   species cards and pickers show without drawing anything live. Of the 124 fish species, **95 have a still last committed before their build-B approval** (61 are from 2026-10-22,
   the rest 11-15 to 11-19), i.e. they show the old model. Only 5 fish have no still. These are the "old models in the pic". Deleting plans and images would not change them.
   R396 (lane r396-card-crops) is changing the crop of these same stills; the re-bake belongs with it (Stage A below), or the stills get re-baked twice.
3. **All 124 fish species are live build-B today** (`fishLive.json` has 124 rows, species.json has 167 full rows = 124 fish + 43 non-fish, 129 bare review-look rows).
   No fish *species* renders an old model as its own look. The two "unapproved, hide" fish from the request row, bumblebeegoby and copperband, are **approved and live**:
   `fishLive.json` rows `approved: 2026-12-02` (restored by R388, build 5761; the R388 row quotes Nathan 12-02 "approved, take both live"). The "HIDE until approved" instruction is
   stale. This plan keeps both live; the coordinator should confirm (one line) before Stage C touches them.
4. **Where an old model can still be drawn today (visitor-visible):**
   - the baked card stills above (95 fish);
   - **colour/fin forms, female looks and albino looks**: `species.ts` `goLive` keeps `formBase = old art`, and forms/female/albino repaint the OLD procedural plan.
     13 species have forms (12 live fish + cherryshrimp), 25 live species have a female look (auratus, betta, boesemani, cherrybarb, clownkilli, cockatoo, convict, cpd, dwarfgourami,
     endler, gbr, gourami, guppy, honeygourami, kadango, kribensis, mandarin, molly, neonrainbow, peacock, peacockgudgeon, peapuffer, platy, swordtail, yellowlab), 7 an albino look
     (angel, bristlenose, bronzecory, oscar, pepperedcory, rainbowshark, tigerbarb). None of these has a build-B sheet. This is the one place the old plans cannot simply be deleted (see Stage E);
   - the short window before a fish's build-B images load (viewer `holdBuild` holds the first build until the art is in, so this shows only on a timeout or a failed load);
   - `?photoart` dogfood shows every anatomy row, old ones included (not visible to visitors).
5. **What R388 actually was.** The R388 row says "OM1 deleted the old copperband model (12-02) but the approved go-live rows ... died in a merge conflict". The repo says otherwise:
   OM1's deletions never landed, and copperband and bumblebeegoby never had an old model (species rows `art` = `copperbandb` / `bumblebeegoby`, no plan in `PLANS`).
   The real defect: the `fishLive.json` rows for the two (carried by OM1's c677ee01f and by `failed/gb1-goby-fix-*`) never reached main, and those two species rows draw only through goLive,
   so `fishPart` threw and `build.ts` aborted the whole tank. Fix ece5cf42a restored the rows and made one undrawable animal non-fatal. The lesson that matters for this plan:
   **a species whose art has no old plan must have its fishLive row on main in the same change that makes the app depend on it**, and a test must say so (R388 added that test; Stage 0 widens it).
6. **Saved tanks and share links never name a model, only a species id** (plus `sex`, `albino`, `form`, `finForm`), and **no species id has ever been removed from species.json**
   (checked across all 145 historical revisions: 0 ids gone). `parseScene` (`src/scene/validate.ts:246`) drops a fish whose id is unknown with the warning "N fish of unknown species
   were skipped", so an id that disappears silently loses fish. Deleting only the four alternate review rows (below) is the only id removal in this plan, and they exist only under `?photoart`; an alias map keeps even those loading.

## 2. Inventory (what is pre-build-B, and what references it)

"Live look" = the 124 build-B rows named in fishLive.json. Everything below is NOT a live look.

| # | Item | Count / size | Referenced by | Visitor-visible? |
|---|---|---|---|---|
| A | Baked card stills `public/gallery/<species>.webp` baked from old models | 95 of 124 fish (150 stills total) | `galleryLooks.json` (generated), `src/shell/logic/gallery.ts`, `stockGallery.ts`; R396 crop work | **YES** (Nathan's complaint) |
| B | Anatomy rows with no live look: angelfish, bambooshark, betta, clownknife, corydoras, flameangel, flameangel.sheet, neontetra, orchiddottyback(+2,+3), oscar, peapuffer, pleco, and the 4 alternates bluetangb, bluetangd, cardinalb, royalgrammac (`pictusb` is build-B with no species yet: keep) | 18 rows, about 165 KB JSON | loaded only by `photofish.ts` via `import.meta.glob` under `?photoart`; `oscar` and `pleco` rows: check template use (`R.plan ?? 'oscar'` uses the PLAN, not the row) | No (dogfood only) |
| C | Their images `public/art/fish/<look>{,-top,-front,-fin,-op,-finop}.webp` | 14 image sets, 2.33 MB (`pictusb`, 0.18 MB, is build-B and stays) | the anatomy rows above, `review-live`, a few scripts | No |
| D | 4 alternate species rows bluetangb, bluetangd, cardinalb, royalgrammac (bare review looks, not live looks) | 4 rows | tests listing them, saved tanks made under `?photoart` | Only through dogfood saves |
| E | Old procedural plans `PLANS` in `src/art/fishgen.ts` (74 literal + the `her(...)` chain + 713 derived `~f`/`~albino` forms at load); 56 of them back species with no form/female/albino; the rest are legacy bases for forms/female/albino (item 4 above) and the `oscar` / `pepperedcory` templates every build-B row starts from (`photofish.ts:74`) | fishgen.ts 217 KB source | species.json `art` keys for 110 fish rows (the pre-load fallback), `bodyPlan()` consumers: `placeholder.ts:60`, `fish3d.ts:951,1064,1204,1210,1266` | Fallback and forms only |
| F | The JSON fish painter: `src/art/fishartjson.ts` + 8 files in `src/data/fishart/` (flameangel, pajamacardinal, koletang, foxface, `.json` + `.grid.json`) | 10 files | `fishgen.ts:1184` (JSON_PLANS become PLANS), 4 species rows' `art` | Fallback only |
| G | Dead/dogfood code: `drawAngel` in `placeholder.ts`, `src/art/photoart.ts` (orchid dottyback `?photoart` cutout) and its two imports (`liveFish.ts`, `review/main.ts`), `FISH_ART` card fallback | small | see OM1 inventory | No |
| H | Dev scripts naming old plans: `scripts/body-volume.ts`, `e5-compare.ts`, `fish3d-cutout-test.ts`, `card*.js`, `fish-gate*.py` | about 6 | humans only, not CI | No |
| I | Left alone by decision: `src/render/glbfish.ts` + `public/art/fish/lod/*.glb` (9.4 MB E-GEN experiment, dogfood, not pre-B: Nathan's call when that research closes); `FIN_RANGE` entries keyed by old art (FA1's lane); build-B rows with no species (`pictusb`, `dominob`, ...) | | | No |

Not in the table and not touched: the **43 non-fish** animals (shrimp, snails, crabs, crayfish, frogs, axolotl, geckos, anoles, spiders, isopods, mantis) keep their current models and art (Nathan 12-02: fish only).
Also stale text: `photofish.ts` header still says "DOGFOOD ONLY: loaded with ?photoart" although it now loads the live looks for every visitor (fix with Stage D).

## 3. Why OM1 failed four times (what is recorded, and what is not)

Recorded in `research/queue-throughput-2026-12-02.md` and the branch history:
1. `23bc6936` (08:30): failure annotation not fetched (the next entry's fix suggests tests were red).
2. `d245c9f5` (09:10): `origin.test.ts:16 (copperband)`: held fish (the old "hide" idea) were missing from `SPECIES`, and tests iterate every species row.
3. `09b1de26` (09:56): "queue fix 2": hold moved to `scope.ts`; engine tables regenerated for build-B sizing (body-volume tables derive from the deleted plans).
4. `25a44f4a` (10:58): "queue fix 3": calibration fit re-blessed (g 0.9426 -> 0.9145). Failure not recorded.

The failure pattern is one big 118-file change touching code, data tables and calibration at once, while main moved and the queue re-tested the merge each time (OM1 merged origin/main into its branch 3 times that day (merges on its own branch since it left main)). It also depended on the held-fish design (now moot) and on engine/calibration tables regenerated from the deleted plans.
The GB1 go-live rows for the two goby/copperband were queued separately and died in a merge conflict (`failed/gb1-goby-fix-b4e4ff7f`); that, not the deletions, caused R388.
**Not known:** the exact red test of entries 1 and 4 (the queue annotations were not fetched). Stage 0 re-reads the Actions logs if still retained; otherwise we learn it from Stage C's own gates.

## 4. Mapping: what a saved tank or share link naming an old id does after each stage

| Old id in a save | Today | After the plan |
|---|---|---|
| any of the 124 fish species ids (all unchanged) | loads, drawn as its build-B look once art is in (old plan only as pre-load fallback) | unchanged; fallback becomes the oscar template (generic shape), never another real species' old model |
| same + `sex:'f'`, `albino`, `form`, `finForm` | drawn on the legacy plan | unchanged until Stage E (Nathan decision); never deleted before then |
| bluetangb, bluetangd (dogfood-only ids) | load | alias to `bluetang` (Stage B adds `ALIASES` in species.ts, applied in `parseScene` and `getSpecies`) |
| cardinalb | load | alias to `cardinal` |
| royalgrammac | load | alias to `royalgramma` |
| the 43 non-fish ids | load | unchanged |

Rule for every stage: no species id is removed without an alias, and `parseScene` must not report "unknown species" for any id that ever existed.

## 5. Stages (each its own queue entry, each revertible by `git revert`, no stage starts before the report on the previous one)

**Gate common to every stage:** (1) the saved-tank corpus test (Stage 0) green; (2) every test file that greps a touched module, `npx vitest run --no-file-parallelism <files>` in the background (never the full suite); (3) `npm run build` size budget (the queue runs it; run it locally first); (4) a mixed-tank screenshot (fish, a female, an albino, a form, a non-fish, a held-out copperband and goby) before/after, compared by eye; (5) `git diff --name-status origin/main` shows only the stage's files (a D outside them means a stale base); (6) restore `galleryFiles.json` and `galleryLooks.json` after a local build, unless the stage is Stage A.

**Stage 0: the saved-tank corpus and its gate (test-only, no app code).** Build `test/fixtures/r267/` with FROZEN saved tanks (generated once by `scripts/r267-corpus.mjs` from today's ids, then committed; the test never regenerates them):
- one tank per species id: all 296 ids (124 fish, 43 non-fish, 129 bare review looks), in the current file format (`{version, tanks:[{fish:[{species,...}]}]}`);
- one tank per variant: every live species with a female look as `sex:'f'` (25), every albino (7), every form and fin form in `forms.json` (13 species);
- the 11 shipped examples (`src/examples/*.json`) and the R388 pair (flame angel + copperband, saltwater breeder);
- the same tanks as `#tank=` share links (deflate + base64url, the format `test/share.test.ts` builds), checking `readShare` equals `parseScene` of the file;
- an old-format save (fields absent that newer versions add) to keep the migration path honest.
`test/r267-oldIds.test.ts` loads every fixture through `parseScene` and asserts: zero warnings, `skipped === 0`, `getSpecies(id)` truthy, `speciesOf(fish)` has a non-empty `art`, and for fish: `bodyPlan(art)` exists OR its look is in `fishLive.json`'s loaded set (so an undrawable animal cannot hide). It also extends the R388 test: every full fish row is in `fishLive.json`, and no species `art` names a plan or anatomy row that does not exist after the stage.
Size effect: none (test only). Risk: none to the app. **This is the one stage that must be on main before any other; it can be queued right now.**

**Stage A: re-bake the 95 stale species-card stills from the build-B models (coordinate with R396; not mine to start).** This is the visible fix for Nathan's 12-16 message. Order: R396 settles the crop, then one bake of all fish stills (`scripts/bake-gallery.mjs`, with `goLive` applied before the snapshot; confirm the script uses the live look, since it snapshots `SPECIES` by `s.look`). Rewrite `galleryLooks.json` with `node scripts/gallery-manifest.mjs`.
Gate: contact sheet of old vs new stills for all 95; no card without a still. Size: the stills are the same count, size about equal; no first-tank effect. Risk: low (images only), cost: a browser bake run. Keep the 5 fish with no still as is (drawn live).

**Stage B: dead data nothing live loads (anatomy rows, images, alternate species rows).** Delete the 17 non-live anatomy rows (all of item B except `flameangel`, which goes with the JSON painter in C1) + their 13 image sets (2.11 MB) and the 4 alternate species rows, add `ALIASES` (bluetangb/bluetangd -> bluetang, cardinalb -> cardinal, royalgrammac -> royalgramma) to species.ts, drop their entries from tests that list them, regenerate nothing else. Keep `oscar` and `pepperedcory` PLANS (templates). Keep `pictusb`.
Gate: corpus (the 4 alias ids load with no warning), fish tests, `review-live` page still lists the live looks. Size: public images -2.11 MB, anatomy JSON about -155 KB raw (first-tank effect only if the glob is eager in the first-tank chunk: measure). Risk: low. Revert: `git revert`.

**Stage C: the old plans that back only live species, and the JSON painter (the part OM1 spent four entries on).** Split into C1 and C2 so each is small:
- C1: JSON painter (item F) + dead code (item G: `drawAngel`, `photoart.ts` and its two imports). Rewrite the 4 species rows' `art` to their build-B art. About 10 files + 3 edits. Risk: low-medium.
- C2: the 56 plans of species with no form/female/albino. Rewrite species.json `art` for the 81 rows to the build-B art (OM1 did this), fallback before load = oscar template (`PENDING_B`), regenerate `bodyvolume.json` and the engine tables, re-bless the calibration fit. Everything that went red for OM1 is here (engine tables, calibration). Do it on a fresh main, as ONE entry containing the regenerated tables, and run the body-mass/calibration tests locally first. Size: fishgen.ts 217 KB -> about 129 KB source; OM1 measured the first-tank bundle 1349 -> 1318 KB gzip (re-measure; it was the budget relief that SQ1 later relied on). Risk: medium-high, the biggest of the plan.
Gate (C2): corpus; fish tests; `body-mass` and calibration tests; before/after tank screenshot; build budget lower than before.

**Stage D: documentation and guard so agents stop getting confused.** Fix `CLAUDE.md` Fish section / `PIPELINE.md` step 14 / fish-build skill ("there is only build B"), the stale header in `photofish.ts`, and add a test that fails if a new `PLANS` entry or species `art` key appears that is not a live look or a documented legacy base. Docs plus one test. Risk: none.

**Stage E (Nathan approved deleting the legacy female/albino pictures 2026-12-16; plan in section 9; not started until C43 reviews): forms, females and albinos still draw old plans.** Deleting the last legacy plans (38 plans, 713 derived forms; item 4) needs either a build-B sheet per female/albino look (25 + 7 sheets) or a recolour of the B model driven by `forms.json`. That is a new objective with real cost, not part of "delete"; until it is decided, those plans stay, documented as legacy bases. The one-line statement for Nathan: "forms, females and albinos of about 30 species are the only places an old model is still drawn; do you want them rebuilt on build-B models (sheets) or recoloured from the B model?"

Order of risk (low to high): 0, A, B, D, C1, C2, E.

## 6. Size-budget effect (first-tank budget 1350 KB gzip, `scripts/size-budget.mjs`)

| Stage | First-tank effect | Repo / dist effect |
|---|---|---|
| 0, A, D | none | A about equal |
| B | probably none (anatomy JSON loaded lazily; verify) | -2.5 MB images, -165 KB JSON |
| C1 | small, about -5 KB gz | -10 files |
| C2 | about -30 KB gz (OM1: 1349 -> 1318) | fishgen.ts -89 KB source, bodyvolume 97 -> 37 entries |

## 7. Left alone

43 non-fish animals; the `oscar` and `pepperedcory` plans (templates); legacy bases for forms/female/albino until Stage E; E-GEN glbfish and `lod/*.glb`; `FIN_RANGE` (FA1); `pictusb` and other build-B rows without a species. Bumblebeegoby and copperband stay LIVE (approved 12-02; see finding 3).

## 8. Biggest risks

1. **Stage C2 is the same shape that failed OM1 four times** (engine tables + calibration regenerated from deleted plans while main moves). Mitigation: it comes last, alone, rebased on a fresh main, with the regenerated tables in the same entry, and only after Stage 0's corpus exists.
2. **The visible complaint is Stage A, not the deletions.** Deleting every plan would not change a single card thumbnail. If Stage A is skipped, Nathan will still see old models on the cards.
3. A species whose art has no old plan depends on its `fishLive.json` row (R388). Every stage keeps the "every full fish row has a live row" test.

## 9. Stage E, C1 and C2 in detail (added 2026-12-16 after Nathan's approval: "delete those, replacing their images with the generated images should be queued as work needing to be done"; replacements are row R397, sheets wait)

Status: PLAN FOR REVIEW. Nothing of E, C1 or C2 is started. Stage B is built in a worktree and held until Stage 0 is on main.

### 9.1 What "female look", "albino look" and "form" are in the code (they are not all the same kind of thing)

| Thing | Data | What it carries besides a picture | Species |
|---|---|---|---|
| **Female look** | `species.json` `female: {art, tl}` on 25 live fish; saved as `sex: 'f'` on a fish | **The whole dimorphism feature.** `female.tl` is the female's adult size; `species.female` being present is what turns on: the sex toggle in the Selection drawer, the "(male)" / "(female)" stocking rows (`stockEdit.ts` rowName/inRow), sex-ratio advice and "add N females" fixes (`needFix.ts`), starter stocking in proportion, bioload by female size (`starter.ts`), tank-fit (`tankfit.ts`), pairing for territorial fish (`territory.ts`), calibration (`calib/v4.ts`), `finishedRangeBuild.ts`, the provenance rows `<id>.female.tl`. The picture is only `female.art` | auratus, betta, boesemani, cherrybarb, clownkilli, cockatoo, convict, cpd, dwarfgourami, endler, gbr, gourami, guppy, honeygourami, kadango, kribensis, mandarin, molly, neonrainbow, peacock, peacockgudgeon, peapuffer, platy, swordtail, yellowlab |
| **Albino look** | `species.json` `albino: "<source>"` on 7 fish; saved as `albino: true`; art `<art>~albino` built from the OLD plan (`albinoPlan`, fishgen.ts:1440) | a switch, a search tag and an info row (below), nothing else | angel, bristlenose, bronzecory, oscar, pepperedcory, rainbowshark, tigerbarb |
| **Colour / fin form** (this is what the "form" half of "colour/fin form looks" means) | `forms.json`; saved as `form` / `finForm`; art `<oldplan>~f:<colour>:<fin>` | 91 colour forms + 25 fin forms on 12 FISH species (the 13th, cherryshrimp, is a shrimp with its own plans: keep). The **GloFish picker group** (danio, tiger barb, black skirt) is built on forms | angel, betta, blackskirt, danio, discus, goldfish, guppy, molly, platy, swordtail, threespot, tigerbarb |

**Decision needed from C43 / Nathan (the one thing in this plan I cannot settle with evidence): the word "female" cannot mean "remove the option".** Removing `female` from a species row would not just drop a picture; it would turn off sex ratios, female sizing and the "add females" advice for 25 species (every care rule for dimorphic fish). Recommended reading of "delete those": **delete the female PICTURE (`female.art`), keep `female.tl` and the whole sex mechanic; the female is drawn with the species' build-B look (a male-looking female) until R397 gives her a real model.** If Nathan meant removing the sex option itself, that is a much larger, separate change (care logic) and I recommend against it; say so and I will plan it separately.
Forms: C43's sentence named 25 female and 7 albino. The 12-species forms (and the GloFish group) are a third, larger visible loss; the plan treats them as **E3, held for an explicit yes**, not assumed.

### 9.2 Stage E1: female pictures (recommended; mechanics untouched)

Change: `species.json` rows drop `female.art` (keep `female.tl`); `species.ts resolve` builds the female as the species' own look with the female size (`look` stays `<id>~f` only if a texture cache needs it, else `<id>`); `goLive` updates the female copy too (today it leaves `s.female` on the old art); `fishgen.ts` stops registering `_f` plans (the `her(...)` chain, lines about 1440-1465 reach only these); the `*_f` art keys leave species.json. Test pins in `forms.test.ts`, `albino.test.ts`, `fs1-*.test.ts` that assert female art are re-pointed at "female uses the species' look and the female size".
**Saved tank / share link that holds `sex: 'f'`:** loads exactly as today (`validate.ts:249` keeps `sex` because `species.female` still exists), same size, same counts, no warning; only the picture is the base look. Corpus: the 25 females are already in `variants.json`; the test keeps asserting `sex === 'f'`, and adds "female art equals species art".
**What the user loses visibly:** the female model of those 25 species looks like the male model in the 3D tank, the stocking row picture of "(female)" rows, the Selection drawer preview, the review page's ♀ entries. Nothing disappears from any menu or care advice. Examples where the difference is large today: guppy, platy, molly, swordtail, betta, endler, kribensis, cherry barb, gourami (female colouring is drabber).
Size effect: the `_f` plans and the female branch of the PLANS chain (about 25 plans); gallery has no `~f` stills (checked), nothing to delete there.
Risk: low-medium (touches `resolve`, `goLive`, species rows, 4-5 tests). Revert: `git revert`.

### 9.3 Stage E2: albino pictures and the albino option (7 species)

Change: remove `albino` from the 7 rows (so `albinoForm` is never built); remove `albinoPlan` and the `~albino` plans.
**Where it shows in the UI today, and disappears:** (1) the "Albino form" switch in the Selection drawer (`shell/animals.tsx:293`); (2) the Albino tag and "Add puts it in with the albino form on" when you search "albino <fish>" (`animals.tsx:124, 226`, `species.ts wantsAlbino`: the search would then just find the normal fish); (3) the "Albino form" row in the animal info table (`shell/logic/animals.ts:468`). Nowhere else (no picker group, no deals).
**Saved tank / share link with `albino: true`:** must still load. `validate.ts:261` already keeps `albino` only when `base.albino` exists, so today's code would silently drop it and the re-saved file would lose the flag for good. Plan: **keep the flag in the stored fish for those 7 species even while the option is off** (a small `HELD_ALBINO` set in validate.ts), draw the normal colour, and add ONE warning line on open ("N albino animals are shown in normal colour until their new models are ready"). When R397 restores the option, files saved in between still carry the flag. Corpus: add `albino: true` on all 7 (already in `variants.json`); the test flips from "albino kept and drawn" to "loads, flag kept, drawn normal, one warning".
Risk: low. Revert: `git revert`.

### 9.4 Stage E3 (HELD until C43 / Nathan say yes): colour and fin forms of 12 fish species

Same pattern: `forms.json` rows for the 12 fish species removed (cherryshrimp stays); `formSpecies`, `formBase`, `formArt` plans for fish go. **Visible loss, exactly:** (1) the Forms menu in the Selection drawer (`animals.tsx:86, 294`) for those species (betta 14 colours + 8 fins, guppy 12 + 9, angelfish 8 + veil, discus 9, goldfish 6, molly, platy, swordtail, danio, tiger barb, black skirt, threespot); (2) the **GloFish group** in the animals picker, which is built on the `glo-*` forms (`pickerKind.ts:54`, `shell/logic/animals.ts:79-105`, `gloForm`): the whole group and the "Lab" origin entry for GloFish vanish; (3) form labels in the stocking/summary text.
Saved tank with `form` / `finForm`: same pattern as albino (keep the flag, draw the base look, one warning).
Because this removes a whole picker group, I will not plan it further without a yes.

### 9.5 C1 and C2 after E

- **C1** (unchanged): JSON painter (fishartjson.ts + 8 json + `flameangel.anatomy.json` + `orchiddottyback3.anatomy.json` and `orchiddottyback.webp`), `photoart.ts` and its two imports (`liveFish.ts`, `review/main.ts`; `photoart.ts` imports `orchiddottyback3.anatomy.json`, which is why Stage B leaves those two rows), `drawAngel`. Rewrite the 4 JSON-painter species rows' `art`.
- **C2 grows once E1+E2 are done, and again if E3 is:** with no female/albino art, the legacy plans left are the bases of forms (12 fish) and the templates. After E1+E2 only the form bases (about 12 plans plus the derived `~f:` combinations, which dominate the 713 derived plans) and the two templates remain; after E1+E2+E3 **everything except the `oscar` and `pepperedcory` template plans can go**, and `species.json` art keys point at build-B arts only. That is the "only build B exists" end state; it is also what makes the guard test in Stage D enforceable ("no plan except the two templates").
  Heavy part is unchanged: body-volume/engine tables and the calibration fit are regenerated from the plans (what failed OM1), so C2 stays last, alone, on a fresh main, with the regenerated tables in the same entry.

### 9.6 Order and gates

0 (queued) -> B (built, held for 0) -> D -> E1 -> E2 -> C1 -> [E3 if yes] -> C2. One queue entry each; C43's go between each. Every entry: the Stage 0 corpus test, the tests that grep the touched modules (`--no-file-parallelism`, background), `npm run build` budget, a before/after mixed-tank picture (a female, an albino, a form, a non-fish).
Corpus additions needed by E (test-only, queued with the stage that needs them): a tank with `albino: true` on every one of the 7 and `finForm`/`form` on every form species (already in `variants.json`; the E stages change expectations, not fixtures); a fixture holding a female of each of the 25 species saved BEFORE E1 (frozen now, so E1 can prove byte-for-byte that `sex` survives).

### 9.7 Decisions recorded (C43, 2026-12-16) and owed items

- **E1 confirmed:** delete only the female PICTURE (`female.art`); the female is drawn with the species' build-B look until R397; sex, size and all sex mechanics stay (Nathan: replace the images with generated ones, not remove the option).
- **E2 confirmed:** albino option off for the 7 species; a saved `albino: true` keeps its flag, draws normal colour, one warning line on open.
- **E3 NOT approved.** C43 asks Nathan with pictures. E3 is out of the order until C43 says so; nothing in E1, E2, C1 or C2 may depend on it. (Until E3 is decided, the form bases `formBase` and the form plans stay, so C2 cannot take them: C2 then covers only the plans no form uses.)
- **Order:** 0 -> B -> D -> E1 -> E2 -> C1 -> C2, C43's go between each, one report per stage.
- **Owed item (not fixed here): blue tang mouth/gill data.** `src/data/mouthAnatomy.ts:37` keys the blue tang's landmarks to art `bluetangb` (an old alternate; its sheet coordinates are for `public/art/fish/bluetangb.webp`), but the live look is `bluetangc`. `build.ts:2030` and `fish3d.ts:22` match mouth data by `x.art === sp.art`, so the entry has never matched the live fish; the entry is also `gate: 'breathe'`, `mouth: false`. Stage B deletes `bluetangb.webp` and its anatomy row, which leaves this entry pointing at a missing sheet (behaviour unchanged: it already does nothing). Owed: re-mark the landmarks on the `bluetangc` sheet and re-key the entry. Not part of R267.

## 10. Stage D done (2026-12-16)
Docs: `CLAUDE.md` Fish section, `.claude/skills/fish-build/SKILL.md`, `research/fish-sheets/PIPELINE.md` step 14 and the `photofish.ts` header now say there is only build B and that what is left is a leftover being deleted. Guard: `test/r267-noNewOldModels.test.ts` fails on a new literal `PLANS` key or species `art` key that is neither a build-B look nor in the frozen `test/fixtures/r267/legacy-baseline.json` (121 plans, 160 arts), and fails if the baseline lists something that no longer exists, so each deletion stage (C1, C2) must delete its lines from the baseline. The baseline may only shrink.
Owed, not part of any stage: `src/data/mouthAnatomy.ts:37` keys blue tang to the deleted alternate `bluetangb` (`art: 'bluetangb'`); the live look is `bluetangc`, so the mouth entry never matches (`build.ts:2030`, `fish3d.ts:22` compare `x.art === sp.art`). Needs the mouth landmarks re-marked on `bluetangc` and the entry re-keyed to it; its own request. Also `research/fish-specs/bluetangb.json` (spec of the deleted alternate) is still in the repo; harmless, delete with C1 if wanted.
