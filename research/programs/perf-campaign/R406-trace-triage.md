# R406 trace triage: the three largest main-thread tasks of the 2026-12-16 home-laptop trace (D01 / D02)

Status: reconnaissance only (2026-12-17). No benchmark was run, no production code changed, no default touched. Source read at main `71edab992`.
Labels: **[measured]** = read directly from the trace or the code; **[estimate]** = arithmetic on measured numbers; **[hypothesis]** = not tested. One trace is one observation: nothing here is a causal claim.

Privacy: the raw trace stays in the owner's private folder. It was gunzipped in memory only (nothing written to disk), and only aggregates are published here: task counts and durations, function names, script bundle names (no URLs, no query strings, no page titles, no screenshots). The aggregation script is `scripts/r406-trace-aggregate.mjs` (prints aggregates only; takes the trace path as an argument).

## 1. What the trace contains (measured)

- Renderer main thread (`CrRendererMain`): 29,426 RunTask events; 70 over 50 ms, 11 over 100 ms, 3 over 500 ms, 2 over 1 s (matches the handoff).
- `requestAnimationFrame` callback gaps (FireAnimationFrame starts): 6,814 callbacks; p50 7.0 ms, p95 25.5 ms, p99 44.0 ms, max 2,325 ms; 46 gaps over 50 ms, 14 over 100 ms. Profiler overhead and extensions are in these numbers.
- Largest tasks (trace-relative start, duration): 27.96 s 2,323 ms; 21.68 s 1,110 ms; 22.99 s 994 ms; 0.03 s 313 ms (profiler start, not app work); then 195, 190, 187, 165, 148, 146 ms.
- **New finding, not in the handoff table:** of the 70 tasks over 50 ms, **57 are dominated (self time) by three.js `getVertexPosition` inside `Mesh.raycast`**, total task time 3,904 ms, individual tasks 50 to 165 ms, from 27 s to the end of the trace (about 1.4 per second). Together they are 3,904 ms of task time, comparable to the three headline tasks combined (4,427 ms), but repeating rather than one-off. See section 6.
- The other long tasks: two browser-extension content scripts (190 ms and 187 ms; not app code), a tank item build step (195 ms), a light-out chunk (91 ms), four texture uploads (222 ms combined), a reveal cross-fade (55 ms).

## 2. Bundle names to source (served chunk names; build hashes not resolvable to a commit from the data)

No source maps, and the trace holds no deploy revision, so the hashed names cannot be tied to a commit from the trace alone. The chunk names are stable Vite names, so the mapping below is by name plus matching call structure. Confidence is stated per row.

| Served chunk (hash omitted) | Source it corresponds to | Basis | Confidence |
|---|---|---|---|
| `three.module` | three 0.170 (package.json `^0.170.0`) | name; `getDataURL`, `Material.copy`, `getUniforms`, `renderBufferDirect` are three internals | high |
| `files` | main app chunk: `src/render/viewer.ts` (`drawGoverned`, `buildAndLink`, `build`, `draw`, `update`, `hitTest`, `hitTest0`, `handleAt`) | unminified names survive for class methods | high |
| `build` | `src/render/build.ts` | name; callers `buildAndLink > build` | high |
| `swim` | `src/render/swim.ts` | name; the anonymous callback calling `clone` is the `root.traverse` callback of `hookCalm` (swim.ts:110-118) | medium-high |
| `swimWorld` | `src/render/swimWorld.ts` plus `src/render/swimField.ts` (swimField is imported only by swimWorld) | name; minified `j`, `E`, `te` called from a viewer `update` | medium; which exact function `te`/`E`/`j` is cannot be shown without source maps |
| `discoverLite` | probably `src/interact/pointer.ts` handlers (the anonymous and `addEventListener.passive` callers of `handleAt`/`hitTest`) | call structure; pointer.ts:394 is the only `handleAt` caller on pointer move | medium |
| `items`, `rockgen`, `substrateBrands`, `lightout` | `src/render/items.ts`, `rockgen.ts`, a substrate brand data module, lightout | name | medium |
| `overlays.js`, `content.js` | not app code (extension content scripts) | no hash, not Vite-style | high |

To tie hashes to a commit: fetch the deployed asset manifest for the build that was live on 2026-12-16 about 20:57 local (see R406-test-plan.md, item N1), or ask the owner for the page's chunk hashes; the CI deploy record gives the SHA.

## 3. Task A, 21.68 s, 1,110 ms: image serialization inside a fish material clone

**Measured stack (sampled):** `buildAndLink > build > (tank build in the build chunk) > swim chunk anonymous callback > Material.clone > Material.copy > Texture.toJSON > Source.toJSON > getDataURL > canvas.toDataURL`. `toDataURL` is 1,224 of 1,964 main-thread samples in the window (62 %, about 650 ms at the handoff's 651.8 ms estimate). GC in the window about 30 ms. The remaining samples are tank build work (item and rock builders, `Z`/texture work).

**Mapped to code [measured, by reading]:**
- `src/render/build.ts:2032` calls `hookCalm(m)` for each swimming fish mesh (and `src/render/cling.ts:43` for crawlers).
- `src/render/swim.ts:117` clones each built-in swim material per fish (`mat.clone()`), because of the R208 per-fish uniforms fix. The comment on that line already notes that `clone()` JSON-copies `userData`.
- Three's `Material.copy` does `this.userData = JSON.parse(JSON.stringify(source.userData))` (three 0.170). `JSON.stringify` calls `toJSON` on any value that has it.
- `src/render/fish3d.ts:963` (with `fish3d.fade`, which defaults true, fish3d.ts:18) puts a **THREE.Texture in the material's userData**: `m.userData.plain = p.sharp ? t.map : t.plain`. `lighting.ts:696-697` reads it as the `uPlain` uniform.
- So every `mat.clone()` of a fish body material runs `Texture.toJSON`, which serializes the image with `canvas.toDataURL` (a PNG encode of the fish art canvas); `Texture.toJSON` with no shared `meta` argument caches nothing, so it repeats per clone.
- After the clone, line 117 replaces `userData` with a shallow copy, so the serialized string is thrown away: the encode is pure waste. [hypothesis that nothing else needs it: the shallow copy on the same line rebuilds `userData` anyway.]

**Evidence for:** exact function chain in the trace matches the code path above, which is the only site in `src/` that clones a material whose `userData` holds a Texture in a build path (grep of `.clone(` in build.ts/swim.ts, `userData.plain` consumers). Evidence against / unknown: the number of fish and the art canvas size in the traced tank are not in the trace, so the 650 ms cannot be split into per-fish cost; it may be the first build only (later builds may reuse cached materials) [hypothesis].
**Trigger:** any full build with swimming fish (open tank, load, example, edit that forces a full rebuild). **Frequency:** once per fish body material per full build [estimate: linear in fish count; to be measured, plan item T2]. It occurs on every user's every full build, not only on the home laptop; the cost per encode scales with CPU, not GPU (consistent with a freeze on both Intel and NVIDIA).
**Fix candidates (none authorized):** detach the texture from `userData` for the duration of the clone; or build the per-fish material by explicit copy instead of `clone()`; or cache one per-fish variant per species. Each preserves rendering exactly (the shallow `userData` copy at line 117 already restores the field).

## 4. Task B, 22.99 s, 994 ms: swimming-field work inside the frame's update

**Measured stack:** `drawGoverned > draw > update (viewer chunk) > j > E > te`, all in the `swimWorld` chunk; `te` alone is 990 of 1,463 samples (68 %), `E` self 259 (18 %), so `te`+`E` is 85 % (about 845 ms of 994 ms; handoff figure 880.6 ms). GC about 11.5 ms. It starts 1.3 s after Task A ends and is the first update after that build.
**Mapping [hypothesis, medium]:** by call shape this is `swimFieldFor` (`j`) calling `buildSwimField` (`E`) with its grid loop calling a signed-distance helper (`te`), i.e. a **rebuild of the collision field**: `src/render/swimWorld.ts:9-12` rebuilds when `worldKey` changes (a full `JSON.stringify` of tank, items, terrain, water level, substrate and layout), and `src/render/swimField.ts:115-` fills up to `maxCells = 150000` cells (default) against every scene primitive, synchronously, in the frame. Callers: roam.ts:89, cling.ts:29, crawl.ts:98, so the first update after any scene-changing edit pays it. Not verifiable from minified names: if `te` were instead `worldKey`'s `JSON.stringify`, the self time would be the same shape; the 994 ms single occurrence favors a rebuild (a per-frame stringify would repeat), but this is unproven.
**Evidence for unbounded/repeated update work:** none in this trace. Only one task is dominated by these functions; the update path does not show up among the other 69 long tasks. So "unbounded simulation update" is **not supported** as a recurring cause by this trace; a one-time synchronous field rebuild after an edit is the better-supported reading.
**Trigger / frequency:** first update after a world-key change (every edit that moves, adds or removes an item, changes terrain, water level, substrate or layout) [estimate from code]. A steady-state cost is also possible: `worldKey` stringifies the item list once per call (roam, cling, crawl each per update, about 3 per frame) [hypothesis, not visible in this trace, cheap to measure: plan item T4].
**Fix candidates (none authorized):** build the field off the frame (idle/worker, or lower resolution first then refine); key it on a cheap version counter instead of `JSON.stringify`.

## 5. Task C, 27.96 s, 2,323 ms: synchronous program link wait at first use

**Measured stack:** `drawGoverned > draw > render > (frost/viewer `renderer.renderBufferDirect` wrapper) > three `renderBufferDirect > setProgram > Program.getUniforms > onFirstUse > getProgramInfoLog`; `getProgramInfoLog` is 4,185 of 4,370 samples (96 %, about 2.2 s); `getShaderInfoLog` 42, `getProgramParameter` 16, `shaderSource` 10. A single animation frame (FireAnimationFrame 2,322 ms), no input handler inside it.
**Mapped to code [measured for the path, hypothesis for the cause]:** three's first-use path asks the driver for the link status and info log, which blocks until the program has finished linking. The app links programs ahead of time only on **full** builds (`viewer.ts:575-580` `buildAndLink` returns early unless `lastBuild` includes `'full'`; `startLinks` viewer.ts:670-) and idles a variant precompile for the frost film (`precompileVariant`, viewer.ts:297, only after 400 ms idle). Any draw that meets a program nobody asked the driver to link yet therefore waits on the link inside `drawGoverned`. D3D links are documented in the code itself as seconds long (viewer.ts comment above `startLinks`, "26-100 s" cumulative on a first Windows visit; 18-22 s cumulative GL link time on photo-60t in P2).
**Candidate triggers [hypothesis, none verified]:** (a) an incremental (non-full) edit that introduces a new material or program variant (adding substrate, a new rock/plant type, a different light or water option); (b) a quality-level change (`applyLevel`/`setFrostPlain`, viewer.ts:277-291 flips material flags with `needsUpdate`); (c) a previously hidden mesh drawn for the first time (reveal parts, fish visibility); (d) a different clip-plane count (`primeClip` exists because the clipping-plane count changes the program key).
**Not explained by:** NVIDIA vs Intel alone (the stall appears on both per Nathan, and a link wait is driver time on whichever adapter is active); the cumulative 18-22 s figure (P2) is not wall time and is not comparable.
**Frequency:** one in this 67 s trace (plus the smaller 195 ms task, which is a build step, not a link). Whether it recurs in normal sessions is unknown; the rarity matches "occasional freeze". Needs plan items T3/N3 (GL call timing by edit type) before any fix is chosen.
**Fix candidates (none authorized):** start (async) links for every variant an edit introduces before the draw that needs it, extending `startLinks` to incremental builds; gate a draw on `isReady` as `readyParts` already does in the reveal.

## 6. H4, the pointer-hover raycast (57 of 70 long tasks)

**Measured:** call chain `pointermove listener > handleAt (viewer) > hitTest > hitTest0 > Raycaster.intersectObjects > Mesh.raycast > _computeIntersections > getVertexPosition`, one rockgen raycast wrapper also appears. Per call 50-165 ms in this scene.
**Code (read):** `src/interact/pointer.ts:394` runs, on every mouse move with no button down, `viewer.handleAt(...) && viewer.standAt(...)` only to choose the pointer cursor over a cabinet door handle. `viewer.ts:1224` `handleAt` calls `hitTest` first, which runs the full pick (`hitTest0`, viewer.ts:1193-1217: the ray against every fish mesh and every non-plant item mesh, then the plant meshes if nothing else hit), and only then checks `S.stand.show` and `rayHitsDoorBox`. The pick result is discarded; `handleAt` only needs the ray. No BVH exists in the repo (`grep` for three-mesh-bvh and `computeBoundsTree`: none), so each raycast walks triangles. The early return for "no stand shown" is after the expensive part.
**Evidence for / against:** strong that this is the dominant repeating cause of long main-thread tasks in this capture [measured]. Unknown: whether the owner's tank has a stand; whether Chrome coalesces more pointer events in a normal session (the trace is profiled, which inflates cost) [hypothesis: unprofiled costs are lower, same shape]. It is a **mouse-move jank source, not a 5 s freeze**, but it explains a share of the sluggish feeling and INP; the 1.2 s INP is more likely from Task C (the 2.3 s frame) than from this.
**Fix candidate (none authorized):** `handleAt` and `standAt` use only `this.ray` and the viewport; split `hitTest0`'s ray setup from the pick, and skip the cursor probe when no cabinet stand is shown. Visual and behavior output unchanged. Expected effect [estimate]: removes about 57 of 70 long tasks from this capture.

## 7. Hypothesis scorecard (the handoff's three, plus one)

| Hypothesis | Verdict from this trace | Call sites | Trigger | Frequency |
|---|---|---|---|---|
| Blocking shader create/link/introspection | **Supported** for Task C (96 % of the task in `getProgramInfoLog`); trigger unidentified | `renderBufferDirect > getUniforms` first use; links started only in `startLinks` after full builds | a draw meeting an unlinked program | once in 67 s [measured]; recurrence unknown |
| Unbounded sim/update work | **Not supported** as recurring; one synchronous field rebuild (Task B, hypothesis for identity) | `swimFieldFor > buildSwimField` | first update after a world edit | once in 67 s |
| Texture/image serialization | **Supported and mapped** for Task A (62 % toDataURL) | `swim.ts:117` clone of materials whose userData holds a Texture (`fish3d.ts:963`) | each full build with fish | per fish body material per full build [estimate] |
| (new) Hover raycast with no BVH | **Supported**, largest repeating source | `pointer.ts:394 > viewer.ts:1224 > 1193` | every mouse move over the canvas | 57 tasks in about 40 s |

## 8. Ranked likely causes of the owner's reported freezes

1. Synchronous link wait at first use of an unlinked program (Task C): confidence medium. Explains the longest stall (2.3 s, GPU near zero because the GPU process is busy linking/idle, CPU wait), occurs on any GPU. One trace.
2. Material-clone image serialization (Task A) plus the field rebuild (Task B) after builds/edits: confidence medium-high for A (stack and code agree exactly), medium for B (identity of minified function unproven). These explain slow tank loading and post-edit stalls rather than orbit freezes.
3. Hover raycast on mouse move (H4): confidence high that it is real and large; low-medium that it explains the owner's "orbit freezes" (the capture shows 50-165 ms hitches, not seconds).

Nothing here explains a ~5 s freeze that was not captured; that remains open.

## 9. Not claimed

No fix was tried or timed. The trace's profiler, extension scripts and a 313 ms profiler-start task inflate and add noise. Sampled self time is not exact API duration. Task order within the trace (build, then update, then link wait over 6 s) is a coincidence of one session, not evidence of one chain.
