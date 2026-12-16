# E2 plan: spatial light, occlusion and construction on both room arms (OBJ-env-realism-2)

Status: PLAN REVISION 2 for independent plan review ER2-PLAN-1 seq 2 (supersedes seq 1, plan rev `7bf5b24d0`; 2026-12-16,
branch c45). Nothing here is built, queued or authorized beyond the existing bounded-exploration scope. Decisions (defaults,
architecture, budgets, visual acceptance) stay with Nathan. Purpose of ER2-PLAN-1: assess this technical direction. It is not
a re-interpretation of E1 (that was ER2-INV-1).

## Revision 2 changes (seq 1 findings and Nathan's campaign guidance; body below is edited to match)

Seq 1 verdict was `action`: direction reasonable for exploration subject to findings 3 and 5. Handling:

| # | Seq 1 finding | Handling in this revision |
|---|---|---|
| 1 | INFO: analytic AO must exclude the receiver's own solid; open frames need silhouette/capsule | Adopted: E2.2 build text; small receiver bake kept as fallback, with UV density, bake latency and invalidation measured (E2.B) |
| 2 | INFO: window mask needs forward ray hit and sidedness; oblique penumbra by light-path distance; cookie/irradiance bake as controls | Adopted: E2.4a text; cookie is a named fallback, irradiance bake is part of E2.B |
| 3 | ACTION: shadow-map cache ownership and capture semantics; debounce vs release gate; memory per slot vs total | Adopted with concrete spec: E2.4c "Cache contract", E2.4c gates, section 5 |
| 4 | INFO: box rays first; specific escalation criterion; cap/self-hit rules; map cannot carry transmission | Adopted: E2.4b text, E2.4c entry criterion and caster split |
| 5 | ACTION: separate uniform cost from feature cost; two-slot controls; noise definitions; more runs near a gate; 16 ms definition | Adopted with concrete spec: E2.0 (rewritten), section 4 (rewritten), gate wording throughout |
| 6 | INFO: pull a minimal window comparison forward | Adopted: new order (E2.1 then E2.W1 then E2.2 + E2.3), see Order |
| 7 | INFO: early both-preset comparison and presentation control; offline-ceiling competence check | Adopted: E2.W1 and stop rules; E2.8 gets a lighting/material competence check |
| 8 | INFO: add one bounded A + baked diffuse intent column | Adopted: new E2.B, a third integrated column (A+bake) |
| B | Base limitation: E1 files absent from bound base `f554ac796` | Adopted: see "Dependencies to pin" in section 0; E2 work starts from the E1 branch |
| C1 | Nathan: +0.3/+0.5/+1.0 ms limits are provisional, not disqualifying; keep costlier High-quality options | Adopted: all numeric limits relabelled provisional one-device exploration targets; over-target features are reported with their cost and quality gain, not dropped |
| C2 | Nathan: question the 4 MiB memory target | Adopted: stated provisional; see section 4.5 for what it should be tied to |
| C3 | Nathan: judge compile/link cost, not only program counts | Adopted: principle 3, E2.6 and section 4.1 measure compile and link wall time and GPU stalls |
| C4 | Nathan: numerical visual measures are diagnostic only | Adopted: luma and px numbers in gates are diagnostics; Nathan's sheet judges |
| C5 | Nathan: keep both arms alive for interaction effects | Adopted: non-goals and stop rule 2 |
| C6 | Nathan: does extending the baked approach reach comparable quality more efficiently | Adopted: E2.B and the third column |

Not folded in: nothing dropped. Items marked (estimate) or (hypothesis) below are not measurements.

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
- **Dependencies to pin (not verified base properties).** The seq 1 reviewer bound this plan to base `f554ac796`, which does
  NOT contain `src/render/roomArmChoice.ts`, `src/render/roomArmLoader.ts` or `test/er2-e1.test.ts`. The E1 code lives on branch
  `er2/e1-code` (tip `54cf4a8a3`), not on main. So: E2 work starts from the E1 branch (pin the exact SHA in E2.0); every statement
  above about arm choice, the lazy chunk, the fallback to complete A and the awaiting capture forms is a dependency to pin and
  exercise by test (fallback and capture paths first, in E2.0), not a property verified on the reviewed base. Any E2 landing on
  main must also carry or follow the E1 code through the merge queue; that is a sequencing fact, not an authorization.

## 1. Goal and non-goals

**Goal.** Establish the achievable room-rendering quality of B and C once both receive the same spatial inputs (occlusion,
window light, construction geometry, matched specular), measure what that costs, and bring Nathan one sheet on which he can
judge whether either integrated candidate is a substantial step toward the references.

**Non-goals.** No default flip; no production change; no architectural replacement (the aquarium path, `aqPatch`, fish,
plants, water and glass are untouched); no screen-space AO/SSR or mandatory post chain; no pre-rendered backdrops; no paid
services or assets; no first-tank budget exception (1350 KB stands; all E2 code goes in the lazy arm chunk); no tier or device
claims; no glass work (E3). Both B and C are carried through (also so interaction effects between features and hosts can be
seen); A is the control in every comparison; neither arm is eliminated on unoptimized-prototype cost alone. **Numeric cost
limits in this plan (+0.3 / +0.5 / +1.0 ms, 4 MiB, 16 ms rebuild, +1 program) are PROVISIONAL one-device exploration targets
(Nathan 12-16), not disqualifiers.** A feature that misses its target is reported with its measured cost and its visual gain,
and a more expensive High-quality variant is preserved as an option (quality-tier gating is a later decision for Nathan, not
made here). Numerical visual measures (luma ratios, pixel widths) are diagnostics that locate and explain; the sheet judged by
Nathan is the acceptance evidence.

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
   combinations, and makes per-frame A/B of a feature possible (same program, alternate the uniform). **A zero strength is not
   a zero cost:** the loops and samples may still execute and the program is larger. So each feature carries two separate
   numbers (E2.0): the uniform-on-vs-off delta in the one program, and the "carrying cost" of the larger program versus a
   feature-free build of the same arm (a build-time define that compiles the feature out). Where a uniform early-out
   (`if (strength > 0.0)`) is used, the shader is checked to actually branch (uniform branch, not a mask). Compile AND link wall
   time and any first-use GPU stall of the larger program are measured (cold), not only program counts. Exception: the
   shadow-map sub-arm (E2.4c) adds a depth program.
4. **Flags off by default, build-scoped.** New temporary keys `roomao`, `roomreveal`, `roomwin` (`=mask|box|shadow`),
   `roomspec`, `roombake` (E2.B, the baked-intent control on A); they act only when an arm resolves (`buildArm() !== 'cur'`), except `roomreveal` (geometry, also valid on A as an
   isolation) and `roombake` (acts on A only). Two scene presets for judging: **T2-like** (empty rimless tank, light cabinet, low sun through a mullioned window
   projecting onto wall, cabinet and floor) and **T4-like** (broad soft window light, no hard sun, open-frame stand); plus fig1,
   photo-60t, betta-bowl for cost. Presets are scene JSON under `research/visual/er2-e2/scenes/`, not defaults.
5. **Untuned and documented-tuned** versions of each arm at every checkpoint (tuning values recorded, as in E1).

## 3. Experiment ladder (priority order)

Shared measurement method is in section 4; gates are fixed here BEFORE any result. "Resolved" and "INCONCLUSIVE" are as in 4.2.

### E2.0 Measurement foundation (before any feature is judged on cost)
- **Build.** (0) Pin the E1 branch SHA E2 starts from and run its fallback/capture tests (see Dependencies to pin). (a)
  Feature-level per-frame alternation in `scripts/vf-shots.mjs`: within one built arm, alternate a feature's strength uniform
  0/1 every frame, GPU timer query per frame, A/A = 0/0 interleaved. This measures only the **uniform-on vs uniform-off delta
  inside one program**. (a2) **Carrying cost** (new): per arm, the same scene in (i) a feature-free build (feature compiled
  out by define), (ii) the integrated program with the feature at 0, (iii) with it at 1, plus the arm-A control; (ii) minus
  (i) is the carrying cost of a larger program and un-skipped loops/samples, (iii) minus (ii) is the feature's active cost;
  both are reported, and the feature's total cost is (iii) minus (i). The shader is inspected (or a counter used) to confirm
  an early-out really branches. (b) Arm-level alternation: build arm X and arm Y into the two existing view slots
  (compare-view infrastructure), render only one slot per frame, alternate per frame. Controls, all required: swap which arm
  occupies which slot between runs; swap which arm renders first within a frame pair on alternate rounds; an identical-slot
  A/A (A in both slots) for the bias floor; and single-slot blocks (E1 method) of the same pair to expose cache or residency
  effects that two resident scenes introduce. If the controls disagree beyond the A/A floor, blocks are the reference and
  per-frame two-slot numbers are reported as diagnostic. Fix the known shared-floor-y uniform (`uRsFoot`, last built floor
  wins) by moving per-scene room uniforms to `onBeforeRender` per scene. (c) First interaction: time from a synthetic
  pointer-down/orbit (and a stand-size edit) to the next presented frame, cold and warm. (d) Memory ledger:
  `renderer.info.memory` plus computed bytes for every texture/render target E2 creates (depth AND any colour target, per
  slot, and the total across slots). (e) Feature activation probe: `__rsu.active` reports built arm and nonzero feature
  strengths; the cold check fails unless they match the requested set (extends the existing `er2-e1-armcheck.mjs`). (f)
  Re-run E1 timing (A, A/A, B, C on fig1 and betta-bowl) on the clean pushed tree when the GPU is free; this becomes E2's cost
  baseline. (g) Compile and link timing per program (cold): wall time from first draw to first presented frame, split where
  `KHR_parallel_shader_compile` allows, plus the stall seen by the next interaction.
- **Definitions (fixed now).** *Delta unit:* milliseconds of GPU frame time (timer query) per frame, paired = arm minus its
  alternate within the same frame pair or block; the headline number is the pooled paired median of those deltas per run, then
  the median over runs. *Latency:* p95 of per-frame GPU time of ONE arm in a run; *paired noise:* p95 of |paired median delta|
  in the A/A control across runs. These are different quantities and are never compared with each other. *Edit-rebuild
  latency (replaces "16 ms"):* reported as two numbers, elapsed edit-to-next-presented-frame (wall, ms) and the CPU and GPU
  phases separately (CPU build ms, GPU ms of the rebuild frame); a 16 ms target is read against the elapsed number unless
  stated otherwise, and is provisional.
- **Files.** `scripts/vf-shots.mjs`, `scripts/cold-ab.mjs`, `scripts/er2-e1-armcheck.mjs` (generalize), `src/render/viewer.ts`
  (dev handles only), `src/render/roomShader.ts` (`__rsu.active`, feature-compile-out defines).
- **Cost model.** Harness only; zero product cost.
- **Gate (provisional).** Per-frame A/A on fig1: paired noise (as defined) <= 0.15 ms over at least 5 independent runs
  (E1 blocks were ~0.4 ms; three runs, as in E1, give only a coarse interval and do not establish a stable p95, so 5 is the
  floor and a decision near a gate collects more, see 4.1). If not reached, every line below the noise stays INCONCLUSIVE and
  the plan says so; nothing waits on it.
- **Risk / fallback.** Per-frame alternation of two scenes may thrash caches and bias toward neither or both; detected by
  the identical-slot A/A and the single-slot cross-check above. If biased, keep blocks.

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
- **Gates (luma figures are diagnostics).** Untuned wall, floor and stand patches within +/-5 % of A at the locked fig1 view; no smudge visible on photo-60t
  gloss fronts at 1:1 crop; the isolation sheet attributes the wall deficit and the smudges to named terms (or says it cannot).
- **Risk / fallback.** Over-matching A; the E1 untuned numbers stay on record. If sheen is not the smudge cause, keep it and
  record the actual cause before E2.4 adds specular.

### E2.W1 Early window proof (pulled forward, new in revision 2)
- **Build.** The minimal E2.4a mask (sun patch with mullions, forward ray hit, sidedness) plus the closed-form soft sky term, no
  blockers, no other E2 feature, on the T2-like AND T4-like presets with identical camera and content, in A-plus-baked (E2.B
  minimal form), B and C, plus the eye-level presentation control (E2.7 camera) on both presets. Purpose: test the largest
  stated gap (spatial window light) early, and see whether the look is dominated by light, geometry or presentation before the
  occlusion and construction work is spent. Contact/reveal is shown as ONE proof on a single junction (wall-floor crease plus
  one reveal) so lighting and geometry stay separately attributable.
- **Gate.** Visual only, lane self-check then Nathan's sheet; cost recorded with the E2.0 method but not gating. If the soft
  preset and the hard preset cannot both be produced from the same two-term model, say so here and take the cookie or
  irradiance-bake fallback (E2.4a, E2.B) before continuing.

### E2.B Baked diffuse intent control on A (`roombake`, new in revision 2)
- **Question (Nathan's and the reviewer's).** How much of the target look does extending A's existing build-time bake reach,
  and at what cost, with no new shader host? This is the cheaper alternative, run bounded as a third integrated column.
- **Build.** On the same geometry, camera and `RoomLightIntent`: (1) bake the window sky term, the sun patch (as the analytic
  mask evaluated on the CPU) and box occlusion into A's vertex colours on subdivided wall and floor grids; (2) if a coarse grid
  smears the mullion pattern, a small CPU-generated receiver texture per wall/floor (128-512 px) sampled by A's existing
  patch. This is also the small receiver AO bake that seq 1 finding 1 named as the fallback for non-box furniture, and the
  irradiance-bake control for finding 2. Gloss and view-dependent specular are NOT baked (separate comparison: B/C own it).
- **Record.** Build and edit-rebuild cost (CPU ms, and the elapsed number defined in E2.0), bytes (vertices, textures), visible
  resolution at the locked camera, UV density, invalidation behaviour on stand-size and lighting edits.
- **Files.** `src/render/roomLightIntent.ts` (shared), `src/render/build.ts`, `src/render/roomLight.ts`, a lazy module if the
  bake code is large (first-tank budget stands).
- **Gate.** None beyond being reported on every sheet row; it never becomes a default. It tells Nathan what B and C buy beyond
  spatial diffuse lighting.

### E2.2 Analytic receiver occlusion (`roomao`), run together with E2.3
- **Build.** Per-fragment occlusion of indirect light on wall, floor and stand faces from the intent's box list. Each
  receiver EXCLUDES the occluder box(es) of its own solid (a face never occludes itself), and open frames and tubes use a
  projected silhouette (frame-rail boxes) or a capsule per tube, never one whole-frame bounding box, which would darken the
  open space inside. For each box,
  a closed-form occlusion of a box over a receiving plane (sum of per-face solid-angle/cosine terms, or the cheaper
  distance-to-box falloff `1 - k * smoothstep(r, 0, d)` with r tied to box height), multiplicative over boxes; a wall-floor
  crease term (distance to the joint line, radius ~60-100 mm); under-top/overhang term on stand faces below a top that
  overhangs; inside-reveal darkening by depth into the recess (from E2.3's reveal geometry: a per-vertex "cavity depth"
  attribute written at build, no runtime cost beyond one varying). Leg feet are boxes in the list.
- **Files.** new `src/render/roomLightIntent.ts`; `roomShader.ts`; `build.ts` (collect boxes from the built stand/cabinet/tank,
  disable contact decal under `roomao`); `standModel.ts` (cavity attribute); tests `test/er2-e2-intent.test.ts`.
- **Cost model.** 0 draw calls; 0 textures; programs unchanged (uniform-gated); ALU ~8 boxes x ~15 ops per fragment on room
  pixels only; build +<1 ms for the box list.
- **Gates (visual; luma numbers are diagnostics, not acceptance).** At default fig1 framing: luma within 30 mm of the
  wall-floor joint <= 0.85 x open wall at 300 mm (A is ~1.0); floor at a leg foot <= 0.8 x floor 200 mm away; photo-60t recess
  inner faces darker than the door face (sign fixed vs C in E1); no halo where the tank meets the stand; no darkening of the
  open space inside an open frame. **Targets (cost, provisional).** Feature delta (E2.0 definitions: active cost and carrying
  cost reported separately) <= +0.3 ms warm median on fig1 and betta-bowl, resolved or bounded by the per-frame A/A; p95
  latency not outside the arm's own A/A latency band. Over target: report cost and visual gain, keep a costlier variant as an
  option.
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
- **Gates (pixel figures are diagnostics).** With E2.2 on: reveals read as dark lines >= 1.5 px at default framing and an eye-level camera; plinth reads as a
  shadowed recess; no shimmer on the orbit strip at DPR 1; also shown on A (isolates geometry from shading).
- **Risk / fallback.** 1-2 px aliasing (fallback: widen to the real maximum, never invent); per-product data effort (start
  with the two stands in fig1 and photo-60t plus one open-frame stand); USDZ triangle counts (checked only for a production
  candidate).

### E2.4 Window light (`roomwin`), three sub-arms in increasing cost
- **E2.4a `mask`: analytic window light, no blockers.** Two terms from the intent's window rectangle: (1) sun patch: for
  receiver point P, intersect the ray P + t*sunDir with the window plane, evaluate an analytic aperture/mullion mask (2D
  rectangle SDFs), penumbra width = distance(P, window plane) x sun angular size (~0.5-1 deg; wider for an "overcast" preset);
  (2) sky through the window: closed-form irradiance of the window rectangle as a Lambertian area light (four-edge polygon
  form factor), which gives the broad side falloff of the soft references and replaces E2.1's wall wrap. The sun ray test
  requires a forward hit (t > 0, the receiver is on the lit side of the window plane) and an explicit window sidedness (a
  receiver behind the window plane or facing away gets no sun and no sky term), and penumbra width uses the distance along
  the light path (so it widens correctly for oblique sun), not the perpendicular distance. Window placement is off-screen
  (side wall or behind camera) and fixed per preset; the room shows no window object unless a scene has one. Fallbacks if the
  analytic aperture becomes unwieldy: a small light-cookie texture for the sun patch, or the baked irradiance of E2.B.
- **E2.4b `box`: analytic blockers.** Same, plus ray-vs-box tests of the sun ray against the <= 8 intent boxes, soft edge by
  blocker-to-receiver distance (PCSS-like estimate from the ray parameter). Hits are capped at the window (a blocker beyond
  the window plane is ignored), the receiver's own solid is never a blocker (no self-hit), and opaque casters (cabinet, hood,
  stand) are separated from the transmissive tank box (transmission ~0.8, mild tint, kept analytic). No texture, no cache,
  nothing to invalidate; exact for box furniture. Box rays come first (cheapest, nothing to invalidate).
- **E2.4c `shadow`: cached light-space depth map.** Entry criterion (specific): only if E2.4b shows, at the target framing,
  a visible silhouette error on a non-box blocker (plants in the tank, hood, gear, round or tube stands) or a temporal
  instability on the orbit strip or a stand edit that analytic boxes cannot fix. Otherwise it is reported "not needed".
  Design mirrors `castPass.ts` with the **cache contract** below. Orthographic camera along sunDir fitted to the receivers'
  lit region. The map holds OPAQUE casters only (room opaque parts, optionally in-tank plants as opaque proxies); a single
  nearest-depth map cannot represent partial transmission plus a farther opaque hit, so the tank body stays on the analytic
  box path (tint and transmission) and is combined multiplicatively with the map term. 5x5 PCF or a two-tap blocker search
  for softness; slope-scaled bias and normal offset for thin parts.
  - *Ownership and identity.* One entry per view slot, owned by the viewer instance for that slot. An entry records the
    renderer (and its GL context id), the scene object identity and a build/patch generation that is unique per scene (a
    counter that never repeats across scenes within a renderer; if two scenes could ever share a generation, the key also holds
    the scene uuid). A lookup that finds a different renderer, context, scene or generation is a miss.
  - *Validity key.* generation + scene identity + intent hash (window, sun, receiver planes, occluder boxes) + caster
    transforms hash + light frustum (fitted bounds) + resolution + quality level + opaque-caster-set hash. Any change is a miss.
  - *Caster readiness.* The pass runs only when every expected caster is built and resident; an async model load or a late
    mesh that becomes a caster changes the caster-set hash and invalidates; until ready, the analytic box term is used.
  - *Disposal.* On slot removal, scene disposal, quality-level change to a different resolution, or context loss/restoration,
    the entry disposes its depth texture and any colour target, and the next frame is a miss (rebuild after context restore;
    no use of a texture from a lost context). Tested with a forced context loss and a slot removal.
  - *Edit vs release.* During a drag edit the analytic box term is shown (the instant path). The final map is redrawn once
    after release, debounced ~150 ms. The "within one frame of release" requirement is a gate on the **analytic preview**
    (it is correct on the frame after release); the final map has its own separate deadline: ready within 250 ms of
    release (150 ms debounce + rebuild) on the Arc iGPU, provisional. The debounce and the one-frame gate no longer conflict
    because they apply to different artifacts.
  - *Captures.* A capture (thumbnail, report render, PNG export) takes either a validated map (key matches) or, if stale,
    a synchronous redraw or an explicit analytic fallback; the result records which it used in the scene tag
    (`userData.roomFx.winSource = 'map' | 'redraw' | 'analytic'`) so a sheet can state it.
  - *Memory.* Reserved per slot and counted in the ledger (E2.0d): depth texture 1024^2 x 4 B = 4 MiB per slot at Full, so
    two compare slots = 8 MiB; 512^2 = 1 MiB per slot at lighter levels; plus any colour target a platform needs; the cap
    below is stated both per slot and total.
- **Files.** `roomLightIntent.ts`, `roomShader.ts`, new `src/render/roomWinPass.ts` (c only), `viewer.ts` (generation key,
  slot), `fx.ts` / `fxPrefs.ts` (flag), preset scenes, tests (`roomWinPass` redraw counter, key invalidation, disposal and
  context loss, capture source tag).
- **Cost model.** a, b: 0 draw calls, 0 texture memory, programs unchanged; ALU per room fragment (a ~40 ops, b +8 boxes x
  ~20) (estimates, not measurements). c: +1 depth program (cold), +N caster draw calls ONLY on rebuild (N ~ 5-40), depth
  texture per slot as above; rebuild ms measured (expected a few ms, an estimate).
- **Gates (visual).** T2-like: a window pattern with mullions crosses wall, cabinet front and floor, interrupted by the
  stand/tank where geometry blocks it, penumbra visibly wider on the far receiver; T4-like: broad soft falloff across the
  wall with no hard pattern; the pattern stays fixed in world space on the orbit strip (no swimming); after a stand-size edit
  the analytic preview is correct on the next presented frame after release. **Targets (cost, provisional; over-target is
  reported with cost and gain, not dropped).** a or b: <= +0.5 ms warm median per arm on fig1 and betta-bowl (active cost,
  carrying cost reported alongside). c: per-frame <= +0.3 ms beyond b; rebuild <= 16 ms elapsed edit-to-present on Arc at
  1024^2 (CPU and GPU phases also reported); final map ready <= 250 ms after release; 0 redraws during a 10 s orbit; +1
  program; depth memory <= 4 MiB per slot at Full (8 MiB for two compare slots, stated as the total). A 2048^2 High-quality
  variant is kept as an option if it visibly improves the penumbra, with its cost reported.
- **Risk / fallback.** Pattern direction must match any window the room shows; stale cache after edits (the contract above;
  test rapid toggles and two-slot compare); acne / peter-panning on 18 mm parts; the tank's real optical effect on the
  projected light is approximated, not simulated. If c's cold compile/link, memory or rebuild cost exceeds target, b stays the
  default candidate and c is reported as measured with its cost and gain (needed / not needed / costly), still available as a
  High-quality option.

### E2.5 Floor and stand specular of the window (`roomspec`)
- **Build.** C: the env's window lobe (aligned in E2.1) carries the reflection; no extra term unless the sheet shows it too
  blurred, then the same analytic rectangle test as B. B: evaluate the reflected view ray from floor/gloss fronts against the window rectangle (same mask as
  E2.4a, roughness-widened), scaled by Fresnel (F0 0.04) and by roughness fade so matte presets show none.
- **Files.** `roomShader.ts`, preset scenes. **Cost model.** B +~25 ALU on floor/gloss fragments; C ~0; no texture.
- **Gates.** T2-like satin floor shows a soft elongated window reflection; matte presets show none; no "puddle" (highlight
  contrast <= 1.5 x surrounding floor at roughness 0.45; diagnostic); cost target <= +0.2 ms (provisional).
- **Risk.** Too-sharp reflection; must fade with roughness; must not double the env lobe in C.

### E2.6 Integrated candidates and cost points
- **Build.** B* = B + E2.1-E2.5 (best of 2.4 a/b/c), C* = same on C; A+bake (E2.B) is the third column; untuned and tuned
  each. Cost points per arm x {base, +ao, +win (a/b/c), +reveal, +spec, all}, on fig1, betta-bowl, photo-60t, each with the E2.0
  active/carrying split and a feature-free-build pairing; cold per full candidate (n >= 10, activation check, fig1 AND
  photo-60t) with compile and link wall time and stall, not only program counts; first interaction; memory; edit-rebuild
  latency (elapsed and CPU/GPU phases). Interaction effects (for example AO x window x specular, and each on B vs C) are
  read from the "all" point against the sum of single-feature points; both arms are kept to the end for this reason.
- **Targets (integrated; Arc iGPU, one device, exploration only, not tier eligibility; ALL PROVISIONAL, Nathan 12-16).** Warm
  median <= +1.0 ms vs A on fig1 and betta-bowl (resolved or bounded); p95 latency within the arm's own A/A band; photo-60t
  reported, any line inside its paired noise INCONCLUSIVE; cold programs <= E1 + 1 per arm on fig1 (B <= 24, C <= 26) AND
  measured compile+link time reported, with photo-60t cold not worse than A beyond its A/A spread (or INCONCLUSIVE,
  stated); first-tank bundle <= 1331 + 1 KB with all E2 code lazy; extra GPU memory target 4 MiB at Full, provisional (see
  4.5); first interaction not worse than A beyond its A/A spread. A candidate over target is not disqualified: it is reported
  with its cost, gain and the cheapest configuration that meets target, and a costlier High-quality configuration is kept.

### E2.7 Presentation control column (not a renderer arm)
Eye-level camera, longer focal length, matched framing, person card hidden, same content, shown for A, B*, C*. Never credited
to an arm; changes no default. Cost: none.

### E2.8 Offline ceiling (optional, parallel when a lane is free)
The same fig1 and T2-like geometry, materials and window in free Blender Cycles (our exported geometry, not the references).
Shows which remaining gaps are renderer limits vs scene design. Output: two stills and render time. No toolchain spend.
Before it is used to attribute a limit to scene design, the offline setup gets a competence check (lighting, materials, window
and exposure set up the way a competent artist would; a quick look at whether the offline still itself reads flat for a
fixable reason), recorded with the stills.

**Order (revised).** E2.0 (0, a, e, f first) -> E2.1 (short parity/isolation) -> E2.W1 (minimal window mask + soft sky on both
presets and the presentation control, with one contact/reveal proof) -> E2.2 + E2.3 together (reveals need occlusion to read)
-> E2.4a full -> E2.4b -> E2.4c only if its entry criterion is met -> E2.5 -> E2.6; E2.B starts with E2.W1 (minimal form) and
completes before E2.6; E2.7 and E2.8 in parallel. Each step lands on the experiment branch with its pictures and cost line
before the next one is judged.

**Stop / dead-end rules (set now).** (1) After E2.W1 and again after E2.2-E2.4b, compare B*, C* and A+bake on BOTH presets with
identical camera and content, plus the presentation control. If none shows a visible step on the T2-like and fig1 rows at
default framing (lane self-check, then Nathan's sheet), and E2.8 (passing its competence check) with our geometry also reads
CAD-like, the limiter is scene design and presentation, not the shading host: stop the ladder, report that. Fit to the private
references stays Nathan's judgment. (2) If an arm misses its provisional cost targets and its visual advantage over the other
arms is nil on the sheet, report it as dominated (not eliminated by decree; Nathan decides, and its High-quality form is
preserved). (3) If the analytic terms look right in stills but swim or pop on the orbit strip, stop before E2.5 and fix that
first. Orbit stability cannot detect a stable but aesthetically weak result; that is why rule 1 includes the sheet comparison.

## 4. Evidence standard and what stays unmeasured

4.1 **Method.** Warm GPU: per-frame alternation where E2.0 makes it valid (controls in E2.0b), else paired alternating
10-frame blocks, 24 pairs x at least 5 independent runs (E1 used 3; three run-level medians give only a coarse bootstrap
interval and no stable p95 noise band), and MORE runs (doubling, up to 15) whenever a decision sits near a gate; set order rotated between runs, which side goes first alternating per round, an A/A control in every run, first
frames after each rebuild discarded, timer-query samples with disjoint flag discarded. Report per-run p50 and p95 per arm
and the pooled paired median with a bootstrap interval over runs (not frames). Cold: fresh profile per load, `dist` build,
n >= 10 per arm per scene, arms interleaved, positive activation check (chunk fetched + `__rsu.active` matches), program
count, GL ms, first frame; compile, link and first-frame reported separately (actual compile/link wall time per program,
not only program counts). Every run records commit SHA (pushed), scene, size
1187x870 DPR 1, fx set, hardware, browser version, power plan, CPU load log for the whole window (not part of it), and other
GPU users on the machine. Raw JSON committed under `research/programs/env-realism-2/E2/data/` with the exact scripts.
4.2 **Classification.** A cost line is **resolved** when the pooled paired median lies outside the A/A 95th-percentile band of
the same capture AND has the same sign in all runs; otherwise **INCONCLUSIVE** (never "no cost"). "Band" is the paired-noise
band of E2.0 (p95 of |paired median delta| in the A/A across at least 5 runs), not a frame-latency p95. A target is met when the
upper bound of the bootstrap interval (over runs) is under it; missed when the lower bound is over it; otherwise open and
left open (more runs are collected if a decision depends on it). Because the limits are provisional (Nathan 12-16), "missed"
means "report cost and gain and keep the option", never an automatic drop.
4.3 **Visual evidence.** Registered crops from one camera per row, features toggled one at a time (spatial light independent
of host), patch luma numbers for each gate (diagnostic only, never the acceptance), an orbit strip per integrated candidate, and a lighting-edit and stand-edit clip.
4.4 **Unmeasured, stated on every sheet.** Intel Iris Xe, Apple M1, any phone (iOS / Android), Safari and Firefox, the NVIDIA
GPU, windowed vsync, DPR 2+, sustained 10-15 min sessions and thermal state, context loss. Arc iGPU numbers decide nothing
about tiers or device eligibility.

4.5 **What the 4 MiB memory target should be tied to (provisional).** 4 MiB is an arbitrary one-device exploration number
(hypothesis: it was chosen as one 1024^2 depth map, which already exceeds it for two compare slots, 8 MiB). It should instead
be tied to measured evidence: GPU memory headroom on the weakest device class we later test (unmeasured today, 4.4), the
existing per-tank texture and render-target total (from the E2.0d ledger, as a fraction of it), and the quality tier that
carries the feature (a lighter level could use 512^2 at 1 MiB per slot while a High-quality level uses more). Until then the
number is reported per slot and total, with the ledger, and over-target is a reported cost, not a failure.

## 5. AR / USDZ, thumbnails and exports

- **Arm choice.** All E2 features hang off the build-scoped arm (`roomArmChoice.ts`): a build that resolves to A has no E2
  shading feature; a capture taken before the chunk is in is complete A (honest), the awaiting forms (`thumbnailReady`,
  `reportShotReady`, `exportPNG`) get the arm. E2 adds to the scene tag: `userData.roomFx` (feature set and window-pass key),
  so a later lighting pass cannot mix feature sets.
- **Shadow-map cache (E2.4c) and captures.** A synchronous capture must not read a stale or empty map: per the E2.4c cache
  contract (ownership, validity key, caster readiness, disposal), the capture path uses a validated map, else redraws it
  synchronously (cost = one rebuild, measured), else uses the analytic box term, and records which in
  `userData.roomFx.winSource`. Thumbnail and report renders reuse the slot's map only when the key matches. These paths build
  on the E1 arm-choice code that must be pinned (section 0), not on the reviewed base.
- **AR.** The room (wall, floor, stand dressing per `ar.ts roomObjects`) is hidden in AR; window and AO terms are room-only
  shader terms, so AR is unaffected. The arm/feature tag survives the AR rebuild path (already covered by the scene tag).
- **USDZ.** Shader terms (AO, window, specular) are not exported; USDZ shows albedo-only stands under an arm (already known,
  flatter than in-app). Reveal/plinth geometry IS exported (triangle count checked). Both are verified only for a production
  candidate, by test, not by reading.
- **Two-tank compare.** Per-slot maps and per-scene uniforms (E2.0b fix) so the two slots never share a floor height or
  window key.

## 6. Checkpoint sheet Nathan judges (one sheet)

Realistic viewport size plus crops. **Rows:** fig1 default camera; fig1 eye-level (presentation control, labelled); photo-60t
front; T2-like empty tank with window; T4-like soft preset with open-frame stand. **Columns:** A today; A + baked intent
(E2.B); B* integrated; C* integrated (each untuned, tuned on a second sheet); Blender ceiling if E2.8 is done. Under each
column one line: warm ms vs A with its A/A (resolved / INCONCLUSIVE; targets provisional), cold programs plus compile/link
time and first frame, first-tank KB, extra GPU memory (per slot and total), edit-rebuild ms (elapsed and CPU/GPU), and for the
shadow map which source each capture used. Where a feature misses its provisional target the High-quality variant and its
cost are shown, not hidden.
Plus one orbit clip per integrated candidate and the five references named alongside (private, not in the repo). One
question for Nathan: which column, if either, is a substantial step toward the references, and does the presentation row
change his read.

## 7. Questions for the plan reviewer (ER2-PLAN-1 seq 2)

Please assess the REVISED technical direction above and whether each seq 1 finding was handled (see "Revision 2 changes").
Questions already answered in seq 1 (analytic occlusion first, two-term window model, box rays before a depth map,
ordering in principle) are not repeated; only what is new or changed is asked. Numeric limits are provisional by design.

1. **Finding handling.** For each seq 1 finding (1-8 and the base limitation), is the revision's handling adequate, partial or
   missing? Name the weakest one.
2. **Cache contract (finding 3).** Does the E2.4c contract (ownership by slot, key with renderer/context/scene/generation,
   caster readiness, disposal and context loss, analytic preview vs final-map deadline, capture source tag, per-slot and
   total memory) close the gaps, and is "opaque-only map plus analytic tank term" the right split?
3. **Measurement spec (finding 5).** Do the active/carrying-cost split with a feature-free build, the two-slot controls
   (swap, identical-slot A/A, single-slot cross-check), the delta/latency/noise definitions and the at-least-5-runs floor now
   make sub-0.5 ms lines resolvable on a clock-stepping iGPU, or what is still missing?
4. **Provisional targets.** Is treating +0.3/+0.5/+1.0 ms, the memory target, the 16 ms elapsed edit-to-present and
   program count as provisional exploration targets (report cost and gain, keep a High-quality variant) sound, and is tying
   the memory target to a headroom measurement (4.5) the right replacement for a fixed 4 MiB?
5. **Compile and link cost.** Is the cold compile/link wall-time and stall measurement (E2.0g) adequate to judge the larger
   uniform-gated program, or does a feature-free-build comparison also need a shader-complexity measure?
6. **Cheaper control.** Is E2.B (baked diffuse intent on A, vertex grid first, receiver texture if it smears) a fair test of
   "extend the current approach", and is the analytic-vs-bake split in E2.B (diffuse only; gloss left to B/C) the right one?
7. **Order and early proof.** Does pulling E2.W1 (minimal window mask and soft sky on both presets and the presentation
   control, with one contact/reveal proof) ahead of occlusion and construction keep lighting and geometry separately
   attributable?
8. **Dead ends.** With the revised stop rules (both presets plus presentation control early, offline-ceiling competence check,
   sheet comparison including A+bake), what dead end is still undetected?

## 8. Seq 2 review dispositions (ER2-PLAN-1 seq 2, verdict action; PR #3 comment 7786854935; C45 decision, 2026-12-16)
The one review and one in-scope correction for this scope and phase are spent; these items are adopted into execution without a further review. All are binding on E2.0 and the campaign harness, and none expands scope.
1. Tail comparison (ACTION): the tail statistic is per-run p95(candidate) minus p95(control), computed identically on matched A/A runs, reported with a run-level interval; the median noise rule stays for medians. Five independent runs are an exploratory noise floor only (the empirical p95 is near the maximum) and do not establish sub-0.5 ms resolution. Before looking at results declare: warm-up and rebuild discard counts, the confidence level, and the batching/stopping rule. Where a decision sits near a gate, collect more runs.
2. Cold cost (ACTION): record separately shader submit calls, observable completion/status, first-use stall, and end-to-end first usable frame. Where the browser exposes only aggregate program completion, label compile vs link time "unavailable" and record the aggregate. Compare clean feature-free and integrated builds under the same cache/profile protocol, same bundled asset state, with the positive activation probe. Program counts and shader complexity are diagnostic only; user-visible delay and stall drive the comparison.
3. Cache and blockers: evaluate the tank approximation on the same bounded ray as the opaque visibility and apply attenuation once per crossing; tests: clear tank in front of an opaque stand, resize then capture during the debounce; a new caster or key invalidates before publication, including after context restore.
4. Memory and targets stay provisional one-device reporting targets; keep the per-slot and peak aggregate ledger including transient resize and compare/capture allocations; tier limits come from tested device pressure or failure behavior when that data exists. A target-device GPU headroom figure may be unavailable.
5. A+bake is a diffuse-only comparison sharing light intent, geometry, tone/exposure and camera (specular outside it); keep plain A. E2.W1 shows matched light off/on and contact/reveal off/on crops, camera unchanged, with the eye-level presentation row separate.
6. Record a short resize/lighting/compare edit sequence (popping, map readiness, cache churn) in addition to orbit. A weak offline result supports a scene-design hypothesis only; it is not isolated without an improved scene-design control.
7. Base: the bound base lacks the E1 arm files; E2 starts from branch er2/e1-code (tip 54cf4a8a3), and its arm-choice, fallback and capture behavior are verified on that pinned tree before being used as premises.
