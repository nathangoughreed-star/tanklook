# Program 3: mouth, jaw, gill, fin and anatomical articulation (R328, lane AX1)

Charter: `PROGRAMS.md`. Owns: fish rig and articulation code, fin and mouth/gill geometry, pipeline hooks (`src/render/mouth.ts`, `mouthParts.ts`, `breathDrive.ts`, `src/data/mouthAnatomy.ts`, fin-fold / fin-pose uniforms in `swim.ts`'s anatomy section only). Does NOT own `swimSim.ts` / `tailSim.ts` (LO1), `src/behavior/**` (BV1), perf code (PX1). Last updated 2026-12-06 (AX1 run 1, milestones 1-3).

## DONE (preserve; Nathan-approved looks are not reopened)
| Item | State | Commits / files |
|---|---|---|
| MG1 feasibility spike: head is one lofted surface; paint moves with vertices; breathing prototype failed visually (side view shows only jaw drop) | closed, prototype not committed | `research/mouth-gills-spike.md`, 203fb1f8 |
| MG2 gate 1: generic articulated layer (jaw hinge, protrusion, throat, opercular flap, mouth and gill slit cut in the fragment shader, lazy lining meshes), `?scene=mouth1` review tank | done | a4b5f693e; brief `research/mg2-articulated-anatomy-brief.md`, notes `research/mg2-gate1.md` |
| MG3 oscar polish: lining, gill slit, closed state identical to today (faint lip line and gill edge only), teeth off by default | done | 147a1128d ... 0ef52c535, 21427fe5c (gill picker) |
| **Gill slit curve: FINAL** (Nathan's 19 clicks, `gillCurve` in `mouthAnatomy.ts`, `?mdbg=1` magenta line confirmed) | FINAL, do not reopen | 21427fe5c, `public/gill-picker.html` |
| **"Sharper rolled lip rim" try: REJECTED** (reverted 12-01); lips = swell + pink rim tint | closed | decisions.md 12-01 row |
| MG4 antialiased cut edge (alpha-to-coverage), rim tapers at the corner | done | 6a5f53649, a6f99dde7, d6b8cdcdf |
| MG5: painted lip line, no dotted closed line, gill cover edge as SHADING only, auto-registration (`userData.moA`) for any fish whose art has an entry; gate 2 betta + neon, `branchio` (betta beard) | done | d27bf56ef, 5e65f8941 |
| **Oscar mouth APPROVED by Nathan 12-02** | FINAL look | decisions.md 12-02 |
| MG6 scope (Nathan 12-02): gills for ALL fish; mouth/jaw/lips only 64 mm (about 2.5 in) and up; betta gills-only; neon gills-only | done | 35ebf8414 (`MOUTH_MIN_TL`, `mouthOnFor`) |
| FB2 resting bottom-fish breath (`uBreath`, head swell) in `swim.ts` | live, kept; fallback only | pre-MG |
| Fin work: hover pectorals, pelvic cup fix, chromis pectoral, tail fold (stills in `research/fin-check/`) | done 11-25..26 | `research/fin-check/*.png` |
| R254 dorsal fold channel `uDFold` + `DORSAL_REST`; R258 median-fin tremor/flick for hoverers (`finCalm`, `finAmp`, `pelvicAmp`) | done | 5b5c8725e, 95b982935; `research/behavior/dorsal-fin-posture.md` |
| R266 fin-fold audit vs the approved cards (122 build-B fish; only the oscar mismatched, now default erect) | done | f601d3f09; `research/visual/fa1` |

## UNFINISHED
1. **Nothing drives the mouth/gill channels in a normal tank.** The anatomy is registered on oscar, betta and neon, but `gape`, `oper`, `protr`, `throat`, `branchio` are only written by the `?scene=mouth1` review page. (HANDOFF "mouth / gill wiring": needs a feed.) AX1 M3 adds the idle pump behind `?breathe=1`, default OFF (see below).
2. Only 3 species have anatomy (oscar, betta, neon). The other mouth families (upturned killifish, downturned corydoras, protrusible copperband) are MG2 gate 3, never started. Gate 4 (143 anatomy files) not committed; do not regenerate files before the schema survives gate 3.
3. Gill landmark passes for the other fish (MG5 open item 3): `gillY`, `gillRear`, `gillHinge`, by family, photo-checked.
4. Rough spots listed by MG5/MG6: betta gill slit shows water at 25-50 % `oper` (lining `kg` too small); a speck at oscar 100 % gape lower front; no 3/4 views of betta or neon.
5. Strike / threat / display drivers (gape 0.9, flare 0.95) exist as review mixes only; BV1 owns the behavior that would call them (feed the pose fields).
6. Fin posture: kribensis, convict, clownfish, blue tang, pea puffer erect-vs-folded photo pairs still to do (`dorsal-fin-posture.md`); pectoral use while braking / turning / backing; fin erection and folding speeds. The angel `finAmp` is constant 0.75, krib/gudgeon fan constant (V31 queue, BV1 / LO1 side).
7. Reference photo URLs for the oscar head and an open-mouth photo were never recorded (MG4 item 8): `research/mg2-gate1.md` still lacks them.
8. Size and frame cost were never re-measured after gate 2 (HANDOFF MG5 item 6; heavy benchmark = PX1).

## Next objectives (priority order)
1. **Idle breathing in live tanks (M3, flagged).** Landed as code behind `?breathe=1` / `__breatheSet`, default OFF. Next step is Nathan's look at the strips in `research/screens/AX1/`, then measured rate, amplitude and phase from RR-AX-1 replace the estimates; temperature feed (tank temp to `BREATHE.tempC`) and an activity term (hovering vs cruising vs resting) follow.
2. **Gills-only breathing for every fish** (gill landmark passes, item 3 above), by family, photo-checked; the biggest visual win is on stationary fish (pleco, cory, hawkfish, betta, gudgeon).
3. **Feeding strike and threat feeds**: pose fields from BV1's ethogram, jaw protrusion and gape by feeding mode (RR-AX-2).
4. **Fin use while hovering, turning, braking** (pectoral sculling, braking flare, reversing) and fin erection / folding in display and at rest (RR-AX-3, RR-AX-4); verify the erect/folded pairs for the five open species.
5. **MG2 gate 3**: upturned, downturned and protrusible mouth families, deciding shader vs mouth-region mesh; only then gate 4.

## Open decisions (Nathan)
- D-AX1: turn `?breathe` ON by default (needs the strip, the measured cost from PX1, and his look). Default stays OFF until he says.
- D-AX2: gills-only breathing visible on small fish at normal zoom or only close up (LOD gate by projected head size, from the MG2 brief).
- Betta mouth stays gills-only; revisit when he sees it in a normal tank (12-02).

## Research requests
Files in `requests/` (ChatGPT answers come back as issues; integrate into `research/bio/<topic>.md`).
| File | Topic | Status |
|---|---|---|
| `requests/RR-AX-1.md` | buccal pumping and opercular ventilation vs temperature and activity, with mouth / opercle phase | answered: gh#7, integrated into `research/bio/ventilation-rate-amplitude.md` (12-06, AX2) |
| `requests/RR-AX-2.md` | jaw protrusion and gape by feeding mode | open |
| `requests/RR-AX-3.md` | pectoral and median fin use when hovering, turning, braking | open |
| `requests/RR-AX-4.md` | fin erection and folding in displays and at rest | open |
| `requests/RR-AX-5.md` | gill cover and opening anatomy by family, visible breathing motion | open (run 3) |
| `requests/RR-AX-6.md` | lips, barbels and sucker mouths in motion | open (run 3) |

## Run 2 (AX1, 2026-12-06)
- M3 code landed on main (8e7f0ed52). R328 decision D7 with Nathan (strips). Strips for betta and neon (gills-only fish) added: `research/screens/AX1/ax1-breathe-{betta,neon}-*-off-on.png`. The betta and neon cover motion is a thin slit and an edge line; invisible below close-up zoom (feeds D-AX2).
- **Gill landmark passes (objective 2, first three families):** kribensis (cichlid), danio (cyprinid), bronzecory (callichthyid catfish) added to `mouthAnatomy.ts` with `mouth: false` and `gate: 'breathe'` (registered only with `?breathe=1`, so flag off = the fish draw exactly as today, no faint closed gill edge). Landmarks read by eye on a 20 px grid over each sheet's head (scratchpad grid method: crop x 620-1024, 20 px lines); the cover edge was read off the painted seam in the sheet, which was itself drawn from photos (fish-model-sheet method), then checked in the render: kribensis and danio strips show the dark slit following the painted seam. Strips: `ax1-breathe-kribensis-*`, `ax1-breathe-danio-*`.
  - NOT checked in render: bronzecory (the review scene's head-position probe returned null for the crawler; data entered from the grid only). Not checked against separate real photos of the open operculum (none recorded; RR-AX-1 covers amplitude).
  - Remaining families (each needs a grid read and a strip): tetra deep-bodied, livebearer, loach, gourami, killifish, puffer, marine perches and tangs; the 143 anatomy files stay un-regenerated. (All of these were done in run 3, below; AX2 run 4 added eight more families.)
- **Fin photo pairs (objective 4):** `research/bio/fin-erect-folded-pairs.md` closes the five open pairs; research only, defaults untouched.

## Run 3 (AX1, 2026-12-06)
- **Bronzecory render fixed in the strip script:** the review scene's head probe was fine; crawlers ignore store y and the head sat below the 512x416 canvas. Use `MG5_X=500 AX1_NOCENTER=1 AX1_ZOOM=3 AX1_W=200 AX1_H=140 AX1_DY=-55`. Strip `ax1-breathe-bronzecory-*`: a thin dark slit appears at the cover seam (low zoom, small).
- **Gill landmark passes, all remaining families (flag-gated, mouth off):** guppy (livebearer, faint seam, low confidence), clown loach, dwarf gourami, clown killifish, blue tang, pea puffer (small slit ahead of the pectoral base, not a flap), black skirt (deep-bodied characin). 13 species now have gill anatomy. Strips `research/screens/AX1/ax1-breathe-<sp>-*-off-on.png` (all seen except the front views). The blue tang slit reads stronger and more angular than its faint painted seam: the cover-lift amplitude is a global estimate (RR-AX-5 asks per family).
- Flag off = main: `gate: 'breathe'` entries are skipped in `build.ts` unless `BREATHE.on` (registration happens at fish build, so toggling the flag needs a tank rebuild); `test/breathDrive.test.ts` asserts every new entry is gated and mouth-off, and the three approved entries are not gated.
- **Pectoral braking flare (objective 4 mechanism), `?finart=1` / `__finSet(true)`, default OFF:** `src/render/finArt.ts` (new), a uniform `uPecBrk` read in `FLEX_VERT` (fish3d.ts: rest offset mix toward 0.55 and the beat damped by 0.8 x brake), driven by a fast fall in `userData.calm` or an explicit `userData.pecBrake`; decays with 0.5 s time constant. ALL numbers (gain 0.6, hold 0.5 s, flare 0.55, damping 0.8) are estimated placeholders until RR-AX-3. Hover sculling is the existing FLEX_VERT beat, untouched. Not built: turning (inner/outer fin roles), reversing; they need yaw rate and speed from LO1/BV1.
  - Parity: `test/finArt.test.ts` (flag off: uniform 0, no userData written; shader terms inert at 0).
  - Strip: `research/screens/AX1/ax1-finbrake-oscar-front-off-on.png` (front view, force 0 to 1 in six steps; the near pectoral swings out as a translucent fan; off row constant).
  - Cost vs the AX1 reserve (0.4 / 0.5 / 1.2 ms CPU p50 in performance.md): finDraw timed in the test at 0.0275 ms per frame for 100 fish (one call each, flag on); it is called once per swim mesh, so a fish with several meshes multiplies that (about 0.1 ms for 100 fish, estimated). Breathing `breathChannels` about 0.1-0.2 microseconds per call. GPU: two vertex operations per pectoral vertex, no new draw calls or triangles, NOT measured (PX1's).
- **New requests:** RR-AX-5 (gill cover and opening anatomy by family, with visible motion), RR-AX-6 (lips, barbels and sucker mouths in motion). Open requests: RR-AX-1 to RR-AX-6.

## M3 (AX1 run 1): idle breathing behind a flag
- Code: `src/render/breathDrive.ts` (new), a 3-line hook in `mouthDraw` (`src/render/mouth.ts`), `userData.moTl` set at registration in `build.ts`. Pump mixed with MAX() under any real pose input; protrusion untouched; gills-only fish never gape.
- Estimated parameters (to be replaced by RR-AX-1): rate 1.9 Hz x (60 mm / L)^0.25 clamped 0.7-2.0 (oscar 300 mm: about 1.27 Hz = 76 per minute), Q10 2 about 25 C, amplitudes gape 0.14, oper 0.3, throat 0.25 (the MG3 review mix Nathan saw), cover opens about a quarter cycle after the mouth, resting fish 1.25x amplitude and 0.9x rate.
- Parity: `test/breathDrive.test.ts` (flag off = channels exactly the pose fields).
- Strips and cost: `research/screens/AX1/` (see the report in the session notes).

## Run 4 (AX1)
- **Flags-off pixel parity** (stills, seed 12345, swim/sway/fx clock frozen, 986x802, same camera): `scripts/ax1-parity-run.mjs` + `scripts/ax1-parity-diff.py`, data `research/screens/AX1/parity/parity.json`. Baseline = origin/main on 2026-12-06, branch = this one. Draw calls and triangles identical (planted 826 / 3,618,197; blackwater 705 / 2,246,942). Blackwater A/B at the A/A floor (42-366 differing px, max delta 5). Planted A/B 1,627-2,252 differing px, 3 px over delta 8 (max 17, one band y 358-410) against an A/A floor of 858-994 px with 0 over 8: slightly above the floor in both pairs, most likely fin-edge float rounding from the new shader terms. Not strictly at the floor on planted.
- **Braking flare from a real fish's calm**: the old slope trigger fired on cruise wobble (calm 0.93 gave b 0.81). Replaced by a drop-from-recent-peak trigger with a dead zone (DROP0 0.3, DROP1 0.4, PK_TAU 0.6 s), tests added. In planted (rosy barbs) a real stop fires it (b 0.52-0.76 on calm 0.23-0.64; `ax1-finbrake-natural-planted-trace.json`). A side view in a tank shows no visible change; the flare shows only from front or above (`ax1-finbrake-oscar-front-off-on.png`). No clip made.
- **LO1 interface** in the shared notes: `AX1-needs-from-LO1.md` (yawRate, speed, decel; pecBrake, pecTurn, pecRev; pose.fan / finCalm as the pulse channel).
- **Feeding strike** `src/render/strikeDrive.ts`, `?strike=1` / `__strikeSet`, default off, `__strikeFire()` dev trigger, placeholder profile (RR-AX-2), `test/strikeDrive.test.ts`. No behavior feed yet (BV1 would call `fireStrike(ud)`).

## Run 5 (AX1): planted parity fixed
- Cause: the only change that touches the flags-off default program was the finArt shader terms (`uPecBrk`, `mix(x, y, 0)`), which compile to different GPU code even at 0. Fix: `fish3d.ts` now builds the fin shader text with `flexVert(FINART.on)`; flag off = byte-identical text to main and no new uniform; flag on (`?finart=1` at page load; `__finSet` after load no longer affects already compiled programs) adds the terms. No extra shader switch in the default path.
- Re-run (`scripts/ax1-parity-run.mjs`, data `research/screens/AX1/parity/parity.json`): planted A/B 4,273 / 4,028 differing px, over-8 8, max delta 17-19; A/A 3,265-4,717, over-8 7-9, max 17-19. Blackwater A/B 495-665, max delta 6; A/A 501-623, max 6. Both at the A/A floor (identical calls and triangles).
- `PX1-cost-asks.md` written in the shared notes folder.

## Run 6 (AX1)
- Strips (off on top, on below, 6 phases, head and fins crops): `research/screens/AX1/ax1-strike-oscar-three-quarter-off-on.png`, `ax1-strike-oscar-front-off-on.png` (`AX1_MODE=strike`, `__strikeFire` path, placeholder profile), `ax1-finbrake-calm-oscar-front-off-on.png` (`AX1_MODE=fincalm`: the real `finDraw` trigger driven by calm 1 to 0.15, not a forced uniform; oscar in the review scene).
- Braking in a real planted tank: the natural trigger fires (run 4 trace), but the fish in the live tank is side-on and I could not turn it head-on (the sim re-poses it each draw), so the front view is the review-scene oscar. Not done: front view in the tank itself.
- BV1 trigger proposal: shared notes `AX1-strike-trigger-for-BV1.md`. LO1 has not answered `AX1-needs-from-LO1.md`, so pecTurn / pecRev are not wired. Item 5 (lips, barbels, sucker mouths) not started.

## Run 7 (AX1)
- **Landing**: 6cc975914 and 4b3012ab6 are on main; b7e263f3a (the finart shader compile-out) and 9156725ef were still in ready/ at 08:50, so main still carries the ungated finart shader terms until b7e263f3a lands. Parity with the compile-out is therefore re-checked against main after it lands; the numbers below are this branch (run-7 code, flags off) vs the current main extract.
- **Parity** (planted/blackwater, `research/screens/AX1/parity/parity.json`): planted A/B 1,297 / 4,370 differing px, over-8 0 / 12, max delta 7 / 21; A/A 958-3,972, over-8 0-12, max 7-21. Blackwater A/B 747 / 42, max 6 / 1; A/A 43-725. Inside the A/A band on both tanks.
- **Barbel sweep** `src/render/lipDrive.ts`, `?lips=1` (default off; read at page load), placeholders (RR-AX-6): per-vertex `aBrb` on barbel geometry + `uBrb` via the barbel material's own patch (`userData.pre`), program key gets an `L` only for that material. Flag off: no attribute, no uniform, no patch, no key change (test/lipDrive.test.ts checks the source guards). Trigger reads `userData.dig` (cory / kuhli sifting) or `userData.breath` (crawler grazing); no BV1 / LO1 file touched. Strip: `ax1-lips-bronzecory-three-quarter-off-on.png` (bronzecory, barbels sweeping across a 1.6 Hz cycle, small effect at this zoom).
- **Not built**: sucker mouths (pleco, oto) and kuhli lip work: they need oral-disc / lip landmarks from photos (RR-AX-6); kuhli barbels ride the same mechanism only if the plan has `p.barbels`. LO1 and BV1 have not answered, so pecTurn / pecRev and the strike trigger stay unwired.

## Run 8 (AX1)
- **Parity against main itself** (b7e263f3a and 9156725ef landed; main extract taken 2026-12-06 after they landed; this branch with run-8 code, flags off): planted A/B 1,073 / 1,570 differing px, over-8 2 / 1, max delta 11 / 10; A/A 1,374-1,476, over-8 1-2, max 10-11. Blackwater A/B 67 / 564, max 4 / 5; A/A 62-571, max 1-5. Both tanks at the A/A floor (`research/screens/AX1/parity/parity.json`).
- **Review-tank crash fixed** (`src/behavior/mouth1Scene.ts`): a species with no anatomy entry (pandacory, bristlenose) crashed on `MOUTH[SP].family` / `.lipFront`; both uses are now guarded. Pandacory barbel strip: `ax1-lips-pandacory-three-quarter-off-on.png`.
- **Sucker-mouth references**: `research/bio/sucker-mouth-photos.md` (2 Ancistrus photos seen, 2 otocinclus photos seen, no oto ventral view exists on Commons search; oto ratios recalled and flagged).
- **Oral disc** (`lipDrive.ts` DISC / `discGeometry`, `fish3d.ts`): built only under `?lips=1` for bristlenose, pleco, clownpleco, oto; radial pulse via the same barbel patch. Mesh confirmed present (1 lips mesh in the review tank) but NOT seen on screen: the review tank only gives side views, and the disc is on the underside. Needs a ventral (glass-side) view before anyone judges the shape.
- **Decision sheet**: `research/programs/articulation-decisions.md`.

## Run 9 (AX1): oral disc made visible, then corrected
- New review tooling: `AX1_VENTRAL=1` in `scripts/ax1-breathe-shots.mjs` freezes the crawler / cling sims, turns the fish belly-to-camera (head up the screen) with the snout at the orbit target, so a crawler is seen from the glass side. Modes `vent` (existing mouth working, no flag) and `lips`.
- Finding: the bristlenose and oto models ALREADY have a photo-textured oral disc (papillose tan-pink pad, rim, corner tabs, two tooth patches, small dark slit on the oto). The run-8 drawn disc (a flat tan ellipse) sat on top of the real one and hid the mouth, so it was removed (DISC, discGeometry and the fish3d block deleted; `?lips=1` is barbels only again). Sucker-mouth working is already driven by the existing `uBreath` shader term from `userData.breath`; no new mechanism.
- Photo comparison (research/bio/sucker-mouth-photos.md): bristlenose model matches photo 1 (round pad about 0.8 of head width, rim, corner tabs, tooth patches); the model's mouth is a closed slit with two tooth patches, the photo shows it open. Oto: the model's disc is about 0.45 of head width, smaller than my recalled 0.7 (recalled, no ventral photo found); left unchanged.
- Strips: `ax1-ventral-bristlenose-below-off-on.png`, `ax1-ventral-oto-below-off-on.png`. Off and on look the same: the existing `breath` swell is too small to see at this zoom.

## Run 10 (AX1): LO1 pec feed wired
- `roam.ts` forwards `pecBrake` / `pecTurn` / `pecRev` to userData only when `FINART.on` (flag off = main, no writes); `finArt.ts` feeds `uPecTurn` / `uPecRev` (clamped), `__finTurn` / `__finRev` hooks override; shader terms compile in only with `?finart=1`. Turn/rev numbers are placeholders pending RR-AX-3. Tests: `test/finArt.test.ts` (11).
- Planted has no BH species, so its fish never carry the pec fields; strip is from `?scene=bh1&bhsp=...&finart=1`: `ax1-finbrake-natural-bh1-front-off-on.png`. Script fix: the freeze must keep `v.swim` true (the fin flex is gated on `uSwim.y > 0`), otherwise off and on are pixel-identical.
- PX1 uniform design reviewed in the notes file (7 conditions for option A).

## Run 11 (AX1): detail by size, slice 1 (R332)
- Design: `research/programs/fish-detail-allocation.md`; flag `?detail=1` (default off); `src/render/detailAlloc.ts`; consumers scale only AX1 channels (pump, strike, pec flare, barbel sweep). Questions: `requests/RR-AX-7.md`. roam.ts pec forwarding was already on main.

## AX2 run 1 (2026-12-06): RR-AX-1 (gh#7) answered, integrated and applied to `?breathe`
- Handoff path (R333 first end-to-end): issue found by `node scripts/inbox.mjs`, body fetched with the public API (no `gh` on this PC), integrated verbatim with evidence classes and sources A-O into `research/bio/ventilation-rate-amplitude.md`, request file marked. Break found: `inbox.mjs` lists gh#7 and gh#6 as "NO R-NUMBER" because it maps issues through a `gh#N` in an R-row of `research/requests.md`, while the R330 backlog (`research-backlog.md`, "Answer issue" column) is where RR ids live; the coordinator has to add `gh#7` to the R333 row (or the script should also read the backlog).
- Applied to `src/render/breathDrive.ts` (flag stays off, off = main): Q10 1.7 (was 2), rate ceiling 2.5 Hz (was 2.0), cover lag exactly 0.25 cycle, per-group amplitude centres (`AMP`, by `userData.moArt`), integrated phase (no jump on temperature or activity change). `?breathe=est` / `__breatheLegacy(true)` keeps the old placeholders for matched strips. Tests: `test/breathDrive.test.ts` (12, 3 new). Everything remains an estimated parameter: the answer found no measured adult rates or amplitudes for these taxa and says no default flip is justified.
- Not applied: tank-temperature feed (`BREATHE.tempC` fixed 25 C; `TankSetup.targetC` is not read by any render path), activity multipliers, ram ventilation, aerial-breath event, cough. Details in the bio file.
- Strips (matched, estimated placeholders vs RR-AX-1 numbers, flag on in both, frozen clock): `research/screens/AX2/ax2-breathe-<sp>-before-after.png`.

## AX2 run 2 (2026-12-07): `?detail=1` now skips work (R332, PX2 cost model)
- PX2 measured the AX1 hooks at +0.7 / +0.5 / +1.5 ms per frame and `?detail=1` as built at +0.8 / +1.0 / +2.5 ms with no saving. Fixed in `detailAlloc.ts` (size and weights cached once per fish per render call), `finArt.ts` / `lipDrive.ts` / `mouth.ts` (hooks skipped at weight 0), `breathDrive.ts` (memo per clock tick). Flag default off; flag off = main. Details and the corrected costs: `fish-detail-allocation.md` section 7b. Tests: `test/detailAlloc.test.ts` (4 new), `simDrawGuard`, `breathDrive`, `finArt`, `lipDrive`, `strikeDrive` green. PX2 re-measure requested via the coordinator.

## AX2 run 4 (2026-12-08): eight more gill-landmark families (flag-gated, mouth off)
- `mouthAnatomy.ts`: ocellaris (clownfish, damselfish family), royalgramma (basslet), coralbeauty (marine angelfish), neonrainbow (rainbowfish), hatchet (hatchetfish), angel (freshwater angelfish, tall deep body), goldfish, tailspotblenny. 21 species now carry gill anatomy. Each is `mouth: false`, `gate: 'breathe'`: registered only with `?breathe=1`, so flag off = main (test `test/breathDrive.test.ts` asserts gated, mouth off, finite pack, ordered curve inside the head for every gills-only entry).
- Method as in run 3: 20 px grid over the head of each sheet, cover rear edge and front hinge read by eye (scratchpad grid script, not committed), then checked in the render. Strips (ON below, flag-off above, six clock phases, head crop): `research/screens/AX2/ax2-breathe-<sp>-{three-quarter,front}-off-on.png`.
- Confidence: clownfish has NO painted seam (the white head bar's front edge stands in, low confidence); royal gramma, coral beauty, blenny faint (low); neon rainbow, hatchet, goldfish, angel have a visible seam (medium). None checked against separate photos of an open operculum (RR-AX-5 is still open); the cover-lift amplitude is the global estimate / RR-AX-1 group table.
- Not done: more species beyond these 21 (about 100 live species still have no gill anatomy), sucker mouths, marine large perches.

## AX2 run 5 (2026-12-08): the run-4 strips viewed, nine more common species (flag-gated, mouth off)
- Viewed every run-4 strip (neonrainbow, hatchet, goldfish, coralbeauty, tailspotblenny, angel): each slit sits on the painted cover seam. Fixes: coral beauty's slit ran past the cover end (stray see-through notch), so `gillY` bottom shortened to 415 and the rear/hinge curve re-read; angel strip crop re-centred on the head.
- New entries in `mouthAnatomy.ts` (all `mouth: false`, `gate: 'breathe'`): platy, molly, cherry barb, tiger barb, harlequin rasbora, white cloud, convict cichlid, yellow lab (Labidochromis), pearl gourami. Chosen by how common they are in the live roster and starters. 30 species now carry gill anatomy. Amplitude: platy, molly, cherry barb, tiger barb, harlequin, white cloud and gourami use the small-fish row (0.10 / 0.25 / 0.20); convict and yellow lab use the default. `test/breathDrive.test.ts` covers all of them (gated, mouth off, finite pack, ordered curve inside the head).
- H must equal the sheet's image height (= aspect x 1024). The body is lofted from the plan with v = 0 at the card centre and UVs 0.5 - v/aspect, so any other H shifts every landmark. I first typed H from a different grid scale (platy 873) and then from the alpha bounding box (fin pixels skew it); both put the red gill lining above the back or under the belly. With H = image height every viewed slit sits on the seam.
- Final confidence (visible seam = medium; faint, dark or no seam = low). Medium: neon rainbow, goldfish, angel, hatchet, tiger barb, convict, gourami, harlequin, white cloud, platy, cherry barb. Low: clownfish (no painted seam; the white head bar's edge stands in), royal gramma, coral beauty, tailspot blenny, yellow lab (seam faint), molly (black fish, seam not visible; slit and lining barely read, kept but unverifiable). The 13 run-3 families keep their run-3 labels.
- Dropped: panda corydoras. Its review-scene render showed no fish at zoom 10 or 7 (bottom dweller; the head never entered the frame), so I could not check the entry and removed it rather than ship an unseen landmark curve. `ax1-breathe-shots.mjs` cannot frame it as is.
- Strips: `research/screens/AX2/ax2-breathe-<sp>-{three-quarter,front}-off-on.png`. Flag off = main (entries are gated). None checked against photos of an open operculum (RR-AX-5 stays open); amplitudes are group estimates.
