# Environmental realism 2: recon (2026-12-16, branch er2, read-only; no renderer change)

Objective (Nathan 12-16): a substantial move from the CAD / SketchUp look toward the architectural / product-render look of the
reference images he accepted in the ChatGPT "Environmental Realism & Performance Brief". Greater technical ambition than the
earlier +0.3 ms plan; quality / performance tradeoffs by evidence; quality tiers by hardware; existing fx options preserved.
Everything below was read from files or rendered here; unknowns are marked **UNKNOWN**.

## 1. Where the references live

| Item | Status | Path |
|---|---|---|
| The brief (ChatGPT) | found | `C:/Users/nreed/Downloads/YourArium_Environmental_Realism_Brief.docx` (text read in full; one embedded image) |
| Brief Figure 1 ("user-provided baseline screenshot") | found, copied | `pics/ref-brief-figure1-baseline.jpg` (extracted from the docx, `word/media/image1.jpg`). It is the OLD look (ink lines, dark wall shadow), i.e. the "before", not a target |
| **The accepted architectural / product-render reference images** | **NOT FOUND anywhere** | The brief itself says: "the exact earlier image-search previews are not available as embeddable files". No copy in Downloads, the repo (`research/visual`, `research/chatgpt`, `research/programs`), or the brief. They were image-search previews seen in a ChatGPT chat. Nathan (or the ChatGPT conversation "Environmental Realism & Performance Brief") must re-supply them. Searched: `C:/Users/nreed/Downloads` (files since 12-10), repo image names, `grep` for "architectural / product-render / image-search / endorsed" in research. |
| Nathan's real photo of his 60 gal | found, copied | `pics/ref-nathan-60gal-photo.webp` (from `research/visual/photo1/photo.webp`). The only real-photo target in the repo; the plan RR judge |
| Earlier photo vs render comparison (11-28) | found | `pics/old-compare-photo-vs-render-2026-11-28.png` (`research/visual/photo1/compare.png`) |
| `C:/Users/nreed/Downloads/TankLook_ember_realism_pass(.zip)` | found, NOT read in depth | CHANGES.md + `changes.patch` + `src/`; appears to be an earlier ember / realism patch set. Relevance **UNKNOWN**; not used |
| `C:/Users/nreed/Downloads/1000011948.jpg` | irrelevant | a metal clip photo, unrelated; not copied |

Other repo context: program `research/programs/visual-realism.md`; lane briefs `prompts/lane-RR-room-realism.md`, `prompts/plan-RR-room-realism.md`
(note: under `prompts/`, not `research/prompts/`); RR notes `research/visual/rr/README.md`, `research/visual/rr3/README.md`;
ER1 `research/visual/er1/README.md`, `research/chatgpt/ER1-room-form-writeup-2026-12-15.md`; hardware `research/programs/hardware-targets.md`.

## 2. The brief: proposals, numbers, and what was tried

| Brief item (priority) | Brief direction / numbers | Tried as | Status on main (verified in `src/render/fx.ts` FX_DEFAULT) |
|---|---|---|---|
| 1 Outlines | remove artificial dark edge lines | ER1 `noink` | ON |
| 2 Lighting and tone | soft window light, neutral env light, restrained shadows, filmic/AgX tone | RR1 `roomlight`; tone map exists (`tonemap` 2 = ACES; AgX via `?fx=agx`); ER1 `roomform` (vertex-baked window key, ceiling fill, floor bounce) | ON |
| 3 Small bevels | stand 1-3 mm, tabletop 2-4, trim 0.5-1.5, glass 0.2-0.5 | RR5, **never built** | not done |
| 4 Materials | lower grain contrast, UV scale, roughness 0.40-0.55 stand / 0.85-0.95 wall / 0.35-0.50 floor, normal detail | RR3 `roomtex` (wood/carpet/tile, paint noise); ER1 `roomwood` (calmer grain, rings x2.6, plank seams) | ON. No roughness / normal maps (no PBR path, see 5) |
| 5 Camera | lower angle, narrower FOV | RR6, **never built** | not done (default az 30 / el 16 is Nathan's own 11-03 choice) |
| 6 Scale figure | matte 3D mannequin or ruler, hide by default | not started | flat blue card, default ON |
| 7 Contact shadows | baked AO / contact, cached shadows | RR2 `roomcontact`, ER1 `roomsoft`; SH1 cast shadows `shadows` (fixture onto scape) | ON. Cabinet corners and under-hood band not done |
| 8 Glass | subtle Fresnel, edge thickness, transmission; avoid heavy refraction | RR4 `sheen` (one 64x32 reflection texture, Fresnel lift; V19 edge tint dimmed) | ON. No edge thickness / bevel work |
| Static/dynamic split, cached shadow maps, shared prefiltered env map, material library, quality tiers (low / medium / high) | | not tried as such. Existing: castPass shadow depth pass; Performance levels (Full quality ... lower, `fxPrefs.ts levelReason`) with Auto governor | env map, tiers for room look: not built |

Brief performance gates: added GPU 0-1 ms desired, 2 ms ceiling; extra download under 2 MB; warm load under +100 ms. Its "12 ms GPU for a 20 gal substrate"
is, per `visual-realism.md`, historical, not the current baseline. Plan RR was tighter than the brief: whole set <= +0.3 ms on photo-60t (1 ms needs a reason, 2 ms stop).

### What each shipped item did and what it cost (measured records)
| Lane | Change | Measured cost on record | Files |
|---|---|---|---|
| Baseline (build 3309) | photo-60t front, shipped fx | GPU 14.51 ms, CPU 5.7, 261 calls, 3.88 M tris (under load) | `research/visual/rr/base/perf-baseline.json`, `vf-shots.json` |
| RR1 `roomlight` | uniform values only: room level x0.5, tank spill 1.4 x (1 - 0.45 level), reach x1.25, from top 40 % of tank | zero by construction; **never cleanly measured** | `lighting.ts setLightUniforms`; `research/visual/rr/README.md` |
| RR2 `roomcontact` | one alpha mesh: stand on floor, tank seam, wall contact | +1 draw call (+2 seen); GPU **not measured cleanly** (30-150 ms frames under load, +3 ms inside noise) | `roomLight.ts`; `research/visual/rr/rr12/` |
| RR3 `roomtex` | wood / carpet / tile / paint textures | +0 calls; paired GPU +11 ms at 100 ms frames = **noise**; cold link not measured | `roomTex.ts`, `woodGrain.ts`; `research/visual/rr3/README.md` |
| RR4 `sheen` | reflection texture + Fresnel in aqPatch / glassFx | no table on file (**UNKNOWN**); before/after sheet exists | `sheen.ts`; `research/visual/rr/rr4/sheet-before-after.png` |
| ER1 `noink`, `roomform`, `roomwood`, `roomsoft` | no ink lines; vertex-baked window / ceiling / floor light; calmer wood; softer contact falloff; (+ soft door gap after Nathan's yes) | fig1 (40 gal on table): GPU ~4.1-4.3 ms, delta -0.01 to +0.21 ms, draw calls 154 -> 85, tris +432..+2.7 k. photo-60t: GPU 17-23 ms (Intel Arc Pro iGPU), median deltas +0.17 / -0.77 / -2.54 / +1.53 ms across four repeats, A/A spread as large; calls 285 -> 188. Bundle bytes in `data/bytes-*.txt`. Phone viewport 390x844 DPR 2: slightly worse p95 (89.8 vs 82.8 ms), inside noise. No real phone ever tested | `research/chatgpt/ER1-room-form-writeup-2026-12-15.md`; `research/chatgpt/data/ER1-room-form/`; `research/visual/er1/` |

Reading: the shipped changes cost about nothing because they are **baked into vertex colours / textures at build time**; they also cannot add light-dependent form
(no per-pixel normal shading on room surfaces, see 5). Measurement noise on this iGPU (A/A p95 6-16 ms on photo-60t) means nothing below about 1-3 ms was ever resolved.
Cold shader link: no ER1 number (no shader change); RR4 not measured.

## 3. What Nathan accepted, rejected and said (`research/decisions.md`, `research/requests.md`)
| Date | His words (brief) | Meaning |
|---|---|---|
| 11-28 | "they arent wrong, it does look like that. How do we fix that cartoony look in the tank, equipment, stand, and room?" (R215) | origin of plan RR ("fish tank in SketchUp") |
| 11-29 | "Yes, both on" (RR1 + RR2, sheet `rr12-sheet.png`) | roomlight, roomcontact default |
| 12-02 | relief + sheen ON by default (R274) | |
| 12-15 R387 | "substantially improving the visual realism ... rather than exclusively improving individual fish or plant models"; "fundamental improvements as well as high-return, low-cost visual enhancements"; "meaningful visual improvements per unit of development effort and computational cost"; wants "controlled visual comparisons for my subjective evaluation" | objective OBJ-visual-realism |
| 12-15 | "yes all four" (after `pair-fig1`, `pair-photo-60t`, `strip-fig1`) | noink / roomform / roomwood / roomsoft default (shipped; on main via queue entry `er1-room-form-166ac6312`) |
| 12-15 | "For room realism, proceed with the previously selected result review before changing the defaults." | review before default flip |
| 12-16 | "Yes to all recommended" incl. ship the room look WITH the soft door gap | live |
| 12-16 (this task) | per the brief to this recon: yesterday's attempt "was disappointing"; wants greater ambition | not found as a quoted row in decisions.md yet (**UNKNOWN** wording; this task statement is the source) |

Earlier choices that constrain the look (`visual-realism.md`): furniture ink lines were requested 10-13 ("a bit mushy"); person on, 1 px glass edges, oak stand, az 30 / el 16 from his
own default environment 11-03; closed items: plant muting (11-26), photographic scale reflectivity V33, PBR rewrite (as a closed path, see 5). Fish "neither cartoony nor photographic"; plants keep vivid colour; gear keeps true colours.
No recorded rejection of the *direction*; the rejection is that the delivered result is not close enough to the references (no pictures of the references exist in the repo to judge against).

## 4. Visual-gap analysis (current live default, rendered here)
Rendered with `scripts/vf-shots.mjs` through `scripts/lowprio.ps1` at commit `2d1d3fb2f` (build 5961), fx = `default`, headless Edge, Intel Arc Pro iGPU (ANGLE D3D11), 1187x870, caustic clock 7.3 s,
scenes `research/visual/er1/scenes/fig1.json` (empty 40 gal breeder on an oak table) and `research/visual/vf0/scenes/photo-60t.json`. Same camera as the locked scenes. Raw run JSON (scratch): not committed.
Command: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/vf-shots.mjs --scenes <fig1.json>,<photo-60t.json> --fx "current@default" --views front --no-numbers --size 1187x870 --times 7.3 --dir <out>`.
(node_modules was junctioned from the c42 worktree; no source differs.) The ER1 first-scene blank defect (writeup) did not occur: both ready, 85 and 321 draw calls.

Pictures (in `pics/`):
- `side-fig1-brief-baseline-vs-current.jpg`: left = brief Figure 1 (old look), right = current default, same tank type / table. Shows what ER1 changed.
- `side-photo60t-real-vs-current.jpg`: left = Nathan's real photo, right = current default photo-60t.
- `current-fig1-front.jpg`, `current-photo60t-front.jpg`: the full current renders.
- **No picture next to an "architectural / product-render reference" is possible: those images could not be found (section 1).** The comparisons below use Nathan's real photo and the brief's text description ("soft daylight, restrained wood grain, subtle reflected light, natural edge highlights, believable glass, clean neutral surroundings"). The target is therefore **partly UNVERIFIED**: confirm with the real references.

### Visible differences, in my order of apparent impact (my judgment from the two comparison pictures; not measured)
| # | Difference vs a soft architectural / product render | Evidence in the pictures | Likely cause (code, from the plan RR / ER1 notes) |
|---|---|---|---|
| 1 | **No directional light on room surfaces.** Wall is a near-uniform beige with no gradient, no light falloff, no window pool, no corner darkening; floor planks are evenly lit; legs and table apron are one flat tone with only a small per-face step. Reads as a diagram | fig1 right: wall flat; photo-60t: wall is one flat cream, stand doors flat black | `aqLight()` room branch has no normal term: flat level + tank spill (`roomLevel + uSpill/(1+r^2)`); ER1 `roomform` adds only coarse vertex-colour form on boxes / a coarse wall and floor grid |
| 2 | **Soft shadows / ambient occlusion are weak or missing**: leg-to-floor contact is faint, no darkening in the wall / floor corner, under the tabletop, under-hood band, or cabinet corners. Table cast shadow on the floor is a faint blob, with no wall shadow | fig1 right: floor shadow under table is pale and low in contrast compared with the old Figure 1 | RR2 / ER1 `roomsoft` are single alpha meshes with 6-ring ease; no real occlusion; SH1 casts only for the fixture inside the tank |
| 3 | **Glass reads as thin outline planes**: bright teal edge lines, no glass thickness, no green edge body, no reflection of the room, no corner highlights; black lid / trim is a flat black slab | fig1 right: teal vertical edges; photo-60t: pane edges 1 px teal, trim solid black | `render.edges` 1 px lines; `sheen` is one low-res reflection texture; no edge thickness |
| 4 | **No bevels / edge highlights**: every box has a perfect sharp edge and no specular catch on corners (tabletop, legs, trim, cabinet, lid) | all silhouettes crisp and uniform | RR5 never built; ER1 removed lines without replacing the edge cue |
| 5 | **Material response**: wood has colour/grain only, no sheen variation or reflections; floor has no glossy reflection of the table or window; wall has no paint texture visible at this size; black cabinet has no sheen gradient | fig1 floor: orange-brown planks, uniform | `roomtex` maps are albedo only; materials are MeshBasicMaterial + aqPatch (no roughness/normal) |
| 6 | **Tone / grade**: room is cool-beige and flat in contrast, with a high key and no bounce colour from the wood floor onto the white skirting and wall; tank interior is a saturated blue block in photo-60t compared with the photo's depth variation | photo-60t right vs left | room surfaces deliberately skip the tone map (`AQ_TONE uRoomMat < 0.5`) |
| 7 | **Depth cues**: no atmospheric falloff, no depth of field or vignette; the flat blue person card sits as a cut-out with an outline stroke and no shadow | fig1 right: person | person = flat card default on |
| 8 | **Ink lines / outlines**: now mostly absent in the room (ER1). Remaining: person outline, teal glass lines, selection. Black cabinets lost the door separation (ER1 added a soft door gap) | | `noink` |
| 9 | **In-water**: flat blue backdrop in photo-60t, gravel as uniform noise, no refraction cue at the water line from the front. Not the room, but the brief's "scene" | photo-60t right | plan RR6, `absorb` (off), items in `visual-realism.md` in-water inventory |

Takeaway: items 1-5 are all the same missing capability, **per-pixel directional light, occlusion and reflection on room surfaces**; the ER1 approach (bake into vertex colours at build time)
has reached its ceiling because the room geometry is coarse boxes and the colours cannot carry fine shadow gradients, corner AO or reflections.

## 5. Renderer constraints and candidate approach families
### Current architecture (verified from code and docs)
| Constraint | Detail | Where |
|---|---|---|
| Custom light path | Every opaque `MeshBasicMaterial` gets `aqPatch` (onBeforeCompile) in `applyLighting(sc)` at the end of `buildTank`; room materials set `uRoomMat=1`; `aqLight()` room branch has no normal-based shading; ACES / AgX use three's own tonemapping chunks compiled in only when `renderer.toneMapping` is set; room surfaces skip the curve | `src/render/lighting.ts` (1,165 lines), `build.ts` (2,212), `roomLight.ts` (180), `standModel.ts`; `research/visual/rr/README.md` |
| No MeshStandardMaterial / PBR, no EffectComposer / SSAO | stated as decision: "cold shader link on Windows is already the known cost (lanes EF1 / SG). Every GLSL line in aqPatch lengthens every program's link." PBR rewrite listed "closed" in `visual-realism.md` as a plan-RR constraint, and "do not reopen" applies to failed approaches (the closure reason is link cost, not a failed test). **Cost of re-opening was never measured** (**UNKNOWN**) | `prompts/plan-RR-room-realism.md` Constraints; `visual-realism.md` |
| Switch by uniforms, not #defines | to avoid program proliferation; each stage its own `fx` key, off until Nathan says yes | `src/render/fx.ts`, `fxPrefs.ts` |
| Cold link | first-frame program link on Windows; `scripts/cold-ab.mjs`, `vf-shots --cold <dist>` exist. The only recorded figures in what I read: first frame (dev) 8.75 s in the RR baseline; **no current production number found** (**UNKNOWN**) | `scripts/cold-ab.mjs` |
| First-tank bundle budget | `npm run build` enforces **1350 KB first-tank** (queue workflow comment; archive note: "1342-1344 of 1350 KB", later "keep 1352 KB budget", Nathan 12-02). New code must be lazy; download growth about zero. Current headroom **UNKNOWN** (not rebuilt here) | `.github/workflows/queue.yml:9`; `HANDOFF-archive.md:316,433`; `decisions.md` 12-02 |
| Existing shadow / RT machinery | cast-shadow depth pass (2048 res, fixture only) `castPass.ts`, `castShadow.ts`; contact textures `contact.ts`; transmission RT for frost film `transmissionRT.ts`; timer-query GPU timing in harness | `src/render/` |
| Transparent objects | skipped by `aqPatch` unless `userData.cached`; glass has its own `glassFx()` onBeforeCompile | `lighting.ts ~215` |
| AR / USDZ | AR hides the room via `userData.room` and finds the floor by geometry width 8000; USDZ export maps materials to MeshStandardMaterial. Any room change must keep both | `ar.ts`, `arUsdz.ts` |
| Hardware floor | i5-1135G7 Iris Xe + 8 GB; M1 8 GB; Galaxy A54; iPhone 11; sustained 30 FPS typical, 20 stress; effects that visibly change the image ship as flags off by default with matched strips; paid devices need his yes | `research/programs/hardware-targets.md` |
| Measured current frame cost | this dev iGPU: fig1 ~4 ms, photo-60t 17-23 ms GPU (A/A noisy 6-16 ms p95). Weaker hardware than the Intel Arc Pro iGPU used here is **UNMEASURED** (no Iris Xe, M1 or phone data in what I read for the room look) | ER1 writeup |

### Candidate approach families (to evaluate by evidence; none assessed here)
| Family | What it could buy | Main unknowns |
|---|---|---|
| A. Improve the existing renderer: add a small normal-based directional + hemisphere term and baked AO to `aqLight()` room branch (a few ALU ops), vertex normals on room geometry, finer room meshes, bevel geometry (RR5), person / glass edge work | Most of gaps 1, 2, 4 at small GPU cost; stays inside house constraints | link-time delta per added GLSL line (never measured); how fine the vertex grid must be to carry soft shadows (build cost, triangles); no reflection / roughness |
| B. Baked lightmaps / AO atlases for room and stand (offline bake with ray or path tracing, or procedural at build time), sampled as one texture in the shader, per room kit (wall, floor, stand styles) | Soft shadows, corner AO, window light pools, colour bleed with near-zero runtime cost; best fit for gaps 1-3, 6 | Room, stand, floor and wall layout are user-editable (stand style, tank size and position, wall layout, side walls): how many bakes, how parametric; bytes (limit 1350 KB first tank: lazy / compressed textures); bake runtime if done client-side; UV unwrap of generated boxes |
| C. Hybrid: static pre-rendered backdrop (room + stand + floor as an image, per camera preset) plus a dynamic tank composited | Highest possible room quality (arbitrary offline path-traced look) at minimal GPU | Free orbit camera breaks a single image (needs a set of views or parallax proxy); user-editable room kills it for non-default rooms; asset size (many views x scenes), tank / stand intersection and water meeting the glass; AR path |
| D. Image-based lighting / environment maps: a prefiltered env (PMREM or baked cube / equirect, shared) used for reflections on glass, floor, lid, glossy stand | Believable reflections and Fresnel (gaps 3, 5) with one shared texture | Needs a per-pixel normal + roughness path in aqPatch (not present); one shared env vs per-room; cost of lookup in every program on iGPU / mobile |
| E. Screen-space effects as an optional tier (SSAO / GTAO, soft contact, SSR on floor, light bloom, vignette) | Occlusion and reflection that adapt to any user layout without baking | EffectComposer closed for cold link and the transmission / water passes; cost on Iris Xe and phones (resolution scaling already exists as the governor); interaction with transparent glass and water; opt-in tier only per hardware-targets |
| F. Path-traced offline baking pipeline (Blender / Cycles or custom) producing assets for B / C / D | A target-quality benchmark and assets | Toolchain and licence, artist time, determinism / repeatability in the repo, asset size; whether Nathan wants an external DCC tool in the workflow |
| G. Quality tiers (Low / Medium / High) wrapping A-E by hardware | Matches the brief and `hardware-targets.md`; existing Performance level + Auto governor already lower quality | Where the levels live in `fxPrefs` for new room features; need of "all tiers look like the same product" check; no device data below Intel Arc iGPU |

I recommend nothing here: the family choice needs the independent technical consultation below and a measured cost model on the reference tiers.

## 6. Questions for an independent ChatGPT technical consultation
1. Please supply (or confirm) the architectural / product-render reference images Nathan accepted; what exact properties (shadow softness, wall gradient, floor reflectivity, bevels, glass) did he like in each?
2. For a three.js scene with a custom `onBeforeCompile` light patch and MeshBasicMaterial everywhere, what is the cheapest way to add per-pixel directional + hemisphere + AO + a shared env reflection to room-only surfaces? What does each added GLSL line cost in program link time on Windows ANGLE / D3D11, and is a separate small room-only shader (a few programs) cheaper than extending every aqPatch program?
3. Lightmaps for a parametric, user-editable room: how would you bake or generate AO / soft shadow textures for boxes (wall, floor, stand, table) whose size, position and style change? Procedural analytic box AO / soft-shadow terms in the shader versus baked atlases versus a few cached kits.
4. Is a static pre-rendered room backdrop practical with a free orbit camera (az / el / distance bounds, tank placement, side walls, AR)? What is the smallest set of views / parallax proxy that still looks right?
5. Which screen-space effects are realistic on an Iris Xe laptop and an iPhone 11 / A54 at 30 fps, given the existing transmission, water, caustics and cast-shadow passes? Does a half-resolution GTAO or a contact-shadow pass avoid EffectComposer by drawing inside the existing render loop?
6. Glass: how to get edge thickness, green edge body and Fresnel reflection on thin panes without refraction or a second scene pass; bevel and highlight techniques for crisp box edges without a normal map.
7. Size: with a 1350 KB first-tank budget, which assets (KTX2 / Basis, LUTs, small lightmaps) can load lazily after first paint, and how to measure decode / upload / link separately on low-end devices?
8. How should a benchmark separate noise (A/A p95 6-16 ms on an iGPU) from small effects, and which real-device tiers (Iris Xe, M1, A54, iPhone 11) are the minimum evidence before a default flip?
9. Tone / colour: should room surfaces enter the ACES curve (they are kept out today for a warm wall spill), and what grade (white balance, bounce colour, vignette) best matches a soft product render without shifting fish colour fidelity?
10. A quality-tier design: which of the above belong in Low, Medium and High so that all tiers "look like the same product" (the brief's wording)?

## 7. Not done / unknowns (summary)
- The accepted reference images: not found; gap analysis uses the brief text and Nathan's real photo.
- No new GPU / cold-link / bundle measurements (recon only). No Iris Xe, M1 or phone data.
- The `TankLook_ember_realism_pass` folder was not examined; RR4 `sheen` cost never recorded.
- Gap ranking is my visual judgment of two pictures, not a user test.
