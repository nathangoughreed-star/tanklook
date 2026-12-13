# PL8: plants that still need texture sheets, and the prompts (R370, 2026-12-13)

Nathan (R370): "give me a list of plants that still need the updated textures, and start a round of image generation script for them". Standing objective R331 (decisions.md 12-06). Image generation is ChatGPT through Nathan's own clicks; nothing was generated or paid for here.

## What is done already (13 types)
Atlas `src/data/plantart/leaves.json` holds crypt carpet sword anubias stem stemred rotala ludwigia balansae buce fern ozelot grass; javamoss and marimo have their own webp. These are untouched, and the atlas is byte-identical (not regenerated).

## Aquatic plants still without a sheet, ranked by visual impact (the R331 scope)
Impact = how often it appears in a typical tank x how much screen it takes. Today each draws procedural vertex colours (`leaf.cols` in `src/art/plants.ts`), no texture.

| # | type | plant | uses now | sheet needed |
|---|---|---|---|---|
| 1 | sagittaria | Sagittaria subulata, dwarf sagittaria | procedural green ribbons (rosette, 40-60 blades) | strap strips (like grass) |
| 2 | hairgrass | Eleocharis acicularis, dwarf hairgrass | procedural; 320-420 needle blades per patch, lawn | strap strips, gradient only (low value, see below) |
| 3 | hornwort | Ceratophyllum demersum | procedural whorls of 9 tiny needle leaflets | whorl strip (stem piece), NOT a leaf sheet |
| 4 | anacharis | Egeria densa | procedural whorls of 4 strap leaflets | whorl strip, NOT a leaf sheet |
| 5 | lotus | Nymphaea zenkeri, tiger lotus (red) | procedural red disc with maroon spots (`spots`) | leaf cells, 3x2 |
| 6 | frogbit | Limnobium laevigatum, Amazon frogbit | procedural round discs, FP1-tuned greens | leaf cells, 3x2 (floating leaf) |
| 7 | lettuce | Pistia stratiotes, water lettuce | procedural ridged rosette, FP1-tuned | leaf cells, 3x2 (floating leaf) |
| 8 | salvinia | Salvinia natans | procedural cupped ovals | leaf cells, 3x2 (floating leaf) |
| 9 | redroot | Phyllanthus fluitans, red root floater | procedural discs, one red variant | leaf cells, 4x2 (floating leaf) |

Rank logic: sagittaria and hairgrass are the common foreground lawns (hundreds of blades on screen); hornwort and anacharis are the common bulk stem plants but their leaflets are tiny; tiger lotus is a showpiece centrepiece; floaters are common but each leaf is small, and frogbit/lettuce already have FP1-tuned colours.

### Where a leaf sheet is the wrong asset (my judgment, please confirm)
- **hornwort, anacharis:** leaflets are 1-4 cm needles in whorls; a single-leaf sheet would be a smear. A stem-piece strip (whorl look: base, repeatable middle, foxtail tip) is the right asset, but it needs renderer work (stem cards) that does not exist yet. The sheet and the cut are ready; using it is a later lane.
- **hairgrass:** blades are ~1/70 as wide as long. A texture adds little beyond a base-to-tip colour gradient. The prompt asks for a 10x-widened blade for that gradient. I rate this the lowest-value sheet; skippable.
- **sagittaria:** a strap is right, but the 3D blade is a ribbon like grass's, so the existing strap path should serve it.

## Land / terrarium types with no sheet (out of R331 scope; listed only, no prompts)
pothos bromeliad tropfern fittonia creeper peacelily anthurium calathea catpalm philodendron monstera begonia; succulents echeveria haworthia jade aloe burrotail barrel sansevieria agave columnar bamboo. Moss: `moss` has javamoss.webp; `sphagnum` (land) has no art (procedural heads). `marimo` has marimo.webp.

## What changed
- `research/plant-sheets/prompts/leaf-sheet.md`: "batch 3" section, nine paragraphs in the existing format (shared block reused).
- `scripts/plant-leaves.py`: nine entries in `TYPES` (lotus 168x232 v0 .30; frogbit 120x160 .25; lettuce 128x168 0; salvinia 96x120 0; redroot 64x80 .05, 4x2; sagittaria/hairgrass strap w40/w32; hornwort w96, anacharis w80 as strap). The existing 13 entries are unchanged.

## Sources (look written from these; text/botanical descriptions plus the repo's existing photo-checked notes)
| type | sources |
|---|---|
| sagittaria | en.wikipedia.org/wiki/Sagittaria_subulata (narrow linear leaves); `plants.ts` look |
| hairgrass | en.wikipedia.org/wiki/Eleocharis_acicularis (grasslike stems); `plants.ts` look |
| hornwort | en.wikipedia.org/wiki/Ceratophyllum_demersum (whorls of 6-12 leaves, 8-40 mm, forked 1-2 times, spiny teeth, stiff) |
| anacharis | en.wikipedia.org/wiki/Egeria_densa (whorls of 4-8, 1-4 cm x 2-5 mm, translucent green) |
| lotus | en.wikipedia.org/wiki/Nymphaea_zenkeri (round, dentate, leathery, radiating veins); red/maroon tiger look from `plants.ts` |
| frogbit, lettuce | research/screens/FP1/README.md (photos viewed in lane FP1: Wikimedia Commons, UF/IFAS, UMN, Penn State, NCSU) |
| salvinia | en.wikipedia.org/wiki/Salvinia_natans (nickel-sized, papillae on upper side); brown hairy underside from general botanical knowledge |
| redroot | en.wikipedia.org/wiki/Phyllanthus_fluitans (sessile cordate-orbicular, green to red, air pockets by midrib) |

Not done: I did not open hobby-store photo pages for each plant (Wikipedia pages give text only here). Per species-art-method.md two photos per look are the bar; before judging the sheets, compare them to photos. Colours and underside details for salvinia and redroot are the least certain.

## Commands for Nathan
Order is by visual impact. From the shared folder (not a worktree, after this lands):
```
python scripts/plant-sheet-queue.py sagittaria hairgrass hornwort anacharis lotus redroot salvinia frogbit lettuce
```
(or skip hairgrass: drop it from the list). Check first: `python scripts/plant-sheet-queue.py --list`, one prompt: `--print lotus`.
Per plant: Ctrl+V into the new ChatGPT chat, Enter, wait, click download; the queue files it as `C:/Users/nreed/fish-sheets/plants/<type>-d1.png`. Keys while waiting: s skip, r re-copy, q quit.

## After the sheets are in
1. Tell a plant lane "plant sheets are in" (lane PT's role: run `python scripts/plant-leaves.py` which cuts every type that has a sheet; it errors with the leaf count if a sheet does not match, e.g. leaves touching).
2. Setting `tex: '<type>'` on each type's `leaf` in `src/art/plants.ts` makes the renderer use it; hornwort/anacharis additionally need stem-card rendering for the strip. That is a code lane, not this one.
3. The atlas stays a regenerated artifact: never hand-edited.

## Verification
- `python scripts/plant-sheet-queue.py --list` shows all nine as "needed"; `--print` works for all nine (1.9-2.4 KB each).
- `--synth` plumbing test for the nine types (run with output redirected to a scratch folder so the repo atlas was not touched): cut OK, atlas 1024x1960, all nine in the manifest.
- No `src` files touched, so no build run. Repo atlas/json not modified.

## Queue
Committed by PL8, queued with scripts/queue.sh (docs/tooling only). Status: queued.
