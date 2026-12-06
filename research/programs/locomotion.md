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
- **Kribensis spike:** 992 deg/s yaw, 9607 deg/s^2, one 0.69 BL single-step jump (loco-findings part 1); untraced. Peak pandacory 16 BL/s and betta 6.2 BL/s single-frame spikes come from the separation/collision push (12 mm a frame) in tailSim `separate`/`collide`.
- **Startle C-bend:** dart snaps yaw 60 % in one step with no bend (rotation.md "Not done").
- **Old-sim pivot branch (`swimSim.ts` ~l.757):** non-danio old-sim fish still spin rigidly; `way` = 1 for burst-and-coast fish while gliding (zero-travel spin).
- Kuhli (undSim) dart length 5 s not wired to the gait; crawlers use judged speeds only; speeds in gait.md are tuned on screen, not measured.
- Transient slip, head-leads-body for ordinary (non-pulse) turns, multi-pulse, ordinary free-wander flag A/B for `?pulse`.

## Next objectives, priority order
1. **Decide B-34 and `?glide` with Nathan** (clips in `research/screens/LO1/`); both need RR-LO-1/2 numbers before any default flips. Cheap, evidence exists.
2. **Pivot / near-zero-travel turn rule for the old sim, all forms**: travel-coupled yaw cap (turn at full rate only when speed is high enough to make an arc of at least about 0.4 BL radius; pivot sculling cap about 30-60 deg/s otherwise), per loco-findings next steps and rotation.md rule 2. Needs RR-LO-3 for per-form numbers.
3. **Extend `?pulse` to other BCF forms (tetras, rasbora, barbs) and finish its acceptance review** (close-up of longest chain, rock-pile clearance), after RR-LO-3.
4. **Startle C-bend** (bend driven by the dart; no renderer change) and the kribensis 992 deg/s / 0.69 BL step-jump trace.
5. **Speed-driven pectoral/caudal blend and beat law in tailSim** (replace the unsourced 0.7-1.5x) using RR-LO-1 and RR-LO-4; with crawler speed sourcing from RR-LO-5.

## Open decisions (Nathan)
- B-34 `?beatspeed`: see a fast and slow swimmer off vs on, then rule (clips below).
- `?glide`: calmer glidier schoolers? (hatchetfish left steady on purpose; nine species gained burst-and-coast).
- Whether `?pulse` goes beyond danio.

## M3 `?glide` (LO1, 2026-12-06)
`styleWithGlide` (rate x 0.65, tau x 2.2 capped at 0.8 s; the sim derives the peak from the cruise speed so mean speed is unchanged by construction) plus a SLOWER-like style for rummynose, blackskirt, tigerbarb, bleedingheart, blackneon, silverdollar, denison, balashark, chromis. Flag: `?glide` or `window.__glide = true` before build; off path reads nothing else. Measured in the test (12 danios + 8 neons, 300 s, seed 7, events off, same seed off vs on): mean speed 0.757 -> 0.734 BL/s (-3 %); distance per kick (kick = speed above 0.8 BL/s) 1.26 -> 2.31 BL (Calovi 2.3); slowest/fastest in a second 0.20 -> 0.33 (the L4 target 0.45-0.60 is NOT reached); share of frames under 0.1 BL/s 15.5 % -> 14.0 % (target under 15 % met, but only just; baseline in this cast was already 15.5 %, not 27 %).
Cost: no per-frame work added; one function call per fish at sim build. Heavy benchmarks belong to PX1; none run.

## Research requests (to ChatGPT, R330)
| Request | Topic | State |
|---|---|---|
| `requests/RR-LO-1.md` | tail-beat frequency/amplitude vs speed by body form | open |
| `requests/RR-LO-2.md` | burst-and-coast and glide timing | open |
| `requests/RR-LO-3.md` | turning radius, turn rates, body bend | open |
| `requests/RR-LO-4.md` | hovering, station holding, labriform vs BCF | open |
| `requests/RR-LO-5.md` | bottom dweller, shrimp and snail gaits | open |

Unverified literature in the repo (seen only as excerpts, do not rely on it): Blake 1979, Gibb 1994, tuna turning radii, crucian carp C-start stages, Dabiri bending result, Bainbridge exact form (see `rotation.md`, `gait.md`).
