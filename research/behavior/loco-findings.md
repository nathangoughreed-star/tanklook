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

# Part 2: reference data obtained, pivot branch traced, pulse prototype (2026-12-02, later)
## Reference files (research/behavior/loco/ref/)
Downloaded from the OhioLINK dissertation repository (Nathan supplied the URLs): `CH1_GiantDanioData.csv` (150 turns, 55 columns of PER-TURN summary stats, not raw midlines), `CH1SuppVid1_1.mp4` (35 s, 500 fps capture played at 30; a giant danio routine turn with midline and curvature colour map), and the full paper `howe2020.pdf` (kept local, NOT committed: copyright; `howe2020.txt` is its extracted text). Video stills: `ref/frames/vid-sheet.png`. The dissertation code zip / README were not fetched (not needed yet). The CSV labels "sec" on columns that are in ms (pulse duration 124 = 124 ms).
Voluntary routine turns only (n = 96, six fish, mean 48.6 mm): pulse duration 113 / 150 / 218 ms (p10 / median / p90); heading change 15 / 39 / 80 deg; peak heading rate 292 / 598 / 1080 deg/s; max local curvature 2.0 / 2.9 / 4.6 per BL; max mean curvature 0.73 / 1.18 / 1.85 per BL; pulse origin 0.49 BL (0.36-0.65); width 0.54 BL; wave speed 0.73-6.6 BL/s, median 2.5; speed at turn start median 2.05 BL/s (min 0.35); peak speed 2.9; total centroid direction change / heading change median 0.98, peak centroid rate / peak head rate median 0.61 (the path lags the head). Turns happen at swimming speed, mid-stride; none of these are spins from rest. Table 2 of the paper uses its own subset (N = 31 primary pulses; this CSV has 96 routine rows incl. secondary pulses), so means differ slightly.

## The sim next to the data (danio, same definition: episodes with |yaw rate| > 30 deg/s lasting >= 0.1 s)
| | sim zebra danio (42 episodes / 120 s) | real giant danio (96 turns) |
|---|---|---|
| duration ms p10 / med / p90 | 142 / 390 / 2348 | 113 / 150 / 218 (pulse) |
| heading change deg | 7 / 20 / 166 | 15 / 39 / 80 |
| peak yaw rate deg/s | 49 / 92 / 171 (capped near 175) | 292 / 598 / 1080 |
| mean rate during the episode deg/s | 38 / 62 / 77 | n/a (turn is one short pulse) |
So the sim rotates about 6 x too slowly at the median and for 2-15 x too long, and its big turns are a constant-rate spin of 60-80 deg/s for 2-3 s, which no real routine turn resembles. Slowing it down further would only make that clearer.

## The pivot branch (src/scene/swimSim.ts about lines 757-770, old sim)
Heading is slewed toward the wish direction with `maxStep = turn[i] x (1 + 0.5 K) x dt x way` (and x 0.5 while gliding / 1.6 inside a burst for burst-and-coast fish); `turn[i]` = 75 x (40 / len mm)^0.4 deg/s clamped 22-100 (about 69 for a 50 mm danio, +-15 %). `way` (the speed scaling) is 1 for any burst-and-coast fish in MOVE mode (`free`), so a danio turns at the full rate while gliding at 0.01-0.03 BL/s: that is the zero-travel spin (t = 46.9 s in the run). The body is a rigid rod swung about a point PIV ahead of its centre. Nothing in this branch deforms the body; my schoolFlex adds a static turn bend after the fact.

## Prototype (scripts/bh4-pulse-proto.py, not in the app): `research/behavior/loco/proto/pulse-report.md`, `pulse-strip.png`
Travelling Gaussian curvature bump (origin 0.49 BL, width 0.54 BL, 2.5 BL/s toward the tail, rise to peak at 0.38 of the pulse, 2 ms sampling), amplitude and duration from fits to the CSV, head heading a smoothstep timed to the CSV's peak head rate, centroid path a lagged copy of it (tau 45 ms, gives a peak rate ratio of 0.67 vs the data's 0.61). For a 40 deg turn: pulse about 104 ms above 0.48/BL (data median 150, which includes the slow ends), peak head rate 610 deg/s (598), head-vs-centroid direction gap peaks at 18 deg (the transient slip), tail tangent 64 deg from the head (the video frame at 0:31 shows about 60). Weak: a Gaussian is not the right pulse shape (max local curvature 2.1 vs the data's 2.9); no tail beat before or after; one primary pulse only (the paper separates secondary pulses and composite maneuvers).

## Not done
- Telemetry of the production sim at 2-5 ms: no sub-frame structure to resolve (its turns are rate-limited slews); the prototype is the thing sampled at 2 ms. The CSV has no raw midlines, so curvature propagation inside a turn is compared only via origin / width / wave speed.
- There is no giant danio species in `species.json`; the zebra danio stands in (its sim is the same code).
- Kribensis 992 deg/s and 0.69 BL step jump still untraced.

## Part 3: flagged pulse-turn port (R278, 2026-12-03)
Flag: `?pulse` (with `&bh`) or `window.__pulseTurn = true`; OFF by default. Scope: only the near-zero-travel rate-limited turn of flagged danio-type fish in `swimSim.ts` (K < 0.3, free, burst start, heading error > 6 deg); pivots, bottom fish and schooling unchanged. Pulse math in `src/behavior/pulseTurn.ts` (CSV fits from Howe and Astley 2020, see part 2).
Lab (`?scene=loco1&bh&fish=danio[&pulse]`, `scripts/bh4-lab.mjs`, `bh4-lab-analyze.py`, `lab/lab-report.md`, `lab/lab-strip-*.png`): 40 deg turn at 2 BL/s: old rigid ~500 ms at 113-165 deg/s; pulse head 10-90 % in ~60 ms, peak head rate 615 deg/s (CSV median 598), path rate ratio 0.68 (CSV 0.61), peak slip 16 deg, speed continuous.
Cost: bundle before first tank unchanged at 1243 / 1350 KB (code is in the lazy behavior chunk); no shader edits so GPU unchanged; tsc clean.
NOT done / limits: rendered-frame strip against the reference video (headless software-GL screenshots mis-cropped; the strip is the drawn midline of the real rig), slow-motion video (no ffmpeg), ordinary free-wander flag on/off A/B, multi-pulse, Gaussian fit. Kribensis 992 deg/s spike is a separate item.

### Part 3b: review package (2026-12-03)
Files in `research/behavior/loco/lab/`: `strip3-d40.png` (reference video frames / current rigid / pulse candidate, rendered in the rig, 40 deg right turn at 2 BL/s, one frame per 16 ms), `video-d40-normal.webm` (real time) and `video-d40-slow.webm` (0.2x), `wander.json` (120 s free wander, same seed, flag off vs on). Scripts: `bh4-render.mjs` (frames), `bh4-strip3.py`, `bh4-video.mjs`, `bh4-wander.mjs`.
Visual review: candidate head swings into the turn within ~32 ms, body forms a C-bend that holds ~110 ms and releases, like the reference; current turn is a slow rigid rotation with the tail trailing. Defects seen: the C-bend is shallower than the real fish's (peak mean curvature is fitted, not the data's peakier core); the reference's tail whip is stronger.
Free wander (120 s, 1 fish): turn episodes median 1400 ms -> 150 ms, median peak head rate 168 -> 314 deg/s (p90 999), 26 -> 68 episodes (many small turns, median 20 deg), mean speed 1.15 -> 1.04 BL/s, p90 episode still 390 ms (the old turn near walls, K >= 0.3), sim step 30 -> 33 us.
Not validated: the -80 deg left-turn render came out inconsistent (frames did not show a clean 80 deg swing), so only the 40 deg case is in the package; left/right and other headings are covered numerically in `lab-report.md` (-40, 80, -120 and a 0.5 BL/s case).
