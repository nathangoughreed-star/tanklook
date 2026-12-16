# R267: delete the pre-build-B fish models (plan, 2026-12-16)

Nathan 12-02: "im tired of agents getting confused about which models to use. We need to delete all pre-version B animal models."
Nathan 12-16 (species-card thumbnails): "those are old models in the pic, first of all they should never be relevant so shouldnt be shown to me, second of all I thought we deleted them all?"

Status of this document: step 1 (read-only inventory and plan). Nothing is deleted yet. Measured on origin/main 5792da0d6 (build 5889).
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

**Stage E (DECISION FOR NATHAN, not started): forms, females and albinos still draw old plans.** Deleting the last legacy plans (38 plans, 713 derived forms; item 4) needs either a build-B sheet per female/albino look (25 + 7 sheets) or a recolour of the B model driven by `forms.json`. That is a new objective with real cost, not part of "delete"; until it is decided, those plans stay, documented as legacy bases. The one-line statement for Nathan: "forms, females and albinos of about 30 species are the only places an old model is still drawn; do you want them rebuilt on build-B models (sheets) or recoloured from the B model?"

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
