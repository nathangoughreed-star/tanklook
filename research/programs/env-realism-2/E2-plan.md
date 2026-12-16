# E2 plan: spatial light, occlusion and construction on both room arms (OBJ-env-realism-2)

Status: PLAN for independent plan review ER2-PLAN-1 (2026-12-16, Opus planning step, branch er2-e1). Nothing here is built,
queued or authorized beyond the existing bounded-exploration scope. Decisions (defaults, architecture, budgets, visual
acceptance) stay with Nathan. Purpose of ER2-PLAN-1: assess this technical direction. It is not a re-interpretation of E1
(that was ER2-INV-1).

## 0. Context the reviewer needs (self-contained)

- **Arms.** A = today's default room path: every room part is a `MeshBasicMaterial` patched by the shared aquarium patch
  (`aqPatch`); room "form" (window key, fill, foot darkening) is baked into vertex colours at build time (wrapped/half-Lambert
  key). B = `roomshader`: same `MeshBasicMaterial`, a small dedicated room patch with a per-pixel normal, hemisphere fill and
  one directional key (`rsB`, `rsBx` for gloss parts). C = `roomstd`: room-only stock `MeshStandardMaterial` (three.js 0.170),
  one shared 128x64 procedural env (PMREM-prefiltered once), the same key/hemisphere injected into three's light model, no
  scene lights (`rsS`). B and C live in one lazy chunk (`roomShader`, 3.6 KB gzip); first-tank bundle 1330-1331 of 1350 KB.
- **E1 result.** Both arms run cleanly; at matched light parameters neither looks better than A, which is expected: E1 held
  spatial light constant (AO = 1, visibility = 1), and a per-pixel normal on flat axis-aligned boxes under one directional key
  gives one value per face. Warm GPU (Intel Arc Pro iGPU, headless Edge, 3 runs x 24 paired 10-frame blocks): B -0.34 ms fig1,
  -0.17 ms betta-bowl (consistent sign); C +0.24 ms fig1 (unresolved), +0.04 betta; photo-60t INCONCLUSIVE for both.
  **Cold: the first cold run was invalid** (the flag never reached the page; every "arm" was A). Valid re-run, fig1 only, n = 3,
  with a positive arm-activation check: programs at first frame A 23, B 23, B+bevel 23, **C 25**; first-frame times unresolved
  (shared machine, 1-2 s spread); photo-60t cold has no valid data. Timing has not been re-confirmed on a clean pushed tree
  (`er2/e1-code` at `ea33c3089`).
- **Visible E1 findings carried forward.** Wall 10-12 % darker in B/C than A (A's key is wrapped; contribution not isolated);
  RR4 "sheen" reflection texture makes soft smudges on photo-60t's gloss cabinet in A and B (plausible cause, not isolated);
  C shows a crisp but too-bright outline inside the cabinet recess (no occlusion); 1-3 mm bevels invisible at default framing.
  The only spatial shadow in every arm is one shared contact-shadow decal mesh under the stand.
- **Gap ranking vs the five accepted references** (private; described in words): (1) large-scale spatially varying light on
  wall and floor (window patterns, side falloff); (2) occlusion and contact at every junction (wall-floor crease, under
  plinths/overhangs, inside reveals, leg feet); (3) physically sized cabinet construction (2-4 mm seams, toe-kick plinth, top
  thickness/overhang, framed panels, inner faces of open frames); (4) camera/presentation (separate variable); (5) palette and
  exposure (scene design); (6) floor/stand specular of the window; (7) glass (E3); (8) tone.
- **Existing infrastructure E2 reuses.** `castPass.ts` (lane SH1): a cached depth-texture pass for in-tank cast shadows, one
  map per view slot reused across rebuilds, keyed on a viewer build/patch generation counter, never redrawn on orbit, with a
  pass counter for tests. `roomArmChoice.ts` (`c6fdab595`): one build-scoped arm choice; a build without the chunk is complete A;
  the built scene is tagged `userData.roomArm`; awaiting capture forms exist.

## 1. Goal and non-goals

**Goal.** Establish the achievable room-rendering quality of B and C once both receive the same spatial inputs (occlusion,
window light, construction geometry, matched specular), measure what that costs, and bring Nathan one sheet on which he can
judge whether either integrated candidate is a substantial step toward the references.

**Non-goals.** No default flip; no production change; no architectural replacement (the aquarium path, `aqPatch`, fish,
plants, water and glass are untouched); no screen-space AO/SSR or mandatory post chain; no pre-rendered backdrops; no paid
services or assets; no first-tank budget exception (1350 KB stands; all E2 code goes in the lazy arm chunk); no tier or device
claims; no glass work (E3). Both B and C are carried through; A is the control in every comparison; neither arm is eliminated
on unoptimized-prototype cost alone.

## 2. Design principles (apply to every step)

1. **One light intent, two hosts.** A single `RoomLightIntent` object (new, `src/render/roomLightIntent.ts`) holds world-space
   data computed once per build: window aperture rectangle(s) with mullion layout, sun direction and angular size, sky
   colour/strength through the window, receiver planes (wall(s), floor), and up to 8 occluder boxes taken from the BUILT stand,
   cabinet, tank body and hood (world AABB or oriented box, with a transmission factor: tank body glass ~0.8, wood 0). B and C
   read identical uniforms; only the BRDF differs. The key direction (`ROOM_KEY`) is derived from the window, not set apart.
2. **Separation of terms.** AO multiplies indirect (hemisphere/env) only; window visibility multiplies the direct sun term only;
   nothing is darkened twice. The shared contact-shadow decal mesh is disabled inside an arm when `roomao` is on (its job moves
   into the receiver term), and kept in A.
3. **Uniform-gated features, one program per arm.** Each E2 feature compiles into the arm program under ONE define set and is
   switched by a strength uniform (0..1). This keeps the program count at E1's (B 2 room programs, C 1) instead of 2^n flag
   combinations, and makes per-frame A/B of a feature possible (same program, alternate the uniform). Compile cost of the
   larger program is measured separately (cold). Exception: the shadow-map sub-arm (E2.4c) adds a depth program.
4. **Flags off by default, build-scoped.** New temporary keys `roomao`, `roomreveal`, `roomwin` (`=mask|box|shadow`),
   `roomspec`; they act only when an arm resolves (`buildArm() !== 'cur'`), except `roomreveal` (geometry, also valid on A as an
   isolation). Two scene presets for judging: **T2-like** (empty rimless tank, light cabinet, low sun through a mullioned window
   projecting onto wall, cabinet and floor) and **T4-like** (broad soft window light, no hard sun, open-frame stand); plus fig1,
   photo-60t, betta-bowl for cost. Presets are scene JSON under `research/visual/er2-e2/scenes/`, not defaults.
5. **Untuned and documented-tuned** versions of each arm at every checkpoint (tuning values recorded, as in E1).

## 3. Experiment ladder (priority order)

Shared measurement method is in section 4; gates are fixed here BEFORE any result. "Resolved" and "INCONCLUSIVE" are as in 4.2.

### E2.0 Measurement foundation (before any feature is judged on cost)
- **Build.** (a) Feature-level per-frame alternation in `scripts/vf-shots.mjs`: within one built arm, alternate a feature's
  strength uniform 0/1 every frame, GPU timer query per frame, A/A = 0/0 interleaved. (b) Arm-level alternation: build arm X
  and arm Y into the two existing view slots (compare-view infrastructure), render only one slot per frame, alternate per
  frame; fall back to E1's blocks (rotated order, A/A) if the slots cannot be made identical. Fix the known shared-floor-y
  uniform (`uRsFoot`, last built floor wins) by moving per-scene room uniforms to `onBeforeRender` per scene. (c) First
  interaction: time from a synthetic pointer-down/orbit (and a stand-size edit) to the next presented frame, cold and warm.
  (d) Memory ledger: `renderer.info.memory` plus computed bytes for every texture/render target E2 creates. (e) Feature
  activation probe: `__rsu.active` reports built arm and nonzero feature strengths; the cold check fails unless they match the
  requested set (extends the existing `er2-e1-armcheck.mjs`). (f) Re-run E1 timing (A, A/A, B, C on fig1 and betta-bowl) on the
  clean pushed tree when the GPU is free; this becomes E2's cost baseline.
- **Files.** `scripts/vf-shots.mjs`, `scripts/cold-ab.mjs`, `scripts/er2-e1-armcheck.mjs` (generalize), `src/render/viewer.ts`
  (dev handles only), `src/render/roomShader.ts` (`__rsu.active`).
- **Cost model.** Harness only; zero product cost.
- **Gate.** Per-frame A/A on fig1 has a 95th-percentile |paired median delta| <= 0.15 ms over 3 runs (vs blocks' ~0.4 ms).
  If not reached, every sub-0.5 ms line stays INCONCLUSIVE and the plan says so; nothing waits on it.
- **Risk / fallback.** Per-frame alternation of two scenes may thrash caches and bias toward neither or both; check with an
  A/A of two identical A scenes in the two slots. If biased, keep blocks.

### E2.1 Parity and isolation (cheap; makes the comparison fair)
- **Build.** (a) Isolation sheet first (ER2-INV-1 items 4, 5): A and B with `sheen` on/off; C with env intensity 0 / default;
  wall-only wrap on/off; floor and stand patches as controls. (b) Then: retire the sheen-texture reflection inside B and C
  (A keeps it); B gets a small analytic specular lobe (Blinn-Phong or GGX-lite, F0 0.04, roughness by part kind as in C)
  toward the window direction; C's procedural env gets its bright lobe aligned to the same window rectangle; a wrap term
  (half-Lambert equivalent, wrap ~0.45 as A) on wall diffuse only in both arms, to be superseded by the window sky term in E2.4.
- **Flags.** none new (inside `roomshader` / `roomstd`).
- **Files.** `src/render/roomShader.ts`, `src/render/standModel.ts` (`sheenQuad` skip under an arm), `src/render/roomLight.ts`.
- **Cost model.** B +~10 ALU on gloss parts; C unchanged; draw calls -1 per gloss part where a sheen quad is skipped; no
  texture; no program change.
- **Gates.** Untuned wall, floor and stand patches within +/-5 % of A at the locked fig1 view; no smudge visible on photo-60t
  gloss fronts at 1:1 crop; the isolation sheet attributes the wall deficit and the smudges to named terms (or says it cannot).
- **Risk / fallback.** Over-matching A; the E1 untuned numbers stay on record. If sheen is not the smudge cause, keep it and
  record the actual cause before E2.4 adds specular.

### E2.2 Analytic receiver occlusion (`roomao`), run together with E2.3
- **Build.** Per-fragment occlusion of indirect light on wall, floor and stand faces from the intent's box list: for each box,
  a closed-form occlusion of a box over a receiving plane (sum of per-face solid-angle/cosine terms, or the cheaper
  distance-to-box falloff `1 - k * smoothstep(r, 0, d)` with r tied to box height), multiplicative over boxes; a wall-floor
  crease term (distance to the joint line, radius ~60-100 mm); under-top/overhang term on stand faces below a top that
  overhangs; inside-reveal darkening by depth into the recess (from E2.3's reveal geometry: a per-vertex "cavity depth"
  attribute written at build, no runtime cost beyond one varying). Leg feet are boxes in the list.
- **Files.** new `src/render/roomLightIntent.ts`; `roomShader.ts`; `build.ts` (collect boxes from the built stand/cabinet/tank,
  disable contact decal under `roomao`); `standModel.ts` (cavity attribute); tests `test/er2-e2-intent.test.ts`.
- **Cost model.** 0 draw calls; 0 textures; programs unchanged (uniform-gated); ALU ~8 boxes x ~15 ops per fragment on room
  pixels only; build +<1 ms for the box list.
- **Gates (visual).** At default fig1 framing: luma within 30 mm of the wall-floor joint <= 0.85 x open wall at 300 mm (A is
  ~1.0); floor at a leg foot <= 0.8 x floor 200 mm away; photo-60t recess inner faces darker than the door face (sign fixed
  vs C in E1); no halo where the tank meets the stand. **Gates (cost).** Feature delta <= +0.3 ms warm median on fig1 and
  betta-bowl, resolved or bounded by the per-frame A/A; p95 not outside the A/A p95 band.
- **Risk / fallback.** Box list must follow editable layouts and catalogue stands (round tables and frame tubes are not
  boxes: approximate by bounding boxes, flag the error); double darkening with the decal (disabled under `roomao`);
  non-box furniture shows wrong crease shapes: fall back to the decal for those parts.

### E2.3 Construction geometry (`roomreveal`; bevels stay `roombevel`)
- **Build.** Replace soft gap boxes with real door/drawer reveals 3-4 mm wide x 10-18 mm deep; recessed toe-kick plinth
  (~60 mm set back, 75-100 mm high) where the product has one; top thickness 18-25 mm with overhang and a 2-3 mm eased edge;
  aprons inset 10-20 mm from leg faces; framed panels and trim bands only for catalogue stands whose real product has them
  (real-gear rule: real dimensions, real colours); a second, larger bevel sweep (3-6 mm on tops).
- **Files.** `src/render/standModel.ts`, `src/render/build.ts`, `src/render/roomBevel.ts`, stand catalogue data (per-product
  fields; path confirmed in the lane), tests for tri counts and dimensions.
- **Cost model.** Triangles +2-10 k per stand; draw calls unchanged if merged as today; build ms reported; first-tank bytes
  +<1 KB (geometry code) or in the lazy chunk if it only applies under an arm.
- **Gates.** With E2.2 on: reveals read as dark lines >= 1.5 px at default framing and an eye-level camera; plinth reads as a
  shadowed recess; no shimmer on the orbit strip at DPR 1; also shown on A (isolates geometry from shading).
- **Risk / fallback.** 1-2 px aliasing (fallback: widen to the real maximum, never invent); per-product data effort (start
  with the two stands in fig1 and photo-60t plus one open-frame stand); USDZ triangle counts (checked only for a production
  candidate).

### E2.4 Window light (`roomwin`), three sub-arms in increasing cost
- **E2.4a `mask`: analytic window light, no blockers.** Two terms from the intent's window rectangle: (1) sun patch: for
  receiver point P, intersect the ray P + t*sunDir with the window plane, evaluate an analytic aperture/mullion mask (2D
  rectangle SDFs), penumbra width = distance(P, window plane) x sun angular size (~0.5-1 deg; wider for an "overcast" preset);
  (2) sky through the window: closed-form irradiance of the window rectangle as a Lambertian area light (four-edge polygon
  form factor), which gives the broad side falloff of the soft references and replaces E2.1's wall wrap. Window placement
  is off-screen (side wall or behind camera) and fixed per preset; the room shows no window object unless a scene has one.
- **E2.4b `box`: analytic blockers.** Same, plus ray-vs-box tests of the sun ray against the <= 8 intent boxes, soft edge by
  blocker-to-receiver distance (PCSS-like estimate from the ray parameter), tank box with transmission ~0.8 and a mild tint.
  No texture, no cache, nothing to invalidate; exact for box furniture.
- **E2.4c `shadow`: cached light-space depth map.** Only if E2.4b leaves a visible defect (non-box blockers: plants in the
  tank, hood, gear, round or tube stands). Design mirrors `castPass.ts`: one map per view slot reused across rebuilds;
  orthographic camera along sunDir fitted to the receivers' lit region; casters = room opaque parts + tank body (+ optional
  in-tank plants at reduced opacity); key = build/patch generation + intent hash + resolution; redrawn only when the key
  changes, never on orbit (pass counter asserted in tests); during a drag edit the analytic box term is used and the map is
  redrawn once after release (debounced ~150 ms); 5x5 PCF or a two-tap blocker search for softness; slope-scaled bias and
  normal offset for thin parts.
- **Files.** `roomLightIntent.ts`, `roomShader.ts`, new `src/render/roomWinPass.ts` (c only), `viewer.ts` (generation key,
  slot), `fx.ts` / `fxPrefs.ts` (flag), preset scenes, tests (`roomWinPass` redraw counter, key invalidation).
- **Cost model.** a, b: 0 draw calls, 0 texture memory, programs unchanged; ALU per room fragment (a ~40 ops, b +8 boxes x
  ~20). c: +1 depth program (cold), +N caster draw calls ONLY on rebuild (N ~ 5-40), depth texture 1024^2 x 4 B = 4 MiB at
  Full, 512^2 = 1 MiB lighter levels (plus colour RT if the platform needs one); rebuild ms measured (expected a few ms).
- **Gates (visual).** T2-like: a window pattern with mullions crosses wall, cabinet front and floor, interrupted by the
  stand/tank where geometry blocks it, penumbra visibly wider on the far receiver; T4-like: broad soft falloff across the
  wall with no hard pattern; the pattern stays fixed in world space on the orbit strip (no swimming); a stand-size edit moves
  the shadow correctly within one frame of release. **Gates (cost).** a or b: <= +0.5 ms warm median per arm on fig1 and
  betta-bowl. c: per-frame <= +0.3 ms beyond b; rebuild <= 16 ms GPU+CPU on Arc at 1024^2; 0 redraws during a 10 s orbit;
  +1 program only; texture memory <= 4 MiB at Full.
- **Risk / fallback.** Pattern direction must match any window the room shows; stale cache after edits (key includes the
  generation counter; test rapid toggles and two-slot compare); acne / peter-panning on 18 mm parts; the tank's real optical
  effect on the projected light is approximated, not simulated. If c's cold program or memory fails its gate, b is the
  candidate and c is reported as measured-and-not-needed or measured-and-too-costly.

### E2.5 Floor and stand specular of the window (`roomspec`)
- **Build.** C: the env's window lobe (aligned in E2.1) carries the reflection; no extra term unless the sheet shows it too
  blurred, then the same analytic rectangle test as B. B: evaluate the reflected view ray from floor/gloss fronts against the window rectangle (same mask as
  E2.4a, roughness-widened), scaled by Fresnel (F0 0.04) and by roughness fade so matte presets show none.
- **Files.** `roomShader.ts`, preset scenes. **Cost model.** B +~25 ALU on floor/gloss fragments; C ~0; no texture.
- **Gates.** T2-like satin floor shows a soft elongated window reflection; matte presets show none; no "puddle" (highlight
  contrast <= 1.5 x surrounding floor at roughness 0.45); <= +0.2 ms.
- **Risk.** Too-sharp reflection; must fade with roughness; must not double the env lobe in C.

### E2.6 Integrated candidates and cost points
- **Build.** B* = B + E2.1-E2.5 (best of 2.4 a/b/c), C* = same on C; untuned and tuned each. Cost points per arm x {base,
  +ao, +win (a/b/c), +reveal, +spec, all}, on fig1, betta-bowl, photo-60t; cold per full candidate (n >= 10, activation
  check, fig1 AND photo-60t); first interaction; memory; edit-rebuild latency.
- **Gates (integrated, on Arc iGPU, exploration only, not tier eligibility).** Warm median <= +1.0 ms vs A on fig1 and
  betta-bowl (resolved or bounded); p95 delta within the A/A p95 band; photo-60t reported, any line under its A/A band
  INCONCLUSIVE; cold programs <= E1 + 1 per arm on fig1 (B <= 24, C <= 26) and photo-60t cold not worse than A beyond its
  A/A spread (or INCONCLUSIVE, stated); first-tank bundle <= 1331 + 1 KB with all E2 code lazy; extra GPU memory <= 4 MiB
  at Full; first interaction not worse than A beyond its A/A spread.

### E2.7 Presentation control column (not a renderer arm)
Eye-level camera, longer focal length, matched framing, person card hidden, same content, shown for A, B*, C*. Never credited
to an arm; changes no default. Cost: none.

### E2.8 Offline ceiling (optional, parallel when a lane is free)
The same fig1 and T2-like geometry, materials and window in free Blender Cycles (our exported geometry, not the references).
Shows which remaining gaps are renderer limits vs scene design. Output: two stills and render time. No toolchain spend.

**Order.** E2.0 (a, e, f first) -> E2.1 -> E2.2 + E2.3 together (reveals need occlusion to read) -> E2.4a -> E2.4b ->
E2.4c only if b leaves a visible defect -> E2.5 -> E2.6; E2.7 and E2.8 in parallel. Each step lands on the experiment
branch with its pictures and cost line before the next one is judged.

**Stop / dead-end rules (set now).** (1) If after E2.2-E2.4b neither B* nor C* shows a visible step on the T2-like and fig1
rows at default framing (lane self-check against the gates, then Nathan's sheet), and E2.8 with our geometry also reads
CAD-like, the limiter is scene design and presentation, not the shading host: stop the ladder, report that. (2) If an arm
cannot meet the integrated cost gate and its visual advantage over the other arm is nil on the sheet, report it as
dominated (not eliminated by decree; Nathan decides). (3) If the analytic terms look right in stills but swim or pop on the
orbit strip, stop before E2.5 and fix that first.

## 4. Evidence standard and what stays unmeasured

4.1 **Method.** Warm GPU: per-frame alternation where E2.0 makes it valid, else paired alternating 10-frame blocks, 24 pairs
x 3 runs, set order rotated between runs, which side goes first alternating per round, an A/A control in every run, first
frames after each rebuild discarded, timer-query samples with disjoint flag discarded. Report per-run p50 and p95 per arm
and the pooled paired median with a bootstrap interval over runs (not frames). Cold: fresh profile per load, `dist` build,
n >= 10 per arm per scene, arms interleaved, positive activation check (chunk fetched + `__rsu.active` matches), program
count, GL ms, first frame; compile and first-frame reported separately. Every run records commit SHA (pushed), scene, size
1187x870 DPR 1, fx set, hardware, browser version, power plan, CPU load log for the whole window (not part of it), and other
GPU users on the machine. Raw JSON committed under `research/programs/env-realism-2/E2/data/` with the exact scripts.
4.2 **Classification.** A cost line is **resolved** when the pooled paired median lies outside the A/A 95th-percentile band of
the same capture AND has the same sign in all runs; otherwise **INCONCLUSIVE** (never "no cost"). A gate is passed when the
upper bound of the bootstrap interval is under the gate; failed when the lower bound is over it; otherwise open.
4.3 **Visual evidence.** Registered crops from one camera per row, features toggled one at a time (spatial light independent
of host), patch luma numbers for each gate, an orbit strip per integrated candidate, and a lighting-edit and stand-edit clip.
4.4 **Unmeasured, stated on every sheet.** Intel Iris Xe, Apple M1, any phone (iOS / Android), Safari and Firefox, the NVIDIA
GPU, windowed vsync, DPR 2+, sustained 10-15 min sessions and thermal state, context loss. Arc iGPU numbers decide nothing
about tiers or device eligibility.

## 5. AR / USDZ, thumbnails and exports

- **Arm choice.** All E2 features hang off the build-scoped arm (`roomArmChoice.ts`): a build that resolves to A has no E2
  shading feature; a capture taken before the chunk is in is complete A (honest), the awaiting forms (`thumbnailReady`,
  `reportShotReady`, `exportPNG`) get the arm. E2 adds to the scene tag: `userData.roomFx` (feature set and window-pass key),
  so a later lighting pass cannot mix feature sets.
- **Shadow-map cache (E2.4c) and captures.** A synchronous capture must not read a stale or empty map: the capture path
  redraws the map synchronously if its key is stale (cost = one rebuild, measured), or uses the analytic box term. Thumbnail
  and report renders reuse the slot's map only when the key matches.
- **AR.** The room (wall, floor, stand dressing per `ar.ts roomObjects`) is hidden in AR; window and AO terms are room-only
  shader terms, so AR is unaffected. The arm/feature tag survives the AR rebuild path (already covered by the scene tag).
- **USDZ.** Shader terms (AO, window, specular) are not exported; USDZ shows albedo-only stands under an arm (already known,
  flatter than in-app). Reveal/plinth geometry IS exported (triangle count checked). Both are verified only for a production
  candidate, by test, not by reading.
- **Two-tank compare.** Per-slot maps and per-scene uniforms (E2.0b fix) so the two slots never share a floor height or
  window key.

## 6. Checkpoint sheet Nathan judges (one sheet)

Realistic viewport size plus crops. **Rows:** fig1 default camera; fig1 eye-level (presentation control, labelled); photo-60t
front; T2-like empty tank with window; T4-like soft preset with open-frame stand. **Columns:** A today; B* integrated;
C* integrated (each untuned, tuned on a second sheet); Blender ceiling if E2.8 is done. Under each column one line: warm ms vs
A with its A/A (resolved / INCONCLUSIVE), cold programs and first frame, first-tank KB, extra GPU memory, edit-rebuild ms.
Plus one orbit clip per integrated candidate and the five references named alongside (private, not in the repo). One
question for Nathan: which column, if either, is a substantial step toward the references, and does the presentation row
change his read.

## 7. Questions for the plan reviewer (ER2-PLAN-1)

1. **Occlusion method.** Is per-fragment analytic box occlusion from the built stand's box list (plus crease and cavity
   attribute) the right first method, versus an edit-time CPU/GPU-baked small receiver AO texture (128-256 px per receiver)
   that both arms and even A could sample? Which fails first on editable, non-box furniture?
2. **Window light.** Is the two-term model (analytic aperture mask for the sun patch + closed-form rectangle area-light
   irradiance for sky) adequate for both the T2-like hard pattern and the T4-like soft falloff, or is a light cookie texture
   or a baked receiver irradiance map the better first step?
3. **Shadow-map cache.** If E2.4c is needed: is mirroring `castPass.ts` (per-slot map, generation-counter key, redraw only on
   edit, analytic boxes during drag, synchronous redraw for captures) sound? What invalidation case is missing (rapid toggles,
   async model loads, compare view, AR rebuild, quality-level change)?
4. **Box-ray blockers vs depth map.** Is E2.4b (analytic ray-vs-box with transmission for the tank) likely to make the depth
   map unnecessary for this product's furniture, or is the gating "only if b leaves a visible defect" a false economy?
5. **Measurement validity.** Is per-frame uniform alternation within one program, and per-frame alternation of two built
   slots, a valid way to resolve sub-0.5 ms deltas on a clock-stepping iGPU? Are the classification rule (4.2) and the cost
   gates (+0.3 / +0.5 / +1.0 ms, 4 MiB, 16 ms rebuild, +1 program) reasonable for an exploration on one device?
6. **Ordering.** Is parity -> occlusion + construction -> window (mask, boxes, map) -> specular the right order, or should
   window light come first because it is the largest gap?
7. **Dead ends.** What could make this whole approach a dead end (for example: analytic terms read as "procedural" rather
   than photographic; the look is dominated by camera, palette and props; C's program/compile cost on weaker GPUs), and is
   rule 3 (stop rules) sufficient to detect it early?
8. **Cheaper alternative.** Could extending A's existing build-time vertex-colour bake (subdivided wall/floor grids, or a
   CPU-generated small receiver texture per wall/floor) with the same analytic window and box terms reach most of the same
   look with no new shader host at all? Should "A + baked intent" be added as a third integrated column?
