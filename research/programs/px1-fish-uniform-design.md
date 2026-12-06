# PX1 design note: per-fish uniforms without a full program refresh per fish mesh (R329 objective 1)

Status: DESIGN ONLY, no code. For review by AX1 (mouth, fin, gill, breathe, strike, finart uniforms) and LO1 (tail, body wave, thrust), then Nathan only if a pixel changes. Date 2026-12-06. Evidence: `research/chatgpt/PX1-fish-cpu-2026-12-06.md`.

## 1. The problem in one paragraph
three.js (r170 here) uploads a program's uniforms only when the material changes between two draws (`WebGLRenderer.setProgram`, `refreshMaterial`). The swim, mouth, fin and rig uniforms are **global** objects (`SWIM`, `MOUTH_U`, `FINART_U`) that `hookCalm` (`src/render/swim.ts`) rewrites from `root.userData` in each mesh's `onBeforeRender`. Fish of a species used to share materials, so the second fish drew with the first fish's values (R208 "ghost body"). The fix gave every fish its own clone of every swim material, which forces a refresh of **every uniform in the program** at every fish mesh. Measured: planted 344 fish meshes with 283 materials behind 7 programs; per frame the full refresh (`upload`, `refreshUniformsCommon`, `setProgram`, array uniform calls) is the largest fish CPU term. The alternating-frame ceiling for removing all of it (sharing materials, pixel-wrong) is about 1 ms planted, 1.5 ms blackwater, 5-6 ms stress.

## 2. Which uniforms are truly per fish (from `hookCalm`, `mouthDraw`, `finDraw`)
Source of each value: `root.userData`, written once per fish per frame by `roam.update` / `cling.update` / `crawl.update` (`roam.ts` lines 100-130) and, for the articulation channels, by AX1's drives. All are read **once per mesh draw**, about 11 times per fish per frame, unchanged between those draws.

| Group | Uniforms | userData source | Owner | Changes |
|---|---|---|---|---|
| Time | `uSwim` (time, strength) | `Viewer.draw` | viewer | once per frame, global, not per fish |
| Tail and body wave | `uCalm`, `uBeatT`, `uBend`, `uUnd`, `uCurl`, `uSS`, `uDip`, `uFold`, `uThrust` | `calm`, `beatT`, `bend`, `und`, `curl`, `ss`, `dip`, `fold`, `thrust` | LO1 (`swimSim`, `tailSim` feed these through roam.ts) | per fish per frame |
| Head | `uHeadWhip` (vec2: amplitude, Hz) | `headWhip`, `headWhipHz` | LO1 | per fish per frame |
| Breath | `uBreath` | `breath` | LO1 / AX1 | per fish per frame |
| Fins | `uFlare`, `uDFold`, `uFinAmp`, `uFinCalm`, `uPelvAmp`, `uFnMo`, `uFnRay` | `flare`, `dfold`, `finAmp`, `finCalm`, `pelvicAmp`; `uFnMo`, `uFnRay` are global switches written only by the `fins1` review scene, never per fish in a tank | AX1 (fins), roam.ts | per fish per frame (`uFnMo`, `uFnRay` not per fish) |
| Pectoral brake | `uPecBrk` (`FINART_U`) | `finDraw(ud)`: from `calm` history when `?finart=1` | AX1 | per fish per frame (written 0 when off) |
| Contact | `uContact`, `uContactN` (vec3, rotated by the inverse root quaternion), `uRest` | `contact`, `contactN`, `restY` | LO1 / settle code | per fish per frame (`uContactN` needs the root quaternion) |
| Identity | `uSwL` (body length), `uSwO` (vec2: root x + id*137.3, z + id*71.1) | `roam`/`cling` spec, `root.position` | roam | length static per fish; `uSwO` changes with position |
| Mouth, gill | `uMoB`, `uMoM`, `uMoK` (vec4: gape, oper, protr, throat) | `branchio`, `moA[44]`, `gape`, `oper`, `protr`, `throat` mixed with `breathChannels` and `strikeChannels` | AX1 | per fish per frame |
| Mouth anatomy | `uMoA`, `uMoJ`, `uMoY` (vec4 each), `uMoR`, `uMoH` (mat4 each) | `moA` Float32Array (anatomy), constant per fish after build | AX1 | **static per species (per fish after build)**, rewritten every draw today because the uniform is global |

Not per fish (never re-sent usefully): the texture map, colour, opacity, fog, clipping planes, light arrays, jets; these are material or frame level.

Counting: about 20 scalar-ish uniforms plus 2 mat4, 3 vec4 anatomy, one vec3, two vec2 per fish. `mouthDraw` today also allocates two 16-float spread arrays per call (`elements.splice(0, 16, ...a.subarray(...))`), garbage per mesh that the garbage collector pays for.

## 3. Why R208 needs per-fish values (what must stay true)
The invariant: **at the moment a fish mesh is drawn, every per-fish uniform of that mesh's program equals that fish's value**, regardless of which fish was drawn just before. Any design must keep it for: two fish of one species adjacent in the sort (the ghost), the same fish's meshes in different programs (body, fins, eyes use different programs: 7 program keys), a fish drawn twice (two viewports, reflections or the pair view), and transparent layers sorted back to front (fish A layer 0, fish B layer 0, fish A layer 1 ...).

## 4. Options, cheapest first, each with its ceiling and risk
| Option | What it does | Pixel risk | Expected gain (ceiling) | Touches |
|---|---|---|---|---|
| **A. Once per fish per frame, JS only** | Compute the per-fish uniform record (including `mouthDraw`, breath, strike, finart) once in `roam.update` / the frame prelude into a flat typed array on `userData`; `onBeforeRender` then does only plain copies (no spread, no allocation, no repeated mixing). The three.js refresh stays. | None (same numbers, same order of writes; prove with exact uniform trace) | CPU of the per-mesh hook: ceiling measured in section 6 | `swim.ts hookCalm`, `mouth.ts mouthDraw` (AX1), `finArt.ts finDraw` (AX1) |
| **B. Lean programs per part** | Eyes, scutes, barbels and plain parts get a program whose declarations only carry what they use (rig + calm), not the full mouth and fin block; body and fins keep theirs. Cuts the number of uniforms three walks and uploads per mesh. | None if shader math is untouched; recompiles | proportional to the uniforms removed; unmeasured | `swim.ts` patches, `fish3d.ts` material patches (AX1 shader code) |
| **C. Share materials, push per-fish uniforms directly** | One material per part and species; per draw, set only the per-fish uniforms through the compiled program's uniform locations after three has bound the program. three.js has no hook between `setProgram` and the draw call. Needs a thin patch around `renderBufferDirect` (the viewer already overrides it, `Viewer.renderer.renderBufferDirect`) or a vendored three patch. | Medium: the ghost bug if the push misses a program or a draw path | the full measured ceiling (1 / 1.5 / 5-6 ms) | `viewer.ts`, `swim.ts`, any shader reading per-fish uniforms; all of AX1/LO1's new uniforms must register in one list |
| **D. Per-instance data (InstancedMesh or a fish data texture)** | Per-fish values in an attribute or a texture row, one draw per part per species. | High: picking, selection box, per-fish visibility, sorting, culling all change | largest (also draw calls) | everything that touches fish meshes; not proposed now |
| ~~UBO via `uniformsGroups`~~ | Looks natural but three r170 only binds uniform groups for `ShaderMaterial` / `RawShaderMaterial`; the fish materials are built-in materials patched through `onBeforeCompile`. Rejected unless the fish move to real ShaderMaterials. | n/a | n/a | n/a |

**Recommendation:** do A first (safe, exact, small, helps even if C never ships), measure its real gain by alternating frames against the section 6 ceiling, then decide on C only if the remaining gap on stress justifies the risk. B is a good second candidate if the uniform count dominates after A. D is out of scope for this program.

## 5. How correctness is proven (any option)
1. **Flag off = main**: a URL flag (`?po1=fishu`, default off, never in a saved scene); with it absent, byte-identical behavior (same code path guarded by one boolean at hook build time).
2. **Uniform trace**: with a test hook, record for every fish mesh draw the full list of per-fish uniform values at draw time (name, value) for a seeded scene with two same-species adjacent fish, a hovering and a cruising fish, a strike fired, `?breathe=1` and `?finart=1`; flag on must equal flag off exactly, draw by draw. This is the test that catches the ghost.
3. **Pixels**: frozen-clock stills, planted and blackwater, normal and close view, flag on vs off: differences at the A/A floor (a few dozen pixels, channel delta 1).
4. **Alternating-frame A/B** (CPU p50 and p95, GPU unchanged) on planted, blackwater, stress, plus an A/A run; draw-gap tail and long-frame counts must not get worse (the unicache lesson).
5. Any visible difference is Nathan's decision with a strip; PX1 does not call a difference equivalent.

## 6. Ceiling of option A (measured)
Alternating frames, A = every fish mesh's `onBeforeRender` replaced by a no-op (stale uniforms, pixel-wrong), B = the real hook; 3 runs x 200 pairs, pinned, `scripts/lowprio.ps1`. Result: CPU ratio no-op/real hook per run: planted 0.955 0.956 0.957 (about 4.5 %, 0.7 ms of 15), blackwater 0.975 0.986 0.972 (about 2 %, 0.3 ms), stress 0.962 0.954 0.946 (about 4.5 %, 2 ms of 45); GPU ratio 0.97-1.01 (A/A floor +-2 %). Raw: `research/chatgpt/data/PX1-fish-cpu/obr-*`, `analysis-obr.txt`; script `research/perf/px1/fish-obr-ceiling-ab.sh`. So option A alone is worth at most about 0.7 ms planted, 0.3 ms blackwater, 2 ms stress; the full material-sharing ceiling (1 / 1.5 / 5-6 ms) is about twice that, so option C is where the stress-scene gain is, at higher risk. Option A is still the right first step: it is exact and it is the groundwork for C (one per-fish record).

## 7. Touch points for AX1 and LO1
Listed in the shared notes folder, `PX1-uniform-design-for-AX1-LO1.md`: the one-record contract (every per-fish value must be a field read at a single place), which functions would change, and the questions each lane has to answer before any code is written.

## 8. Open questions
- AX1: is `moA` (anatomy) really constant per fish after build, or can it change at runtime (a species swap, the review page sliders `?scene=mouth1`)? If constant, `uMoA/J/Y/R/H` can be skipped whenever the previous mesh was the same species.
- AX1/LO1: any planned new per-fish uniform must be added to the one list in `swim.ts` (name, type, default, source field), or option C cannot push it. Is that acceptable?
- LO1: `uBeatT`, `uBend`, `uUnd`, `uThrust` come from `tailSim` through `roam.ts`; confirm no other writer sets `SWIM.*` directly (grep: the only other writers are `viewer.ts` for `uSwim` once per frame, `mouth.ts` for `MOUTH_U`, and the `fins1` review scene for `uFnMo` / `uFnRay`).
- Coordinator: is a vendored three.js patch (option C) acceptable, or only changes inside `src/`?
