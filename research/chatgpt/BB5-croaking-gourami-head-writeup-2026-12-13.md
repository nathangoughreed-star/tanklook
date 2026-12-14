# BB5 / R368: croaking gourami head ("whats up with this croaking gourami texture?"), 2026-12-13

## Cause (plain words)
Not a bad texture and not a bad lip colour. Two render faults at the head, seen head-on or from above:
1. **See-through body base.** Every fin-opacity photo fish (`tailBlend`, 126 `-finop` looks) draws its body with alpha to coverage. The body paint comes from the side card, and the nose cap and chin sample the card well past the snout tip, where it is empty. The 20 px bleed in `bledTexture` does not reach, so those pixels are see-through and the dark outline hull inside the head showed through: the dark, translucent wedge between and below the eyes and the smeared chin. Proven by hiding meshes one at a time (hull hidden: patch goes pale; body hidden: all black; body alone: background visible through the face).
2. **Gap between the face layers.** The front art layer fades in on surface normal.x 0.35..0.75, so on the forehead and snout slope it is only part opaque and the (dark, averaged) body base showed through it.
The front art itself (sheet panel) is fine: pale chin, fine lip line, tan forehead. No UV pinch, no culling or sorting fault, no lip/gill layer.

## Fix (render only, this look and the sparkling gourami only)
`src/render/fish3d.ts`: `bledTexture(..., solid)` puts a coarse bled copy under the card first so the body is opaque all over with the head's own colour (`SOLID_FACE`); `FACE_RAMP` widens the front layer ramp to 0.15..0.5 for these two looks. Lesson row `solid-face-bb5` (kind render) in `research/fish-sheets/lessons.json`. No spec, art, anatomy or fishLive change.

## Species affected
- Same defect, fixed here: croaking gourami (Trichopsis vittata), sparkling gourami (Trichopsis pumila).
- Same defect, NOT changed (checked head-on): ember rasbora, CPD, dwarf rasbora. Cause is shared by every fin-opacity photo fish with a front layer (126 -finop looks); the lower-jaw patch shows on all of them, smaller on dark-chinned fish. Widening is one line (add ids to `SOLID_FACE`, or apply to all `tailBlend` fish) but changes ~126 fish heads; needs Nathan's say and a before/after sweep.

## Evidence
Pictures in `research/screens/BB5/` (before = live, after = fix; same camera): `<id>-face|face34|side|head|topz-before-after.png` for both fish. Raw shots in `shots/*bb5*`. Probe tool: `scripts/bb5-probe.mjs` (hides numbered meshes, same camera).

## Not verified
- Real photos (Commons "Trichopsis vittata.jpg" / "Trichopsis vittata 2.jpg", per FS1) were not re-opened; I compared against the sheet's own front and top panels. The fix is correctness, not a look change.
- Nathan's exact top-down screenshot camera was approximated by face/face34; a tank-camera check on live is owed.
- A faint teal eye-ring tick under the eye remains from the front art at some angles (side view too).
- Other species not shot after the change (their code path is untouched: `solid` false, no ramp override). Build passes; no vitest run.
- Not live until the queue lands and deploys.
