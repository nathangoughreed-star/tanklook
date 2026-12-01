# Invert model method ("build C"): snails, shrimp, soft corals

Status: **APPROVED as the hybrid** (Nathan 2026-11-28: "Yes, hybrid"). The sheet is used for measuring; the generator builds the geometry; colours are checked against photos. It gates the 20 invert species in the first milestone of
`research/species-backlog-2026-11-28.md` (section 3a, answer 5).
Ask (Nathan 2026-11-28): "modeling the soft corals may need a new modeling process, same with snails and shrimp."
Pilots: banded trochus snail, peppermint shrimp, zoanthids. Review pictures: `research/screens/invert-c/`.

## Why not build B (the fish sheet pipeline)
Build B lofts a body from a 3-view silhouette and paints it with the sheet's own pixels. That suits fish (one smooth
body, a side profile that says almost everything). It fits these animals badly:
- **Shells are log spirals.** The silhouette changes with every angle, and the pattern follows the coil. A projected
  side view smears at the 3/4 view. A spiral generator gets every angle right from a few numbers.
- **Shrimp are jointed.** Ten thin legs, antennae 1.5 body lengths long and a segmented, see-through body can't come
  from a silhouette cut-out, and the existing decapod builder (`src/render/shrimp3d.ts`) is already anatomical.
- **Soft corals are colonies.** A zoanthid rock carries 50-150 copies of one polyp. The look comes from one polyp's
  rings and from how tightly they pack, not from one outline.

So build C keeps a **generator per body plan** and makes everything it is fed **measured from real photos**. The old
specs were eyeballed, so the generator was never the problem. Each species becomes a short, cited list of numbers and
colours, plus a pattern recipe painted in the generator's own coordinates (along the coil, along the body, across the disc).
That is why patterns stay on the shell, the segment or the disc at every angle.

## What was wrong with the current models (seen on the pilots' review sheet)
- Snails: every marine snail reused the globose turbo shape. Smooth shell, no sculpture, one flat olive colour, bands that
  don't match any photo.
- Shrimp: bodies painted as opaque gradients. No species-placed marks (lines on segment rims), single-colour legs.
- Zoanthids: sparse polyps on top of the rock only, discs as flat dots, no tentacle fringe, colours not from a photo.

## The steps (per species)
1. **Photos.** At least two real photos, one side-on where possible (`research/species-art-method.md` step 1;
   Wikimedia Commons first). Record the page URLs in the spec's comment. Download to the scratchpad only, never
   into the repo.
2. **Written look.** Write it in the spec's comment before drawing: shape, colours, the diagnostic marks, the
   sculpture.
3. **Measure.** Take the numbers off the photos with a script, not by eye:
   - snail: height/width, apical angle, whorl count, base flat or round, cords per whorl, beads per turn.
     (The pilot measured H/W 0.84-0.98 and apical 58-65 deg with a silhouette script on black-background shells.)
   - shrimp: carapace share of the body, where the abdomen bends, leg reach, antenna length, eye size.
   - polyp: disc radius vs rock, packing (disc spacing / disc diameter), tentacle count and length, column height.
   - colours: `python -I scripts/invert-lab/radial.py <photo> <cx> <cy> <r>` gives a polyp's ring colours; shells and
     bodies take a median of the masked pixels. **Lift sampled colours to the photo's bright side.** A median mixes in
     shadow and gaps, and the scene's stylization keeps colours vivid (as plants: vivid, not muted).
4. **Spec + generator.** Write the numbers into the species' entry. If the body plan needs something the generator lacks,
   add it as an optional field, so every existing species stays the same. Fields added by the pilot:
   - shell (`Shell3D`, `src/art/snails.ts`): `sq` (squared section), `shear` (cone-leaning outer face, flat base), `cords`
     (beaded spiral cords as relief), `nth` / `texW` (sampling and texture detail for sculpted shells), `mark: 'flames'`.
   - shrimp (`Shrimp3D`, `src/art/shrimps.ts`): `band` (ringed limbs); `CARA` / `SEG` / `segRange` moved to the art file so
     marks sit on the real segment rims.
   - polyp colony (`src/render/coral3d.ts`): `zoaPolyp` (column, ringed disc, two-length tentacle fringe) and
     `zoanthidC` (polyps dart-thrown onto the rock's own triangles, facing out, packed at 1.7 disc radii). A morph = a
     ring profile + tentacle colours (`ZOA_C`).
5. **Lab review.** `node scripts/invert-lab/shot.mjs <outDir> <model> ...` renders side / 3-4 / top / front strips
   headless (models: a snail or shrimp art id, or `coral:<variant>`; `tank` / `tankold` = a lab tank shot of the
   pilots vs the current models). Put them beside the photos: one sheet per species, current model in the middle.
6. **Nathan's verdict.** He approves or corrects. Every correction becomes a row in the log below, in the same commit.
7. **Go live.** Point the species (or the coral item) at the new art, check it in the real app (tank shot), then ship.

## Gates before showing Nathan
- The diagnostic mark is there at tank distance: trochus flames + cone, peppermint red lines on a clear body, zoa ring
  colours + green fringe.
- Silhouette ratios within the photos' measured range.
- No buried or floating parts (polyps sunk in rock, shell off the foot).
- Cost: say the vertex count if it grows. The sculpted trochus shell is about 42k vertices (641 x 65); a zoa rock
  carries a few thousand triangles per ten polyps (not yet measured on a full rock). Fine for a few in a tank. A
  cleanup crew of 20 trochus needs a lower `nth` at a distance (LOD, not done yet): measure before going live.

## Pilot results (2026-11-28)
| Pilot | Spec | Photos (Commons) | Measured | State |
|---|---|---|---|---|
| Banded trochus | `SNAILS.trochus`, `SHELL3D.trochus` | Trochus_histrio_01, _02; Trochus_maculatus_01, _Landaagiraavaru | H/W 0.84-0.98, apical 58-65 deg, cream #baa089, flames #9c685c | built, lab only |
| Peppermint shrimp | `SHRIMP3D.peppermint` | Lysmata_wurdemanni_(I0699), _0468, _Nausicaa; Lysmata_boggessi | carapace ~0.38, arched at segment 3, antennae ~1.5 body | built, lab only |
| Zoanthids (dragon-eye) | `reefShape('zoanthid-c')`, morphs `dragoneye`, `purple` | Zoanthus-dragon-eye; Vi_-_Zoanthus_sociatus_-_2 | ring profile via radial.py; discs nearly touching | built, lab only |

Not live: no species row points at `trochus` or `peppermint`, and `zoanthid-c` isn't in the item catalogue. The live
turbo, cleaner shrimp and zoanthid item render exactly as before. The tank shot is the lab scene, not the app.

## Open questions for Nathan
1. Generator + measured numbers (this doc), or a ChatGPT reference sheet per invert like build B? Recommendation: the
   generator, because shells, jointed legs and colonies don't come from silhouettes. A sheet could later serve one job:
   a top-down picture of an irregular pattern (a zoa morph's disc) to sample ring colours from.
2. Zoanthid morphs: one colony = one morph (as sold), or mixed?

## Sheet test (Nathan 2026-11-28: "lets do a sheet test for each unique kind of body shape just to check how well it works")
One ChatGPT 5-row reference sheet per body plan in the milestone, to judge whether sheets beat the measured generator
(open question 1). Prompts: `scripts/invert-sheet-prompts.py` -> `research/invert-sheets/prompts/<id>-t1.md` and
`C:/Users/nreed/fish-sheets/<id>-inv1-gen/prompt.txt`. Header = build B's method block, reworded where it named fins.
| Body plan | Test species | Rows |
|---|---|---|
| Cone snail | banded trochus | side crawling; shell aperture / back; apex + base; sole through glass |
| Caridean shrimp | peppermint | side; side without appendages; top; front + map; side map |
| True crab | emerald crab | top; top without legs; side; front + map; underside |
| Hermit crab | scarlet reef hermit | side; crab out of shell; top; front + map; empty shell |
| Urchin | tuxedo urchin | side; side without spines; top; bottom + zone map; spine strip |
| Polyp colony | zoanthid (dragon-eye) | polyp top + side; disc ring map; closed polyp; colony patch; colony on rock |
**Crab template (R207, Nathan 2026-11-28: "I had to alter the emerald crab prompt ... because it was printing wrong
before"):** his rewrite is the emerald crab prompt word for word (`emeraldcrab-t1.md`; the folder's `prompt.txt` is the
original). It states the 10 appendages, five per side in order; it has a dorsal master view, a carapace-only dorsal
view, a front segmentation map (claws red, legs yellow, eyes white), a ventral view and a final checklist. New crabs copy
it and change only the species facts. Its general blocks are now in the script for every crustacean: the appendage
priority, a count per side in order, a fixed symmetric pose, strict orthographic with no ground lines, and the checklist
(`PRIO_CRUST`, `POSE_CRUST`, `CHECK_CRUST`). Peppermint and scarlet hermit have t2 prompts with them, written for a redo
and not queued (their t1 sheets exist).
Judge each sheet on: same specimen in every row, measured ratios held, rows usable by a script (maps flat, black clean),
and the look against the reference photos.

### Results (t1 sheets, judged 2026-11-28)
Review pictures: `research/screens/invert-c/sheet-<id>.jpg` (sheet, Commons photos, build C pilot where one exists).
New photos for the judging: crab `File:Female_Mithraculus_sculptus_Crab.jpg`; hermit `File:Paguristes_cadenati.jpg`,
`File:Hermit_or_Just_Crabby?_(5245725908).jpg`; urchin `File:Erizo_de_mar_(Mespilia_globulus),_Anilao,_Filipinas,_2023-08-22,_DD_283.jpg`,
`File:Mespilia_globulus_MHNT_supinf_Balicasag.jpg` (all on commons.wikimedia.org).
Row sizes were measured by script (bounding boxes of the non-black blobs). "Black clean" is the share of background
pixels at value 8 or below.
| Sheet | Same specimen | Ratios / scale | Maps, black | Against the photos | Verdict |
|---|---|---|---|---|---|
| Trochus | yes | front H/W 0.88 (photos 0.84-0.98); top and base within 3% of the front width | no map row; black 95% | flames, cords, base streaks right; flames too dark maroon, cream too grey-green; foot near-black (photos: grey) | good reference |
| Peppermint | yes | top view 11% longer than side | front map = front view to the pixel; black 99% | clear body, red lines, banded legs right; lines follow segment rims more than the photos' lengthwise lines | best sheet |
| Emerald crab (Nathan's prompt) | yes | carapace H/W 0.74; ventral within 5% of dorsal | map clean; black 99% | leg count right in every view; carapace too knobby and blotched, legs too hairy; the "side" is a 3/4 perspective | good |
| Scarlet hermit | crab yes; the empty shell is a different shell | consistent | map clean; black 99% | red legs, yellow eyestalks right; legs too granular/hairy (photos: smooth, glossy) | good |
| Tuxedo urchin | yes | **top view 25% smaller than the side view**; test H/W 0.52, too flat for a near-globular species | zone map clean, matches the bottom view; black 95% | **colours wrong**: teal bands + maroon spines; photos show deep ultramarine bands and short golden-green spines | fails |
| Zoanthid | yes | polyp top and ring map identical in size | ring map clean (5 rings); black 99.6% | orange centre, mauve ring, green fringe as in the photos; disc duller; colony columns too tall | good |

**Finding:** the sheets are consistent and orthographic (5 of 6 keep one scale), and the maps are clean enough for
a script to read. The weak point is colour: 3 of 6 drift darker or wrong against the photos, and the urchin is wrong
outright. Body plans like these don't loft from silhouettes (see "Why not build B"), so the proposal is a **hybrid**:
- The sheet replaces step 3's photo measuring. It gives clean orthographic ratios, ring and zone maps, and
  pattern references on black, which real photos rarely give.
- The generator still builds the geometry.
- Every colour is checked against the Commons photos and lifted to the photos where the sheet drifts.
- A sheet that fails the photo check (urchin t1) is redone with the colours stated in the prompt, before anything is
  measured from it.

**Decision (Nathan 2026-11-28): "Yes, hybrid".** This answers open question 1. Each new invert: Commons photos, a sheet (the crab template for crustaceans), measured ratios and map colours from the sheet, a colour check against the photos, then the generator spec. The urchin needs a t2 sheet with its colours stated before it is measured.

### Milestone sheet batch m1 (2026-11-28, Nathan via C26: "recompile the ref image model queue ... and then start the script back up")
`scripts/invert-sheet-prompts.py` (the `M1` block) writes 16 prompts to `research/invert-sheets/prompts/<id>-m1.md` and
`C:/Users/nreed/fish-sheets/<id>-inv1-gen/prompt.txt`.
- **Who is in it:** the 15 milestone inverts with no sheet yet (nassarius, cerith, astrea, fighting conch, fire,
  coral-banded, pistol; crystal red, ghost, bamboo, Sulawesi cardinal, assassin, rabbit, horned nerite, trapdoor),
  plus the tuxedo urchin t2 redo (`tuxedourchin-inv2-gen`).
- **Sheet-test fixes in every prompt:**
  - colours in words, kept at the brightness of an aquarium photo, never darkened;
  - glossy and smooth where the animal is;
  - true elevations with no 3/4 view;
  - a scale lock per view;
  - the same shell in every row.
- **Snails** get a new five-row layout: side, side map, shell front and back, apex and base, sole.
- **Shrimp** use the crab template's blocks: appendage count per side, a fixed pose, a checklist. The pistol shrimp's
  asymmetric claws are stated as the one exception to mirroring.
- **Photo references:** `research/invert-sheets/refs-m1.md`.

### First hybrid result: zoanthids (2026-11-28, Nathan: "can we see a result from the hybrid approach?")
`reefShape('zoanthid-h')`, morph `dragoneye-h` in `src/render/coral3d.ts`; review picture
`research/screens/invert-c/hybrid-zoanthid.jpg` (photo, sheet rows, pilot before, hybrid after). Lab only.
- **From the sheet (by script):**
  - ring radii from the ring map (mouth 0.21, orange to 0.59, dark disc to 0.85, pale rim to 1.0 of the rim radius);
  - 28 tentacles reaching 1.35 rim radii;
  - colony spacing 2.39 rim radii (median nearest neighbour, orange-disc blobs);
  - the brown colony mat between the polyps.
  The pilot had guessed 26 tentacles and spacing 1.77 (discs overlapping).
- **Checked against the photo:** the sheet's hue and saturation are lifted to the photo's brightness. Where the hue drifts
  more than 15 deg (mouth, rim, tentacles), the photo colour wins. The sheet's lone polyp stands 1.0 rim radius
  tall, but packed polyps in the photo sit low, so the photo wins there too (0.3-0.55).
- **Lesson:** match the *median* spacing, not the minimum gap. Dart throwing leaves the median about 15% above its
  minimum, so the gap is set to 2.27 to land at 2.37 (the lab prints the spacing in the side label).

## Per body plan: what is data, what is sheet-built (IV1, 2026-12-01)
Nathan 2026-12-01: "when we add new ones we dont have a reliable way to model things like hermit crabs and such."
Rule of thumb: **if one equation draws the animal at every angle, it is data (a generator + a spec). If the animal is an
irregular jointed or colonial thing, a generator draws the skeleton and the sheet supplies the measurements and patterns.**
Photos are never optional: two or more per look, URLs in the spec comment (the gate test checks for them).
| Body plan | Examples | Geometry | From the sheet / photos | Status |
|---|---|---|---|---|
| Coiled shell on a foot | nerite, mystery, ramshorn, trumpet, trochus, turbo, nassarius, cerith, astrea | **Data**: `SHELL3D[kind]` log spiral (turns, grow, drop, ap, sq, shear, cords), `SNAILS[art]` 3 shell colours + foot + mark | H/W, apical angle, whorl count, stripe count, colours from photos | live (4 FW rebuilt 12-01), marine on the to-do list |
| Hermit crab + shell swap | blue-leg, scarlet reef, Halloween, land hermits | **Same shell generator** (`shellMesh(key, s, look, lift=0)` already exists, aperture opens forward, shell stands on the ground) + a **crab body builder** (soft curled abdomen inside the shell, 2 claws, 2 walking legs each side visible, 2 hidden, eyestalks, antennae). The swap = the same crab body, a different `Shell3D` | crab: sheet (scarlet hermit t1 exists: legs red, eyestalks yellow, smooth glossy). Shell: pick from the snail kinds (turbo, trochus, nassarius) | **not built**: needs the crab body builder (next lane) |
| True crab | emerald, Sally Lightfoot, fiddler, pom-pom | **Sheet-built skeleton**: carapace outline (dorsal sheet) lofted flat, 10 appendages as tapered tube chains (as `shrimp3d.ts` legs), claws red in the segmentation map | R207 crab template: dorsal, dorsal without legs, side, front + map, ventral. Carapace H/W, leg segment lengths, colours | sheet exists (emerald); builder not built |
| Caridean shrimp | cherry, Amano, peppermint, skunk, ghost, bamboo | **Data + generator**: `SHRIMP3D[art]` in `shrimp3d.ts` (carapace share, segment bend, leg reach, antennae, `band`, marks on the segment rims) | measured ratios, line pattern | live (cherry/Amano), peppermint lab only |
| Urchin | tuxedo, pincushion, pencil | **Data**: ellipsoid test (H/W near 0.8-1.0, NOT flat) + spines scattered on its surface (count, length, colour by zone, dart-thrown as the zoanthid polyps) | zone map colours (needs the t2 sheet; t1 colours were wrong) | not built |
| Starfish / brittle star | chocolate chip, linckia, brittle | **Data**: N arms (5), arm profile curve (radius vs distance), disc radius, tube-foot underside; colour map from the top sheet row | arm length / disc ratio, spot pattern | not built |
| Anemone / corals / polyps | BTA, zoanthids, mushrooms, GSP | **Data**: column + disc + tentacle fringe (`zoaPolyp` in coral3d.ts); colony packing by dart throwing | ring map, spacing, tentacle count | zoanthid hybrid built (lab) |
| Tube worms | feather duster, Christmas tree | **Data**: tube (cylinder, colour) + N radioles in two spiral crowns (length, banding) | crown radius vs tube, band colours | not built |
Shared rule: a generator gets a new optional field only when no existing species changes (the snail rebuild added
`stripes` / `stripeW`, defaulting to the old behaviour).

## Per-animal checklist (copy into the lane's reply; every box needs evidence)
1. Two or more real photos (Commons first), one side-on, plus one top or front if it exists; URLs in the spec comment.
2. Written look: shape, 3 colours with hex sampled from the photos (lift to the bright side), diagnostic mark, sculpture, how it sits (on glass / sand / rock).
3. Pick the body plan row above. Numbers by script or sheet: ratios, counts, spacing.
4. Spec entered (optional fields only). `npx vitest run test/invert-gate.test.ts` passes (cites photos, colours dark-to-light, numbers in range).
5. Lab strips: `node scripts/invert-lab/shot.mjs <outDir> <art>`. Put them beside the photos: BEFORE | AFTER | photos (`research/screens/invert-c/snails-before-after.jpg` is the template).
6. Orientation check (the usual failure): spire/head direction, the aperture or body exit at the shell's lower front, nothing floating off the foot, shell not buried.
7. Tank-distance check: the diagnostic mark reads at tank size (stripes count, bands, flames).
8. Size budget: `node scripts/size-budget.mjs` (specs are a few hundred bytes; new builders go in lazy chunks).
9. Nathan's verdict; every correction becomes a row in the log.

## Snail rebuild (IV1, 2026-12-01): what was wrong and what changed
Method followed: Commons photos (2-3 per species, listed in `src/art/snails.ts`), written look, spec retuned, lab strips beside
the photos (`research/screens/invert-c/snails-before-after.jpg`). Before/after lab strips were rendered with
`scripts/invert-lab/shot.mjs`; the live app uses the same generator.
| Snail | What was wrong (vs the photos) | Change |
|---|---|---|
| Zebra nerite | olive/khaki, not gold and black; 14 fat wedge stripes pinwheeling from a visible apex swirl (photos: ~25-30 thin even stripes on a smooth glossy dome, spire a tiny rear nub); foot a wide thin saucer wider than the shell | gold #c0902a / black #120e08; `stripes: 64` of width 0.4 (new field); `grow` 12 and the apex tipped to the rear-left so the coil reads as a dome; foot narrowed (0.5) and lowered |
| Mystery (golden) | brown-gold with no growth lines, grey foot, shell too flat, tentacles tiny | bright butter-gold #dcae34 with growth lines, cream-tan foot, rounder body whorl (grow 3.6, ap 0.82/1.0), long tentacles (0.17), plumper foot |
| Red ramshorn | dull maroon, heavy radial ribs, aperture flap at the REAR (the coil sense was backwards for a head to the right), narrow shell | glossy orange-brown over a red body; coil mirrored (`axis` +z) and `open` set to the lower rear tangent so the body leaves the shell at its lower front; whorl section 0.5 x 0.72 (a thick disc, as photos 1-3) |
| Trumpet | grey-brown with zigzag lines, 12 whorls too thin, a slab at the aperture | cream-tan #c0a070 with red-brown dashes (`stripes: 0` skips the lines, 3x the dots), 7.5 whorls, aperture plane 35 deg. A small cavity artefact at the lip remains (generator cap): invisible at tank size, open item |
Lessons: (1) in this generator the aperture sits where the coil's tangent equals `open`; a planispiral shell's aperture side follows
from `axis`, so mirror `axis` before changing `open`; (2) stripes are painted along the coil, so a fast-growing nerite puts
most of its stripes on the last turn: count stripes for the whole coil, not for the visible face; (3) colours from photos lifted to the
bright side, never olive-drab.
Open: marine snails (turbo, nassarius, cerith, astrea, fighting conch) still the old eyeballed specs; hermit crab body builder;
sole texture per species.

## Correction log (Nathan's corrections, newest last)
| Date | Model | Correction | Fix |
|---|---|---|---|
| 2026-11-28 | method | "Yes, hybrid": sheet + generator, not generator alone | steps 3-4 now take numbers from the sheet; colours checked against the photos |
| 2026-12-01 | snails (IV1) | Nathan: snails look wrong; need a reliable method for hermit crabs and others | body-plan table, per-animal checklist, gate test `test/invert-gate.test.ts`, four FW snails rebuilt from photos |
