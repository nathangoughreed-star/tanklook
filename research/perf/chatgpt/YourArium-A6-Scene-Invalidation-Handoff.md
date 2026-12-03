# YourArium engineering handoff — A6: scene invalidation and unnecessary builds
**Independent review | 2026-12-03 | read-only | implementation not started**

## Coordinator summary
Nathan approved continuing independent ChatGPT engineering investigations while Claude Code handles local implementation and verification. The A1/A2/A4 performance lane is already assigned; do not redo its work. This is the next investigation, corresponding to A6 of the earlier audit. Ask the coordinator to record/assign it and coordinate changes to `viewer.ts` with that lane. Use the existing worktree and merge-queue process. No scene schema version change. No direct push to main.

Inspected main: `5568b6375633312ed02bf17b7b078b82c47a7d14` (2026-12-03 13:15:42 UTC); no `ready/*` entries returned at the time of inspection. An empty remote queue does not mean local lanes are idle. The latest C32 handoff includes ongoing plant, behavior, substrate, and equipment work; Nathan separately confirmed the A1/A2/A4 lane was started. SB4 is recorded in R278. Recheck current main, request log, local lane ownership and queue before editing. Exact live build number not verified. All line numbers below refer to the pinned snapshot.

## 1. Findings and priority

| ID | Finding | Evidence status | Likely benefit | Effort | Risk |
|---|---|---|---|---|---|
| A6a | Plant purchase quantity, Discover switches and locks enter the full-build environment key | Confirmed source control flow; resulting wall time unmeasured | High for affected edits | Small | Low–medium |
| A6b | All non-view Store events schedule a build; even a zero-part patch executes broad work and increments the shadow/reflection revision | Confirmed source control flow | High for affected UI edits | Medium | Medium |
| A6c | Requirement-only edits still run physical maintenance on both tanks | Confirmed source control flow; duration unmeasured | Medium, possibly high on dense scenes | Medium | Medium–high |
| A6d | Gear selection helper is removed and its geometry disposed, but its newly allocated material is not explicitly disposed | Confirmed missing disposal call; actual retained GPU resources unmeasured | Small, useful lifetime fix | Small | Low |

Do A6a first. A6b and A6c are gated by measurements and regression coverage. A6d can be folded into A4 only with its owner's agreement. Do not replace the Store wholesale or merge unrelated refactors.

## 2. Exact failure path

- `src/shell/App.tsx:323` changes `t.plantBuy` through `store.editTank(...)` with default options. `src/demand/engine.ts:309` uses it to override purchased retail plant units. GitHub code search found references in App, drawers, old demand panel, validator, demand engine and types; no direct render consumers returned. Search is supporting evidence, not an exhaustive transitive dependency proof.
- `src/ui/discover/switches.ts:21` writes the discovery scope with `{history:false}`; `src/ui/discover/keep.ts:114–133` writes Keep and Pin locks with `{history:false}`. Both default to `kind:'scene'`.
- `src/scene/store.ts:222–258`: `update` may clone the whole scene for kit checking, clone/compare a draft for frozen Discovery, push an undo snapshot, mutate the live scene, and run all physical maintenance for every tank before emitting `scene`.
- `src/render/viewer.ts:482`: `store.subscribe(kind => { if (kind !== 'view') this.needsBuild = true; if (kind === 'load') this.revealNext = true; this.dirty = true; });`
- `viewer.ts:804–841`: builds `viewKey`, compares env/look, assigns `vp.S` and `vp.T`, then either `patchTank` or `disposeScene` + `buildTank`. `build.ts:1480–1486` spreads `...S`, with specific overrides. `plantBuy`, `locks`, `discoverOn`, `constraints`, `brief` are not excluded. Consequently, for the same visible setup and any actual change in those values, the serialized key differs. Ordinary working tank, incremental enabled, old key present, not in live-ground mode: full rebuild. Discovery may instead render a pair/preview copy; do not assume all locks trigger a rebuild there.
- `viewer.ts:841`: even a `same` incremental build increments `castRev`; `castPass.ts:80–103` and `surface.ts:163–181` include rev in their cache keys. When those effects are active/applicable, the next draw refreshes the corresponding offscreen pass. `same` is not a reliable measure of zero work.
- `build.ts:1657–1725,1933–1949`: `patchTank` calls `addContents` even if all parts are reused. It builds a reuse pool, serializes every item and animal, computes gear/outline/contact/anchor dependencies, queries backdrop geometry, updates solid and leaf world matrices, creates probes, reconstructs lists and the mesh-by-ID map, and restores child order. `backdropGeometry` is cached (`backdrop.ts:115–123`), so do not call that an unconditional geometry allocation. `viewer.ts:826–840` also traverses for glow material colors and synchronizes gear selection/frost.

### Important correction to the original audit
**Do not simply exclude the entire `brief`.** It has a real rendering dependency: `scene/tech.ts:243–257,278–289` reads `roomTempC(S.brief)` for inferred heater needs; `render/gear3d.ts:36–60,221` derives rendered equipment via `techParts`, `heatLoss`, and `techOf`. A temperature change can change the rendered gear. `ui/setupBrief.ts:280–289` also mirrors the max-space value into `layout.space`; `render/spaceOutline.ts:13–50` draws that outline, with its own part key. The exact room-temperature and max-space paths must remain live. Equipment ownership/required gear may be coupled to actual design edits through `scene/gearOwn.ts:167–194`; keep ordinary design changes visible.

`writeFeedback` in `ui/discover/keep.ts:165–169` already uses `{kind:'view',history:false}` deliberately (no design revision/no rebuild). Do not claim Like/Dislike necessarily rebuilds immediately. Discovery subscribers often ignore `view` and `select`, so do not blanket-route all planning changes through this existing shortcut.

## 3. A6a — minimal key correction, first delivery

Start conservatively with `plantBuy` and `discoverOn` as the first exclusions in `envKey`. `locks` and `constraints` are candidate exclusions only after checking current consumers (including gear inference, effective tank overlays and any newer lock indicators). Leave `brief` unchanged for this first commit; if meaningful benefit remains, narrow it to verified visual dependencies such as room temperature in a separate change. Do not remove `layout.space` from the actual content-part dependency; it is deliberately handled by `outlineKey` already.

Suggested implementation shape, not an applied patch:

```ts
// In envKey, retain all existing exclusions/overrides and explicitly exclude
// the proven nonvisual metadata. Add tests for each field before broadening.
return JSON.stringify({
  ...S,
  plantBuy: null,
  discoverOn: null,
  // ...the existing layout, fish, items, camera, grow, condition, tech,
  // light, render, water, wall and substrate overrides...
});
```

Prefer explicit overrides consistent with current code, rather than an allowlist of all visible fields: a new unclassified field should conservatively invalidate rather than silently leave stale geometry. A6a only moves full builds to incremental patches; it does **not** yet guarantee zero builds. Do not report `lastBuild='same'` as the final goal.

Proof in `test/incremental.test.ts` (existing envKey/lookKey tests): verify independent mutations to each newly excluded field leave env and look keys equal. Positive controls: tank geometry, water level, substrate type/grain, stand, light height change env; room temperature remains covered; visible space/gear edits still produce the correct part. Include real `Store` callsites and browser test, not only constructed key tests. Compare purchase override updates and persistence against the original behavior.

## 4. A6b — skip no-op rendering, not notifications

Recommended design: a narrowly scoped explicit render-impact hint, or a verified render-input signature at the viewer boundary. Choose after measuring A6a. Do not use `Store.rev` alone: it is intentionally unchanged for frozen requirements, may increment for nonvisual edits, and does not represent selection, camera, terrain/tool UI state or asynchronous geometry invalidation. Object identity alone is unsafe: Store mutates in place. A new `ChangeKind` changes semantics across many consumers; avoid introducing one without enumerating subscribers.

First candidate: optional additive event metadata (`renderImpact: 'none'` only on audited callsites; unspecified = existing behavior). Keep `kind:'scene'`, history, autosave, demand, revision, kit guard, and Discovery event semantics unchanged. The Viewer can skip setting `needsBuild` for the specifically nonvisual event, **but** never clear an already pending dirty/build flag. Decide separately whether a redraw is needed; for the first pass preserve dirty/redraw to retain panel callbacks and animation behavior. Explicit `rebuild()`, load, preview/pair replacement, FX invalidation, worker completion and pending build must dominate any skip.

Critical caveat: `Store.update` still runs physical maintenance. Even an apparently metadata-only edit can change actual geometry if maintenance repairs a setup. Before a no-build hint is trusted, ensure the post-maintenance visual state is unchanged, or use a dedicated verified metadata mutation path that cannot run geometry-changing maintenance. If a mixed mutation or guard modifies design fields, fall back to normal behavior. Do not infer safety from the caller's stated intent alone.

Additional complication: `shell/logic/planting.ts:15–22` subscribes to `scene/load` and calls `setPreview` with at-planting setup (which forces a full rebuild). `shell/discover.tsx:49–56` subscribes to `scene/load` and calls controller `onChange` then refreshes the current result. Audit preview/pair callbacks: requirements may actually change the preview, and those changes must render. A pure update in normal editing vs a changed candidate preview are different scenarios. Track exact reason for build in instrumentation rather than assert all metadata events have no visual effect in every mode.

No global suppression of `castRev` for `patchTank(...)===0`: uniform-only lighting/water/color changes can alter reflected pixels even with no geometry, selection and visibility may change, and Compare views share a revision today. If later splitting shadow/reflection revisions, use their actual dependencies and positive-control captures; not required for A6a. Do not touch A1's rank/resize/style changes or A2's lighting cache.

### Instrumentation
Use existing `scripts/perf-baseline.mjs` (alternating A/B, `--profile-edits`, `--no-prod`, `--out`), `src/render/incrementalCheck.ts` (forced-full comparison), and `scripts/perf-retention.mjs` from A4 if landed. Add disposable page-side counters/timing rather than permanent production telemetry: actual viewer build invocation, `lastBuild`, per viewport scene id, count of reused/created/disposed parts, castRev before/after, shadow/mirror actual render-target draws, JS edit-to-frame ms, p50/p95. A stale `lastBuild` string after a skipped build is not an event. Track the counter delta or reset it in the test harness. Track Store update time separately from rendering. Capture raw screenshots and A/A jitter control, freeze animation clock, wait for workers/assets and verify fresh served code.

## 5. A6c — Store maintenance (measure before changing)

`store.ts:252–258` runs ensureUids, holdIntegrated, prunePairs, regrid, swampGround, keepInWater, keepHardscapeSeated, keepCoralsSeated, fitTable, clearTopGear, clampItem for every item, keepEpiphytesSeated, clearCams, and selection pruning for every scene edit across both tanks. A frozen requirements-only update sets `reqOnly` but does not skip this chain. It also runs `structuredClone` and `Store.designKey` before committing a frozen edit. `designKey` specifically excludes locks, discoverOn, brief, constraints, camera and render, but not plantBuy. Preserve that intentional guard; don't automatically broaden permitted frozen edits.

Baseline separate timing for purchase quantity, Keep/Pin, switch, fish drag, terrain edit, change dimensions, gear and water level in dense and split setups. Profile kit-present vs no kit and frozen vs normal. Only introduce maintenance domains or a dedicated metadata method if the numbers justify it. Preserve undo/redo, kit violation detection, active tank and multi-edit selection, UID invariants, frozen-design blocking, integrated kits and epiphyte/coral seating. Explicit typed mutators for proven independent metadata are preferable to flags on arbitrary user callbacks. Do not change the Store's data model/version.

## 6. Small lifetime issue for A4 owner

`viewer.ts:714–722`, `syncGearSel`: removes existing `gearSelBox` and disposes its `geometry`, then allocates `new THREE.Box3Helper` with its own `LineBasicMaterial`. The removed helper's material is not explicitly disposed. This is a confirmed missing disposal call, not a measured leak. If the A4 lane wants a tiny independent fix, dispose the helper's own material alongside geometry (verify no sharing). Test repeated selection toggles in one browser; check actual geometry/program counters plus material disposal event counts and heap. Do not create another viewer lane solely for this.

## 7. Test/acceptance matrix

| Scenario | Required after A6a | Required after A6b (if implemented) |
|---|---|---|
| Purchase quantity changed/deleted, normal tank | No full build; cost updated, save/load & undo correct | Zero build invocations when visual state unchanged |
| Discovery scope toggle, normal tank | No full build if excluded | Zero build if no changed preview; generator scope updated |
| Keep/pin/release + held candidate locks | If safely excluded, no full for unchanged working design | Effective design and any changed preview correct; no spurious undo/rev change |
| Feedback | Existing no-build path preserved | Same |
| Budget/monthly caps | Only exclude once independent dependencies verified | Guardrail/cost updates; no hidden preview change |
| Brief room temperature, cold vs warm room | Heater inference and geometry match full rebuild | No false skip |
| Max space set/clear/resize | Outline matches forced full build, fit color correct | No false skip |
| Actual fish/item/gear/substrate edits | Existing incremental/full path and visuals correct | No false skip, even mixed metadata + visual update |
| Undo/redo, load, Compare edit targets, preview, show/pair, terrain pour, asset/worker completion | Existing behavior unchanged | Pending build never cancelled |

Run at least planted, dense stress, reef, blackwater, split/Compare. Quantify counts and p50/p95 on identical hardware; no automatic quality/fidelity downgrade. Compare same edits and current animation settings. Require zero incorrect pixels outside established A/A jitter for equivalent scenes, no stale geometry, no worsened real edit p95 beyond noise. Keep changes if a full-build count actually falls to zero for target A6a metadata edits, and A6b only if it yields meaningful further latency savings (target at least 0.5 ms or 10% of measured target path, adjustable to baseline). No claims of absolute ms savings before testing.

Focused tests: `test/incremental.test.ts`, `test/setupBrief.test.ts`, `test/kitLocks.test.ts`, `test/gearownership.test.ts`, `test/discovery.test.ts`, `test/spaceaudit.test.ts`, `test/tech.test.ts`, `test/gear3d.test.ts` as applicable to touched paths. Use browser pixel comparison `incrementalCheck` and existing perf harness. Local `npm run build` required; use gb-ship, `bash scripts/queue.sh` from worktree; don't run full suite locally. Report baseline/after, tests, commit/queue status, not just prose. Coordinator logs request, closes only when live/verified under house rules.

## Source anchors (pinned main)

- [Viewer event and build pipeline](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/viewer.ts#L478-L489), [build and keys](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/viewer.ts#L798-L842), [gear selection](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/viewer.ts#L714-L722)
- [envKey](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/build.ts#L1474-L1488), [patchTank/addContents](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/build.ts#L1657-L1725)
- [Store update](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/scene/store.ts#L207-L258), [TankSetup](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/scene/types.ts#L446-L503)
- [Plant purchase handler](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/shell/App.tsx#L323), [cost override](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/demand/engine.ts#L309), [Keep and feedback](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/ui/discover/keep.ts#L113-L169), [Discover switches](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/ui/discover/switches.ts#L21)
- [Room temperature/heater](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/scene/tech.ts#L242-L289), [brief sync](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/ui/setupBrief.ts#L280-L289), [space outline](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/spaceOutline.ts#L13-L50)
- [Shadow cache](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/castPass.ts#L80-L104), [mirror cache](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/surface.ts#L163-L181), [incremental checks](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/src/render/incrementalCheck.ts), [key tests](https://github.com/nathangoughreed-star/tanklook/blob/5568b6375633312ed02bf17b7b078b82c47a7d14/test/incremental.test.ts)

**Limitations:** Source inspection and GitHub search only. No runtime repro, timing, visual equivalence, build or tests in ChatGPT. No repository changes, no request ID assigned, no lane ownership claimed, no queued entry. Exact deployed build unverified. The design above is a proposed staged implementation, not an instruction to bypass coordinator approval or current code review.
