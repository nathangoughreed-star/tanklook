# Eval 5: visual quality (2026-11-29)

This was a Sonnet subagent run, about 120k tokens. The agent's own report file was never written, so this is its final summary, saved by the parent chat. Screenshots 01-05 are in this folder.

## Grades
| Element | Grade | Why |
|---|---|---|
| Default scene (first frame) | D | Boots into a flat grey void with an empty black-rimmed tank, a heater and ONE angelfish. |
| Room / tank realism | C- | No light spill from the tank and no contact shadows ("fish tank in SketchUp"). |
| Water / light | C | |
| Plants | B | Vivid and dense, but orange and lime show up close. |
| Hardscape | C+ | Gravel is fine. The purple-blob reef rock is the worst object in the product. |
| Fish shape | B | The angelfish close-up is the best asset and hits the "neither cartoon nor photo" target. |
| Schooling | B- | Not verified. |
| Style coherence | C+ | Four visual dialects in one frame. |
| Frame feel | B | Not measured. |
| Phone-size layout | B | |

The good scenes (Planted community, Reef, Iwagumi) are hidden behind New > Example tanks or Discover > Whole tank.

## Top 3 fixes for first impression
1. Boot into a finished, lit example, with Start blank one click away. This needs no render work and makes the biggest difference.
2. Plan RR stages 1-2: the tank as a light source (spill), plus contact shadows in the room.
3. Real hard cast shadows for hardscape, and a better reef rock (R191 / R192).

## Diminishing returns
- Fish model and pattern polish: it already beats the competitor, and most fish show as specks of 20-40 px.
- Plant leaf geometry.
- Gear models.
- Glass-film shaders.

## vs Aquascaper Studio
They win on staging: a crisp key light and shadows, an atmospheric empty state, and a coherent low-poly language. We win on asset realism, content breadth and schooling. Staging is the cheaper gap to close.

## Caveats and side finding
- The shared browser pane kept resizing and screenshots failed, so frame rate and motion were not measured.
- The agent couldn't place items in the Aquascaper builder. It saw only the empty builder and the marketing page, not an equal-scene comparison.
- Shots 03 and 04 are at a ~560x420 viewport, which doubles as the phone check.
- Trust bug: after switching to saltwater, Discover > Whole tank offered "Saltwater tank: Neon tetra".
