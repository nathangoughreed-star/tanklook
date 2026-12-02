# FP1 (R276): floating plant leaves

Nathan 2026-12-02: "these floating plants look rather geometric". Cause: water lettuce drawn as 8x7-vertex flat blades in one
pale green; frogbit as 4x7 hexagonal discs; salvinia / redroot 2x4. Fix in `src/art/plants.ts` (leaf params only; no new assets).

Strip: `before-after-strip.png`; close-up: `after-close.png`.

## Photos viewed (2026-12-02, in the browser pane) and what they changed
`photos-vs-render.png` puts the photos beside our render.
- Water lettuce: https://commons.wikimedia.org/wiki/File:Pistia_stratiotes0.jpg (dewy close-up) and
  https://commons.wikimedia.org/wiki/File:20210623_Hortus_botanicus_Leiden_-_Pistia_stratiotes_v1.jpg (botanic garden bed).
  Look: saturated apple green to blue-grey green (NOT pale), fan-shaped leaves with a wavy blunt rim, strongly cupped and
  upright, fine parallel ridges, paler midrib, tight rosette. First pass was too pale and too flat; colours deepened and
  saturated (the old pale `under` colour had been showing), fold 0.3 -> 0.95.
- Amazon frogbit: https://commons.wikimedia.org/wiki/File:Limnobium_laevigatum.JPG and https://commons.wikimedia.org/wiki/File:Amazon_Frogbit.jpg.
  Look: smooth, nearly circular, flat discs, saturated mid green, NO visible veins, a few tipped up; green stalks.
  First pass added veins and a rim, which the photos do not show: removed, fold 0.12, mesh 8x11 for a round outline, stalk green.
- Written sources that agree: UF/IFAS https://plant-directory.ifas.ufl.edu/site/assets/files/1181/pisstra.pdf , UMN https://extension.umn.edu/invasive-species/water-lettuce ,
  Qld https://era.dpi.qld.gov.au/id/eprint/15803/1/amazon-frogbit-risk-assessment.pdf

## Frame cost (alternate A/B, scene of 6 floater patches, 4 ft tank, 3 builds each, forced draws with GPU sync)
Old params 12.1 ms median (13.4 mean); new 10.9 ms median (14.8 mean): inside the machine's noise (the shared PC swings 10-24 ms).
Triangles 1.80 M -> 2.14 M (+19 % in this all-floater scene). A first draft with finer meshes cost 3.2 M and was cut back (lettuce seg 9x9, frogbit 6x9).
