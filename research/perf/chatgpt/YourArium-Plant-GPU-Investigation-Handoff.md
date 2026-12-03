# YourArium — plant GPU workload: growth-index experiment
**Independent read-only follow-up | 2026-12-03 | candidate investigation, not an implementation**

## Coordinator summary
Do not launch a conflicting plant geometry lane. Coordinate with VP2/plant worker owners, BU1 (flow-driven sway), and A4 (cache retention) first. Prefer A6a as the next implementation; this is a separate, measurement-gated investigation to run when capacity permits. Nathan closed fish LOD; do not reopen it or trade plant quality away without approval. Snapshot main `5568b6375633312ed02bf17b7b078b82c47a7d14`, remote ready list empty when read, actual local activity unknown. No changes made.

## 1. What the prior measurements establish

`research/perf/pf1-baseline.md` reports a stress tank with 260 plants and 122 rendered fish, 6.65M submitted triangles; plants ~2.50M, average ~9.6k per plant, range 2–56k. In one alternating hide-bucket experiment, plants were the largest GPU category (10.8 ms of 28 ms, 260 draws). The resolution experiment returned 37.6/37.1/37.2 ms at 1216×752 / 608×376 / 304×188. That supports a geometry/vertex-work limitation in that workload, not proof that every scene is geometry-bound. Merging single-pass fish draws improved CPU and left GPU largely unchanged. These are historical measurements, not new results. Repeat with current main, real hardware, same quality and settings. Do not interpret raw triangle reduction as a proportional GPU improvement.

## 2. Confirmed source behavior: future growth still submits indices

`src/render/items.ts:1390–1433`: the plant plan builds full growth, optionally bends or grounds it and caches the result. Normal GPU mode calls `grownView(src, gr, ...)`. The CPU reveal is lazy, used for bounds, picking, export. In `src/render/plant3d.ts:398–423,1536–1580`, `liveOf` filters permanently unavailable form triangles; `gpuParts` makes a shared index from `G.idx` or `src.index`; `grownView` always attaches this same index, regardless of current growth `g`. It shares position/color/uv/normal and growth buffers. `GROW_VERT` (`1517–1527`) collapses not-yet-grown vertices to their anchors but still submits the index and runs vertex work, including sway. Some collapsed vertices have distinct anchors, so an all-hidden triangle is not necessarily mathematically degenerate. The CPU `revealPlant` path (`1412–1450`) instead omits triangles where all 3 growth factors are nonpositive. `shaderReveal` (`1601–1614`) provides a CPU counterpart of the actual GPU transform and returns the full submitted index.

**Confirmed:** there is a structural opportunity to avoid submitting indices for triangles that cannot contribute at the current growth. **Not confirmed:** how many of the 2.5M stress triangles are such triangles, whether they are visually invisible under all forms/sway/shadow paths, or whether omitting them saves enough GPU time to justify CPU/cache overhead. Some scenes may use mature plants and gain almost nothing. Do not promise a gain.

## 3. Measurement-first experiment P-G1

No production changes for the first pass. Use the existing browser dev handle `__gb`, the PF1 stress scene, `scripts/perf-baseline.mjs`, and page-side instrumentation. Inventory live plant meshes (`userData.plant`, geometry `aGrowth` or `userData.growth`), including shared buffers; report per mesh and by species/variant (when available):

- current growth, submitted index triangles, distinct indexed vertices, counts of triangles with all three growth factors nonpositive at the current growth, permanently excluded forms, mixed-growth triangles, and visible/mature triangles;
- total indices and bytes, not just counts of geometry wrappers; distinguish shared buffers by identity;
- source geometry vs drawn geometry, stable growth vs scrubbing, current waterline/twin/pad/bend conditions, vertex cost with and without sway/current;
- CPU p50/p95, GPU timer-query median/p95 (alternating A/B, reject disjoint), calls and triangle counts, actual frame cadence, worker and loading status. No extra foreground dev servers.

Evaluate current eligibility using the exact float32 shader semantics (not simply `g <= start`):

```ts
const u = Math.fround(g);
let s = w > 0 ? Math.fround(Math.fround(u - a) / w) : u >= a ? 1 : -1;
if (e > 0.5 && e < 2.5 && ((e < 1.5) === (u >= c))) s = -1;
// candidate triangle only if all three vertices have s <= 0.
```

Read `aGrow` (the packed start,width,form,cut tags), `aAnc`, and actual `geometry.index`. For exact shader parity, use `shaderReveal` as a test oracle; CPU reveal has slightly different boundary arithmetic, and CPU omission is evidence of intended growth behavior, not proof of equivalent GPU pixels. Check collapsed positions/anchors and sway; first run with clock frozen and compare pixels, then repeat deterministic motion samples. Include cut switches, partially grown stems/straps, emersed/submerged twins and pads, carpets, tank edge clipping, floaters and epiphytes. Check cast shadow and reflection passes, selection/picking and exports. Preserve all triangles that are visible or that could contribute under the actual transform. If the omitted triangles currently draw unintended artifacts, treat that as a separate visible correction with review, not silent optimization.

### Controlled index-only prototype

For a disposable scene/test process, compute an alternative index containing retained triangles in original order. Leave all vertex attributes, shading, geometry, growth values, culling bounds and renderer settings unchanged. Do not mutate the shared `p.index` or source geometry; use a distinct view-owned index (and dispose it with its view) for the experiment. Build index once outside timed steady-frame A/B. Measure creation/upload cost separately; warm both variants first. Retain original index on fallback. Same animation clock for both. Report triangle removal and GPU results at growth values near planting, 0.25, 0.5, 0.75 and mature (adjust to real normalized growth convention); also actual natural tank growth distribution. Preserve mixed-growth triangles, avoid deduplication/reordering, and use conservative filtering when unsure. Compare to existing CPU reveal path for context, but do not switch wholesale to it: that would change buffer allocation and scrubbing behavior.

Do not cache a separate full index per arbitrary slider step. If promising, consider bounded coarse buckets where a triangle is omitted only if it cannot contribute throughout the bucket (including form transitions), or exact small cache keyed by quantized growth with explicit invalidation and ownership. More sophisticated interval ordering / prefix indices are later options, and reordering can change deterministic output. Prefer a simple measured solution. Existing `dropPlant` and `grownView.dispose` deliberately share attributes: `grownView.dispose` currently clears its index before invoking the base disposal. A new owned index must not be cleared in that branch or leaked; don't free the shared index from any view. Account for A4 memory tests, asset/worker prebuild and raycast CPU geometry. Never build index every animation frame. Avoid new dependencies and scene version changes.

### Gate before implementation

Candidate gate (engineering proposal, not user-approved performance requirement): investigate if actual planted/stress scenes have >=15% removable plant indices, or >=0.5M removable indices in the stress case; accept only if repeated hardware A/B finds at least ~0.5 ms or 10% improvement in GPU steady draw for targeted workloads, no meaningful edit/scrub slowdown or cache retention growth, and equivalent pixels outside A/A jitter. If lower-growth-only benefit is narrow, document that and stop rather than force a solution. Require current main comparison, not Oct/Nov data.

## 4. If P-G1 fails: next experiments, not approved changes

1. **Attribute-aware vertex/index optimization.** `plant3d.ts:194–247` procedurally tessellates leaf blades and stalks; `plantGeometry` merges parts at `1334`. Inventory geometry and index efficiency. Exact duplicate vertices may only merge if all visible attributes and growth anchors/tags match, including CPU piece/parent data, normals, UV seams and form tags. Double-sided leaves may encode different front/back appearance; do not collapse them by assumption. Count actual opportunities before running meshoptimizer; preserve picking/export and shader inputs.
2. **Per-plant distribution.** Identify top variants and geometry builders responsible for 80% of total triangles. Determine whether specific tubes, clumps, dense leaves, moss/carpet, or mature stems dominate. Audit worst cases instead of reducing every species' segment counts. Screen-space LOD/decimation is a later, visually gated decision, not this task. No quality downgrade for normal zoom or export.
3. **CPU first-build cost vs GPU steady cost.** Worker prebuild (`items.ts:1253–1295`, `plantWorker.ts`, `plant3d.ts:1874–1910`) already transfers typed arrays, shares base attributes and caches results. Do not reinvent this. Use A4 retention metrics and real cache hit/miss/bytes to decide whether additional caching is justified. Fix worker error in-flight cleanup only if its owner assigns that earlier A5 item.

## 5. Tests and handoff evidence

Start with `test/growth.test.ts` and discover the existing shader-reveal, worker, plant-variety and growth-related tests in current checkout. Add boundary tests for zero width, exact start/end, cut crossover, partially visible triangles, old vs new vertex transforms, shared-resource disposal, index ownership and same visible pixels in stills/motion. Existing test/growth invariants (more growth never fewer visible triangles for relevant types, no-growth geometry unchanged) must remain. Use at-planting and mature scenes, planted/iwagumi/reef as applicable, compare and high-DPR/mobile. Run fresh dev server, capture A/A then A/B, actual hardware, build + focused tests before queue. Coordinator assigns request/lane and gb-ship process. Do not ship unless verified and approved by owner.

## Source anchors

- [PF1 baseline and resolution test](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/research/perf/pf1-baseline.md)
- [Plant item build path](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/items.ts#L1390-L1433)
- [Permanent-form filtering](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/plant3d.ts#L398-L423)
- [CPU reveal](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/plant3d.ts#L1412-L1450), [GPU vertex shader](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/plant3d.ts#L1517-L1531), [GPU index/view/disposal](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/plant3d.ts#L1536-L1587), [shaderReveal oracle](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/plant3d.ts#L1601-L1614)
- [Leaf tessellation](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/plant3d.ts#L194-L247), [geometry packing](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/plant3d.ts#L1874-L1910)

**Limitations:** source review only, no measurements on current main, no local checkout/build/test, no code or queue changes. This is a candidate experiment. Current local ownership, actual scene growth distribution and runtime performance must be established by Claude. Exact live build unverified.
