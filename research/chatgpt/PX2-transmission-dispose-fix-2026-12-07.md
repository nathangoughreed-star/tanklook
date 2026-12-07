# R295 follow-up: the frosted film's transmission render target is now disposed with its scene (PX2, 2026-12-07)

## What was wrong
three 0.170 (`WebGLRenderer.renderTransmissionPass`, `three.module.js` around line 30334) creates one 4x multisampled, mipmapped, half-float render target per (scene render state, camera) the first time a transmissive material (the frosted film, `render.bg = 'frosted'`) is drawn, stores it in that scene's render state, and never disposes it. The app replaces the Scene on every full rebuild (`viewer.build()` calls `disposeScene(vp.scene)` then `buildTank`, which makes a new Scene). The old render state is garbage collected, but the target's GL texture, framebuffer and multisampled renderbuffer stay allocated: one more renderer texture per rebuild of a frosted tank, plus the multisampled renderbuffers (screen sized, half float: tens of MB of GPU memory at a full-size canvas; the JS heap does not show it). Found by the PX2 rotation isolation (`PX2-pl1-cost-2026-12-07.md` section 3): only iwagumi (frosted background) leaked, +1 texture per load; with the background set to black it was flat.

## The fix (no visual change)
- `src/render/transmissionRT.ts` (new): `trackTransmission(renderer)` wraps `render` and `setRenderTarget` once and records, per scene being rendered, the render targets that have three's transmission-target signature (samples 4, mipmapped, both resolve flags off; none of the app's own targets matches, tested). `releaseTransmission(scene)` disposes the ones that scene made.
- `src/render/viewer.ts`: one line after the renderer is created. `src/render/build.ts` `disposeScene`: one line calling `releaseTransmission`.
- Nothing visible can change: only a target whose scene is being thrown away is disposed; if a disposed scene were somehow drawn again, three sets the target up again on the next draw.

## Evidence (`research/chatgpt/data/PX2-transmission-fix/`)
| check | before (unfixed main) | after (fix) |
|---|---|---|
| planted + iwagumi, 8 cycles, renderer textures at each post-GC checkpoint | 94, 95, 96 ... 101 (+1 per cycle; `data/PX2-rotate/rotate-iso-iwagumi.json`) | **93, 93, 93 ... 93 (flat)** (`rotate-fixed-iwagumi.json`) |
| matched six-scene rotation, 12 cycles, textures | 175 to 185 (+1 per cycle; `data/PX2-rotate/rotate-pf2-6scenes.json`) | **173 flat for all 12 cycles** (`rotate-fixed-pf2-6scenes.json`) |
| geometries | flat | flat (546 / 798) |
| pixel parity, matched same stage (see the follow-up section: two independent runs per build, A/A and A/B at the fresh-load stage and at the settled-rebuild stage) | n/a | settled-rebuild frames: all fixed-vs-control and same-build pairs differ by 8 to 26 of 742,560 channel bytes, maximum 1; fresh-load frames: see follow-up (bimodal in both builds) |

The first parity series (one run per build) was not clean at the fresh-load stage; the follow-up section below replaces it with a matched same-stage design. The claim is now limited to what that design tested.

In the six-scene fixed run the JS heap and backing storage fell sharply in the last two cycles (111 to 38 MiB); textures and geometries stayed flat. Heap slope from that run is not used as evidence.

Tests: `test/transmissionRT.test.ts` (4 tests: signature recognises three's target and none of the app's own; release disposes only the releasing scene's target, once; own targets, targets bound outside a render and scenes with no film are untouched and every call passes through; nested renders attribute to the scene being drawn). Ran with `test/export.test.ts`, `test/contact.test.ts`, `test/algae.test.ts`, `test/anchors.test.ts`: 34 of 34 pass. `npm run build` (gallery manifest, tsc, vite, size budget 1278 of 1350 KB) passes.


## Follow-up (ChatGPT review of R295, comment 7489178657): scoping, a real-renderer guard, matched captures
**1. Active-scene tracking is per renderer.** `trackTransmission` keeps the scene being drawn in a closure per renderer (it was module-global, so a target bound on a second renderer while the first was mid-render could have been attributed to the first renderer's scene). Per-renderer counters are exposed as `renderer.__tx` (`tracked`, `released`). New unit test: two renderers with interleaved renders and a stray bind on the second renderer (5 tests now, all pass).

**2. Real-renderer guard** (`scripts/transmission-guard.mjs`, run through `research/perf/px2/transmission-guard.sh`; re-run on every three upgrade). It drives the real viewer in headless Edge on a `VITE_GB_HANDLE=1` production build:

| check | fixed build | unfixed control build (`dist-px2`) |
|---|---|---|
| 1 frosted route draws through transmission (a transmissive film mesh with transmission 0.85 is in the scene, and a transmission target was bound) | PASS (tracked 1) | PASS (films present; no tracker to count) |
| 2 frosted replacements, iwagumi <-> planted x5 through `store.replace`: renderer texture count flat | **PASS: 98, 98, 98, 98, 98** | **FAIL: 113, 114, 115, 116, 117** (+1 per cycle) |
| 2 targets released with their scene | PASS (tracked 6, released 5, 1 live) | FAIL (no tracker) |
| 3 non-frost control, planted <-> betta-bowl x5: texture count flat; no transmission target ever bound by it | PASS (111 flat; tracked unchanged at 6) | PASS (117 flat) |
| 4 two cameras (viewer pair mode: two viewports, two scenes, two cameras, both frosted; the replacements alternate `showPair` setups so both viewports fully rebuild): both drew through transmission | PASS (2 viewports, 2 films, 2 targets bound) | PASS (2 films) |
| 4 two cameras: texture count flat over 5 replacements | **PASS: 115 x5** | **FAIL: 124, 126, 128, 130, 132** (+2 per cycle) |
| 4 live targets <= viewports shown | PASS (tracked 19, released 17) | FAIL (no tracker) |

The guard fails on the unfixed build exactly as it should (it detects the leak it guards) and passes on the fixed build. It asserts real renderer texture counts, so a three change that moves the target's properties (the classifier signature) or that makes three dispose it itself would show as a changed `tracked` / `released` or a count that is no longer flat. Data: `research/chatgpt/data/PX2-transmission-fix/guard-fixed.json`, `guard-control.json` (the console log is not committed; the JSON holds every check).

**3. Visual parity, qualified to what was tested.** Matched same-stage design (`scripts/px2-frost-parity.mjs --dump`, `scripts/px2-frost-diff.py`): two independent page loads per build (fixed f1, f2; control c1, c2); each captures stage A (fresh load) and stage B (after planted <-> iwagumi rebuilds); every pair is compared at the same stage (`frost-diff.txt`, 742,560 channel bytes per frame):
- **Stage B (settled, after rebuilds): all 6 pairs differ by 8 to 26 bytes, maximum 1** (A/A same build 15 to 21; fixed vs control 8 to 26). The fix changes nothing visible in this state beyond the A/A floor.
- **Stage A (fresh load): bimodal in both builds.** Three of the four fresh-load frames (f2, c1, c2) agree to 17 to 25 bytes, maximum 1; the fourth (f1) is about 35,500 bytes away from all three (maximum 34). Across the series one control run (earlier series) and one fixed run showed the odd state, so it is not tied to the fix; its cause (a reveal or fade state at capture) is not identified. In the matched mode, fixed vs control is within the A/A floor.
- **Claim:** after settled rebuilds the frosted frame is unchanged by the fix to within the A/A noise floor (maximum 1 level) on the iwagumi tank. The fresh-load stage is not claimed as pixel-identical because that stage itself varies between loads of the same build. Other tanks, other camera angles and animated states were not compared.

Measurement record for the follow-up: (1) SHA: `dist-fix` built from the working tree of branch `px2-transmission-dispose` (commit 2753ed966 plus the per-renderer scoping change that the follow-up commit carries); artifact sha256 `ccb9693f69d016d749d49d031011cf1e87ddedea5860a644ce55d11645250175` (1913 files, 63,507,159 bytes); control `dist-px2` sha256 `8f54d9d923a23d1c335868e820bbc1101da4a1fe478488c1444fe9bc994f38b8`, built from `35445102e39f3d83df4ce7570c31375b2557c42e` (main before the fix). (2) Configuration: as in the Measurement record above; guard 5 cycles per check; parity 2 runs per build. (3) Data: `research/chatgpt/data/PX2-transmission-fix/` (`guard-*.json`, `parity-fixed1|2.json`, `parity-control1|2.json`, `frost-diff.txt`; the first series' `parity-fixed.json` and `parity-control.json` are kept). (4) Repro: `research/perf/px2/transmission-guard.sh` and `research/perf/px2/frost-parity.sh` (CONTROL=<unfixed dist>). (5) Limitations: headless Edge on one machine; Iris Xe not measured; GPU bytes not measured; preview and AR renderers not wrapped or tested.

## Not validated
Real GPU memory (the texture count is the renderer's `info.memory.textures`; the multisampled renderbuffers are not counted there, so the saving in bytes is estimated, not measured); other scenes with transmissive materials that are not the background film (the signature catches any three transmission target, so they are covered by the same code, but no other PF2 scene exercises it); the AR and preview viewers (their own renderers are not wrapped); a long soak of a frosted scene.

## Measurement record
1. SHA: branch `px2-transmission-dispose` off origin/main 8b482bf91 (5103 commits). Control build = `dist-px2` (main before the fix, 5099 commits plus the detail re-measure merge; no frost-related difference).
2. Configuration: headless Edge, cores 4,6,8,10 pinned High, production build with `VITE_GB_HANDLE=1`, seeded `Math.random`, swim and sway off, adaptive resolution off, fx clock frozen, canvas 420 x 442 for parity.
3. Individual measurements: `research/chatgpt/data/PX2-transmission-fix/` (`rotate-fixed-iwagumi.json`, `rotate-fixed-pf2-6scenes.json`, `parity-fixed.json`, `parity-control.json`, `frost-diff.txt`); control rotation data in `research/chatgpt/data/PX2-rotate/`.
4. Repro: `VITE_GB_HANDLE=1 npx vite build --outDir dist-fix`; `research/perf/px2/rotate-fix.sh`; `CONTROL=<control dist> research/perf/px2/frost-parity.sh` (each through `scripts/lowprio.ps1`, one heavy job at a time).
5. Limitations: see Not validated; headless, one machine; parity compares one scene.
