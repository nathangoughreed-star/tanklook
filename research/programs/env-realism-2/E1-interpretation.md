# E1 interpretation and E2 plan (Opus interpretation step, 2026-12-16, branch er2-e1)

Status: INTERPRETATION. Decisions stay with Nathan (no default, production or architecture change proposed here).
Inputs inspected directly: both E1 contact sheets, the full-size keys in `E1/keys/`, E1-results.md, E1-design.md,
strategy.md (incl. the 12-16 addendum), recon.md, consultation-1 (ChatGPT, INFO), and the five accepted targets plus the two
OURS images in the private package (outside the repo; described here in words only, by package label T1..T5).
Code read where a visible difference needed explaining (`roomLight.ts`, `build.ts` form geometry, `standModel.ts sheenQuad`,
`roomArmLoader.ts`, `viewer.ts`). baseline.md read from origin/main (E0, `61f3eda87`): A/A paired-median noise 0.00 to
0.28 ms on every scene, p95 |delta| fig1 1.5 ms, photo-60t 26.9 ms; first-tank headroom 23 KB before E1.

## 1. Honest read of E1

**What E1 shows.**
- B (`roomshader`) and C (`roomstd`) run, compile cleanly and cost within about 0.3 ms of A on fig1 / betta-bowl
  (B measurably slightly cheaper on the pair of scenes; C about +0.2 ms on fig1, not clearly outside noise). photo-60t is
  INCONCLUSIVE for both: "not resolved" is not "equal". Cold link: INCONCLUSIVE (n = 5, seconds of spread); program count is
  unchanged (23 / 74), so neither arm adds glass/transmission variants.
- Bundle: lazy chunk keeps the first tank at 1330 / 1350 KB.
- Visually, at fig1's default framing, B and C are not better than A. This is the expected result, not a failed one: E1
  deliberately held spatial light constant (AO = 1, visibility = 1), and a per-pixel normal on flat, axis-aligned boxes lit by
  one directional key plus a hemisphere yields a constant value per face. E1 tested the HOST, not the look.

**What E1 does not show.** Anything about achievable quality: no window projection, no occlusion, no reveals, no floor
specular, no glass change. It also does not show that geometry is ineffective (see bevels below) or that C is too expensive.

**Visible differences, checked one by one.**
| Difference | Real or artifact | Evidence / cause |
|---|---|---|
| photo-60t cabinet front: soft blurry light smudges on the left door and the open centre bay in A and B; crisp light outline round the centre opening and a uniform front in C | **Real, and informative.** Most likely cause (code reading, verify with `sheen` off on A): A and B keep the RR4 `sheen` path, a small shared reflection texture with Fresnel on glossy room parts (B's `rsBx` keeps it); C drops it for three's GGX on a procedural env, which on a vertical face sees nearly uniform env, so the smudge goes. C's light outline is the inner side faces of the recess catching grazing Fresnel/key with no occlusion inside the recess. | Enlarged crop of the three keys. The A/B smudge reads as dirty or fogged lacquer, not as a reflection: no reference shows anything like it. C's outline reads as construction (good) but is too bright for a recess (a real reveal's inner faces are occluded and read DARK: T2 and T5 door seams are dark hairlines). So C is closer in kind, wrong in sign until occlusion exists (E2.1). Decision: retire the sheen-texture reflection inside both arms; B needs its own analytic specular lobe from the same env/window intent C uses. |
| Wall darker in B and C | **Real.** Measured: wall mid patch A 206, B 181, C 186 (8-bit luma, untuned) = -12 % / -10 %. | Structural, as E1-results says: A's baked key is wrapped (half-Lambert), the arms' is plain N.L. Tuning (key x1.45 / x1.3) closes it to -7 % but overshoots floor and stand. A wall-only wrap or, better, a real window-light term (E2.2) is the fix; scene-wide gain is the wrong knob. |
| B greyer / cooler wall, C warmer | Real but small (hue of the hemisphere vs env share). | Not a decision factor; will be overwritten by the E2 light model. |
| Arms lose ER1's baked wall / floor gradients (albedo-only vertex colours) | Real in code, **negligible in pixels**: A's wall low vs mid 203 / 206 (1.5 %); under-stand / open-floor ratio A .467, B .473, C .473. | So the arms did not lose a visible cue; A's baked "form" was already nearly invisible on the wall. My first visual impression that A is darker under the stand was not supported by the patch numbers. |
| Contact (cast) shadow under the stand | **Identical** across arms (shared `nolight` mesh), confirmed by the ratio above. | It is the only spatial shadow in the scene and reads as a decal: one diagonal soft blob, no crease at the leg feet, no wall-floor crease. |
| Stand faces (fig1 oblique, corner) | Real, small: B and C give cleaner face-to-face contrast on legs and apron; C slightly richer edges. | The per-pixel path works; it has nothing spatial to show yet. |
| Bevel on vs off | **No visible effect at default framing** (agree with E1-results; the 45 k px diff is layout jitter). | 1-3 mm round-overs are 1-3 px and lit like the faces next to them. This is a statement about 1-3 mm round-overs, not about geometry: see section 2, item 3. |

**Bottom line.** E1 is a valid negative result for "shading model alone" and a positive result for "both hosts are viable and
cheap on the scenes that resolve". Both arms go to E2 (Nathan agreed). Neither arm is eliminated on cost: C's +0.2 ms is an
unoptimized prototype on one iGPU, photo-60t and cold link are unresolved, and C's material model only pays off on glossy
stands, floor and later glass, none of which E1 exercised.

## 2. What separates our look from the five references (ranked)

Ranked by expected visual payoff for renderer-addressable work, judged against all five (T1 glazed-opening marketing render,
T2 empty rimless tank with projected window light, T3 living-room planted tank, T4 soft-light curtains and open stand,
T5 high-key pastel product shot), with the evidence in the images.

1. **Large-scale spatially varying light on the wall and floor.** Every reference has a wall that changes across the frame:
   T2 a projected window-frame pattern crossing wall, cabinet and floor; T3 bright left, falling to a dark right wall; T4 a
   cove/curtain falloff from a bright upper band and right side to a dimmer lower centre; T1 window side bright, slatted wall in
   relative shade; even T5 (the flattest) has a soft gradient. Ours: every arm renders the wall as one flat value across the
   frame (patches within 1.5 %). This is the single most visible "CAD" cue and it is not fixable by any material model.
2. **Occlusion and contact at every junction.** References: dark crease where wall meets floor/skirting (T4, T3), a soft dark
   line where the cabinet meets the floor (T1 under the plinth, T5 under the bottom trim, T3), darkening under overhangs and
   inside reveals (T2 door gaps, T3 panel recesses, T4 inner faces of the open frame and its underside). Ours: crisp white
   skirting with no crease, leg feet with no local contact, one shared decal shadow; inside the photo-60t centre bay the
   faces are lit, not occluded.
3. **Cabinet construction geometry (reveals, seams, plinths, overhangs, trims), not micro-bevels.** References read as
   furniture because of physically sized construction features that are several mm to several cm: door and drawer seams of
   about 2-4 mm that read as dark hairlines (T2, T5), a recessed toe-kick plinth (T1, T3), framed and recessed door panels and
   drawer fronts (T3), a top with visible thickness and an overhang or a lip/handle groove (T2, T1 cut-out handle), contrasting
   top and bottom trim bands (T5), an open frame with visible rail/leg joints and inner faces (T4). Ours: fig1 is a plain flush
   table; photo-60t is a flat black box with faint gap boxes. These features are visible at default framing because they are
   occlusion features (dark lines, shadowed recesses), which is exactly why they need item 2 alongside them.
4. **Camera and presentation (separate from the renderer, but large).** References are near eye level, near frontal, longer
   focal length, with props giving depth (plants, sofa, rug, lamp, adjacent room). fig1 is high, wide-angle, looking down, with a
   flat grey person card. This alone makes fig1 read as a planner. Keep it a separate presentation column (strategy already
   says so); never let it be credited to a shading arm.
5. **Material palette and exposure.** References use pale, desaturated woods and floors and a high-key exposure with soft
   highlight rolloff; fig1 uses a saturated orange floor and mid exposure. Partly scene design, not renderer: do not tune to the
   references; do include a neutral preset and a high-key preset in the matched scenes (consultation agreed).
6. **Floor and stand specular response.** T1 and T2 show a soft reflection of the window light on a satin floor; lacquered
   or laminate fronts show broad soft highlights, never blotches. Ours: matte floor; sheen-texture smudges on gloss parts.
   This is where C's GGX + env has an advantage once the env carries the window.
7. **Glass.** References: dark green-edged thickness, bright thin rim highlights and broad reflections (T1, T2, T4). Ours: thin
   saturated teal lines. Real, but E3 scope; no new glass shader variants now (photo-60t link cost).
8. **Post / tone.** Gentle highlight compression and consistent tone on room and tank. Lowest priority; only after 1-6.

## 3. E2 plan (both arms, identical inputs, priority order)

Rules for every step: flags off by default; identical scene, camera, exposure per comparison; untuned AND documented tuned
versions; scenes fig1, photo-60t, betta-bowl for cost, plus two matched presets: "T2-like" (empty tank, window projection) and
"T4-like" (soft broad light, open-frame stand). Pictures at realistic viewport size and crops, plus one orbit strip.
Cost via the E1 `--blocks` method with A/A; anything under about 0.5 ms on fig1 is reported as unresolved unless the
per-frame alternation harness (E2.6) exists.

| # | Experiment | Flags (new, temporary) | Success criterion | Measure | Effort | Risks |
|---|---|---|---|---|---|---|
| E2.0 | Parity fixes on both arms before any comparison: wall wrap (or window term) so the wall is not -10 %; retire the sheen-texture reflection inside B and C; give B an analytic specular lobe with the same window intent as C's env (and align C's env lobe to the scene window direction) | none new (inside `roomshader` / `roomstd`) | Untuned wall, floor, stand patches within +-5 % of A at the locked view; no smudges on gloss fronts | patch luma; one sheet row | S (half a day) | Over-tuning to A; keep the E1 untuned numbers for the record |
| E2.1 | Analytic contact / occlusion on room receivers: box-proximity AO (distance to stand/cabinet boxes and legs), wall-floor crease, under-top/overhang, inside-reveal darkening; applied to the indirect term only; reconcile with the shared contact mesh (no double darkening) | `roomao` | Visible soft crease at the wall base, at leg feet and under the cabinet at default framing; reveal inner faces read dark; no halo at tank/stand edges; works on both arms with the same uniforms | patch ratios at crease vs open; frame ms per arm | M (1-2 days) | Box list must come from the built stand (editable layouts); double darkening with `contact` mesh |
| E2.2 | Window light: (a) analytic world-space window aperture mask projected onto wall / floor / stand with penumbra by distance; (b) (a) plus ONE cached light-space depth map for opaque blockers (stand, tank body), rebuilt only on edit | `roomwin`, `roomwin=shadow` | T2-like preset reads as a window pattern crossing wall, cabinet and floor, interrupted correctly by the stand/tank; T4-like preset reads as a broad soft falloff; orbit-stable (no swimming); edits update correctly | frame ms per arm and per sub-arm; cache rebuild ms on an edit; texture memory; cold link of any new program | M-L (2-4 days) | Shadow-map program adds a variant (measure cold link); stale cache after edits; acne/peter-panning on thin parts; projection direction must match the window the room shows |
| E2.3 | Cabinet construction geometry: real door/drawer reveals 3-4 mm wide x 10-18 mm deep (replacing the soft gap boxes), recessed toe-kick plinth (about 60 mm set back, 75-100 mm high) where the product has one, top thickness 18-25 mm with overhang and 2-3 mm eased edge, aprons inset 10-20 mm from leg faces, framed panels for catalogue stands that have them, trim bands where the product has them; bevel radii as a second, larger sweep (3-6 mm on tops) | `roomreveal` (bevel stays `roombevel`) | At default framing reveals read as dark hairlines >= 1.5 px and plinths as a shadowed recess, with E2.1 on; no shimmer during orbit; tri delta reported | tris, draw calls, build ms, frame ms; default and an eye-level camera | M (2-3 days; catalogue stands need per-product data) | Real product dimensions only (real-gear rule); aliasing at 1-2 px; AR/USDZ mesh counts (check only for a production candidate) |
| E2.4 | Floor / gloss response with the window: satin floor reflection of the window patch (C: env lobe; B: analytic lobe) | inside arms | Soft elongated window reflection on the floor in the T2-like preset, none on matte presets | frame ms | S-M | Reads as a puddle if too sharp; must fade with roughness |
| E2.5 | Presentation control column (not a renderer arm): eye-level camera, longer focal length, matched framing; person card hidden; same content | existing camera controls | Separates "renderer" from "camera" in Nathan's sheet | none | S | Must not be credited to an arm or flip a default |
| E2.6 | Cost points: per arm x {base, +ao, +win mask, +win shadow, +reveal}, fig1 / betta-bowl / photo-60t; cold link per full candidate (n >= 10); env PMREM upload and cache memory; edit-rebuild latency; per-frame alternation harness (build both arms in one page, toggle visibility per frame) if any decision rests on < 0.5 ms | n/a | Every cost line labelled resolved / INCONCLUSIVE against its A/A | measurement record (five items) | M | Shared machine noise; never report "no cost" from an unresolved line |
| E2.7 | Offline ceiling: the same fig1 / T2-like geometry and window in free Blender Cycles | n/a | Shows which remaining gaps are renderer limits vs scene design | render time only | M | Toolchain time; must use our geometry, not the references |

Order: E2.0 first (cheap, makes the comparison fair), then E2.1 and E2.3 together (reveals need occlusion to read),
then E2.2a, E2.2b, E2.4; E2.5 and E2.7 in parallel when a lane is free; E2.6 runs after each step lands and once on the
integrated candidates. Choose the integrated B and C candidates only after E2.2b; judge them holistically against all five.

**ChatGPT review.** Needs review: (1) the consolidated E2 plan once (ER2-PLAN, through the approved route, private images
never in public), especially E2.2b's cache/invalidation design and the cost method; (2) the result package at the
recommendation checkpoint (integrated candidates, measurement record). Does not need review: E2.0 parity fixes, E2.1 / E2.3
parameter work, E2.4, E2.5, individual measurements (routine, in-scope; one review plus one correction applies to the plan and
result, not to each step).

## 4. Lazy-load fallback (must be fixed before any production candidate)

**The actual defect (code reading).** `roomArmOn()` (`roomLight.ts`) and the floor / wall form geometry in `build.ts` test the
FLAG only, while the shading arm needs the lazily loaded hook (`setRoomArmHook`). A synchronous build with a flag on and the
chunk absent therefore gets albedo-only vertex colours (ER1 form removed) AND the default aqPatch room shading: neither A nor
B/C, a flatter third look, silently. Affected callers: `Viewer.buildNow()` (used by `ar.ts`), `thumbnail()` and the report
picture if they build before the frame loop's gate has run, `preview3d`, and `exportUSDZ` (async, but does not wait for the
chunk). The frame loop is already safe (it holds the build until `armsReady()`).

**Proposed approach.**
1. One predicate: `roomArmActive() = (FX.roomshader || FX.roomstd) && armsReady()`; use it in `roomArmOn`, the form
   geometry, `formColors` and `applyLighting`. A build without the chunk is then exactly A (an honest fallback), never a hybrid.
2. Record the arm on the built tank (`vp.roomArm = 'A' | 'B' | 'C'`) and mark the build stale when wanted != built, so the
   next frame rebuilds once the chunk is in.
3. Async entry points await the chunk: `exportUSDZ`, report picture and any saved-tank thumbnail path call
   `await loadArms()` (no-op when off) and then `buildNow()`. Where an API must stay synchronous (`thumbnail()`), accept the
   A fallback and say so in code; for a production candidate, prefetch the chunk at boot when the persisted setting has an arm
   on, after the first usable tank (not on the first-tank critical path).
4. Tests: a unit test that a build with the flag on and no hook produces A's vertex colours and `roomArm === 'A'`; one with
   the hook produces the arm; an export test that waits for the chunk.
5. Failure path: if the chunk fails to load, stay on A, log once, and do not loop rebuilds.
Effort: small (half a day plus tests). Not needed for exploratory sheets (vf-shots preloads), required before any candidate
is proposed for production.

## 5. Still unmeasured

Iris Xe, Apple M1, any phone, other browsers, the NVIDIA GPU, windowed vsync; first interaction; memory (env PMREM upload,
future cache maps); cold link with any shadow-map program; photo-60t frame cost at any resolution that resolves; C with bevel
(shot, not timed); tuned arms' cold link; edit-rebuild latency; two-tank compare view (shared foot y); AR / USDZ with an arm on
(read only); orbit and light-change behaviour of B / C; any holistic comparison to the five references (none was attempted in
E1; this document is the first written one, by eye, not measured).

## 6. What Nathan should see at the next checkpoint (one sheet)

One sheet, realistic viewport size plus crops: rows = fig1 default camera, fig1 eye-level (presentation control, labelled),
photo-60t front, T2-like empty tank with window, T4-like soft preset with open frame stand; columns = A today, B integrated
(E2.0-E2.4), C integrated, Blender ceiling if E2.7 is done. Under each column one line: frame ms vs A with A/A
(resolved / INCONCLUSIVE), cold link, first-tank KB, cache memory and rebuild ms. Plus one short orbit clip per integrated
candidate (window light and occlusion must hold while orbiting) and the five references named alongside for his own
comparison (kept private). Ask him one question: which column, if either, is a substantial step toward the references,
and whether the presentation column changes his read.

## Summary for the ER2-INV-1 independent review brief (questions on interpreting E1, distinct from the plan review)

1. Is "no visible gain at default framing" correctly attributed to E1 holding spatial light constant (AO = 1, visibility = 1), or is there evidence the arms themselves are weaker hosts?
2. Are the cost lines correctly classified: B slightly cheaper (fig1 + betta, consistent sign), C about +0.2 ms fig1 unresolved, photo-60t and cold link INCONCLUSIVE, none establishing equivalence?
3. Is retaining both arms justified given C's only visible E1 advantage is crisper reveal edges and absence of sheen smudges?
4. Is the photo-60t cabinet difference (A/B soft smudges from the RR4 sheen texture vs C's crisp, too-bright recess outline) correctly diagnosed, and is "retire the sheen texture inside the arms" the right inference?
5. Is the wall deficit (-12 % B, -10 % C) structural (no wrap) as claimed, and is scene-wide tuning the wrong correction?
6. Does the bevel result support only "1-3 mm round-overs are invisible at default framing", and is the move to physically sized reveals, plinths and overhangs the right geometry test?
7. Is the ranked gap list (spatial light, occlusion, construction geometry, camera, palette, floor specular, glass, post) consistent with T1-T5?
8. Is anything in the E1 measurement record (one iGPU, shared machine, n = 5 cold, uncontrolled CPU load) disqualifying for the conclusions drawn?
9. Is the lazy-load hybrid-fallback diagnosis correct and the single-predicate fix sufficient before a production candidate?
10. What E1 evidence, if any, should have been collected but was not, before E2 starts?
