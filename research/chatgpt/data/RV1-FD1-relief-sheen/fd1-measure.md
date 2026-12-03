# FD1 (R274): relief + sheen ON by default, measurement (2026-12-02)
Change: FX_DEFAULT relief and sheen true (src/render/fx.ts); test/rr-sheen.test.ts pins ON, `-sheen` off, null query ON. `?fx=-relief` / `-sheen` still turn them off (parseFx unchanged; none -> off).
GPU: alternate-frame A/B (scripts/perf-baseline.mjs --ab research/visual/rv1/fd1-ab.mjs, 80 pairs, desktop 1050x850, hardware d3d11). Both effects are shader uniforms (same program either way), so the flip is a uniform write between frames. Delta = on - off, median GPU ms:
| scene | relief | sheen | both |
|---|---|---|---|
| planted | +0.09 | -0.16 | -0.12 |
| 04 oscar room | +0.07 | -0.12 | +0.01 |
| 07 moonlight room | +0.02 | -0.07 | +0.30 |
All inside the frame-to-frame noise (baseline drifted 7 to 14 ms on the shared machine); combined cost is under 0.3 ms, well under the 1 ms bar. p95 was not captured (the harness reports medians only).
Shader link time: unchanged. Relief and sheen are `uniform` branches already compiled into every lit program, so the default flip adds no programs. Cold dev load shaderMs: planted 603 ms (57 programs), 04 144 ms (38), 07 35 ms (36). (One caveat: toggling sheen via setFx also rebuilds the hood overlay; the A/B isolates the shader cost only.)
Bundle: `npm run build` first-tank gzip 1239 KB, budget 1350 KB.
Pictures: research/visual/rv1/fd1/pair-02.png (planted iwagumi, off left / on right), pair-07.png (night fowlr, off left / on right); both load, no blank frames. Night: sheen lifts the black level (mean RGB 16,22,33 -> 20,26,37) and lays a faint grey veil over the left rocks; looks like glass reflecting the room, not broken. Judgment call for Nathan.
