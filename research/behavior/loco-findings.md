# Locomotion telemetry, first pass (BH4, 2026-12-02)
Tool: `?scene=loco1&bh&fish=<species>` (bare 36 x 18 x 16 in tank, one fish, `src/behavior/loco1Scene.ts`), `node scripts/bh4-loco.mjs <url> <species> <seconds> <label>` steps the live mixed sim by hand at 0.02 s and logs root pose + the rendered midline (bodyFlex.ts mirror of the shader, 21 points), `python scripts/bh4-loco-analyze.py <json>` writes the report and top / side midline strips of the sharpest turn. Outputs in `research/behavior/loco/` (`now-danio*`, `now-kribensis*`). Sim is seeded, so a run repeats; the scheme logs the SAME fields before and after any later change. Weak: the midline is the renderer's formula mirrored in JS (R256), not read back from the GPU; beat phase offset ignored.

## Reference data status (nothing adopted yet)
- Howe and Astley 2020 (doi 10.1002/jez.2398): Wiley page returns 403 to the fetch tool; no PMC copy found; supplementary video / CSV NOT retrieved. Nathan can open it in his browser and download the Supporting Information into `research/behavior/loco/ref/`; then fit giant danio turn duration, curvature pulse speed and peak curvature.
- Howe, Duff and Astley 2021 (Bioinspir Biomim, open PDF, doi 10.1088/1748-3190/abe7cc) read as text: routine turns are a curvature PULSE that starts near mid-body and propagates posteriorly, its peak width and amplitude changing as it travels (peak width largest at about one third of the pulse duration in their fit); heading change correlates with mean body curvature (their SICB abstracts). Qualitative only here; the real-fish numbers are in the 2020 paper.
- Rummynose U-turn paper (PMC5936730): PMC returns a bot check; not read. Schooling is out of scope for this pass.

## Zebra danio ('danio', old sim, 50 mm, 120 s, flexOld on) vs the questions
- **Slip**: heading equals velocity direction: |slip| median 0.3 deg, p95 2.3, max 10 at all speeds; sideways speed p95 0.06 BL/s. Real fish have transient slip in turns; ours has none, i.e. the body is always exactly tangent to the path.
- **Pivots**: speed under 0.3 BL/s for 34 % of the time, under 1 BL/s for 57 %. Pivot frames (under 1 BL/s and over 50 deg/s) 5.3 % of the time; yaw rate reaches 175 deg/s (looks capped); turn events of 100-190 deg last 1.7-3 s at 150-175 deg/s, some with speed 0.03 -> 0.01 BL/s (t = 46.9 s: 73 deg turned with essentially no travel). Median turn radius at p95 rate is 0.09 BL under 0.3 BL/s: a spin on the spot. No pectoral-sculling excuse for a danio.
- **Head vs root**: rendered head tangent angle RMS 0.33 deg (max 1.0); head yaw rate equals root yaw rate (42 vs 41 deg/s): the head does not lead the body at all, it is the root.
- **Curvature**: tail 0.63 / mid 0.27 / head 0.20 (1/BL RMS); head curvature correlates -0.68 with yaw rate (that is my turn bend), mid -0.31, tail -0.06: the turn bend is mostly head-region and static, no wave-like pulse from mid-body. Tail beat 2.77 Hz, 0.17 BL p95 excursion (analytic wave: 5 rad over the body, 3.5 BL/s phase speed, head-to-tail). Cross-correlation lags over the whole run are aliased by the periodic beat and NOT meaningful (the -500 ms is the beat period); propagation must be measured inside turn windows once reference exists.
- **Collision**: 0 % of frames within half a length of the glass: this tank gives no wall data.
- Angular accel p95 764 deg/s^2, max 2196; largest step jump 0.08 BL.
Top strip (`now-danio-top-turn.png`): the midline is a near-straight rod rotating about itself while the nose sweeps an arc.

## Kribensis (pilot, tailSim, 110 mm) as a contrast, NOT a conclusion: it sits at territory 90 % of the time
Slip up to 180 deg (tail-first back-off, legitimate peck back-off), head tangent RMS 3.8 deg, but yaw rate max 992 deg/s, angular accel max 9607 deg/s^2 and one 0.69 BL single-step jump: a discontinuity worth tracing (startle / goal change), not yet identified.

## Proposed next steps (no architecture change until the references are in)
1. Get the Howe and Astley 2020 supplement (Nathan's browser); fit turn duration / curvature pulse / head lead for routine giant danio turns.
2. Re-run the same telemetry on danio with the sim's own pivot allowance (swimSim.ts ~line 758 area) logged: which branch produced the zero-travel spins.
3. Only then pick what to change (candidates, unproven: travel-coupled turn rate for non-hover fish, a head-led pulse from mid-body, small transient slip).
