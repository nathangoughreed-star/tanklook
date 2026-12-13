# RV1: movement review package (Programs 1-3: behavior, locomotion, articulation), 2026-12-13

Request R375 (Nathan 12-13): "build the review package for me so I can dogfood and make decisions on the updated behavior and locomotion". One consolidated package per `research/workflow.md` (Objective-based investigations). **Nothing here is on by default and nothing was changed by this lane: no product code, no default, no `behaviorLive.json` entry.** Every decision below is yours. Phone-friendly version of the same content with the pictures: `research/review/RV1-movement-review.html`.

Checked against origin/main `78af0a675` (build 5581). Live site is build 5569 (`node scripts/live-status.mjs`); every flag below was already in that build (the flag strings and the `bh1` / `lo2` / `mouth1` / `loco1` scenes are in the live JS bundle, checked by fetching the live chunks). **All flags are plain URL parameters, not dev-only, so every link below works on https://tanklook.com.** Sizes are in US units in this text; code and data stay metric.

## Decision table (ordered by how much visible difference it makes)

| # | Decision | Flag(s) | What you will see | Recommendation | Evidence class |
|---|---|---|---|---|---|
| 1 | Panda cory on the new behavior system | `?bhsp=pandacory` (go-live gate `behaviorLive.json`) | Corys stop being near-static: they rest 43 % of the time instead of 69 %, forage, scoot, follow each other | **Yes, after your 2-minute watch** (only open item is your look) | measured sim, estimated speeds |
| 2 | Glidier schoolers | `?glide` | Burst-and-coast fish kick less often and coast farther; nine more species get burst-and-coast | **Needs your eye; keep off meanwhile** (two of three targets missed) | measured sim (6 seeds); no current clip (see section 2) |
| 3 | School stays at different heights | `?levels` | Danio ride high, neon ride low, instead of overlapping | **Keep off until RR-BV-6** (table is estimated), unless you like the look | measured test, estimated table |
| 4 | Stocking verdict changes behavior | `?stress` | An overstocked tank hides, displays less, rests less, school packs tighter | **Keep off; your product call** (big visible change, thresholds estimated) | measured sim, estimated map |
| 5 | Turning: danio pulse, pivot rule, startle C-bend | `?pulse`, `?pivot`, `?cbend` | Sharper danio turns; fewer spinning-in-place; startle bends into a C | **Pivot: yes after a watch; pulse: needs evidence; cbend: keep off** | measured (pulse, pivot), estimated (all) |
| 6 | Tail beat follows speed | `?beatspeed` (B-34) vs `?beatpolicy` (LO2) | Tail beats faster when the fish swims faster | **Keep `?beatspeed` off (answer says unsupported); `?beatpolicy` needs evidence** | measured sim, estimated biology |
| 7 | Idle breathing | `?breathe=1` | Gills and mouth pump on every fish; visible only at close zoom | **Keep off; look at it; cost figure disagrees (see section)** | estimated rate and amplitude; cost conflicting |
| 8 | Small articulation and leftovers | `?strike=1`, `?lips=1`, `?finart=1`, `?bhleaf`, `?gaitdart`, `?bhair` | Mouth strike on a bite, cory barbels sweep, fin flare on braking, kuhli drapes on a leaf | **strike: approve the look; lips: yes later; the rest keep off** | estimated, mostly subtle |

Not a decision but owed by you: the **B-35 school patch (`?shoal`) is already default ON** (your "D1 yes", 12-06, on the dogfood list). Watch it once (section 9).

## Machine-checked: every flag still works on current main (2026-12-13)

- **Code parse:** each flag is read in `src` with no dev gate: `src/behavior/params.ts` (`pulseOn`, `beatSpeedOn`, `shoalOn`, `cbendOn`, `gaitDartOn`, `beatPolicyCfg`, `bhSpecies`, `leafOn`, `levelsOn`, `stressOn`, `airOn`), `src/scene/glideStyle.ts`, `src/scene/pivotRule.ts`, `src/render/{breathDrive,finArt,lipDrive,strikeDrive}.ts`, `src/behavior/pecFeed.ts`. The `bhsp` ids, `lo2pace` and the scenes are in the live bundle.
- **Tests (one vitest run, 21 files, this worktree = main `78af0a675`): 20 files pass, 102 tests pass, 1 skipped, 0 failed.** Files: beatPolicy, beatSpeed, behaviorAirFlag, behaviorLeafFlag (flag-off golden hash), behaviorLevels, behaviorLiveGate (parity: no `?bhsp` = old sim frame for frame), behaviorStress, behaviorStrikeFeed, behaviorPulseClip (the one skipped: its real-silhouette run is opt-in `BH5_CLIP=1`), breathDrive, crawlLeaf, finArt, glideStyle, lipDrive, lo1CoryCollide, lo1KribJump, lo2CBend, lo2GaitDart, pivotRule, stressSpacing, strikeDrive. The heavy sweeps (`lo1GlideSweep`, `lo1PulseSchool`, `lo2BeatPolicySweep`) are opt-in and were NOT rerun; their recorded numbers are quoted from the program files and labelled so.
- **Broken or stale:** nothing broke. Stale items found: (a) the header comment of `src/scene/glideStyle.ts` still says "mean speed is unchanged by construction"; the program file corrected that (it moves about +4 %). (b) `research/screens/LO1/glide/` shows the FIRST glide shape, not the shipped one (re-shot here). (c) `research/screens/AX1/ax1-breathe-*` strips predate the AX2 numbers (use `research/screens/AX2/`). (d) The program file lists "kribensis jump: fix first or ship" as open; it is fixed (see section 1 note), so that question is closed.
- **Where "same scene, same seed" holds:** the app's sim seed is fixed (1337, `render/roam.ts`), the tank is identical, and the only difference between a baseline link and a variant link is the flag. The live page still runs on real frame time, so two loads drift apart after a few seconds even with the same flag; compare behavior over a minute, not frame by frame. The headless clips below are hand-stepped with a seeded random, so they ARE frame-matched.

Budgets used below are from `research/programs/performance.md` section 2 (reserve for new systems, p50 CPU ms, planted / blackwater / stress): BV1 0.6 / 0.7 / 1.7; LO1 0.5 / 0.6 / 1.3; AX1 0.4 / 0.5 / 1.2.

---

## 1. Panda cory on the new behavior system (`?bhsp=pandacory`)

- **What it changes:** the four panda corys in the review tank run on the new behavior system (drives, rest, scoot, follow, air trips) instead of the old nearly-static bottom sim; every other fish keeps the old sim.
- **Try it (same tank, flag only; live site):**
  - baseline: https://tanklook.com/?scene=bh1&bhsp=none
  - variant: https://tanklook.com/?scene=bh1&bhsp=pandacory
  - optional extra, separate flag, off: add `&bhair` (air trips as random events instead of every 12 min; `&bhair=10` = ten an hour).
  - For your own tank: add `?bhsp=pandacory` to any tank with panda corys.
- **Watch (60 s):** look at the sand in the middle of the tank. Baseline: the corys sit almost still, a nudge now and then. Variant: they scoot in short runs (about 0.2 s, one every few seconds), stop, rest, follow each other, sometimes lift off for the surface. Good: they stay on the sand, nobody floats, nobody jumps, nobody sits inside the coconut cave. Bad: a cory that teleports a body length, hovers motionless a few millimeters above the sand, or darts at a glass wall for no reason. A two-minute window with no air trip is normal (about 37 % for six fish).
- **Numbers on record (all `research/programs/behavior.md`, data `research/screens/BV1/`):**
  - measured, 4 corys, 300 sim s, bh1 tank: rest share 69 % (old) vs 43 % (new); median speed 0.03 vs 0.21 body lengths/s; (`pandacory-off.json`, `pandacory-on.json`).
  - measured, 1 sim hour after LO1's cave fix (`pandacory-on-trace.json`): share of frames over 4.8 body lengths/s 0.23 % (before fix) to under 0.14 % over 6; max speed 16.6 to 7.9 body lengths/s; frames over 10 body lengths/s 0; largest one-step jump 0.83 to 0.39 body length. 3-4.8 body lengths/s (8.5 % of frames) is the approved legacy scoot (you said "pretty good", 12-01).
  - measured, height: 0.6 % of frames more than 3 in above their lowest point; air trips 4-6 per cory per hour (the 5/hour placeholder).
  - cost, measured: sim step +0.03 to 0.05 ms node-side (`test/behaviorCost.test.ts`); PX1's alternating A/B: whole frame inside the +-0.5 ms floor, fixed about 0.2 ms plus 0.025 ms per extra cory; heap +1 MiB. **Fits BV1's 0.6 ms planted reserve.** (an earlier 1.2 ms was profiler inflation; `performance.md` section 11.)
  - crawler contact for pleco and oto (same system, other species, 16 seeds): pleco floating frames mean 0.023 %, worst 0.10 % (bar 0.5 %); oto 0 frames.
- **Known regressions / open bugs:** none open on the cory. Fixed this week and covered by tests: the kribensis 0.69-body-length jump (now worst 0.24, `test/lo1KribJump.test.ts`) and the cory 16 body lengths/s push-outs. The cory's speeds, bout lengths and air rate are inherited estimates (RR-BV-1 came back thin). The 992 deg/s turn in old reports is the startle's one-step 80 degree snap, left alone (see decision 5, `?cbend`).
- **Evidence / clips:** `research/screens/BV1/pandacory-off-vs-on-postlo1-strip.jpg` (top off, bottom on, 6/20/40/70 sim s, same seed; made after the cave fix; `tailSim.ts` has changed since only behind `?cbend` and the golden-tested flag-off path, so it is still valid). Reused, not re-shot.
- **Recommendation: yes for `pandacory` after your two-minute watch** (add it to `behaviorLive.json`; the gate and parity test exist). Risk is low and the cost fits. Keep `?bhair` off: its only evidence is "keeper reports from memory". Waiting on you: the watch and one yes/no row in `decisions.md` (the stated acceptance in `behavior.md`).
- Kuhli, betta, angelfish, oto, pleco, gudgeon, kribensis have data but were not put to you: they need the kuhli flat-head answer, RR-BV-2/3/4 research, and your gate watch each. `?bhsp=<id>` works for any of them if you want to look (same URL pattern); none is recommended yet.

## 2. Glidier schoolers (`?glide`)

- **What it changes:** burst-and-coast schooling fish (danio, rasbora and the rest of the STYLE table) kick half as often and coast about five times longer, with a bigger kick; nine more species (rummynose, black skirt, tiger barb, bleeding heart, black neon, silver dollar, denison, bala shark, chromis) switch from steady swimming to burst-and-coast. Hatchetfish are left steady on purpose.
- **Try it (live):**
  - baseline: https://tanklook.com/?scene=bh1&bh&danio=10
  - variant: https://tanklook.com/?scene=bh1&bh&danio=10&glide
  - any normal tank with schoolers: add `?glide`.
- **Watch (45 s):** follow the school as a whole. Baseline: constant little flicks. Variant: fish should be calmer, a kick then a long smooth coast. Good: slower-looking but the school still covers the same ground and still holds together. Bad: fish that look slower because they stop and idle, or kicks that look like jerks because the peak is 1.6x harder.
- **Numbers on record:** (`locomotion.md`, round 2; sweep `LO1_SWEEP=1 npx vitest run test/lo1GlideSweep.test.ts`, 6 seeds, same cast, events off; not rerun here; estimated tuning, measured sim)
  - mean speed 0.802 to 0.836 body lengths/s (+4 %); slowest/fastest in one second 0.205 to 0.405 (target 0.45-0.60 NOT reached); distance per kick 1.17 to 4.19 body lengths (the one measured source, Calovi, is 2.3: now beyond it); frames under 0.1 body length/s 15.9 % to 19.6 % (target under 15 %: worse).
  - cost: no per-frame work added (style table only); not benchmarked.
  - first shape (rate x 0.65, tau x 2.2) cut mean speed 17 %; abandoned.
- **Known regressions / open bugs:** two of three targets missed; fish idle more (19.6 % of frames nearly stopped); peaks 1.6x higher so it may read busier at the kicks; `RR-LO-2` (kick/coast timing) is still open so nothing here is sourced beyond one study. The clips Nathan saw earlier (D2) showed the superseded first shape.
- **Evidence / clips:** **NOT re-shot: the browser lock `gb-browser-c38.lock` was held by other lanes (PL7, QA41, BB5, QA38b in turn) for the 30 minutes I waited, and I did not break it.** The only clip, `research/screens/LO1/glide/clip.gif`, shows the superseded FIRST shape, so it is stale; do not judge `?glide` from it. Judge from the live pair above. To re-shoot: `node scripts/lo1-clip.mjs <dev base> glide research/screens/RV1/glide tank 20 8 12.5 10` then `python scripts/lo1-gif.py research/screens/RV1/glide 12.5`.
- **Recommendation: needs your eye, keep off meanwhile.** It is a "calm vs busy" judgement. If the clip and the live pair look calmer to you, a yes is defensible even though the numeric targets were missed; if it looks idle or jerky, tuning should wait for RR-LO-2.

## 3. School stays at different heights (`?levels`)

- **What it changes:** each of 15 schooling species gets a preferred band in the water column (top: danio and 7 others; low: neon and 6 others) so schools stop all swimming in the same middle layer.
- **Try it (live):**
  - baseline: https://tanklook.com/?scene=bh1&bhsp=none
  - variant: https://tanklook.com/?scene=bh1&bhsp=none&levels
  - for the clean pair: `?scene=bh1&bh&danio=10` and `&levels`.
- **Watch (45 s):** compare where the danio and neon spend their time. Good: danio clearly in the upper third, neon in the lower half, tank looks layered, still natural. Bad: a flat "fish on a rail" look, fish never mixing, or a school pinned against the surface or bottom.
- **Numbers on record:** (measured, `test/behaviorLevels.test.ts`, `research/screens/BV1/levels-danio-neon-ranges.json`) height 10-90 % range of the water column: danio 0.43-0.83 (off) vs 0.68-0.92 (on); neon 0.41-0.83 vs 0.17-0.46; overlap 100 % to 0. The table itself is ESTIMATED (catalog `level` wins when present); RR-BV-6 (real water-column use) is open. Cost: data-only, two-line hook before the sim builds; not benchmarked.
- **Known regressions:** none known. No rendered strip exists for `?levels` (the clip was not shot, same browser-lock wait as glide; command: `node scripts/lo1-clip.mjs <dev base> levels research/screens/RV1/levels tank 20 4 12.5 10`); judge from the live pair.
- **Recommendation: keep off until RR-BV-6 replaces the estimated table**, unless you like the layered look on screen (then turning it on is a low-risk visual call).

## 4. Stocking verdict changes behavior (`?stress`)

- **What it changes:** the tank's stocking fullness (0 at 75 % of the ideal maximum, 1 at 150 %) becomes a stress level: fish hide more, display less, rest less, follow more, and the school packs 12 % tighter.
- **Try it (live):**
  - baseline: https://tanklook.com/?scene=bh1
  - variant, forced full stress: https://tanklook.com/?scene=bh1&stress=1 (`&stress=0.5` for half).
  - in your own tank with `?bh` on, `?stress` alone uses the real verdict.
- **Watch (60 s):** variant: more fish in the cave and rock cover, fewer displays, fewer fish out in the open, school tighter. Good: reads as a crowded, nervous tank without looking broken. Bad: so many hiders the tank looks empty, or no visible change.
- **Numbers on record:** (measured, bh1 tank, 300 sim s, level 1 vs 0; `behavior.md`, `test/behaviorStress.test.ts`, `test/stressSpacing.test.ts`, `research/screens/BV1/stocking-stress-off-vs-on-strip.jpg`) hiding 8.1 % to 53.3 %; display 6.5 % to 2.2 %; rest 39.7 % to 16.2 %; nearest same-species neighbor 2.18 to 2.07 body lengths (swimSim school spacing 1.85 to 1.62, -12 %). The 75 %/150 % mapping and all multipliers are ESTIMATED. Cost: no per-frame term beyond a multiply; not benchmarked.
- **Known regressions / open:** flag-off is bit-identical (golden test passes today). The effect is huge at level 1 (a majority of fish hiding), so it needs a calibrated mapping before it could be default.
- **Recommendation: keep off. This is a product decision (should the verdict show up in behavior at all?), not a tuning one.** The strip shows the shift; decide if you want it to exist.
- **Evidence / clips:** reused `research/screens/BV1/stocking-stress-off-vs-on-strip.jpg` (12-06, still valid: `stress.ts` unchanged since) and `all-off-*.jpg` / `all-stress-*.jpg`.

## 5. Turning: danio pulse, pivot rule, startle C-bend (`?pulse`, `?pivot`, `?cbend`)

- **What they change:**
  - `?pulse`: danio turns become short, sharp body bends (a 150 ms curvature pulse from the Howe and Astley data) instead of smooth swerves. Works only in `?bh` tanks.
  - `?pivot`: a burst-and-coast fish that is nearly stopped can no longer spin on the spot; its turn rate scales with its speed (floor 0.3 of normal).
  - `?cbend`: the startle dart is drawn as a body C (tail swings up to half a body length), not a rigid 80 degree snap.
- **Try it (live):**
  - `?pulse` baseline: https://tanklook.com/?scene=bh1&bh&danio=10 ; variant: https://tanklook.com/?scene=bh1&bh&danio=10&pulse
  - `?pivot` baseline: https://tanklook.com/?scene=bh1&bh&danio=10 ; variant: `&pivot`
  - `?cbend`: baseline https://tanklook.com/?scene=bh1 ; variant https://tanklook.com/?scene=bh1&cbend (the startle needs a tap on the glass or a fright; there is none to watch otherwise).
- **Watch (45 s):** `pulse`: pick one danio and watch the moments it turns; good = a quick bend toward the turn and a straight swim after; bad = a fish that twitches back and forth. `pivot`: look for fish rotating in place with no travel (baseline) vs arcing turns (variant). `cbend`: tap the glass; good = a C-shaped body for a tenth of a second, bad = a bent fish that stays bent or snaps back.
- **Numbers on record (`locomotion.md`, labelled):**
  - `?pulse` (measured sim, `test/lo1PulseSchool.test.ts`, 10 danios, 2 seeds x 120 s; not rerun): school turning 1.13-1.19x (not the 2.3x of browser telemetry); pulse frames are 0.9 % of frames and 10 % of turning; heading reversals within 1 s rise from about 28 to 44-50 per fish-minute (+55-75 %): the "twitch" indicator. Rock-pile clearance (real silhouettes, `test/behaviorPulseClip.test.ts`): frames more than 10 mm inside material while pulsing: 0; over 3 mm 1.54 % old vs 1.09 % pulse. You approved the isolated turn ("deeper body bend is good"); ordinary-swimming acceptance was never done. Danio only (no turn data for other body forms; RR-LO-3 open).
  - `?pivot` (measured sim, `test/pivotRule.test.ts`, 20 schoolers, 300 s, one seed): frames spinning under 0.3 body length/s at over 60 deg/s 1.11 % to 0.73 % (-34 %); mean speed 0.7575 to 0.7495 (-1 %); minimum clearance unchanged. The 0.3 floor is ESTIMATED.
  - `?cbend` (estimated, test-only): 0.5 body length and 0.12 s are estimated from bluegill C-start numbers; `test/lo2CBend.test.ts` proves the wiring only. No clip exists.
  - cost: all three are inside LO1's 0.5 ms planted reserve by construction (a few multiplies; not benchmarked).
- **Known regressions:** pulse: no close-up of the longest turn chain, twitchiness up, danio only. Pivot: remaining spins are near obstacles and kick-start frames (by design). cbend: yaw snap itself unchanged; startle in the default is still a rigid snap.
- **Evidence / clips:** reused `research/screens/LO1/pulse-chain/clip.gif` + `montage.jpg` (12-06; `pulseTurn.ts` unchanged since 12-03). Weak evidence: the ON and OFF crops in that montage follow different fish, so the pair is not a clean side-by-side; use the live pair instead. No new pivot or cbend clip: the effects are rare frames (1 % of frames) or need a startle event; clips would not show them honestly.
- **Recommendation:** **pivot: yes after a one-minute watch** (small, measured, reversible); **pulse: needs more evidence** (a close-up and a ruling on the 55-75 % twitch increase); **cbend: keep off** (estimated numbers, no visual evidence).

## 6. Tail beat follows speed (`?beatspeed` vs `?beatpolicy`)

- **What they change:** (B-34) `?beatspeed` makes the tail beat frequency track speed at all speeds; (LO2) `?beatpolicy` does it only while a fish actively swims at about 0.8-3 body lengths/s, floored at the normal rate, with bursts, glides and hovers untouched. `&beatb=0.5..1.0` is the frequency exponent and `&beatamp=0.08..0.25` the tail excursion.
- **Try it (live, controlled fixture so fish actually reach the active window):**
  - baseline: https://tanklook.com/?scene=lo2&bhsp=kribensis&lo2pace=platy:2.2,angel:4.5
  - policy: same URL + `&beatpolicy&beatb=1&beatamp=0.2` (widest case `&beatamp=0.25`)
  - legacy: same URL + `&beatspeed`
- **Watch (30 s):** watch the six platy tails (not the body). Baseline: about 3 beats a second. `beatpolicy` at b 1.0: about 5.6 beats a second and a wider sweep; `beatspeed`: slower than normal when fish are slow, flutter on bursts. Good: tails look synchronized with how hard the fish is swimming. Bad: tail fluttering while a fish is gliding or decelerating, or a nervous buzz.
- **Numbers on record** (`research/chatgpt/LO2-tail-beat-policy-writeup-2026-12-07.md`, raw `research/chatgpt/data/LO2-tail-beat/`; sensitivity cases, NOT measured biology):
  - flag parity: sim trace hash identical across all 14 conditions x 3 seeds; `test/beatPolicy.test.ts` passes today.
  - old `?beatspeed` in the sim: platy 2.70 to 2.21 Hz, guppy 3.17 to 2.07, danio 2.90 to 1.94 (slower than the rig's normal), bursts flutter up to 5.9 Hz. ChatGPT's RR-LO-1 answer (gh#8) says the all-speed fit is unsupported and recommends holding it off.
  - `?beatpolicy` on the fixture (virtual clock, 10 s): platy beats 3.02 to 5.64 per second (x1.87), amplitude multiplier 1.01 to 2.07; angelfish show no frequency change (they do not hold 2.5 body lengths/s in 10 s). That is the b 1.0 / a_pp 0.2 end of the sweep; the gentle default (b 0.75, rig amplitude) changes the tail only in 3-27 % of frames.
  - rig cruise Strouhal 0.25-0.33 vs 0.73 measured on one zebra-danio flow-tunnel study (a single study, not a calibration).
  - cost: hook is two multiplies per fish; not benchmarked (stated gap).
- **Known regressions / open:** `tailSim.ts:567` still has its own unsourced 0.7-1.5x beat scaling in pilot (`?bh`) fish; headless capture cannot show frequency (render clock), only the live pair or the virtual-clock clip does; kick scheduling is not phase-aware; no keeper footage calibration; RR-LO-6 open.
- **Evidence / clips:** reused (code unchanged since 12-07/08): `research/screens/LO2/freq/clip-platy.gif`, `strip-platy.png`, `phase-platy.png`, `clip-angel.gif`; `research/screens/LO2/demo/montage.jpg`; `research/screens/LO1/b34-beatspeed/clip.gif` (legacy, 12-06; `beatSpeed.ts` unchanged since). Honest finding: the 12-06 B-34 montage shows no difference to the eye; the LO2 platy strip is the first one where the tail visibly differs.
- **Recommendation: keep `?beatspeed` off (retire it); `?beatpolicy` needs more evidence** before a default: the visible effect only exists above 0.8 body lengths/s, the strong setting is an engineering case, and calibration needs real footage (RR-LO-6). If you want it, the gentle b 0.75 setting is the one with the least risk.

## 7. Idle breathing (`?breathe=1`)

- **What it changes:** every fish with gill anatomy gently opens and closes its mouth and lifts its gill covers; gills-only pump on small fish (neon, betta); mouth work from 64 mm (2.5 in) fish up.
- **Try it (live):**
  - baseline: https://tanklook.com/?scene=mouth1&mouthmode=hold&sp=oscar
  - variant: https://tanklook.com/?scene=mouth1&mouthmode=hold&sp=oscar&breathe=1 (the close-up hold fixture; change `sp=` to `betta`, `neon`, `bronzecory`, `kribensis`, `danio`)
  - in a normal tank: add `?breathe=1` and zoom a fish's head until it fills about a third of the screen.
- **Watch (30 s):** head only. Good: a slow rhythmic pump, about 75 per minute for an oscar, resting fish a little slower; covers lift a quarter-beat after the mouth opens. Bad: gasping (too fast, too wide), a pump that never stops under a cruising fish, or nothing visible at normal zoom (expected for small fish; that is the D-AX2 question: show only close-up, or at all zooms).
- **Numbers on record:** rate = 1.9 Hz x (60 mm / L)^0.25 clamped 0.7-2.0 Hz, Q10 1.7 around 77 deg F, 2.5 Hz ceiling, 0.25-cycle cover lag (RR-AX-1 answer gh#7, `research/bio/ventilation-rate-amplitude.md`): **almost all ESTIMATED**; the answer itself says no default flip is justified. Cost: **conflicting**. AX1's unit timing was 221 ns per fish and "not detectable" in whole-frame A/B (`performance.md` section 7); PX2's later measurement says breathe + finart + strike together add +0.7 / +0.5 / +1.5 ms hook time (planted / blackwater / stress), which is above AX1's whole 0.4 / 0.5 / 1.2 ms reserve on planted (`performance.md` section 11, `research/chatgpt/PX2-R332-cost-model-2026-12-07.md`). The split for breathe alone is not on record. So: cost for a default flip is unresolved.
- **Known regressions:** betta and neon cover motion is a thin slit, invisible below close-up; tank-temperature feed not wired; no aerial-breath or activity term yet (RR-AX-5 open).
- **Evidence / clips:** reused `research/screens/AX2/ax2-breathe-*-off-on.png` and `*-before-after.png` (12-08, current numbers; the older AX1 strips used placeholder numbers). Viewed: oscar three-quarter before/after shows the new numbers give a smaller cover lift (good), mouth gape rhythm visible in stills.
- **Recommendation: keep off. Look at it once at close zoom; do not flip until PX2's combined cost is split per flag and fits the reserve, and you answer D-AX2 (close-up only vs all zooms).**

## 8. Small articulation and leftovers (`?strike=1`, `?lips=1`, `?finart=1`, `?bhleaf`, `?gaitdart`, `?bhair`)

| Flag | One sentence | Try (live) | Watch | Evidence | Recommendation |
|---|---|---|---|---|---|
| `?strike=1` | Jaw gapes, upper jaw protrudes and throat flares for 0.28 s when a fish bites food (changes the approved oscar mouth) | https://tanklook.com/?scene=mouth1&mouthmode=hold&sp=oscar&strike=1 | the mouth opens and closes once; good = quick natural snap, bad = looks like a gape or a glitch | `research/screens/AX1/ax1-strike-oscar-three-quarter-off-on.png`; numbers estimated (RR-AX-2 open); cost within PX2's combined figure | **Approve the look** (your call: it alters an approved model), numbers still to come |
| `?lips=1` | Cory, kuhli and loach barbels sweep sideways while sifting | https://tanklook.com/?scene=mouth1&mouthmode=hold&sp=bronzecory&lips=1 | barbels move; subtle at tank zoom | `research/screens/AX1/ax1-lips-bronzecory-three-quarter-off-on.png`; rate estimated (RR-AX-6 open) | **Yes later**, low risk; wait for RR-AX-6 rate |
| `?finart=1` | Pectoral fins flare and the beat damps when the fish brakes | any `?scene=bh1&finart=1` | side views show little; front view of a braking fish | `research/screens/AX1/ax1-finbrake-natural-bh1-front-off-on.png`; turn/reverse numbers are placeholders (RR-AX-3 open) | **Keep off** |
| `?bhleaf` | Kuhli loaches drape on a leaf, and oto/betta get leaf grazing goals | https://tanklook.com/?scene=bh1&bhleaf | a kuhli lying flat on a leaf, easing up and down | `research/screens/BV1/kuhli-leaf-off-vs-on-strip.jpg`; weights estimated; leaf share of graze frames 18 / 2 / 9 % over 3 seeds (`test/crawlLeaf.test.ts`) | **Keep off** until RR-BV-3 |
| `?gaitdart` | Kuhli startle dart lasts the gait's 4 s instead of the fixed 5 s | `?scene=bh1&gaitdart` | nothing visible (a kuhli reaches cover in about 1 s) | test only | **Keep off / drop** (no visible value) |
| `?bhair` | Cory air trips become random with a refractory period | https://tanklook.com/?scene=bh1&bhsp=pandacory&bhair | irregular spacing of surface trips | `test/behaviorAirFlag.test.ts`; mean rate unchanged | **Keep off** (no data) |

`?finart` pec feed and `?strike` also need BV1's triggers, already wired behind the flags (`strikeFeed.ts`, `pecFeed.ts`).

## 9. Already live, owed a look: school patch `?shoal`

- B-35 (personal delays + school/shoal state) is default ON since your 12-06 "D1 yes". Off-ramp: `?shoal=0`. A/B: https://tanklook.com/ and https://tanklook.com/?shoal=0 in the same tank. Measured: sync 13.6 % to 3.4 % (`behavior.md`). Nothing to decide unless you dislike it; the dogfood row (R296) is the place.

## Other open questions in these programs (no flag)

- Kuhli: which flat-head behavior bothers you (asked 12-02, never answered; blocks the kuhli gate).
- Angelfish fin double count (glider fan x0.35 x0.75 plus species finAmp 0.75): which stays. A look at an angel in `?scene=bh1` decides it.
- Oto and betta leaf grazing needs LO1's leaf-plane surface in `crawlSim` (not built; not a decision).
- Betta mouth stays gills-only until you see it in a normal tank (12-02).

## What is established

- Every flag listed parses in current main, is in the live bundle, and its guard and parity tests pass (20 of 21 files, 102 tests; 1 opt-in skipped). Flag off equals main in every case with a golden test (leaf, stress, live gate, beat policy, glide).
- Cory: the new system moves the corys (rest 69 to 43 %), the push-out bugs are fixed, contact meets the house bar, cost fits the reserve.
- Pivot: 34 % fewer spin-in-place frames at a 1 % mean-speed cost (one seed).
- The beatpolicy flag reaches the sim: platy 3.0 to 5.6 beats/s at b 1.0 / a_pp 0.2; flag parity of the sim trace.
- Levels separate the danio and neon height ranges (measured).
- Stress shifts the behavior mix (measured), at estimated thresholds.

## What is inconclusive

- Whether glide reads calmer (two of three numeric targets missed; judgement).
- Whether pulse is acceptable in ordinary swimming (twitch +55-75 %, one species, no close-up; the 2.3x telemetry did not reproduce).
- Every biological number: beat exponent and amplitude, breathing rate and amplitude, level table, stress map, C-bend size, pivot floor, strike and barbel timing are estimates (their research requests are open or thin).
- Cost of breathe/finart/strike per flag (PX2 and AX1 disagree) and of beatpolicy, glide, pivot, levels, stress (not benchmarked).

## What I could not verify

- Real-time feel on the live site: I did not open the live site in a browser (the Browser pane is not used by house rule; the headless clips run against a local dev server at main `78af0a675`, not tanklook.com). The URLs are verified by code parse and by the flag strings in the live bundle, not by loading them.
- Frame-time impact of any flag in this package (no heavy bench was run; recorded numbers only).
- `?cbend` and `?pulse` close-ups; a startle is not triggerable without a tap, which a headless clip cannot do honestly.
- **New side-by-side clips for glide and levels were NOT made** (browser lock held by other lanes for 30+ minutes; not broken). `research/screens/RV1/` therefore holds nothing new: every picture in this package is a reused one, each checked against the code history of its flag (the only stale one, LO1 glide, is called out).
- Visual validity of the reused LO1 clips beyond the dates and code history given in each section.
- Browser sample of `?bhsp` other than the cory against the live build.

## Decisions Nathan must make (summary)

1. Cory: add `pandacory` to `behaviorLive.json`? (after a two-minute watch)
2. `?glide`: calmer and better, or idle and jerky? (on or off)
3. `?levels`: layered school look, now or after RR-BV-6?
4. `?stress`: should the stocking verdict drive behavior at all?
5. `?pivot` yes/no; `?pulse` accept or ask for a close-up; `?cbend` stays off.
6. `?beatspeed` retire; `?beatpolicy` hold for RR-LO-6 or try the gentle b 0.75 setting.
7. `?breathe`: keep off until the cost is split; answer D-AX2 (close-up only vs all zooms).
8. `?strike` look approved or not; the rest stay off.
