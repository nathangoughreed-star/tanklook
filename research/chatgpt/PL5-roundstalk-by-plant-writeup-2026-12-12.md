# PL5 (R359): `?roundstalk` plant by plant, writeup 2026-12-12

## Nathan's question
"Does it work well on some plants and not others? It looked bad on the new one we tried it on but it may just need refinement." PL4 looked at one plant (ozelot). This lane renders every petiole preset, flag off beside flag on, same camera, same seed. Pictures only; no src change, no flag default changed.

## Pictures (research/screens/PL5/, left = flat stalk / flag off, right = ?roundstalk, one row per preset)
- Side view (az 6, el 1): `pl5-side-1.jpg` (sword, ozelot, crypt, anubias, fern), `pl5-side-2.jpg` (buce, lotus, lettuce, frogbit, pothos), `pl5-side-3.jpg` (monstera, fittonia, begonia, anthurium, calathea), `pl5-side-4.jpg` (ludwigia, balansae, redroot, tropfern, creeper), `pl5-side-5.jpg` (peacelily, catpalm, philodendron).
- Three-quarter view (az 38, el 20): same grouping, `pl5-tq-1.jpg` .. `pl5-tq-5.jpg`.
- Base close-ups (bottom 45 % of the plant, where the stalks are): `pl5-base-1.jpg` (side), `pl5-baseq-1.jpg` (three-quarter) for sword, ozelot, crypt, anubias, buce, anthurium.
- Setup: dev server, one plant per tank (g40b, black background, fish removed), seed 174624431, size = geometric mean of the preset's grow range (sword 232 mm / 9 in, fern 134 mm / 5 in, etc.), zoom scaled to size, 1100x700 at 2x, headless Edge. Each cell is cropped around where the plant differs from the empty tank. Build 099864f6d (HEAD at start), flag by URL `?roundstalk=1`. Script `scripts/pl5-shots.mjs`; box data `research/screens/PL5/boxes*.json`.

## Verdict per preset (my own reading of the pictures)
| preset | verdict | why |
|---|---|---|
| sword | worse | stalks become thin dark wires; abrupt join, a bright hard-edged wedge where the blade starts (base close-up); flat version blends softly into the leaf |
| ozelot | same / slightly worse | thin dark tubes vs soft wedges; no real gain, slightly wiry |
| crypt | same / slightly better | short stalks, tube reads as a stalk instead of a flat strip; hardly visible at normal distance |
| anubias | same | short stalks, flat strips looked chunky, tubes look like sticks; neither reads better |
| fern | same | stalk almost invisible (pet 0.1) |
| buce | same | stalk hidden under leaves |
| lotus | same | long thin stalks already visible flat; tube slightly straighter |
| lettuce | same (unchanged) | floater, pet 0, geometry identical |
| frogbit | same / not visible | floater, stalk ~0.1 in, under 1 pixel; only roots show in the crop |
| pothos | same | vine, stalks tiny next to the stem |
| monstera | better | long petioles now read as distinct stems; flat version collapses into a solid fan edge-on |
| anthurium | better | same; clearly more plant-like |
| begonia | same | short stalks under red leaves |
| calathea | same / slightly better | stalks visible as stems under the blades |
| fittonia | same | tiny stalks on a leaf cloud |
| peacelily | better | long stalks read as stems side-on |
| catpalm | better | flat stalks nearly vanish side-on; tubes show |
| philodendron, creeper, ludwigia, redroot, balansae, tropfern | same | stalks too short or too thin to see |

## Pattern
Yes. It helps where the petiole is long (pet 0.4 to 0.5 of the leaf: monstera, anthurium, peacelily, catpalm, lotus a little) because a flat strip 7 % of blade width truly vanishes edge-on and a tube does not. It looks worse on short-petiole rosettes with upright narrow blades (sword, ozelot; pet 0.25 to 0.3), where the stalk is only a short wedge at the base: the 5-sided tube at 0.016 x leaf length is thin and dark, the colour jumps from the pale blade to the dark tube, and the blade start shows a hard edge. For pet below about 0.2 (fern, buce, begonia, crypt, anubias) there is nothing to see either way. Floaters and stems are unchanged in practice.

## Plausible refinements (not implemented)
- Diameter: scale by the blade's actual base width, not leaf length x stalkW, so narrow-blade rosettes get a thicker tube that meets the blade without a step (sword's blade start looks wider than the tube).
- Blend: ramp the tube radius up into a flat sheet over the last ring so the join is not a hard edge; or stretch the tube cross-section into an oval (wider facing the blade).
- Colour: do not darken the stalk (stalk colour x brightness reads near black against pale stalks); take the colour from the blade's base row.
- Enable per preset: apply only where pet >= about 0.35 (data-driven), keeping the flat stalk on sword/ozelot. This alone removes the case Nathan rejected.
- More sides or rings are not the issue; 5 sides read fine.

## Not validated
Real photos of any stalk; phone rendering; animated sway; floater stalks from above (only side and three-quarter views, roots hide them); one seed per preset (leaf angles vary by seed); sizes were mid-range, not the sizes used in a real layout; lighting as the dev scene only. Verdicts are one reviewer's eye on 480 px cells; Nathan's own look decides.

## Queue status
Branch ready, queued with the lane report.
