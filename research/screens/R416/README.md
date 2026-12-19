# R416: saltwater rock and coral realism (OBJ-visual-realism), pass 1 `?reef1=1`, pass 2 `?reef1=2` + `?reeflight`

Nathan 2026-12-19, with a screenshot of the live reef tank: "we need to make this look less like a toy fake setup. Plants
look WAYY better than marine hardscape and coral now. We need to catch up saltwater."

Nothing is a default. `?reef1=1` turns the new look on; without it the shapes are exactly the old ones (flag-off reef
tank vs the pre-change render: 0 of 914,432 pixels differ by more than 8/255; `test/reef.test.ts` checks the shapes).

Pictures: `sheet-tank.jpg` (Nathan's shot | before | after | planted example), `sheet-items.jpg` (per piece: before |
after | photo link and written look), raw shots in `before/` and `after/` (seed 7, the 48 in reef example's own tank and
light, fish removed). Reproduce: `node scripts/reef-shots.mjs --dir research/screens/R416/before` and
`node scripts/reef-shots.mjs --dir research/screens/R416/after --q reef1=1 --tanks reef`.

## Photos (Wikimedia Commons, viewed 2026-12-19, nothing copied into the repo)
- Live rock: https://commons.wikimedia.org/wiki/File:Coralline_algae_encrusted_live_rock.jpg (home tank); also
  File:Branching_live_rock_Aquarium_of_the_Pacific.jpg, File:Red_Shroom_on_Rock.jpg, Category:Live_rock.
- Acropora: https://commons.wikimedia.org/wiki/File:Acropora_in_Aquarium.jpg; also File:Coral_Chimera_Acropora_tenuis.jpg,
  File:CAS_Steinhart_Aquarium_small_coral_tank.jpg.
- Montipora: https://commons.wikimedia.org/wiki/File:Leaf_plate_montipora.gk.jpg; also File:Montipora_capricornis_1.jpg.
- Discosoma: https://commons.wikimedia.org/wiki/File:Discosoma_coeruleus_en_acuario.JPG; also File:Red_Shroom_on_Rock.jpg.
- Sarcophyton: https://commons.wikimedia.org/wiki/File:Toadstool_Leather_Coral.jpg; also File:Leather_coral_1.jpg.
Pass 2 (2026-12-19): I opened two photos of each piece myself, and these are the ones the sheets use. Live rock:
Coralline_algae_encrusted_live_rock.jpg and Branching_live_rock_Aquarium_of_the_Pacific.jpg. Acropora: Acropora_in_Aquarium.jpg
and Coral_Chimera_Acropora_tenuis.jpg. Montipora: Leaf_plate_montipora.gk.jpg and Montipora_capricornis_1.jpg. Mushroom:
Discosoma_coeruleus_en_acuario.JPG and Red_Shroom_on_Rock.jpg. Leather: Toadstool_Leather_Coral.jpg and Leather_coral_1.jpg
(all at commons.wikimedia.org/wiki/File:...). CAS_Steinhart_Aquarium_small_coral_tank.jpg and Coral_Chimera_Acropora_kenti
were not opened. Sheets with photo crops (taken from my own page screenshots) are kept outside the repo, in the coordinator's
notes folder `R416-sheets/`. The repo sheets carry links only, as in the plant program.

## Why ours read as a toy (before)
- **Rock**: smooth, rounded, few-facet lumps (plane-wave noise), grey, with large soft lavender-violet blobs painted on.
  Real live rock is rough and pitted at every scale, and its coralline is red-magenta to pink. The crust grows as tight
  spots merging into patches, mottled with green-olive film and cream bare rock, densest on lit tops. The grit was dragon
  stone's (cracks), not porous limestone's.
- **Acropora**: a tan stalk fading to baby blue, thick branches ending in ball caps, on a ball foot: a bouquet. Real
  colonies are one body colour with sharp pale tips, thin open branches and an encrusting base.
- **Montipora**: thick cream saucers. Real plates are thin (about 1/8 in), tiered and rippled, with a pale or bright rim,
  in salmon, orange, green or purple.
- **Mushrooms**: a few big pastel discs like potato chips. Real ones are clusters of 1-3 in discs in mixed sizes, muted
  and velvety.
- **Leather**: white cap with zig-zag points. The cream palette washes to white under the 14,000 K light. Real caps are
  golden-tan with rounded lobes.
- **Whole scene (not changed here)**: the reef light plus ACES pushes every light or warm albedo to pastel or white, and
  the sand is blown out. The plant program never had to fight this. It belongs to the OBJ-visual-realism lighting work
  (exposure for salt tanks), not to the shapes.

## What `?reef1=1` changes (src/render/coral3d.ts, `REEF1`)
- Rock (`rockGeo1`, also under mushrooms, zoanthids and the other rock-based corals): 3-6 stretched lumps with lattice
  fbm, ridged knobs, channels, 7-12 broken faces and more pores. Warmer bare rock, green-olive film, red-magenta/pink/mauve
  coralline as thresholded spot-patches on light-facing faces (none underneath), pale rims, dark pores and ledge
  undersides. Grit kind 13 (porous limestone) replaces 3.
- Acropora: one body colour with per-branch shade and pale tips only at the ends, pointed tips, a flat encrusting base.
  The palettes are deeper, so they survive the light.
- Montipora: thin lobed plates, narrow bright rim, salmon / green / orange / purple / red-rim / gold palettes.
- Mushrooms: 9-13 smaller discs of mixed size, fine streaks, ruffled rims, muted palettes.
- Leather: golden-tan / olive / brown palettes, rounded lobed folds with a rolled rim, darker stalk.

## Cost (renderer.info, the reef example, 1280x800, fish removed)
| | triangles | draw calls | reef-piece vertices |
|---|---|---|---|
| before | 266,536 | 233 | 262,374 |
| after `?reef1=1` | 266,180 | 233 | 294,800 (+12 %) |
Per piece, vertices: live rock 4,500 -> 7,500; acropora 14,299 -> 10,591; montipora 2,240 -> 2,770; mushroom 33,012 -> 39,180;
leather 746 -> 746. No new materials, textures or draw calls. The shader is unchanged (it reuses existing grit kinds). Not
benchmarked for frame time.

## Pass 2 (`?reef1=2`, includes pass 1)
- **Per-pixel coralline and biofilm** (render/items.ts `gritC`, grit kind 16 for live rock): the vertex coralline patches
  (about 5 mm vertex spacing, soft blobs) break up into crust spots, bare holes and satellite dots about 1.5-3 mm across, and
  the crust gets a grain. Bare rock gets a mottled green-olive biofilm. Stone relief is rougher (1.7) with almost no cracks.
  The pixel pass only runs for kind 16; every other material returns its colour unchanged (flag-off parity below).
- **Reef light** (`?reeflight=1` = 0.7, or `?reeflight=0.4..1`; the sheets use 0.6): an in-tank exposure factor for a salt
  tank under a cool reef light (10,000 K and up), applied to the lit colour after the light. The room is unchanged. Changing
  `uBright` did almost nothing, because the light's own normalising undoes an earlier exposure (the same reason the
  plants' tone block runs after the light). Effect: the sand stops clipping white and tan leathers stay tan. It is
  modest, not a white-balance change.
- Why plants look better (finding): plants have their own tone block after the light (`PLANT_TONE`: exposure, saturation
  knee, darker near the substrate) and a texture atlas with relief. Reef pieces had only vertex colour and grit.

Pass 2 cost: the same geometry as pass 1. The reef tank is 266,180 triangles and 233 draw calls in every variant
(before: 266,536 and 233). One extra branch in the hardscape fragment shader, one uniform in the lit shader. No new
programs or textures.

## Not done / next
- Still not the plants' level. The rock silhouettes are lumps stacked as islands. Real rockwork is branching and arched
  (photo 2), and that needs new shapes and placement, not surface work. The corals have no tone block of their own yet.
- `?reeflight` is exposure only. A reef white balance (actinic look, coral fluorescence) is untried.
- Other corals (zoanthid, hammer, torch, anemone, seafan, macroalgae) get only the new rock under them.
