# PL9: plant texture sheets cut and wired (R331 / R370, 2026-12-13)

Nathan's nine sheets (C:/Users/nreed/fish-sheets/plants/<type>-d1.png) were viewed one by one. All nine were accepted as sheets (flat on white, no shadows, species look right, layout fits the cell grid). Cut with `scripts/plant-leaves.py --webp` (deterministic; the 13 old types re-cut from their sheets reproduced the old webp byte for byte before the new types were added).

## Per plant
| plant | sheet | in the app | before / after pictures (research/screens/PL9/) |
|---|---|---|---|
| sagittaria | accepted (4 strips, base stalk, tip) | ON by default (`tex: 'sagittaria'`), subtle gloss and veins | pl9-sagittaria-{normal,close}-{desk,m412}.jpg |
| hairgrass | accepted | ON (`tex: 'hairgrass'`), almost invisible at blade width; keeps the colour gradient | pl9-hairgrass-* |
| lotus | accepted (mottled red top, plain red underside) | ON, painted colour (added to PAINT_OWN like crypt): mottling now comes from the sheet; some leaves read more orange-yellow than the old flat red | pl9-lotus-* |
| salvinia | accepted | ON, slightly darker, more detail | pl9-salvinia-* |
| redroot | accepted (green to deep red, 4 looks) | ON: leaves now range green to orange as the real plant, before was yellow-orange | pl9-redroot-* |
| lettuce | accepted (notched fan, ridged veins) | ON, ridges now visible | pl9-lettuce-* |
| frogbit | accepted as a sheet | OFF: in the default lum mode it came out a harsher, brighter green than the FP1-tuned colours (worse than before), so no `tex`; sheet stays in the atlas for a later fix (e.g. paint mode) | pl9-frogbit-* (the regression is visible) |
| hornwort | accepted (strip, 7 whorls, foxtail tip) | `?whorltex` only, default OFF | pl9-hornwort-* (third panel) |
| anacharis | accepted (strip, whorls of 4 to 6 leaves) | `?whorltex` only, default OFF | pl9-anacharis-* (third panel) |

Floaters are tiny at the surface; the 55 degree views (desk and 412 px) are the readable ones.

## `?whorltex` (default off; URL or `window.__whorlTex`)
`src/scene/whorltexFlag.ts`; `plant3d.whorlTex`; `PLANT3D.<type>.whorlTex = { tex, w }` (hornwort 30 mm, anacharis 26 mm wide). With the flag on, each stem is drawn as pieces one strip tile long (60 mm), each piece three crossed flat cards (60 degrees apart) built by the existing `leaf()` with two small additions (`rect`: no tip taper, no base shading; `strapMm`: only the first piece uses the strip's base and only the last its tip). Cards ride on the stem like a leaf. The per-whorl leaves are skipped. Result: bushier, fuzzier stems; reads as foliage at normal distance, less crisp than the leaf version up close. Not tuned further; Nathan to judge.

## Checks
- Existing 13 types: re-cut from their sheets, cells decode to the same pixels apart from lossy webp noise (the atlas is re-packed, so cells moved: mean abs diff 1.5 to 3 of 255, mostly in transparent edge colour). Geometry hash of sword, crypt, anubias, fern, grass, carpet, stem, lettuce, hornwort, anacharis excluding uv: identical before and after; only uv moved. lotus, sagittaria, hairgrass differ by design.
- `test/plantRoundStalk.test.ts` pins re-pinned deliberately (uv moved for all textured plants, lotus and lettuce now textured). Run: plantRoundStalk, plantPL1, plantvariety, pl3-deterministic, pc1-plantcards, qa7-plants-only, plantworkererr: 30 of 30 pass. tsc clean.
- `npm run build`: cold-load 1297 KB (budget 1350). Atlas webp 456 KB to about 890 KB (lazy asset, not in the cold-load figure).
- Shots: scripts/pl9-shots.mjs, headless Edge, browser lock respected, desktop 1100x700 and 412x800, normal and close, per plant before (textures off) vs after, whorl panel for hornwort and anacharis.

## Not done / open
- frogbit: texture off (see above).
- Lotus uses the lanceolate leaf shape unless `?pl1` is on; the sheet is a round leaf, so the round look needs `?pl1=lotus`; not re-shot with pl1.
- whorltex not tuned (card width, density), not default.
