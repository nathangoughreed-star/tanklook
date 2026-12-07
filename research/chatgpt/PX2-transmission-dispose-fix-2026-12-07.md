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
| pixel parity, iwagumi after three planted-to-iwagumi rebuilds, fixed vs unfixed build, same seeds and viewport (`frost-diff.txt`) | n/a | **27 of 742,560 channel bytes differ, maximum difference 1** (the within-build frame-to-frame noise floor is 13 to 25 bytes, maximum 1) |

Not clean: the first frame after a fresh load (frame A) differed between the two builds by 35,502 bytes (maximum 34) in the final run, while fixed A vs fixed B differed by 420 bytes and control A vs control B by 35,862; in an earlier run both builds showed about 35.9k bytes between A and B. So the fresh-load frame varies run to run (it can be captured before a reveal or fade has fully settled) independently of the fix; the settled frame after rebuilds is the comparison that matters and it is identical within +-1. Textures in the parity runs: fixed 94, 94, 94 after the three rebuilds against 95, 96, 97 on the control (flat against rising; the rotation runs above are the clean count).

In the six-scene fixed run the JS heap and backing storage fell sharply in the last two cycles (111 to 38 MiB); textures and geometries stayed flat. Heap slope from that run is not used as evidence.

Tests: `test/transmissionRT.test.ts` (4 tests: signature recognises three's target and none of the app's own; release disposes only the releasing scene's target, once; own targets, targets bound outside a render and scenes with no film are untouched and every call passes through; nested renders attribute to the scene being drawn). Ran with `test/export.test.ts`, `test/contact.test.ts`, `test/algae.test.ts`, `test/anchors.test.ts`: 34 of 34 pass. `npm run build` (gallery manifest, tsc, vite, size budget 1278 of 1350 KB) passes.

## Not validated
Real GPU memory (the texture count is the renderer's `info.memory.textures`; the multisampled renderbuffers are not counted there, so the saving in bytes is estimated, not measured); other scenes with transmissive materials that are not the background film (the signature catches any three transmission target, so they are covered by the same code, but no other PF2 scene exercises it); the AR and preview viewers (their own renderers are not wrapped); a long soak of a frosted scene.

## Measurement record
1. SHA: branch `px2-transmission-dispose` off origin/main 8b482bf91 (5103 commits). Control build = `dist-px2` (main before the fix, 5099 commits plus the detail re-measure merge; no frost-related difference).
2. Configuration: headless Edge, cores 4,6,8,10 pinned High, production build with `VITE_GB_HANDLE=1`, seeded `Math.random`, swim and sway off, adaptive resolution off, fx clock frozen, canvas 420 x 442 for parity.
3. Individual measurements: `research/chatgpt/data/PX2-transmission-fix/` (`rotate-fixed-iwagumi.json`, `rotate-fixed-pf2-6scenes.json`, `parity-fixed.json`, `parity-control.json`, `frost-diff.txt`); control rotation data in `research/chatgpt/data/PX2-rotate/`.
4. Repro: `VITE_GB_HANDLE=1 npx vite build --outDir dist-fix`; `research/perf/px2/rotate-fix.sh`; `CONTROL=<control dist> research/perf/px2/frost-parity.sh` (each through `scripts/lowprio.ps1`, one heavy job at a time).
5. Limitations: see Not validated; headless, one machine; parity compares one scene.
