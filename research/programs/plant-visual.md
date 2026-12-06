# Plant visual completeness (R331, lane PL1, started 2026-12-06)

Objective (Nathan, standing): finish the aquatic plant look; texture sheets are generated separately, everything else (geometry,
material, variation, rendering) moves on independently. Image requests accumulate in `plant-texture-requests.md`.

## 1. Inventory (verified from source, not from the audit)

Aquatic plant types = the first 24 ids of `PlantType` in `src/art/plants.ts` (the rest are land / terrarium plants and corals). Every
catalogue variant id is the plant type (`LIBRARY[id]` in `src/scene/items.ts`; `PLANT3D[id]` in `src/art/plants.ts`).

**Verdict: the 15 of 24 figure is right.** A "dedicated texture" = an entry in `src/data/plantart/leaves.json` (shared atlas
`public/art/plants/leaves.webp`, cut by `scripts/plant-leaves.py`) or an `ownTex` file (`marimo.webp`, `javamoss.webp`). Distinct sheets:
13 atlas types (sword, anubias, stem, stemred, rotala, ludwigia, balansae, buce, fern, ozelot, crypt, carpet, grass) + 2 own textures
(marimo, moss) = 15. Note `stem`/`stemred` and others share leaf sheets by `tex` name; `grass` (Vallisneria) uses a strap texture.

| Type | Plant | Texture | Geometry path (`plant3d.ts` form) |
|---|---|---|---|
| stem, stemred, rotala, ludwigia | stem plants | atlas | stem (paired leaves) |
| grass, balansae | Vallisneria types | atlas (strap) | rosette |
| sword, ozelot, crypt, fern, anubias, buce | rosettes / rhizomes | atlas | rosette / rhizome |
| carpet | Monte Carlo | atlas | carpet |
| moss, marimo | Java moss, marimo | own file | tangle, ball |
| **sagittaria** | dwarf sagittaria | none | rosette, 6-10 crowns |
| **hairgrass** | dwarf hairgrass | none | rosette, 9-14 crowns, needle blades |
| **hornwort** | hornwort | none | stem, whorl 9 |
| **anacharis** | anacharis | none | stem, whorl 4 |
| **lotus** | tiger lotus | none | rosette + lily pads |
| **redroot, salvinia, frogbit, lettuce** | floaters | none | float (rosettes on the water, roots hang) |

Where things live: species rows `src/art/plants.ts` (PLANT3D), mesh builders `src/render/plant3d.ts` (plantGeometry; worker in
`plantWorker.ts`), atlas loader `src/render/plantAtlas.ts`, texture manifest `src/art/plantTex.ts` + `src/data/plantart/*.json`,
isolated stills `src/render/plantStill.ts`, gallery stills `public/gallery/plants/`. Earlier floater pass: `research/screens/FP1/`.

Method note: PO1's "plant geometry B2" (deferred, performance: batching plant meshes) is a different thing; this work changes leaf shape
parameters only and does not touch mesh counts beyond finer leaf grids on the plants named below.

## 2. Visual assessment (baseline: `research/screens/PL1/base-still/*.png`, all 24, seed 7, isolated flat-light stills)

Rendered from the live code with `scripts/pl1-shots.mjs` (`--still` for isolated, default in a 24 x 12 x 15 in tank).

| Plant | Look today | Severity |
|---|---|---|
| tiger lotus | Leaves were teardrops with too few rows: one crumpled red-orange lump; long pad stalks | worst |
| water lettuce | Leaf ripple aliased against the grid (9 ripples on 9 rows): random faceted crumples, hard shading | bad |
| salvinia | Chunky clusters of cupped leaves; coarse, but reads as salvinia | medium |
| redroot | Small, fine; OK from above, nearly invisible from the side | low |
| frogbit | Round flat discs, FP1 already judged; roots fine | low |
| hornwort | One dark bushy stem group; foxtail tips read; flat dark green, no stem variety | medium |
| anacharis | Good silhouette, whorls visible, a bit sparse and uniform | low-medium |
| dwarf sagittaria | Few stiff blades per crown; at default size looks like a handful of grass sprigs, not a lawn | medium |
| dwarf hairgrass | Very fine and sparse at default size; reads as stray hairs until grown | medium |
| textured plants | Not reviewed in depth yet; spot checks: grass and balansae show kinked leaves; stem / ludwigia tiny at default size | open |

## 3. Priority (visual impact = how common in user tanks x screen area x how bad)

1. **Tiger lotus** (centrepiece plant, worst model). Partly fixed behind `?pl1`, see below.
2. **Water lettuce** (large, obvious, faceted). Fixed behind `?pl1`.
3. **Hornwort and anacharis** (the two most common cheap stems; large on screen): stem variety, density, colour spread. Next.
4. **Dwarf sagittaria and hairgrass** (foreground lawns; most visible area once grown): density / runner layout, blade curl. Next.
5. Salvinia, frogbit, redroot (floaters; FP1 already improved two of them).
6. Textured plants' deficiencies (kinked grass, tiny defaults).

Popularity evidence is thin (only 8 preset-tank hits for the nine, in `ss2-arid.json` / `ss2-blackwater.json`; bundle files list
redroot 3, salvinia 3, lotus 2, hornwort 1, frogbit 1), so the ranking leans on the model quality and general hobby usage.

## 4. Work done

Switch `?pl1=all` (or `?pl1=lotus,lettuce`), default OFF, read at load (`src/render/plant3d.ts`, table in `src/art/plantPL1.ts`).
Off = the species row untouched (test `test/plantPL1.test.ts`). Strip: `research/screens/PL1/strip-lotus-lettuce.png`.

| Plant | Change under the switch | Reference |
|---|---|---|
| lettuce | ripple 9 -> 3.5 half-periods, rows 9x9 -> 16x13: smooth cupped rosette | UF/IFAS pisstra.pdf, Wikimedia Pistia_stratiotes0.jpg (as FP1) |
| lotus | leaf wid 0.72 -> 0.92, widest at mid-blade (prof 0.8), grid 10x7 -> 16x13, leaves held up (rise 0.1-0.8), stalk 0.55; pads rounder, 14x13 | Commons category Nymphaea_zenkeri (leaves broad, round, wavy edge, red-brown) |

Still to look at: lotus leaf count at low growth (few leaves reveal), lotus colour reads orange in the key light.
