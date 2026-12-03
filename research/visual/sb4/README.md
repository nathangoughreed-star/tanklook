# SB4 (R277): sands as grains, and the surface-to-cross-section seam

Strip: `strip-before-after.png` (white, black, aragonite x cross-section, 3/4, top; before | after). Shots: `scripts/sb2-shots.mjs`, strip: `scripts/sb4-strip.py`.
`window.__SB2.n = 1` restores the pre-SB4 sand (painted blobs, flat skirt) as well as SB3's gravel.

## Reference photos (looked at, written look)
- White silica: https://commons.wikimedia.org/wiki/File:Sand_from_Wijk_aan_Zee,_the_Netherlands.jpg and https://commons.wikimedia.org/wiki/File:AreiaEZ.jpg
  Translucent grey-white angular grains, about one in six amber/tan, a few dark mineral grains, the odd cream shell flake; glassy sparkle.
- Aragonite (ooids): https://commons.wikimedia.org/wiki/File:Ooids,_Joulter_Cays,_Bahamas.jpg
  Smooth, rounded, uniform creamy-white grains, satin, a few tiny sharp glints, warm brown shadows in the pits between grains.
- Black volcanic sand: https://commons.wikimedia.org/wiki/File:Sand_from_Punaluu,_Hawaii,_US.jpg
  Near-black glassy angular grains, sparse bright specular glints, a few brown / olive grains.
  (Only one usable macro for black; the second Punaluu file is a landscape. Add one if wanted.)

## What changed
- `render/textures.ts sandGrains`: the sand tile drawn as lit grains (per-type look table SAND_LOOK) instead of blobs plus dots.
- `render/build.ts sandSheen`: per-grain glints in the ground shader (hashed 0.5 mm cells, random facet normal, fades under one pixel), plus a faint satin for ooids.
- Seam: the sand skirt (cross-section) had a flat vertical normal (about half the top's light: a colour jump at the rim), a 40 % floor darkening, and its top edge on the smooth ground a hair below the top mesh (a dark line). Now an up-tilted normal, 22 % darkening, top edge on the mesh's own triangles.
- Not touched: coral/terrarium share the grain path but were not reviewed against photos; the faint vertical band in the skirt is the existing anti-tiling noise (render/lighting.ts AQ_MAP).
