# Plant texture sheet requests (R331, lane PL1): for Nathan to generate, accumulating

Nothing here has been generated; no paid service was called. Format for every sheet, as for the existing ones (see
`research/plant-sheets/prompts/leaf-sheet.md` and `scripts/plant-leaves.py`): leaves on pure white, one sheet per type
named `<type>-d1.png` in `C:/Users/nreed/fish-sheets/plants/`, about 2048 px wide, then `python scripts/plant-leaves.py --types <type>`
cuts it into the atlas and `src/data/plantart/leaves.json`; the type's row in `src/art/plants.ts` gets `tex: '<type>'`.
Look-up photos: Wikimedia Commons category pages (the individual files must be picked and recorded when the sheet is made).
Priority order follows `plant-visual.md` section 3. The geometry fixes land first; a sheet is requested only where paint adds
what geometry cannot.

1. **Tiger lotus (`lotus`)**: 6 leaf looks on white, upper side top row, underside bottom row: broad round-to-oval blades, a
   notch at the stalk (a narrow wedge from rim to stalk attachment, seen in Commons Nymphaea_zenkeri_kz01.jpg), wavy toothed edge, red-brown to maroon with darker blotches and visible radiating veins (geometry for the round leaf shipped behind ?pl1 in PL2); underside purple-red with
   raised veins. A second row of 3 floating pads (green to bronze, spotted). Ref: https://commons.wikimedia.org/wiki/Category:Nymphaea_zenkeri
2. **Water lettuce (`lettuce`)**: 6 leaves, obovate fan, blunt wavy tip, 10-15 parallel ridged veins fanning from a pale spongy base,
   velvet grey-green to apple green; underside pale with the ribs. Ref: https://commons.wikimedia.org/wiki/Category:Pistia_stratiotes
   (FP1 used Pistia_stratiotes0.jpg, 20210623_Hortus_botanicus_Leiden_-_Pistia_stratiotes_v1.jpg).
3. **Hornwort (`hornwort`)**: a strip of 4 close views of a whorl-bearing stem (forked needle leaves, dark green, foxtail tip) as
   cards for a leaf-card texture. Ref: https://commons.wikimedia.org/wiki/Category:Ceratophyllum_demersum
4. **Anacharis (`anacharis`)**: 4 whorl cards, 4-5 leaves each, strap leaves 10-30 mm with a fine serrate edge, bright to mid green,
   double node at a branch. Ref: https://commons.wikimedia.org/wiki/Category:Egeria_densa
5. **Dwarf sagittaria (`sagittaria`)**: strap texture like `grass`: base, 3 middle tiles, tip; narrow ribbon blade with a faint
   midvein, mid to bright green. Ref: https://commons.wikimedia.org/wiki/Category:Sagittaria_subulata
6. **Dwarf hairgrass (`hairgrass`)**: a card of a dense tuft of needle blades on white, from the side, 3 tufts. Ref: https://commons.wikimedia.org/wiki/Category:Eleocharis_acicularis
7. **Salvinia (`salvinia`)**: 4 oval leaf pairs from above, covered in fine papillae hairs, pale green with a brown midline; 2 from
   the side, cupped. Ref: https://commons.wikimedia.org/wiki/Category:Salvinia_natans
8. **Frogbit (`frogbit`)** and **red root floater (`redroot`)**: lowest priority (FP1 geometry already close): 4 round glossy discs each
   (frogbit saturated mid green, spongy pale underside; redroot green to bronze-red cupped leaflets). Refs: Limnobium_laevigatum.JPG,
   Amazon_Frogbit.jpg (Commons), https://commons.wikimedia.org/wiki/Category:Phyllanthus_fluitans

Not verified: the category pages above were not opened one photo at a time; whoever builds a sheet records the photo URLs per
`research/species-art-method.md`.
