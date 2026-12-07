# Program 1: species-specific animal behavior (R326, lane BV1)

Charter: `PROGRAMS.md`. Owns `src/behavior/**`, per-species behavior data (`src/behavior/species.json`, ethograms in `research/behavior/`), `src/data/behaviorLive.json`. Does NOT own `swimSim.ts`, `tailSim.ts`, gait/roam/crawl movement (LO1, `locomotion.md`), rig and articulation (AX1), perf code (PX1). Opened 2026-12-06 (BV1).

Everything here is behind `?bh` / `?scene=bh1` for review; a species reaches visitors only when its id is in `behaviorLive.json` (empty today, Nathan approves species one at a time). Numbers in `species.json` are judgement tuned on screen; the ethograms say outright that quantitative measurements do not exist (hence the research requests below).

## DONE (with commits and where it is documented)
| Item | Commits / record | Notes |
|---|---|---|
| BH1 design: 5 pilots, 3 layers (affordance map, mind, body), displays, settled by Nathan 11-28/11-30 | `research/behavior/bh1-first-slice.md`, `design-summary.md`, `patterns.md`, species digests | Out of scope by Nathan: tank events, day/night, breeding mechanics; colour-up deferred; leaf perch = slice 2 |
| S1 affordance map, places overlay | eef066e6 (HANDOFF-archive "Behavior (R208)") | `?bh&places` |
| S2-S5: movement clock, tail swimmer, rest poses, crawler (pleco), undulator (kuhli), mind (drives, personality, homes, startle, grouping, foraging), displays (dominance, courting), rank memory | stack landed 12-01 (combined entry 5c2b5391 and successors); `research/behavior/bh1/`, `s2/` strips | cory, gudgeon, krib, pleco, kuhli, plus slice 2 betta, angel, oto, Amano, nerite in `species.json` |
| BH2 rule: authored clip ONLY for short stereotyped event moves (startle C-start, escape bury, Amano flip, nerite pull, display snaps, peck bite, perch land/take-off, mouth strike); everything continuous is the general model | HANDOFF-archive "BH2" section; `bh-clips-plan.md` | Clip player `src/behavior/clip.ts`; kuhli bury/unbury built |
| R248 calm-tank activity budgets, R244 gaits, R255 speeds, R256 body flex | `activity-budgets.md`, `gait.md`, `speed.md` | |
| BH3: clip system, clipping + substrate, crawlers touch their support (R261/R262 V05), V31 old-sim school flex | 91544e2a1, 4b4557f59, 366cb4652 | |
| BH4/BH5: locomotion telemetry, danio curvature-pulse turn `?pulse` (flagged, off) | 0b81ccf58, 1a341a325, 86d13782a, 7240924e5; `loco-findings.md` | Now LO1's area (turn mechanics) |
| R322 BHG1: per-species go-live gate `behaviorLive.json` (empty) + parity test | a296ca779, 41ccf29bd | `test/behaviorLiveGate.test.ts`; closes BACKLOG L4-R4 build part |
| R322 B-35 school patch (old sim, default ON in browser, off-ramp `?shoal=0`), B-34 speed-coupled beat (`?beatspeed`, off) | 99ec2c6b6, c6c312e42, a81e61fd4 | B-34 belongs to LO1 now; B-35 metrics: sync 13.6 -> 3.4 % |

## UNFINISHED (from BH2/BH3 handoffs, BACKLOG Tier 5, L4)
Status of each is from the records above; not re-verified in the app except where a row says so.
1. **No species is live.** The gate has never been used. L4-R4's acceptance still stands: per pilot, clip frames over 0.4 in under 0.2 % (measured 0.14-0.17 %), no single-step jump over 0.3 BL (kribensis still fails: 0.69 BL jump, 992 deg/s, untraced; `loco-findings.md`), Nathan's two-minute watch, and one recorded yes or no in `decisions.md`.
2. **Leaf contact and grazing (BH-S2c)** never landed on main (betta/oto/kuhli leaf perch, visible grazing). VP2 12f3a951d only tuned the perch radius.
3. **Pleco hover watchdog**: floating frames 0.87 % (target under 0.5 %), oto glass mouth gap 36 mm, wood 18 mm p95 (BH2 open item 1; V05 landed partly).
4. **Reposition shuffle clip** for resting bottom fish; **kuhli** flat-head and dip/precaution (unconfirmed with Nathan); **angel fin double count** (tailSim glider fan x0.35 x0.75 plus species.json finAmp 0.75: decide); fin-state variation for pilots (angel/krib/gudgeon constants, V31 lane); mouth/gill wiring (MG3, AX1's now).
5. **Tier 5 held items** (after B-34/B-35 metrics): L4-R3 glide shape + the 10 missing schoolers (`fishBehavior.ts` QUICK; overlaps LO1), L4-R5 height levels (`level` in species.json for ~25 schoolers, sourced), L4-R6 local-neighbor school prototype (node only), L4-R7 behavior shows the stocking verdict.
6. **Slice-2 species** (betta, angel, oto, Amano, nerite) have data and clips but no gate decision.
7. Never designed: colour-up (deferred by Nathan), any species outside the ten above (the old sim covers them).

## Next objectives, priority order
1. **Cory per-species preview and gate decision (this run, milestone 3).** Best researched (`pandacory.md`), passes the jump gate, no cave/territory dependencies. Adds a `?bhsp=<ids>` per-species review switch (default off) so one species can be judged in a normal user tank without turning on the other pilots; strip and decision recorded. Then the same for the other species as each is ready.
2. **Kuhli gate readiness**: second-best candidate (undulator, escape-only bury, S/C rest curve); needs the flat-head question answered and RR-BV-2.
3. **Leaf perch + grazing (S2c)** for betta, oto and kuhli draping; needs RR-BV-3 for the real rest-on-leaf and grazing patterns.
4. **Crawler contact watchdog** (pleco/bristlenose floating under 0.5 %, oto gap) so the pleco can be put to Nathan.
5. **Height levels (L4-R5) and schooler glide (L4-R3)**: data-only for levels (mine, after B-35 metrics); glide tuning agreed with LO1 first. Behavior shows the verdict (L4-R7) after those.
6. Display parameters from research (RR-BV-4) and group-size boldness (RR-BV-5) into `mind.display` and the security drive.

## Milestone 3 result (BV1, 2026-12-06): cory per-species preview, default off
- Built: `?bhsp=<ids>` (`bhSpecies` in `src/behavior/params.ts`) puts only the named species on the new system in any tank; in `?scene=bh1`, `?bhsp` stops the review tank turning every pilot on (`?bhsp=none` = all old sim). Parity tests in `test/behaviorLiveGate.test.ts` (no param: poses equal the old sim frame for frame; `?bhsp=pandacory`: only the cory has a mind).
- Strip: `research/screens/BV1/pandacory-off-vs-on-strip.jpg` (top off, bottom on; sim 6/20/40/70 s, same seed); script `scripts/bv1-strip.mjs`, data `pandacory-off.json` / `pandacory-on.json`.
- Measured (bh1 tank, 38 fish, 4 corys, 300 sim s, deterministic): old sim corys rest 69 % of steps, median speed 0.03 BL/s, max 0.8 BL/s (almost static); new system rests 43 %, median 0.21 BL/s, p95 3.5 BL/s, max 15.9 BL/s (a startle; unchecked). Sim step CPU for the whole tank (headless, loaded PC, noisy): median 0.5 ms off vs 1.2 ms on, p95 2.4 vs 4.3 ms. This is a light estimate, not a PX1 benchmark; budgets not yet written.
- Not done: gate not flipped; the 15.9 BL/s peak not traced; no Nathan two-minute watch; strip shows corys also higher in the water at 40-70 s (air trips or hover?), unchecked.

### Coordinator follow-up traces (BV1, 2026-12-06): speed outliers, height, cost
Data: `research/screens/BV1/pandacory-{off,on}-trace.json` (1 sim hour, 4 corys, bh1 tank, `scripts/bv1-trace.mjs`), histogram `pandacory-speed-hist.png`, strip re-shot `pandacory-off-vs-on-strip.jpg`.
- **Speed.** New system, share of frames: under 0.5 BL/s 72 %, 0.5-3 BL/s 19 %, 3-4.8 BL/s 8.5 %, over 4.8 BL/s 0.23 %, over 10 BL/s 0.03 %. The 3-4.8 band is the cory's own scoot: `speed: {legacy: true}` = speedBL 4 x burst peak 0.8-1.2 (Nathan approved this formula 12-01, "pretty good"). It happens on foraging, following and exploring moves (about 5800 runs of frames over 3 BL/s in the hour for 4 corys, so one every 2.5 s per cory, mean 0.22 s, longest 1.45 s). No startle darts occurred in the hour (no taps; `hide` count 0), so the model's 7.7 BL/s dart ceiling was never reached; whether 3-4.8 BL/s is realistic for a routine scoot is RR-BV-1 question 3 (not answered; keep as a decision for Nathan, not a bug).
- **The 16 BL/s outliers are a bug, not a behavior.** In the page, frames over 10 BL/s (about 16 events per hour for 4 corys, each 4-5 frames at a steady 0.74 BL per 0.05 s step while the fish's own speed is 0 to 0.8 BL/s) are collision push-outs: `collide()` first pass in `tailSim.ts` moves a fish by up to 12 mm per sample point per frame when its centre is inside geometry (`cl < 0`), uncapped, while the later silhouette pass is capped at 0.1 BL per frame. Fix for LO1/tailSim owner: cap the first pass the same way (0.1 BL per frame) and find why the fish got inside (events were on `follow`, `rest` and `explore` travel). I did not edit `tailSim.ts`. The frames between 4.8 and 10 BL/s (0.2 %) are the same cause on a smaller scale.
- **Height.** The mid-water fish in the strip at 40 and 70 s were other species: all four corys were within 55-75 mm of the sand floor at every strip time. Over the hour corys spent 0.6 % of the time more than 80 mm above their lowest point, and 73 % of their air-trip time was up there. Air trips: 6, 4, 5, 5 per cory per hour = the species.json placeholder `airPerHour: 5`. Keeper reports for real corys are only "a few to several times an hour" from memory, unverified: RR-BV-1 question 5 is the check. No hover drift found, so nothing to fix.
- **Cost.** Per-cory share of the 0.6 ms planted reserve is about 19 microseconds per fish per frame; my light +0.7 ms (4 corys plus the one-time mixed-sim overhead) is not separable. Request for PX1: `BV1-cost-ask.md` in the shared notes folder.

### Objective 4 check: crawler contact (BV1, 2026-12-06)
The 0.87 % pleco floating and the 36 mm oto glass gap in the BH2 handoff are stale: BH3's V05 (4b4557f59, 12-02) fixed them and `test/behaviorMouthGap.test.ts` already asserts floating under 0.5 % and oto glass-suck p95 under 3 mm. Re-measured on current main (`research/screens/BV1/crawler-contact-numbers.txt`, 300 s per start surface, 8 seeds): pleco stationary floating frames 0.10, 0.23, 0.30, 0.44, **0.89**, 0, 0, 0.12 % (mean 0.26 %); oto glass suck p95 0.0 mm (p95 0.3-0.4 mm on every surface); pleco suck p95 4.0 mm on the floor, 2.9 mm on rock, at most 1.5 mm elsewhere. Only seed 21 is over the 0.5 % target (0.89 %); the repo test covers seeds 3, 4, 7 and 11 only. Nothing to fix for the oto. The seed-21 tail is in `crawlSim.ts` (LO1's crawl code), so it is handed to LO1 rather than edited here; the pleco floor-suck p95 of 4.0 mm is the other loose number.

### Objective 3 and 5 results (BV1, 2026-12-06), both flags default OFF
- **Leaf perch already existed for tail swimmers** (betta and gudgeon have `perch` places on the real leaf patches of anubias, sword, crypt, buce and ozelot; `affordance.ts` `leafPatches`, strips `research/behavior/s2/`). What was missing, and is now flagged: **kuhli draping on a leaf** (`?bhleaf` / `__bhLeaf(true)`; `undSim.ts` new place kind `drape`, rest weight 1.5 = ESTIMATED, RR-BV-3). The fish swims up to the leaf at no more than 1.5 body lengths a second and lies level on it; coming down is rate limited the same way (without that a kuhli dropped from a leaf at 14 body lengths/s). Flag off equals main: `test/behaviorLeafFlag.test.ts` pose hash over 1200 steps recorded on main before the change. Flag on: kuhli rest on leaves up to 148 mm above the floor (bh1 tank). Strip `research/screens/BV1/kuhli-leaf-off-vs-on-strip.jpg`, close-ups `kuhli-leaf-closeup-*.jpg` (the fish sits behind the foreground leaves, so it is partly hidden: kept real, no hints). Max kuhli speed in the 300 s run with the flag on: 4.5 body lengths/s.
- **Not done: otocinclus grazing on leaves.** `crawlSim.ts` (LO1) stands crawlers on hard geometry only (glass, wood, rock, sand); a leaf is not a hard surface, so a leaf food patch would be reached but not walked on. Needs LO1 to give crawlSim a leaf-plane surface (the `perch` places already carry the leaf point and normal).
- **Height levels (L4-R5), `?levels`** (`__bhLevels(true)`): `src/behavior/levels.ts` table (8 top, 7 low schoolers, ESTIMATED; catalog `level` always wins), applied through a two-line hook in `roam.ts` before the sim builds. Does not edit `species.json`. L4 acceptance met in `test/behaviorLevels.test.ts`: danio 10-90 % height 0.43-0.83 and neon 0.41-0.83 of the water column with the flag off (100 % overlap), danio 0.68-0.92 and neon 0.17-0.46 on (0 % overlap). Boundary with LO1: notes `BV1-LO1-boundary.md` (levels = WHERE, glide = HOW FAST; I do not touch swimSim/tailSim/fishBehavior). RR-BV-6 asks for the real water-column use. Turning it on by default is a visible change for Nathan.

### Strike feed, leaf-plane need and stocking stress (BV1, 2026-12-06), flags default OFF
- **Strike trigger for AX1** (`?strike=1`, AX1's flag): the bite event is the tailSim forage peck (peckClip `sampleBite`); `src/behavior/strikeFeed.ts` fires AX1's `fireStrike(ud)` once per bite (mouth channel snaps closed -> open, rate limit 0.35 s) from a two-line hook in `roam.ts`. No predation-pursuit event exists in the sim yet. `strikeKind` agreed, wired once RR-AX-2 has numbers. Test: `test/behaviorStrikeFeed.test.ts`. Answer in the shared notes `AX1-strike-trigger-for-BV1.md`.
- **Oto / betta leaf grazing**: exact crawlSim need written to the shared notes `BV1-needs-from-LO1.md` (leaf perch discs as a surface in `sd()`); crawlSim untouched.
- **Stocking verdict in behavior (L4-R7), `?stress`** (`__bhStress(true)`, `?stress=0.8` forces a level, `__bhStressLevel(k)`): `src/behavior/stress.ts` maps the verdict fullness (`stockingMemo(S).percent`: 0 at 75 % = IDEAL_MAX, 1 at 150 %, ESTIMATED) to a 0..1 level read by the mind (security target -0.3 k, hide x(1+k), follow x(1+0.5k), explore x(1-0.3k)) and displays (chance x(1-0.6k)). Whole bh1 tank, 300 sim s, level 1 vs 0: hiding 8.1 % -> 53.3 %, display 6.5 % -> 2.2 %, rest 39.7 % -> 16.2 %, nearest same-kind neighbour 2.18 -> 2.07 body lengths (tighter school needs LO1: second need in `BV1-needs-from-LO1.md`). Flag off: the level is 0, multipliers are exactly 1, the pose hash equals the main golden (`test/behaviorStress.test.ts`). Strip: `research/screens/BV1/stocking-stress-off-vs-on-strip.jpg` (top row off, bottom on; 6/20/40/70 s), data `research/screens/BV1/all-off.json`, `all-stress.json`.

### R326 prep: cost and post-LO1 cory trace (BV1, 2026-12-06)
- **Sim-step-only cost** (test/behaviorCost.test.ts, node, no render, bh1 tank 37 fish, 4 corys): old sim 0.07-0.13 ms median; mixed sim with 4 corys 0.12-0.14 ms median (mean 0.13-0.18, p95 0.2-0.4); the fixed cost of one cory over the old sim 0.00-0.02 ms (map.stepFood 0.0003 ms). So the new system adds about 0.03-0.05 ms: well under the 0.6 ms reserve, nothing to cut. PX1's 1.2-1.3 ms is a profiler / headless dev-build figure; in the same dev-build headless page the old sim reads 0.66 ms mean there, on 1.42 ms (inflated about 5-10x vs node). A production-build in-page number was not possible (the build does not expose `__gb`).
- **1-hour cory trace after LO1's step guard** (`?bhsp=pandacory`, bh1, 4 corys, 288,000 fish-steps; before = `pandacory-on-prelo1-trace.json`, after = `pandacory-on-trace.json`): max speed 16.6 -> 7.9 body lengths/s; frames over 10 BL/s (before 0.036 %) -> 0; frames over 6 BL/s 0.23 % -> 0.14 %; the 12 listed hot events (all 15-16 BL/s, in follow / rest) -> none; largest one-step jump 0.83 -> 0.39 BL; histogram below 6 BL/s unchanged (legacy scoot cap 4.8). Remaining frames between 5 and 8 BL/s are in the travelling states only (forage, follow, rest, explore moves), none in display. Strip (same seed, 6/20/40/70 s): max speed in the 300 s strip run 15.9 -> 4.9, p95 3.53 -> 3.52, rest share 0.434 -> 0.437.
- Golden: LO1's re-recorded pose hash (47048516) is in test/behaviorLeafFlag.test.ts and test/behaviorStress.test.ts; both pass.

## Open decisions (Nathan)
- Turn the cory on for everyone (`behaviorLive.json`)? Recorded as the R326 question after the milestone-3 strip.
- Kribensis jump: fix first (LO1/tailSim territory) or ship without? Needs LO1 to trace the 0.69 BL step.
- Kuhli: which flat-head behavior bothers him (asked 12-02, no answer on record).
- Angel fin double count: which of the two stays.

## Cross-lane notes
- LO1: krib 0.69 BL single-step jump and 992 deg/s turn (tailSim/swimSim); B-34 beat; schooler glide (L4-R3).
- AX1: mouth/gill wiring when the behavior needs a breathing/strike channel; fin collapse under perched fish.
- PX1: cost of the mixed sim per behavior-enabled species against `performance.md` budgets once it exists.

## Research requests (to ChatGPT; rules in `PROGRAMS.md`)
| Request | Topic | Unblocks | Status |
|---|---|---|---|
| `requests/RR-BV-1.md` | Panda cory timing: bouts, pauses, sifting, air trips, group sync | cory budgets, `clock`, air interval, gate watch | answered: gh#6, integrated into `research/bio/pandacory-timing.md` (2026-12-06; thin: every panda number is unknown or an inherited estimate) |
| `requests/RR-BV-2.md` | Kuhli loach: shelter, burial, resting postures, knots, activity | kuhli gate, bury/rest tuning | open |
| `requests/RR-BV-3.md` | Resting on and grazing leaves/surfaces: betta, otocinclus, small fish perch | S2c leaf perch + grazing | open |
| `requests/RR-BV-4.md` | Territorial display timing: kribensis, peacock gudgeon, pleco | `mind.display` numbers | open |
| `requests/RR-BV-5.md` | Group size, cover and boldness (the security drive) | drive tuning, L4-R7 | open |
| `requests/RR-BV-6.md` | Water-column use of common schooling fishes | replaces the estimated table behind `?levels` | open |

When an answer lands: copy into `research/bio/<topic>.md` with classes and citations, mark the request answered, link here.

### RR-BV-1 answer used (BV2, 2026-12-06): `?bhair`, default OFF
- gh#6 integrated into `research/bio/pandacory-timing.md` (classes and citations kept; sources A and B spot-checked against PMC: 47.3 %, 6 of 36). The answer gives no panda numbers: rest/forage bouts, scoot distance, sift rates, startle and contact-rest are unknown, so species.json is unchanged (the answer says keep the baseline).
- Used: air-trip timing as independent stochastic events with a refractory period (`Mind.airReset`, `?bhair` / `__bhAir(true)`; `?bhair=10` = the answer's 1/5/10 per hour sweep). Mean interval unchanged (5 per hour); spacing changes from near-periodic to refractory + exponential. Flag off: `airReset` only zeroes the drive and draws nothing; parity tests (`behaviorLeafFlag` golden hash, `behaviorLiveGate`, `behaviorMind`) pass; `test/behaviorAirFlag.test.ts` covers steady-vs-random spacing, same mean, rate sweep and the whole-sim override path.
- Not built (no evidence): long-rest 30-120 s mixture (exploratory only), local rest influence, sand-puff rate. A two-minute clip with no air trip is normal at 5 per hour (P = 37 % for six fish), so the gate watch must not require one. `pandacory` is NOT in `behaviorLive.json`; that waits for Nathan.
