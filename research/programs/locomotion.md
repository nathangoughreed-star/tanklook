# Locomotion and movement realism (program 2, R327, lane LO1)

Owns: `src/scene/swimSim.ts` (live school sim), `src/behavior/tailSim.ts` (pilot tail swimmers), crawl/und/roam movement code, `src/scene/glideStyle.ts`. BV1 owns what an animal decides (`src/behavior/**` decisions), AX1 rig and articulation, PX1 perf. Charter: `research/programs/PROGRAMS.md`. Created 2026-12-06.

## DONE (with commits, all on main unless noted)
| Item | Where | State |
|---|---|---|
| Locomotion telemetry tool (`?scene=loco1`, bh4-loco.mjs) and first findings: sim turned 6x too slowly, zero-travel spins, no slip, head = root | `research/behavior/loco-findings.md` parts 1-2 (BH4, 1a341a325) | done |
| Howe and Astley 2020 reference data fitted (turn pulse 150 ms, 598 deg/s, curvature origin 0.49 BL) | `research/behavior/loco/ref/`, `proto/` | done; paper PDF not committed (copyright) |
| `?pulse` curvature-pulse turn for danio (variant D), clearance fix, free-swim captures | `src/behavior/pulseTurn.ts`; 1a341a325, 86d13782a, 7240924e5 | on main, flag OFF. Nathan approved the isolated turn ("deeper body bend is good"); ordinary-swimming acceptance NOT done (school turns 2.3x more, no close-up of longest chain) |
| Gaits (glider, cruiser, darter, hoverer), startle, betta hover flicks, `pose.finCalm` | `research/behavior/gait.md`, `src/behavior/gait.ts` (R244/R244b) | live under `?bh` pilots |
| Speed by activity (hover/cruise/travel/max), smooth acceleration, cory legacy | `research/behavior/speed.md`, `speed.ts` (R255) | live under `?bh` pilots |
| Rotation rules (no rigid COG spin, head-led C, bank, pitch dip, peck posture, swim effort by speed) | `research/behavior/rotation.md`, `peckClip.ts` (R247) | live under `?bh` pilots; startle C-bend not done |
| School flex (turn C-bend, S-sway, roll, finCalm for old-sim schoolers) | `research/behavior/school-flex.md`, `src/behavior/schoolFlex.ts` | behind bh |
| Dorsal fin posture rules | `research/behavior/dorsal-fin-posture.md` (AX1 territory now) | rules, partial photo evidence |
| B-33 pose cadence benchmark (PO1) | `research/chatgpt/PO1-B33-cadence-2026-12-06.md` | pose steps even on light scenes (CV 0.01-0.20); heavy scenes uneven because of the `swayDue` cost throttle, not two clocks. L6-R1 "one clock" NOT triggered |
| **LO1 M3:** `?glide` glide shape for burst-and-coast schoolers (L4-R3) | `src/scene/glideStyle.ts`, `test/glideStyle.test.ts`; queued 2026-12-06 | flag OFF; see below |

## UNFINISHED
- **B-34 `?beatspeed` (speed-coupled tail beat, BACKLOG 34).** NOT on main. Code (`src/scene/beatSpeed.ts`, 24 lines in `swimSim.ts`, `test/beatSpeed.test.ts`) sits in `origin/ready/bhg1-fix-9995f7de3` together with B-35 `?shoal` (the entry is still `ready/`, neither landed nor failed when checked; the earlier separate entries `failed/bhg1-b34-c6c312e42` and `failed/bhg1-b35-a81e61fd4` failed). Flag default off, no ruling from Nathan; decisions.md 2026-12-06 says "stays off". LO1 made a motion clip of it (see M3 below). When it lands, `tailSim.ts:567` still has its own unsourced 0.7-1.5x scaling.
- **Tier 5 L4-R3:** `?glide` implemented (M3). Remaining: tune against RR-LO-2, hatchet decision, the "Nathan's eye" check.
- **`?pulse` beyond danio, acceptance in ordinary swimming** (school 2.3x total turning; longest chain 7-8 is NOT new; rock-pile closest approach 10 mm for pulse flags unresolved). Non-danio forms have no turn data (RR-LO-3).
- **Kribensis spike:** the 0.69 BL jump and the cory 16 BL/s peaks are fixed (Round 2). The 992 deg/s yaw is the alarm startle's one-step 80 degree snap, unfixed (see startle C-bend).
- **Startle C-bend:** dart snaps yaw 60 % in one step with no bend (rotation.md "Not done").
- **Old-sim pivot branch (`swimSim.ts` ~l.757):** non-danio old-sim fish still spin rigidly; `way` = 1 for burst-and-coast fish while gliding (zero-travel spin).
- Kuhli (undSim) dart length 5 s not wired to the gait; crawlers use judged speeds only; speeds in gait.md are tuned on screen, not measured.
- Transient slip, head-leads-body for ordinary (non-pulse) turns, multi-pulse, ordinary free-wander flag A/B for `?pulse`.

## Next objectives, priority order
1. **Decide B-34 and `?glide` with Nathan** (clips in `research/screens/LO1/`); both need RR-LO-1/2 numbers before any default flips. Cheap, evidence exists.
2. **Pivot / near-zero-travel turn rule for the old sim, all forms**: travel-coupled yaw cap (turn at full rate only when speed is high enough to make an arc of at least about 0.4 BL radius; pivot sculling cap about 30-60 deg/s otherwise), per loco-findings next steps and rotation.md rule 2. Needs RR-LO-3 for per-form numbers.
3. **Extend `?pulse` to other BCF forms (tetras, rasbora, barbs) and finish its acceptance review** (close-up of longest chain, rock-pile clearance), after RR-LO-3.
4. **Startle C-bend** (bend driven by the dart; no renderer change; the 80 degree one-frame yaw snap) and why fish end up inside geometry before `collide()` pushes them out.
5. **Speed-driven pectoral/caudal blend and beat law in tailSim** (replace the unsourced 0.7-1.5x) using RR-LO-1 and RR-LO-4; with crawler speed sourcing from RR-LO-5.

## Open decisions (Nathan)
- B-34 `?beatspeed`: see a fast and slow swimmer off vs on, then rule (clips below).
- `?glide`: calmer glidier schoolers? (hatchetfish left steady on purpose; nine species gained burst-and-coast).
- Whether `?pulse` goes beyond danio.

## Round 2 (LO1, 2026-12-06, after B-34 / B-35 landed)
- **Objective 4 DONE, bug fixes, no flag (queued).** Two separate causes of one-frame teleports, both in `src/behavior/tailSim.ts`:
  1. *Feeding-bout teleport (the kribensis 0.69 BL jump; also gudgeon and betta).* The drawn pose in a bout is the agent position plus (bite target - agent position) x `settle`; when the goal moves to a new patch while `settle` is still near 1 (it decays at 2.5 per second) the body jumped to the new bite point in one frame (act peck -> swim -> peck; t = 75.62 s in `now-kribensis.json`). Fix: the drawn offset is slew-limited to 11 BL/s (0.22 BL a 0.02 s step; bite strikes are 3-5 BL/s). Test `test/lo1KribJump.test.ts`: steps over 0.3 BL, same seeds, slew off vs on: 43 -> 0 (worst 1.23 -> 0.24 BL). The 992 deg/s yaw max in the old report is a different, intended event: the seeded alarm startle snaps yaw 80 degrees in one 0.02 s step (rotation.md "Not done": C-bend not drawn); left alone, listed below.
  2. *`collide()` first pass (BV1 trace, cory).* Each of three sample points pushed out by up to 12 mm per pass with no total cap (up to 0.8 BL a frame for a 45 mm cory). Now capped (0.25 BL a frame at a 0.02 s step, 0.6 BL at 0.05 s, 1.25 BL at 0.1 s). Cory worst single-step 0.27 -> 0.16 BL at 0.02 s in the same 1.07 M-sample test. **This is only a partial fix.** A tighter cap (0.1 BL, then 0.25 BL at every step) made two kribensis overlap in 3 % of frames in `test/behaviorHitbox.test.ts` (seeds 4 and 9, limit 1.5 %): that pass also ejects fish from caves (`clear()` returns -25 inside a cave) and rock, and capping it leaves them overlapping a neighbour longer. BV1's 0.74 BL per 0.05 s events are therefore trimmed to 0.6 BL, not removed. The real fix is to stop fish getting inside caves or rock in the first place (BV1: during follow, rest and explore travel); NOT done. `lo1Tune.collideCap` (tailSim.ts) is the dial; 0 turns the cap off. Stills: no rendered before/after was made (separate runs of the same seed diverge from about 2.5 s in this test harness, so matched frames are not available); the check is numeric.
- **Objective 2 DONE as a flag (`?pivot`, default OFF, queued):** `src/scene/pivotRule.ts`, hook in `swimSim.ts`. Away from obstacles a burst-and-coast fish's turn rate now scales with its way, floor 0.3 of the tuned rate, full at 0.6 BL/s. ESTIMATED PARAMETERS pending RR-LO-3 (the floor stands for pectoral sculling of about 20-30 deg/s; a 0.4-0.5 BL minimum turning radius is NOT used yet). Measured (`test/pivotRule.test.ts`, 20 schoolers, 300 s, one seed): frames under 0.3 BL/s turning over 60 deg/s 1.11 % -> 0.73 % (-34 %), mean speed 0.7575 -> 0.7495, minimum clearance unchanged (legal). The remaining spins are mostly near obstacles (K >= 0.3 keeps the old fast turn-away) and kick-start frames.
- **Objective 3 partial:** the 10 mm rock-pile worry is closed by the real-silhouette clip test (`BH5_CLIP=1 CLIP_SECS=120 CLIP_SEEDS=1,2 npx vitest run test/behaviorPulseClip.test.ts`, rerun today, `research/behavior/loco/lab/r2/clip-danio.json` refreshed): frames with any body point over 10 mm inside material while a pulse is active: 0 of all runs; frames over 3 mm: old 1.54 %, pulse 1.09 %; worst 19.5 mm old, 17.9 mm pulse. The 10 mm figure in round 2 was the distance to the pile centre, not penetration. NOT done: the school turning 2.3x question and the close-up of the longest chain.
- **Objective 'glide' retuned (`?glide`, still OFF):** the first version's claim "mean speed unchanged by construction" was WRONG. Over 6 seeds, same cast, events off (`LO1_SWEEP=1 npx vitest run test/lo1GlideSweep.test.ts`): the first shape (rate x 0.65, tau x 2.2 cap 0.8 s) cut mean speed 0.836 -> 0.691 BL/s (-17 %; my earlier -3 % was one lucky seed); every longer-glide shape lost 10-25 %. The `?glide` that now ships in the queue uses rate x 0.5, tau x 5 (cap 2 s) and a peak gain of 1.6: mean 0.802 -> 0.836 BL/s (+4 %, 6 seeds), slowest/fastest in a second 0.205 -> 0.405 (target 0.45-0.60 NOT reached), distance per kick 1.17 -> 4.19 BL (Calovi 2.3: now beyond it), share of frames under 0.1 BL/s 15.9 % -> 19.6 % (worse, the target was under 15 %). Peaks are 1.6x higher, so "calmer, not busier" is a judgement for Nathan's eye; the gain is an empirical fit, not theory. The clips already with Nathan (D2) show the FIRST shape, not this one.

## M3 `?glide` first version (LO1, 2026-12-06, landed build 4918)
`styleWithGlide` (rate x 0.65, tau x 2.2 capped at 0.8 s) plus a SLOWER-like style for rummynose, blackskirt, tigerbarb, bleedingheart, blackneon, silverdollar, denison, balashark, chromis (hatchetfish stay steady). Flag: `?glide` or `window.__glide = true`. Numbers for that version are in Round 2 above (corrected). Cost: no per-frame work; heavy benchmarks belong to PX1; none run.

## Research requests (to ChatGPT, R330)
| Request | Topic | State |
|---|---|---|
| `requests/RR-LO-1.md` | tail-beat frequency/amplitude vs speed by body form | open |
| `requests/RR-LO-2.md` | burst-and-coast and glide timing | open |
| `requests/RR-LO-3.md` | turning radius, turn rates, body bend | open |
| `requests/RR-LO-4.md` | hovering, station holding, labriform vs BCF | open |
| `requests/RR-LO-5.md` | bottom dweller, shrimp and snail gaits | open |

Unverified literature in the repo (seen only as excerpts, do not rely on it): Blake 1979, Gibb 1994, tuna turning radii, crucian carp C-start stages, Dabiri bending result, Bainbridge exact form (see `rotation.md`, `gait.md`).
