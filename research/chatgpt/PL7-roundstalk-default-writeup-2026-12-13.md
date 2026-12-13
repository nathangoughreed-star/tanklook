# PL7: round stalks are now the default (R369), 2026-12-13

Asked (Nathan, 12-13): "commit the new round stalks". The PL6 tapered round stalk is now ON by default. Geometry unchanged.

## What changed
- `src/scene/roundstalkFlag.ts`: `roundStalkOn()` returns true unless `?roundstalk=0|off|false` or `window.__roundStalk=false`. `?roundstalkv1` (old PL4 tube) and `window.__roundStalkV1` kept.
- `src/render/plant3d.ts`: vertex cap, leaves shorter than 60 mm (2.4 in) get a cheaper tube (4 rings, 5 sides, was 8 and 6). Bigger leaves are untouched.
- Tests: `test/plantRoundStalk.test.ts` (new default/override test; the "flag off" builds now force the flag false, the pinned flat-sheet hashes are UNCHANGED); `test/plantvariety.test.ts` (its "switch off" pins are flat-sheet stalks, so the flag is forced off there; pins unchanged). The default-on hash change is intentional and is not pinned anywhere else.
- `scripts/pl7-shots.mjs`: planted-tank pictures.

## Vertex cost (plant at 300 mm, flat / old tube / new default)
sword 10368/9760/10368, ozelot, crypt 7920/7548/7776, anubias, fern 3375/3284/3531 (unchanged by the cap). Many-small-leaf plants now: ludwigia 31940/33380/30500 (was 38852 before cap), redroot 99120/98065/87515 (was 118110), creeper 18785/19685/17885 (was 23105), frogbit 31668/28742/27202, philodendron 7505/6930/6729. Still slightly above flat: balansae +7 %, tropfern +2 %, catpalm +2 %.

## Not done
- Crypt colour fix (stalk base vs orange blade): reported only. Crypt blades are painted textures, so matching needs the texture mean, not the colour pair; I could not judge a change at these picture sizes. Needs base close-ups (pl6-shots.mjs `--base`).
- Frogbit, pothos, philodendron have leaves under 60 mm at this test size, so they also use the cheaper tube; looked fine in the tank pictures but not examined individually.
- No perf A/B run for the default.

## Verification
`vitest run` on plantRoundStalk, pl3-deterministic, plantPL1, plantvariety: pass. `npm run build` passes, 1296 KB of 1350 KB.

## Pictures (research/screens/PL7/)
`pl7-final-{desktop,mobile}-{wide,close}-{default,flat}.jpg`: planted tank (crypt, sword, fern, anubias), default vs `?roundstalk=0`, 1100 px and 412 px wide, headless Edge, tank canvas only. Differences are small at tank scale; stalks read as round and no artefacts seen.
