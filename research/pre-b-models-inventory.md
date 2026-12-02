# Pre-build-B fish models: inventory and deletion (R267, lane OM1, 2026-12-02)

Nathan, 2026-12-02: "im tired of agents getting confused about which models to use. We need to delete all pre-version B animal models."
His answers: fish only (the 43 non-fish animals keep their art files); the two unapproved build-B fish (bumblebeegoby, copperband) are hidden until he approves them.

**Rule after this change: a fish is its build-B row.** `src/data/fishLive.json` `live` maps a species to its approved build-B look; its images and anatomy
(`public/art/fish/<look>*.webp`, `src/data/fishart/<look>.anatomy.json`) are the only model. Nothing draws an "old model" of a fish that has a build-B look.

## What is deleted (all verified by tsc, the fish tests, and a before/after tank picture)

| Item | What it was | Depended on it | Result |
|---|---|---|---|
| 56 procedural fish plans in `src/art/fishgen.ts` `PLANS` (cardinal, tetra, ember, rummynose, dwarfpencil, harlequin, chili, bolivianram, hatchet, whitecloud, comet, ocellaris, royalgramma, yellowtang, orchiddottyback, lawnmowerblenny, yellowtailblue, tailspotblenny, firefish, banggai, sixline, chromis, coralbeauty, watchman, bluetang, pandacory, oto, kuhli, bichir, clownloach, sae, balashark, sparklinggourami, croakinggourami, redtailshark, sterbai, pygmycory, hillstream, demasoni, syno, labeo, livingstonii, afra, pleco, glowlight, electricblueacara, falsejulii, firemouth, saltpepper, clownpleco, yoyoloach, glasscatfish, greenneon, merah, exclamation, dwarfrasbora) | the pre-build-B painted fish, used until a species' build-B art finished loading | the species rows' `art` key (rewritten to the build-B art), the `FISH_ART` card fallback | deleted: fishgen.ts 217.8 KB -> 128.8 KB source (-89 KB) |
| `src/art/fishartjson.ts` + 8 `src/data/fishart/{flameangel,pajamacardinal,koletang,foxface}{,.grid}.json` + `flameangel.anatomy.json` + `research/fish-specs/flameangel.json` | the first "JSON fish painter" models of flame angel, pajama cardinal, koletang tang, foxface (they became `PLANS` entries at load: a fifth old-model path the PLANS literal did not show) | the 4 species rows' `art` (rewritten to their build-B art); `fishgen.ts` JSON_PLANS loop | deleted |
| `drawAngel` in `src/art/placeholder.ts` | a hand-drawn angelfish, already overridden by `GEN_ART.angel` (dead code) | nothing | deleted |
| `src/art/photoart.ts` | `?photoart` orchid-dottyback photo cutout (an old photo-wrapped model) | `liveFish.ts` dogfood and `review/main.ts` imports | deleted with both imports |
| 17 `src/data/fishart/*.anatomy.json`: angelfish, bambooshark, betta, corydoras, neontetra, clownknife, peapuffer (old photo builds under the species name), flameangel.sheet, orchiddottyback, orchiddottyback2, orchiddottyback3, oscar, pleco (no photo block: old measurements), bluetangb, bluetangd, cardinalb, royalgrammac (build-B alternates that lost to c / c / b / b) | pre-B or superseded rows; `photofish.ts` loaded every one of them under `?photoart` | nothing live (`photofish` loads only live look arts for visitors) | deleted |
| their images, `public/art/fish/<art>{,-top,-front,-fin,-op,-finop,-belly}.webp` | | | deleted (about 2.4 MB of the 73 deleted files, repo and `dist`) |
| 4 superseded rows `bluetangb`, `bluetangd`, `cardinalb`, `royalgrammac` in `species.json`, and `research/fish-specs/` for them | alternates | the test list only | deleted |
| `bodyvolume.json` entries for the deleted plans (97 -> 37) | volumes of the old loft, read only by `scripts/body-mass.mjs` | regenerated with `GEN_BODYVOLUME=1`; the 37 kept values did not change | regenerated |

## What is NOT deleted, and why (this is the one place "species affected = none" needed a decision)

A species that goes live keeps its colour / fin forms (`forms.json`), its female look (`species.json` `female`) and its albino form on the **old procedural plan**
(`species.ts` `goLive`: "its albino and female forms keep their own art", `formBase`). `test/fishLive.test.ts` "colour forms of a species gone live" pins that
on purpose. Deleting those plans would change or break live features (guppy / platy / betta colour and fin forms, 25 female looks, 7 albino looks), and none of
them has a build-B sheet. So these stay in `PLANS`, now documented as **legacy bases, never a model to pick**:

- form / female / albino bases: the male or female plan of betta, guppy, endler, swordtail, platy, molly, dwarfgourami, honeygourami, gourami, cherrybarb, kribensis, gbr, cpd, peapuffer, peacock, kadango, auratus, yellowlab, boesemani, cockatoo, mandarin, convict, clownkilli, peacockgudgeon, neonrainbow (+ their `_f`), angel, discus, danio, tigerbarb, blackskirt, threespot, goldfish, bronzecory, bristlenose, rainbowshark, oscar, pepperedcory, and every `~f:` / `~albino` form derived from them (713 derived plans at load);
- `oscar` and `pepperedcory` are also the **templates** every build-B anatomy starts from (`photofish.ts`: `R.plan ?? 'oscar'`): 128 + 9 rows;
- plans reached only through those (the `her(...)` chain), and any plan the script could not prove unused.

Follow-up (separate project, needs sheets): give forms, females and albino looks their own build-B models, then delete the last legacy plans.

Other things deliberately left alone:
- **`src/render/glbfish.ts` and `public/art/fish/lod/*.glb`** (9.4 MB): the E-GEN Hunyuan-mesh experiment (`?glbfish`, dogfood only). It is not pre-B, it is a later experiment; delete it when that research is closed (Nathan's call).
- **`FIN_RANGE` entries keyed by old art** in `fishgen.ts` (balashark, sparklinggourami, ...): dead for live fish (they never matched `<id>b`), but fin-fold defaults are lane FA1's. The FS1 tests that asserted them for the old plans were trimmed.
- The non-fish animals' art (shrimps, snails, herps, arthropods).
- Build-B rows without a species (pictusb, dominob ...): they are build B.

## The fallback (what draws a fish before its build-B images load)

Before: the old plan. Now: `fishgen.ts` `bodyPlan` returns the oscar template plan for a live look art whose images are not loaded yet (`PENDING_B`), and
`placeholder.ts` falls back to `FISH_ART.oscar`. `viewer.holdBuild` still holds the first build until the art is in, so this only shows on a timeout or a failed load,
and it is a generic shape, never a different-looking real model. `species.ts` sizes every live species with its look row (aspect, rest) from the first frame.

## The two unapproved fish

`fishLive.json` `hold: ["bumblebeegoby", "copperband"]`. `species.ts` leaves held ids out of `SPECIES` (catalogue, pickers, stocking, every-species data tests); `?photoart`
still shows them for review. **To approve:** move the id from `hold` to `live` (`{look: "<id>b", approved: "<date>"}`). One line each way. The bumblebeegoby row's `art` is now `bumblebeegobyb` (it had an art key with no plan).
`test/invariants.test.ts` pair count 91 -> 90 while bumblebeegoby is held.

## Rows and code touched

`species.json`: 81 rows get `art` = the build-B art (56 whose plan was deleted + 20 that had an art key with no plan + bumblebeegoby + the 4 JSON-painter species (flameangel, pajamacardinal, koletang, foxface); the 20: clownknife, bambooshark, arowana, bicolorblenny, elephantnose, boxfish, bluedamsel, dwarfchainloach, bleedingheart, blackneon, agassizii, silverdollar, serpae, scarletbadis, greenspotpuffer, paradisefish, jackdempsey, frontosa, denison, congotetra); 4 alternate rows removed.
Docs: `CLAUDE.md` Fish section, `research/fish-sheets/PIPELINE.md` step 14, `.claude/skills/fish-build/SKILL.md`.
Tests: `fishLive.test.ts` (+2: no old-model art keys; held fish out of the app), `forms.test.ts`, `fs1-gouramis.test.ts`, `fs1-sharks.test.ts` (dropped assertions on deleted plans), `invariants.test.ts`.
Scripts that still name old plans (dev tools, not CI): `scripts/body-volume.ts`, `scripts/e5-compare.ts`, `scripts/fish3d-cutout-test.ts`, `scripts/card*.js`, `scripts/fish-gate*.py` (check them before reusing).
