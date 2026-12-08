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
Off = the species row untouched (test `test/plantPL1.test.ts`). Strip: `research/screens/PL1/strip-lotus-lettuce-matched.png`.

| Plant | Change under the switch | Reference |
|---|---|---|
| lettuce | ripple 9 -> 3.5 half-periods, rows 9x9 -> 16x13: smooth cupped rosette | UF/IFAS pisstra.pdf, Wikimedia Pistia_stratiotes0.jpg (as FP1) |
| lotus | leaf wid 0.72 -> 0.92, widest at mid-blade (prof 0.8), grid 10x7 -> 16x13, leaves held up (rise 0.1-0.8), stalk 0.55; pads rounder, 14x13 | Commons category Nymphaea_zenkeri (leaves broad, round, wavy edge, red-brown) |

Still to look at: lotus leaf count at low growth (few leaves reveal), lotus colour reads orange in the key light.

## State for PL2 (2026-12-06, lane PL1 handing off)

**On main / queued.** Entry ready/worktree-agent-ab84fde39ba54bc65-2de440da9 (inventory, `?pl1` switch, lotus + lettuce first fixes, `scripts/pl1-shots.mjs`, texture
requests) landed (origin/main already contains `src/art/plantPL1.ts`). A second entry queued now (name in the PL1 report to main) carries: the matched strip, `plantStill`
`view.fit` (fixed camera for matched before/after), the lotus WIP parameters and this section. Nothing failed.

**Flags.** `?pl1=all` or `?pl1=lotus,lettuce` (page URL, read at load, default OFF). Changes only the species row rows listed in `src/art/plantPL1.ts`:
lettuce (ripple 3.5 half-periods, mesh 16x13) and lotus (WIP: round leaf, 18x15 mesh, held up on long stalks, arch 1.0). No other flag.

**Flag-off parity (required by C35): PASS.** 24 isolated stills (480x340, seed 7, default growth, `scripts/pl1-shots.mjs --still`), three runs: branch A1, branch A2,
and the pre-PL1 `plant3d.ts` (from the commit before PL1) M. Pixels differing by more than 8/255: A1 vs A2 = 0 on all 24; A1 vs M = 0 on all 24. Floor is exact, flag off equals main.
(Note: the stills harness uses plantStill, not the whole tank, so tank lighting / water are not covered; the switch only changes the species row handed to `plantGeometry`.)

**Strips.**
- `research/screens/PL1/strip-lotus-lettuce-matched.png`: same seed, default growth, same fixed camera before and after.
  - Lettuce: question for Nathan: "turn the smoother, ridged water lettuce on by default (?pl1=lettuce)?" Ready (matched, clearly better; still some crease at the rim, fold 0.95 could drop to about 0.7, untested).
  - Lotus: NOT ready for Nathan. Still a crumpled red lump; do not show.

**Lotus findings for PL2 (not solved).** Real look (aquasabi.com/Nymphaea-lotus product photo, viewed 2026-12-06; Commons has no `Nymphaea_zenkeri` files, its category is an empty redirect to Category:Nymphaea_lotus):
a bushy dome of broad, nearly round, shallowly lobed leaves with wavy edges on individual long stalks fanning out at different heights, lying fairly flat or slightly cupped; reddish-green to red with dark spots and stripes. Other sources
(nparks.gov.sg florafaunaweb 5819, theaquariumwiki.com Tiger_lotus, fishkeeper.co.uk) agree: broad wavy-edged oval leaves, green-with-red to maroon, occasional surface leaves. No source mentions a notch at the stalk.
Observed in a top view (pitch 1.4): leaves render as half-discs / cut sectors and the stalk and blade share one direction line, so a leaf cannot stand on an upright stalk with a flat blade on top. Suspects: the row-by-row growth reveal truncating leaves at default growth,
and `leaf()` using one centreline for stalk and blade (arch only bends late). Next step: render the lotus at growth 1 and growth 0.5 from above, compare leaf outline to the photo, and if `leaf()` cannot do a flat blade on a stalk, add a separate peltate-leaf builder for `lotus` (flat disc with a notch, individual stalk heights, some floating at the surface), behind `?pl1`.

**Remaining priority list.** (1) lotus rework as above; (2) hornwort and anacharis: stem variety, density (not started); (3) dwarf sagittaria and hairgrass: lawn density, blade curl (not started); (4) salvinia; (5) frogbit / redroot; (6) textured plants' deficiencies (kinked grass and balansae, tiny stem / ludwigia at default).

**Image-generation requests.** `research/programs/plant-texture-requests.md`, 8 entries in priority order (lotus, lettuce, hornwort, anacharis, sagittaria, hairgrass, salvinia, frogbit + redroot). Nothing generated.

**Harness.** `node scripts/pl1-shots.mjs --still --size WxH [--plants a,b] [--q pl1=all] [--fit "{c:[x,y,z],r:R}"] [--pitch P] --dir DIR`; it prints `FIT=` for the framing it used, pass that to the after run for a matched camera.
The default (in-tank) mode has unreliable framing for floaters and carpets; prefer `--still`. `scripts/lowprio.ps1` waits on PX1's heavy lock for tens of minutes; PL1 ran the small stills at BelowNormal priority directly. Sheet tool (PIL compositor) is in the lane scratchpad only.

## State for PL3 (2026-12-07, lane PL2 handing off)

**Flag.** Still `?pl1=all` / `?pl1=lotus,lettuce`, off by default. PL2 added two optional `Leaf3D` fields, both unset in every species row
(`src/art/plants.ts`) and only set by `src/art/plantPL1.ts`: `disc` (round blade on a stalk, built in `leaf()` of `src/render/plant3d.ts`) and
`ridge` (ridges along a blade). Flag-off parity: all 24 aquatic stills pixel-identical, branch vs branch and branch vs the commit before (0 px over 8/255,
max delta 0; `scripts/pl1-shots.mjs --still --size 480x340`, three runs). Tank lighting/water not covered by that harness (the flag only changes the species row).

**Tiger lotus: reworked (disc leaf), matched strip ready.** `research/screens/PL2/strip-lotus-matched.png`: same fixed camera (zoom 2.2, tank centre), seed 7,
growth per row (default, 0.5, 1, plus an overhead-ish view), original on the left, `?pl1` on the right.
Photos viewed 2026-12-07 (Wikimedia Commons, used for the look, nothing downloaded into the repo):
- https://commons.wikimedia.org/wiki/File:Nymphaea_zenkeri_kz01.jpg (submerged and floating leaves, one photo of a pond)
- https://commons.wikimedia.org/wiki/File:Egyptiantigerlotus.jpg (aquarium plant, green-with-dark-stripes leaves seen from above)
- plus PL1's aquasabi.com product photo and nparks.gov.sg florafaunaweb 5819 (red form).
Written look: each leaf is a nearly round blade (width about equal to length) on its own long stalk; a narrow wedge-shaped notch runs from the rim to the
stalk attachment (the two basal lobes nearly touch); the rim is wavy, shallowly toothed; the surface is ruffled and slightly cupped; leaves are held at
different heights and tilts (inner ones tilted up about 35 deg, outer ones nearly level), the whole plant a bushy dome of overlapping round leaves; pads
float flat with the same notch. Colour untouched (red-brown with dark blotches; it still reads orange-red in the key light, as before).
Model: `disc: { sinus, tilt, ruffle }` builds rows outward from the stalk end and columns round the rim (sinus wedge left open); `n` 11-15, `pet` 0.5,
`rise` 0.45-1.1, `stalkW` 0.3. Pads are discs centred on the stalk top (tilt 0).
Known: at default growth only a few leaves show (as before); leaf count rises with growth. Photo-realistic veins would need a texture (requested in
`plant-texture-requests.md` item 1: now also lists "radial veins, notch at stalk").

**Water lettuce: refined.** Transverse ripple aliasing is gone (wave 3.5 at amplitude 0.015); new `ridge: [4, 0.03]` gives ridges running along the blade as
in the real leaf (photo: https://commons.wikimedia.org/wiki/File:Pistia_stratiotes0.jpg; broad obovate cupped leaves, blunt tip, grooves between the veins),
fold 0.95 -> 0.8, mesh 16x17. Strip: `research/screens/PL2/strip-lettuce-matched.png` (isolated stills, identical fit and seed, original left).

**Not done.** Hornwort and anacharis (checked: silhouettes acceptable in isolated stills; hornwort is uniform dark, no stem variety), dwarf sagittaria and
hairgrass, salvinia, frogbit / redroot, textured-plant deficiencies. Next: hornwort stem variety, then sagittaria / hairgrass lawn density.

**Harness notes.** `scripts/pl1-shots.mjs` now ends its headless browser through `scripts/edge-reap.mjs` (reapOnExit + killProfile). For matched in-tank strips pass a fixed
`--zoom` (no auto-framing: before and after then share one camera exactly); in-tank framing is unusable for floaters, use `--still --fit` for those. Occasionally the
viewer canvas comes out a different size on a run: check both pictures have the same size before comparing.

### PL2 batch 2 (2026-12-07): hornwort, anacharis, dwarf sagittaria, dwarf hairgrass (all behind `?pl1`, params only, no builder change)
Strips (in-tank, fixed zoom so before/after share one camera, seed 7, original left): `research/screens/PL2/strip-hornwort-matched.png`,
`strip-anacharis-matched.png`, `strip-sagittaria-matched.png`, `strip-hairgrass-matched.png`. Colours untouched. Flag-off parity unchanged (only `plantPL1.ts` changed).
- **Hornwort**: stems 7-10 (was 5-8), nodes 36, whorl 10, leaf length 0.09-0.12, lean 2: a bushier foxtail mass. Photo: https://commons.wikimedia.org/wiki/File:Ceratophyllum_demersum_(8443788275).jpg (bushy branching tufts, dense needles at the tips).
- **Anacharis**: stems 8-12, 5 leaves per whorl (was 4), leaves 0.08-0.11 long and 0.2 wide, midrib row: a dense bush. Photo: https://commons.wikimedia.org/wiki/File:Egeria_densa_detail.jpeg (whorls of long narrow lance leaves spread wide on a pale stem).
- **Dwarf sagittaria**: crowns 10-16 (was 6-10), blade width 0.04, arch 0.55. Photo: https://commons.wikimedia.org/wiki/File:Poda01.JPG (thin drooping ribbons; Commons has no lawn photo, so density is a judgement).
- **Dwarf hairgrass**: crowns 18-28 (was 9-14). Photo: https://commons.wikimedia.org/wiki/File:Eleocharis_acicularis_-_underthesea_-_560557930.jpeg (tufts of needle blades on a creeping runner).
- **Cost note for PX2 (not benchmarked here)**: hornwort and anacharis put roughly 1.5-2x the leaf vertices of the originals in a tank when the flag is on; sagittaria / hairgrass scale with crowns. Flag is off by default, so nothing changes until it is turned on.
Still open: floaters (salvinia, frogbit, redroot), textured-plant deficiencies.

### PL2 batch 3 (2026-12-07): salvinia and red root floater (behind `?pl1`, params only); frogbit left alone
Strip: `research/screens/PL2/strip-salvinia-redroot-matched.png` (isolated stills, growth 1, same fit and seed per plant, two yaws, original left, `?pl1` right). Colours untouched.
- **Salvinia**: leaf mesh 3x5 -> 6x9 (the coarse grid read as angular facets), wid 0.75 -> 0.62 (oblong), fold 0.5 -> 0.18 (nearly flat), leaf 9-14 mm. Photo: https://commons.wikimedia.org/wiki/File:Salvinia_natans_(leaves).jpg (oblong oval leaves in pairs lying flat on the water with a faint central fold, papillae too fine for geometry; a papillae texture is request 7).
- **Red root**: mesh 3x6 -> 6x9, wid 1, fold 0.4 -> 0.15 (flat round discs). Photo: https://commons.wikimedia.org/wiki/File:Phyllanthus_fluitans_clusters.jpg (round flat smooth discs, faint midline, green to reddish rims).
- **Frogbit**: unchanged; FP1's rounded cupped leaves already match the references (Limnobium_laevigatum.JPG, Amazon_Frogbit.jpg).
Difference is modest (smoother, rounder outlines); the rest is texture territory. Next: textured-plant deficiencies (kinked grass and balansae, tiny stem / ludwigia at default).

### PL2 batch 4 (2026-12-07): textured-plant deficiencies (behind `?pl1`, params only)
- Looked at grass (Vallisneria), balansae, stem, ludwigia in the tank at default and full growth (flag off). Grass and balansae showed no kinks in these views (the PL1 note was
  not reproduced; balansae's edges are ruffled but read as the species), so nothing changed there. Stem and ludwigia at default read as a couple of sprigs.
- Fix: `stem`, `stemred` n 5-7 -> 8-11, `ludwigia` n 4-6 -> 7-10 (more stems per clump). Leaf, texture and colour untouched. Strips `research/screens/PL2/strip-stem-matched.png`, `strip-ludwigia-matched.png`
  (in-tank, fixed zoom, seed 7, original left). The bunch stays tight (a species-row `spread` change had no visible effect, so I dropped it; spreading a clump is an item setting).
  No new photos: the textures come from the existing sheets. Stem count roughly +50 percent in vertices for those plants when the flag is on (not benchmarked).
Not done: anything beyond this; the remaining open items are texture sheets (Nathan's list) and a lotus pad / floating-leaf check in a lit tank at default growth.

### PL2 cost trim (2026-12-07, after PX2's measurement of ?pl1=all: plant vertices +46.6 %, whole-frame GPU +4.0 ms)
New knob `?pl1d=0..1` (`plant3d.pl1Detail`, default 0.4; `withPL1(type, row, on, detail)`). The fix's LOOK (leaf length, width, tilt, ruffle, ridges, discs) always applies in full;
the counts it raises (stems n, crowns, nodes, whorl, finer mesh seg) are interpolated between the species row (detail 0) and the fix (1). A mesh the fix makes coarser than the species'
(hornwort needles 5x3 -> 4x3) is a pure saving, applied at every detail. Detail is read at build time (scene rebuild), so there is no per-frame pop; there is no projected-size or
plant-count gate yet (see below). Also trimmed the fix tables themselves (hornwort keeps the species' nodes 34 and whorl 9 (first look: nodes 36, whorl 10, n 7-10) with needle mesh 4x3; anacharis whorl 4 and mesh as before, n 7-10; stem n 6-9 and ludwigia 6-8;
lotus mesh 7x24 / pads 6x24; lettuce 13x15 with 3 ridges; redroot 5x8).
Counts, mean of seeds 7-9 at each plant's catalogue size, full-growth geometry (what PX2 meters), flag off -> flag on (`research/chatgpt/data/PL2-pl1-trim/`):

| plant | first ?pl1 look | trimmed, detail 1 | trimmed, detail 0.4 (default) |
|---|---|---|---|
| hornwort | 324k -> 557k verts (1.72x) | 1.17x | 1.08x |
| anacharis | 145k -> 324k (2.24x) | 1.39x | 1.17x |
| stem / stemred | 103k -> 169k (1.65x) | 1.44x | 1.06x |
| ludwigia | 114k -> 229k (2.01x) | 1.53x | 1.17x |
| lotus | 5.7k -> 18.4k (3.25x) | 2.55x | 1.62x |
| lettuce | 23k -> 63k (2.74x) | 2.05x | 1.38x |
| salvinia | 57k -> 161k (2.83x) | 2.19x | 1.42x |
| redroot | 109k -> 220k (2.03x) | 1.64x | 1.30x |
| sagittaria / hairgrass / frogbit | 1.03x / 1.00x / 1.00x | same | same |
| **12 plants together** | **1.14M -> 2.07M (1.81x)** verts, 1.90x tris | 1.38x verts, 1.42x tris | **1.13x verts, 1.14x tris** |

Ranking of where the extra vertices were (first look): hornwort +233k, anacharis +180k, ludwigia +115k, redroot +112k, salvinia +104k, stem and stemred +66k each, lettuce +40k, lotus +13k.
Hornwort, anacharis and the stem plants are the cost; lotus, lettuce, salvinia and redroot are large ratios of small numbers. Matched strips, original | first ?pl1 | trimmed (default detail) in
`research/screens/PL2/trim-tank-original-first-trimmed.png` (hornwort, anacharis, ludwigia, lotus), `trim-hornwort-original-first-trimmed.png` (hornwort re-rendered with the final table) and
`trim-floaters-original-first-trimmed.png` (lettuce, salvinia, redroot). Result: lotus, ludwigia and the floaters show no visible loss; anacharis and hornwort keep most of the extra fullness but are
less bushy than the first look (`?pl1d=1` gives the fuller look).
**Gate (3), built (PL2 gate, 2026-12-08, behind `?pl1`):** `pl1Gate(plants, base)` in `src/art/plantPL1.ts` scales the detail knob by the scene's plant count: full `plant3d.pl1Detail` (0.4) up to 8
plants, easing linearly to 0 at 30, in 0.05 steps. `plantPlan` in `src/render/items.ts` (the only edit there: 3 lines) computes it only when `?pl1` is on, adds `d<detail>` to the plant cache key and passes it
in the clump (`Clump.detail`, read by `plantGeometry` ahead of `plant3d.pl1Detail`); the plan is made when a plant is planned, so it changes at a scene rebuild (adding or removing a plant re-keys
the plants, like any growth change), never per frame. Flag off: no key part, no option, the species row itself. `?pl1g=0` turns the gate off (the plain knob). Defaults unchanged: `?pl1` off, `pl1d` 0.4.
In-tank vertex counts (`scripts/pl1-shots.mjs --pad N`, same pad plants each run, `?pl1=all`), flag off | pl1 ungated | pl1 gated:
| plants | lotus scene | hornwort scene |
|---|---|---|
| 1 | 3.8k, 1.55x, 1.55x | 61.9k, 1.00x, 1.00x |
| 8 | 71.9k, 1.03x, 1.03x | 130.1k, 1.00x, 1.00x |
| 14 | 118.0k, 1.05x, 1.04x | 176.1k, 1.02x, 1.02x |
| 22 | 194.4k, 1.05x, 1.00x | 252.5k, 1.03x, 0.96x |
| 31 | 290.5k, 1.04x, 1.00x | 348.6k, 1.03x, 0.97x |
(ratios vs flag off; a hornwort scene falls below flag-off because the fix's coarser needle mesh is a saving applied in full.) Flag-off parity: 24 aquatic stills A/A and branch vs base 0 differing
pixels; in-tank 17-plant scene (lotus, hornwort, stem, sagittaria) A/A and branch vs base 0 differing pixels, identical vertex counts. Unvalidated: GPU time with the gate (PX2 owns the bench),
and the gate on a saved scene that crosses a count threshold while open (the plants re-key and rebuild; not watched for a visible pop).

**Lotus pad / floating-leaf check, lit tank, default growth (PL2, 2026-12-08, `?pl1=lotus`):** the in-tank harness with the light on, water at the top, a 24 in tank, same seed and camera for both. Strip
`research/screens/PL2/lotus-lit-pads-original-pl1.png` (default growth front and high views, growth 1 front and high views; left original, right `?pl1=lotus`). Verdict: no defect to fix. At default
growth two pads already reach the surface; under `?pl1` they stay flat on the water, round, the same colour, with the sinus notch showing, and their stalks run to the pad centre. The thin grey vertical
sliver seen earlier in a pad is the filter intake pipe: it stands through the surface at that spot and the notch lets it show (the original hides it under the whole pad); not a plant fault. Growth 1
adds four more pads, all flat at the surface. Unvalidated: pads in a rippled surface with a moving camera (stills only), and a tank with the lights on and several lotus. Raw counts: `research/chatgpt/data/PL2-pl1-trim/gate-logs/`.

## State for PL4 (2026-12-08, lane PL3 handing off)
`?pl1` detail is now deterministic: fixed per-species tiers (`PL1_TIER` in `src/art/plantPL1.ts`: lotus = base 0.4, every other species 0), no plant-count gate; `?pl1g=count` keeps the PL2 gate as a measurement control, `?pl1g=0` is full detail. Same composition gives identical per-geometry vertices fresh / incremental / Compare round trip / reload (lotus-31 416.6k, hornwort-22 991k; old gate 363k vs 407k and 993k vs 1.126M). Flag-off parity exact (0 px, identical vertex lists). Report `research/chatgpt/PL3-pl1-deterministic-2026-12-08.md`, strips `research/screens/PL3/`. Open: lotus-31 sits 14.7 % above the old gate's fresh figure; whether to lower the lotus tier is a tradeoff for ChatGPT/Nathan. Not default-on.

