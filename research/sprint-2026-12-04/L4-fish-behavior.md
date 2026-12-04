# L4: Fish movement, articulation, behavioral realism (audit sprint 2026-12-04)

Lane L4, read-only. Code read at origin/main `5289def4d`. Nothing was built, tested, rendered or benchmarked. The only things run were three small node scripts over an existing telemetry file and plain arithmetic (copies in the sprint's shared notes folder: `school.js`, `school2.js`, `kin.js`; method summarized in section 9 so the numbers can be redone without them).

## 1. Scope and what I read

**Code:** `src/scene/swimSim.ts` (all 981 lines), `swimTypes.ts`, `fishBehavior.ts` (tables), `swimPace.ts`; `src/render/swim.ts`, `roam.ts`, `swimWorld.ts`, `swimField.ts`; `src/behavior/mixSim.ts`, `params.ts`, `lazy.ts`, `mind.ts`, `gait.ts`, `speed.ts`, `clock.ts`, `schoolFlex.ts`, `bodyFlex.ts`, `species.ts`, `species.json` (keys), `tailSim.ts` (goal picking, steering, pose write: lines 100-160, 495-575); `src/render/build.ts:1913` (the swimmer spec), `src/data/species.json` (group and level fields).
**Research:** `research/behavior/design-summary.md`, `activity-budgets.md`, `speed.md`, `loco-findings.md` (parts 1-5), `school-flex.md`, `rummynose.md`; `HANDOFF.md` BH3 section; `research/perf/pf1-baseline.md`.
**Data analyzed:** `research/behavior/loco/lab/r2/free/telemetry-60s/school-old.json` (BH5: 10 zebra danios, 60 s at 25 fps, the 36 x 18 x 16 in planted review tank, the unmodified sim).
**Literature actually fetched this session:** Calovi et al. 2018 (PLoS Comput Biol, doi 10.1371/journal.pcbi.1005933) and Miller and Gerlai 2012 (PLoS ONE, doi 10.1371/journal.pone.0048865). Everything else cited is **recalled, not re-read** (the publishers refused the fetch) and is marked so.

**Not duplicated:** the pulse-turn work (BH4/BH5, `loco-findings.md`), the known gaps listed in HANDOFF BH3 (startle C-bend, backward and sideways swimming, pilot fin state), clipping and crawler contact. Day/night and tank events are out of scope by Nathan's decision (`design-summary.md:7`), so circadian rhythm and feeding cycles get no recommendation here.

**The one structural fact everything below depends on.** There are two fish sims. The live one, for every visitor and every one of the 296 species, is `scene/swimSim.ts` (lane SW2, mid-November). The newer behavior system (`src/behavior/*`: mind, places, displays, body flex, 10 species) runs only when the URL has `?bh` or `?scene=bh1` (`params.ts:7`, `roam.ts:93-95`). I found no record of a go-live decision or gate for it in `decisions.md`, `requests.md` or `HANDOFF.md`.

## 2. Verified defects

**D1. Tail-beat frequency does not depend on swimming speed, so fast fish "skate".** VERIFIED DEFECT (by arithmetic on the shipped formulas).
The beat rate is a function of body length only: `swHz = clamp(2.6 x (60/len)^0.35, 1.1, 3.4)` (`swim.ts:49`). The live sim feeds a rate multiplier of 1 except in a filter current (`swimSim.ts:901`, `P.beat = 1 + 0.7 * effS`). Speed changes amplitude (`uCalm`) only. Real fish do the opposite: frequency rises linearly with speed and amplitude saturates (Bainbridge 1958, J Exp Biol 35:109: U/L = 0.75 (f - 4/3); recalled). That law caps distance per tail beat at 0.75 body lengths for any frequency. Computed from the code (1.5 in neon, peak-to-peak tail amplitude 0.086 BL):

| state (live sim) | speed BL/s | drawn beat Hz | BL per beat | Strouhal f A / U | Bainbridge Hz |
|---|---|---|---|---|---|
| steady cruise | 1.22 | 3.05 | 0.40 | 0.22 | 3.0 |
| random burst (x2.6, `:809`) | 3.16 | 3.05 | **1.04** | **0.08** | 5.5 |
| startle bolt (x3.2, `:812`) | 3.89 | 3.05 | **1.27** | **0.07** | 6.5 |
| hover (0.04 BL/s, caudal 0.4) | 0.04 | 3.05 | 0.01 | 2.6 | 1.4 |
| 6 in angelfish, startle | 2.76 | 1.89 | **1.46** | 0.06 | 5.0 |

Cruise was tuned well (0.22 sits in the 0.2-0.4 band reported for cruising swimmers: Taylor, Nudds and Thomas 2003, Nature 425:707; recalled). Off cruise it breaks: a bolting fish covers 1.0 to 1.5 body lengths per beat, impossible for a real fish, and a hovering fish flutters its tail at full rate while going nowhere. The flagged sim is better but has the same flaw at speed (`tailSim.ts:567`, multiplier 0.7 to 1.5; its comment claims "beat rate proportional to speed", the code is not): 0.90 BL per beat at 3.5 BL/s, 1.15 for a 6 in fish at 3 BL/s, Strouhal 0.10-0.15.
A related detail: a pulse-glide burst lasts `min(0.2, 0.3 x period)` = 0.18 s (`swimSim.ts:595`), which is 0.54 of one drawn tail beat. The "kick" is half a stroke at a random phase. `clock.ts:3` states the intent as 1-3 tail beats.

**D2. A school is one on/off switch: every member stops and starts on the same frame.** VERIFIED DEFECT (code plus telemetry).
`gSub` (pulse-glide / slow cruise / hover) is chosen once per group and copied to every member each step (`swimSim.ts:542`, `:589`); hovering groups also stop together (`:573`). In the BH5 telemetry, with "slow" = under 0.15 BL/s:
- 29 % of frames have at least 8 of the 10 fish slow at once, 64 % have none slow, and only 7 % are anything in between. If each fish kept the same 29 % slow share independently, "8 or more slow" would occur in under 0.5 % of frames.
- Stops last up to 5.1 s and end on one frame.
The project's own ethogram calls this out as what a generic animation gets wrong: timing "independent of its neighbors", "tail beats in sync" (`rummynose.md`, Movement mechanics and the last section). The code already has the cure for bottom dwellers ("a few stragglers a beat late", `:570`) but not for swimmers.

**D3. A school never relaxes into a shoal.** VERIFIED DEFECT against the project's ethogram; real-fish values partly verified.
Alignment uses the group's mean heading with weight 1 for every `tight` group (`:641-646`), and a hovering school is turned to face the school's heading (`setHold`, `:227-230`). Telemetry: polarization (length of the mean heading vector, yaw only) median 0.95, above 0.9 in 71 % of frames, below 0.5 in 0 % of frames, including the 29 % of the time the fish are stationary. `rummynose.md` asks for "loose shoal when relaxed, headings no longer matched (often)". Miller and Gerlai 2012 (fetched) report zebrafish polarization as bimodal: groups "often form either highly polarized schools or weakly polarized shoals", switching within seconds. All 27 `school` species get the same permanent polarization.

**D4. Ten of the 27 schooling species swim as steady cruisers, including the best-documented burst-and-coast fish there is.** VERIFIED DEFECT.
`STYLE` (`fishBehavior.ts:121-126`) lacks rummynose, blackskirt, hatchet, tigerbarb, bleedingheart, blackneon, silverdollar, denison, balashark and chromis; the comment at `:117` lists "rummynose and other station-holders" as steady swimmers on purpose. `rummynose.md` says "Cruising is really burst-and-coast", and Calovi et al. 2018 (fetched) is a study of exactly that in *Hemigrammus rhodostomus*.

**D5. The kick-and-glide numbers are off from the one measured source by a factor of two to four.** VERIFIED as a discrepancy; whether to close all of it is a judgment (see 6.3).

| | sim, danio telemetry | sim constants (`QUICK`) | Calovi 2018, rummynose, about 1.2 in |
|---|---|---|---|
| time between kicks | 0.52 s median | 0.59 s | about 0.5 s |
| glide decay time | n/a | 0.32 s | about 0.80 s |
| distance per kick | 0.61 BL median | about 0.7 BL | about 70 mm = 2.3 BL |
| speed | peak 1.70 BL/s median | peak 2.66 BL/s | "of order 140 mm/s" = 4.7 BL/s in active periods |
| slowest / fastest speed inside a second of swimming | 0.30 median | 0.16 | 0.53 implied (exp(-0.5/0.8)) |

Kick timing matches. The glide does not: the sim's fish nearly stops between kicks (speed falls to about a sixth), the real one keeps half its speed. That is the difference between shuffling and gliding. Also 27 % of all danio frames are under 0.1 BL/s.

**D6. The behavior system's "cohesion scale" was never built, and no schooling species is in it.** VERIFIED.
`design-summary.md` block 3 promises "one set of neighbor rules ... turned from strong (tetra school) through loose ... to none". `mind.ts:35` has group kinds none, loose, pair, pile, knot; `tailSim.ts:119` implements "follow the nearest same-kind fish". No alignment, no spacing rule, no school. None of the 27 schoolers is among the 10 species in `behavior/species.json`. So the flagged system cannot take over the fish most tanks are stocked with, and the old sim cannot express places, minds or displays. There is no stated path for the two to converge.

**D7. The body-flex fix for schools (V31) and everything else in `src/behavior` reaches no visitor.** VERIFIED (`roam.ts:93-95`: `flexOld` is applied only inside `makeMixedSim`, which is only built when `bhActive()`). BH3 measured live schooling fish at bend 0 in 100 % of frames; V31 fixed that behind the flag only.

**D8. Fish of one species never chase each other.** VERIFIED (`swimSim.ts:207`: a foe entry is skipped when `b === kd[i]`; guards need a flagged pair of different kinds, `:442`). The stocking check tells the user "Small groups of danios may nip fins and fight each other" (`data/groups.ts:139`), and `rummynose.md` lists "occasionally chases its own kind". The tank never shows it. Group size changes nothing in behavior except the cohesion radius (`:636`).

**D9. All but two schooling species share one height band.** VERIFIED (data). 25 of 27 schoolers and 175 of 210 loner swimmers have no `level` and default to `mid` = 20-80 % of the water height (`scatter.ts:41`, `build.ts:1913`). Zebra danios, an upper-water fish, measured 0 / 1 / 23 / 41 / 35 % by height quintile here only because plants and rock fill the bottom. In a mixed community, neons, rummynoses, harlequins and danios all want the same slab and are separated only by the group-repulsion push (`:665-673`).

**D10 (small).** Two "independent" random streams share one seed: `RA` (`swimSim.ts:38`) and `RE` (`:56`) are both `rng(seed ^ 0x2545f491)`, so air trips and alarm/chase timing draw identical sequences. No visible harm found; the comments claiming independence are false.
**D11 (small, CPU).** `swimFieldFor` runs `JSON.stringify` over tank, every item, terrain and layout on every frame (`swimWorld.ts:8-12`), called from `roam.ts:86`, `cling.ts:29` and `crawl.ts:98`; `roam.ts:87` also rebuilds a long spec key string per frame. Fish animation totals 0.9 ms a frame at 49 fish (`pf1-baseline.md:29`), so this is garbage-collector pressure, not a frame-rate problem. Not measured.

## 3. Hypotheses (each with the experiment that settles it)

**H1. Turns do not pass from fish to fish.** The school steers to one shared goal (`groupGoal`, `:129-133`) through the mean heading and centroid, so there is no mechanism for a neighbor-to-neighbor wave. The telemetry is ambiguous: in the 3 collective turns found, individual onsets spread over 2.0-2.9 s (median gap 0.16-0.48 s), which could be propagation or just different positions relative to the new goal; pairwise yaw-rate correlation at zero lag is only 0.10. Experiment: on 20 or more collective turns (10 minutes of the same capture), correlate each fish's onset delay with its distance from the first turner. A real wave gives a clear positive correlation (Lecheval et al. 2018, Proc R Soc B: sequential U-turns in this species; recalled, fetch failed); a shared-goal model should give about zero.
**H2. Fish keep too far from the glass.** Measured: median 3.1 BL (about 6 in) from the nearest side pane, 18 % of fish-frames within 2 BL (4 in), where uniform use of the tank would give 56 %; never closer than 2.3 in to the front glass or 4 in to the right pane in 60 s. Goals are sampled at least 1.6 BL inside (`:177`, `:93-94`) and the farthest of the samples wins (`:103`). Calovi 2018 (fetched): the fish "remains most of the time very close to the wall". For a viewer, the front glass is where fish are seen best. Experiment: the same statistic in a bare tank, then with the goal margin halved for the front pane only.
**H3. With D1 fixed, startles will read as violent without any speed change**, because the tail will visibly work for the distance covered. Experiment: side-by-side strip, same seed, beat feed off and on.
**H4. Understocked schools that look nervous would teach the group-size rule better than the chip does** (see R7). Experiment: Nathan dogfood of a 3-neon and a 10-neon tank side by side.

## 4. Preferences (taste, labelled)

- P1. I would rather see a school break formation and drift than hold a perfect arrow for a minute. Nathan's "calm the tank" (R248) is compatible: a shoal is calmer than a drill team.
- P2. Fish at the front glass now and then are worth more to the picture than fish evenly centred.
- P3. Conspecific squabbles (D8) are character, but they add motion; Nathan's stated dislike of chaos means a low rate if at all.

## 5. Competing approaches and decisions

**5.1 How to drive the tail (D1).** (a) Keep amplitude-only (now). (b) Feed frequency from speed with Bainbridge's line, amplitude saturating. (c) Full data-driven midline kinematics per species (as BH4 did for one turn from Howe and Astley's data). Chosen: (b). It is one multiplier per fish on a beat clock that already exists and is phase-continuous (`roam.ts:110`), costs nothing on the GPU, and fixes every species at once. (c) is the right tool for signature maneuvers, not for 296 species.

**5.2 How to model a school (D2, D3, D6, H1).**
| approach | realism gain | CPU | effort | risk |
|---|---|---|---|---|
| A. Keep the centroid model, add per-fish lag and a school/shoal state | fixes D2 and D3 (the two measured failures) | none | 1.5-2 days | low; seeds in swim tests shift |
| B. Local neighbors: each fish reacts to its 1-2 most influential neighbors (attraction/repulsion by distance, alignment only at mid range), kicks decided at kick time | adds turn waves, splitting around obstacles, position swapping | none extra: the n-squared separation loop (`:652-663`) already visits every pair; 50 fish = 2,450 pair tests a substep, inside today's 0.9 ms | 4-6 days plus retuning every schooler | medium-high; emergent models are hard to tune and can oscillate |
| C. Kinematic splines / authored school paths | smooth, controllable | lowest | 3-4 days | reads as choreography; cannot react to taps, rock or a big fish |
| D. Move schoolers into the behavior system's mind | unifies the two sims | per-fish minds | 8+ days | highest; the mind has no neighbor rules (D6) |
Supporting literature for B: Calovi 2018 (fetched) models this species with pairwise attraction and alignment at kick time; Herbert-Read et al. 2011 and Katz et al. 2011 (both PNAS; recalled) found fish respond mainly to the nearest one or two neighbors, with speed changes doing much of the work.
Decision: **A now, B as a node-only prototype judged on proxies before any commitment.** At about 30 px per fish (BH5's own note on its videos) a viewer sees stop/start unison and rigid formation long before they see whether a turn propagated. A fixes what was measured; B fixes what is so far only a hypothesis (H1).

**5.3 Kick-glide calibration (D5).** (a) Match Calovi fully (4.7 BL/s). (b) Match only the shape: longer glide, fewer and longer kicks, same mean speed. Chosen: (b). Calovi's fish were in a bare shallow arena, likely aroused; Nathan has asked for calm. Shape is the transferable part.

**5.4 What to do about the flag (D6, D7).** (a) Leave as is until Nathan asks. (b) Write an exit gate and a per-species live list (same idea as `fishLive.json`), so approved species go live one at a time. (c) Flip everything. Chosen: recommend (b) as a decision for Nathan; (c) violates "variants never silently become defaults".

## 6. Self-challenge

**6.1 Against D1:** "Nobody can see beat frequency on a 30 px fish; R258 complained of too much wiggle, not too little." Partly survives. At cruise the fix changes nothing (3.05 vs 3.0 Hz). It bites only in bursts, startles and hovers, which are brief and draw the eye. The risk is real that 6 Hz reads as buzzing at 30 fps (5 samples a beat). Mitigation in R1: cap at 6 Hz and ship behind a switch for a strip review. Confidence the defect is real: high. Confidence the fix is visibly better: medium.
**6.2 Against D2/D3:** "Neons really do hang together and all face one way; the unison is the charm." Survives for the stop itself, fails for the same-frame switch and for danios. The measurement (7 % of frames in any mixed state) is not a matter of taste. A stagger of 0-3 s keeps the group stop and removes the tell.
**6.3 Against D5:** "One paper, one species, one lab arena; the sim's danio constants were tuned by eye and Nathan has not complained." Survives only as shape (5.3). I would not move mean speed on this evidence.
**6.4 Against D6/D7:** "The flag is deliberate; Nathan dogfoods it; this is not a defect." Fair for D7 alone. The defect is the missing exit: there is no written condition under which any of that work reaches a user, and D6 shows the system cannot cover schoolers at all, so "wait until it is finished" has no end. Survives as a planning finding, not a code bug.
**6.5 Against using one 60 s capture:** one seed, one species, 10 fish. The D2 result (29 % vs under 0.5 %) follows directly from the code and is far outside noise. The polarization and wall figures are one sample; treat as indicative. The acceptance tests below ask for at least two seeds and 10 minutes.
**6.6 Against H2:** glass-hugging is often a stress sign in real tanks. True; that is why it is a hypothesis and a front-pane-only experiment.

## 7. Recommendations (ranked)

| # | change | benefit | effort | confidence | regression risk |
|---|---|---|---|---|---|
| R1 | Speed-coupled tail beat | every species, every burst and startle | 0.5 day | high defect / medium look | low |
| R2 | De-synchronize schools; add a shoal state | all 27 schoolers, the commonest fish | 1.5-2 days | high | low-medium |
| R3 | Glide shape and the 10 missing schoolers | calmer, glidier small fish | 0.5 day | medium | low |
| R4 | Exit gate and live list for the behavior system | unlocks weeks of finished work | 1 day of writing, then per species | medium | Nathan's call |
| R5 | Height levels for swimmers | mixed communities layer like real ones | 1 day data, sourced | medium | low |
| R6 | Local-neighbor school prototype (node only) | turn waves, splitting | 2 days to a verdict | low-medium | none (not shipped) |
| R7 | Behavior shows the stocking verdict | product differentiation | 2-3 days | low | medium (more motion) |
| R8 | D10, D11 clean-ups | hygiene | 0.25 day | high | low |

**R1.** `swimSim.ts:901`: `P.beat = clamp((4/3 + (spd/L)/0.75) / hz(L), 0.45, 6/hz(L)) + 0.7 * effS`, with `hz(L)` the shader's own formula; while a pulse burst runs, at least `1.5 / burstLength` Hz. `tailSim.ts:567` the same. Optionally raise amplitude toward 0.2 BL peak to peak above 5 Hz (`uCalm`), which Bainbridge reports (recalled). No shader edit. Experiment: `bodyFlex.ts` mirror over a 10-minute capture, plus a same-seed strip for Nathan. **Accept when:** distance per beat is at most 0.75 BL in 100 % of moving frames (now up to 1.46); Strouhal is 0.15-0.45 in at least 90 % of frames above 0.5 BL/s (now 0.07 in bolts); every burst contains at least 1.5 beats (now 0.54); cruise frequency moves by under 10 %.
**R2.** (a) Each schooler follows `gSub` after a personal delay of 0-3 s (copy the bottom-dweller pattern at `:570`; replace the hard copies at `:573`, `:589`). (b) A per-group state "school / shoal" on a 20-60 s clock: in shoal, alignment weight 1 -> 0.2 and `setHold` keeps the fish's own heading; an alarm forces school (the tighten code at `:644` exists). (c) A per-species shoal share in `fishBehavior.ts` (danio high, rummynose and cardinal low). Experiment: rerun `scripts/bh5-free.mjs school` unchanged and compare. **Accept when (2 seeds, 10 min, 10 danios):** frames with at least 80 % of fish under 0.15 BL/s fall from 29 % to under 8 % with the individual slow share within 5 points of today's; polarization below 0.5 in 10-30 % of frames and above 0.9 in under 50 % (now 0 % and 71 %); median nearest-neighbor distance stays 1.0-1.6 BL (now 1.38); no rise in clip frames.
**R3.** `fishBehavior.ts`: `QUICK` to about rate 1.1, tau 0.7 (mean speed unchanged by construction, `:818`); add the 10 species of D4 (rummynose first). **Accept when:** slowest/fastest speed inside a second of swimming rises from 0.30 to 0.45-0.60; distance per kick from 0.61 to at least 1.2 BL; danio frames under 0.1 BL/s from 27 % to under 15 %; mean speed within 10 % of today's; Nathan's eye says calmer, not busier.
**R4.** One page for Nathan: per pilot species, the gate (clip frames over 0.4 in under 0.2 %, already measured at 0.14-0.17 %; no single-step jump over 0.3 BL, which the kribensis still fails per `loco-findings.md`; his two-minute watch) and a `bhLive.json` list read by `bhActive` per species, so cory or kuhli can go live while krib waits. Includes the answer to D6: schoolers stay on the old sim, improved by R1-R3. **Accept when:** the gate exists in `decisions.md` and at least one species has a recorded yes or no.
**R5.** Fill `level` in `species.json` for the 25 schoolers and the common loners from the sources the species pages already cite (danio, hatchet top; harlequin upper-mid; neon, cardinal, rummynose mid to low). **Accept when:** in a danio + neon tank, the two groups' height ranges (10th-90th percentile) overlap by under 30 %.
**R6.** A node script (no app code) implementing approach B for one species, scored against R2 on: onset delay vs distance correlation in collective turns (target above 0.5), group splits per 10 minutes around a rock, front-fish tenure (now 1.9 s median). **Accept (to proceed to a lane):** it beats R2 on at least two of three and holds nearest-neighbor distance inside 1.0-1.6 BL without oscillation over 10 minutes.
**R7.** A school under its recommended minimum gets a tighter cohesion radius, a higher alarm rate and a hover bias toward cover; species whose `groups.ts` message warns of nipping get rare same-species chases when under the minimum (lift the `b !== kd[i]` rule for them), with the existing tap-label "why" line pointing at the stocking check. **Accept when:** in a blind side-by-side, Nathan picks the understocked tank correctly and says it is not chaotic.
**R8.** Give `RA` its own constant; memoize `worldKey` on the setup object's identity (or a revision counter) instead of re-stringifying each frame.

## Needs independent challenge

1. **Claim:** the live school model's main realism failures are synchronization (D2) and permanent polarization (D3), and the centroid model should be patched (approach A) rather than replaced by local-neighbor rules (B). **Evidence:** 5.2, the 29 % vs 0.5 % figure, polarization 0.95. **Question for a second reviewer:** is one 60 s danio capture enough to rank A above B, or does H1 need to be settled first?
2. **Claim:** the behavior system has no exit path and cannot cover schooling species (D6, D7), so a per-species live gate (R4) should be decided before more behavior lanes start. **Evidence:** `params.ts:7`, `roam.ts:93-95`, `mind.ts:35`, 10 of 296 species, none a schooler. **Question:** did I miss a recorded go-live plan or a reason the flag must stay global?
3. **Claim:** the tail-beat law (D1) is wrong off cruise in both sims and Bainbridge's line is the right replacement for all body shapes. **Evidence:** table in D1. **Question:** Bainbridge measured dace, trout and goldfish above 5 Hz; is the line acceptable for deep-bodied or fin-driven fish (angel, betta, puffers), or should those keep their own feed? The formula was recalled, not re-read: someone should confirm it from the paper.

## 8. What I could not check

- No rendered frame was looked at; every finding is from code, numbers or existing data. Whether R1-R3 look better is unproven.
- The telemetry was captured with `?bh` on (so `flexOld` ran on top), danios only, one seed, with plants and rock; it has no pitch, speed or sub-mode columns, so polarization is yaw-only and stops are inferred from speed.
- Bainbridge 1958, Taylor et al. 2003, Herbert-Read et al. 2011, Katz et al. 2011 and Lecheval et al. 2018 could not be fetched; their numbers here are from memory.
- Calovi 2018 was read through a fetch tool that truncated the page; the six quoted figures were in the verbatim part.
- I did not read `undSim.ts`, `crawlSim.ts`, `displays.ts`, `affordance.ts`, `fish3d.ts`, `limbs.ts`, `mouth*.ts`, `clingSim.ts` or the per-species ethograms other than rummynose, so fin-body articulation, mouth and crawler findings are absent, not clean.
- PO1's report was not available to read (only raw run files); CPU claims rest on `pf1-baseline.md` and BH5's noisy step timings.

## 9. Method notes (to redo the numbers)

Telemetry rows are `[id, x, y, z, yaw, pulse]` in mm and degrees. Speed = position difference per frame / 50 mm. Polarization = |sum of (cos yaw, -sin yaw)| / N. Nearest-neighbor distance in 3D. Glass at x = 0 and 914 mm, z = 0 and -457 mm. Kicks = local speed maxima above 0.8 BL/s. Tail kinematics: f = shader `swHz` x beat; peak-to-peak amplitude = 2 x 0.055 x 0.78 x calm (x the thrust gain in the flagged sim); Strouhal = f A / U; distance per beat = U / f.
