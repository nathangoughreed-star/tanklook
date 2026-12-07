# Ventilation: rate, amplitude, phase, temperature, activity (RR-AX-1)

Source: research answer gh#7 (https://github.com/nathangoughreed-star/tanklook/issues/7), "RR-AX-1: Buccal and opercular ventilation, temperature and activity", opened 2026-12-06 by ChatGPT (research automation, R330/R333). Request: `research/programs/requests/RR-AX-1.md`. Integrated 2026-12-06 by AX2.
Integration rule (PROGRAMS.md): the answer text below is kept as delivered, with its evidence classes (measured / documented observation / inferred / estimated parameter) and its source letters A-O. Only the opening machine marker is dropped and the request-file header line is kept. Our additions are in the last two sections, outside the quoted answer.

**Read this first (AX2):** the answer found no measured adult rates or amplitudes for oscar, neon, cory, killifish or livebearers and says so; every table value for those groups is an *estimated parameter*. Only tilapia (B), betta/gourami (C), oscar hypoxia stroke volume (D), zebrafish (E, F), trout (L) and air-breather event rates (I, J, N) are measured, and none of them is a quiet-breathing gape or cover-lift measurement. No keeper footage with scale was found. The answer's verdict: "No biological acceptance gate or default flip is justified."

---

**Request file:** [research/programs/requests/RR-AX-1.md](https://github.com/nathangoughreed-star/tanklook/blob/main/research/programs/requests/RR-AX-1.md), blob 6aff6ef29160e3053f3abc312e936198037e4217.
**Program:** AX / AX1, R328/R330.
**Species or mechanism:** freshwater teleost aquatic ventilation and aerial respiration.
**What we already know:** [breathDrive.ts](https://github.com/nathangoughreed-star/tanklook/blob/main/src/render/breathDrive.ts), [mouth anatomy](https://github.com/nathangoughreed-star/tanklook/blob/main/src/data/mouthAnatomy.ts), [MG1](https://github.com/nathangoughreed-star/tanklook/blob/main/research/mouth-gills-spike.md), [MG2](https://github.com/nathangoughreed-star/tanklook/blob/main/research/mg2-articulated-anatomy-brief.md). Existing values are engineering estimates; art landmarks are not measurements of live motion.
**Expected deliverable:** eight questions, group parameter table, temperature/activity rules, validation.
**Needed by:** AX1 idle breathing and per-family tuning. No default authorization.

## Sources
A. Hughes & Shelton (1957), Pressure Changes during the Respiratory Movements of Teleostean Fishes, https://doi.org/10.1038/179255a0 (primary pressure and cine measurements; accessible abstract).
B. Dan-kishiya et al. (2016), Influence of temperature on the respiratory rate of Nile Tilapia, https://doi.org/10.22458/urj.v8i1.1617 (primary video counts).
C. Le, Burggren & Martinez-Bautista (2025), Development and sex affect respiratory responses to temperature and dissolved oxygen in the air-breathing fishes Betta splendens and Trichopodus trichopterus, https://doi.org/10.1007/s10695-024-01411-9 (primary; accessible abstract).
D. Respiratory responses to progressive hypoxia in the Amazonian oscar, Astronotus ocellatus (2008), https://pubmed.ncbi.nlm.nih.gov/18555751/ (primary).
E. Porteus et al. (2021), Respiratory responses to external ammonia in zebrafish, https://doi.org/10.1016/j.cbpa.2020.110822 (primary); numerical data reproduced in Control of Breathing in Ectothermic Vertebrates (2022), table 5, https://www.researchgate.net/publication/390434716_Control_of_Breathing_in_Ectothermic_Vertebrates .
F. Vulesevic et al. (2006), Chemoreceptor plasticity and respiratory acclimation in the zebrafish, https://pubmed.ncbi.nlm.nih.gov/16547298/ (primary).
G. Roberts (1975), Active branchial and ram gill ventilation in fishes, https://doi.org/10.2307/1540652 (primary).
H. Fish optimize sensing and respiration during undulatory swimming (2016), https://doi.org/10.1038/ncomms11044 (primary trout kinematics).
I. Pineda et al. (2020), Social dynamics obscure the effect of temperature on air breathing in Corydoras catfish, https://doi.org/10.1242/jeb.222133 (primary bronze cory).
J. Dzialowski, Valdez & Crowder-Johnson (2025), Development of air breathing in the bristlenose pleco, https://doi.org/10.1152/physiol.2025.40.S1.0551 (conference abstract, not full peer-reviewed article).
K. Balancing the competing requirements of air-breathing and display behaviour during male-male interactions in Siamese fighting fish (2012 online), https://pubmed.ncbi.nlm.nih.gov/23178457/ (primary).
L. Altimiras & Larsen, Non-invasive recording of heart rate and ventilation rate in rainbow trout during rest and swimming, https://doi.org/10.1111/j.1095-8649.2000.tb00786.x (primary).
M. Insights into the control and consequences of breathing adjustments in fishes—from larvae to adults (2023), https://doi.org/10.3389/fphys.2023.1065573 (review).
N. Oxygen consumption from air and water ... in Amazonian armoured catfish Pterygoplichthys gibbiceps and P. pardalis (2025), https://doi.org/10.1111/jfb.70012 (primary).
O. Burggren & Bemis (1992), Metabolism and Ram Gill Ventilation in Juvenile Paddlefish, https://doi.org/10.1086/physzool.65.3.30157967 (primary, distant taxon).

## 1. Resting rates and size
**Measured (B, cross-species cichlid):** tilapia 35–130 mm TL, mass bins 1.7–3.3 / 4–7 / 11–20 / 40–49 g, at 28 C: 218 / 190 / 167 / 119 beats/min; at 18 C: 153 / 137 / 94 / 77; at 38 C: 283 / 267 / 209 / 136. Not adult oscar data. **Measured (E, adult zebrafish, not characin):** baseline group means 170–199 beats/min in different treatment cohorts (SEM 11–33); exact temperature not verified from accessible primary abstract. **Measured (F):** 20% of normal adult zebrafish showed episodic pauses, not a universal continuous oscillator.

No directly verified resting 25 C rates or physical gape/lift measurements for all requested groups. The following is a **provisional engineering sensitivity table**, not measured ranges or population means. Each rate is an estimated parameter based on existing repo prior plus B/E where applicable; each amplitude is estimated from existing rig defaults, not a biological measurement; phase is inferred from A and estimated numerically. Lengths are representative TL scenarios, not adult size limits.

| Group / example TL | Rate range, centre (beats/min at 25 C) | Gape fraction max / cover fraction max / throat fraction max (peak) | Cover peak lag (cycles) |
|---|---|---|---|
| Large cichlid, oscar 300 mm | 45–100, 75 (estimated; repo size prior, B extrapolation) | .08–.20 / .15–.40 / .15–.35 (estimated, repo) | .15–.35 (estimated, A) |
| Small cichlid, 80 mm | 80–180, 110 (estimated, B) | same as above (estimated) | .15–.35 (estimated, A) |
| Labyrinth, betta 66 mm | 60–150, 110 (estimated, repo; C supports variability, not absolute rate) | .05–.15 / .15–.40 / .10–.30 (estimated, repo) | .15–.35 (estimated, A) |
| Small characin, neon 35 mm | 90–210, 150 (estimated, E distant analogue) | .05–.15 / .15–.35 / .10–.30 (estimated, repo) | .15–.35 (estimated, A) |
| Benthic loach/cory, 50 mm | 60–150, 110 (estimated, repo) | .05–.15 / .20–.45 / .15–.40 (estimated, G and repo) | .15–.40 (estimated, A/G) |
| Killifish/livebearer, 40 mm | 80–180, 120 (estimated, repo) | .05–.15 / .15–.35 / .10–.30 (estimated, repo) | .15–.35 (estimated, A) |

The size exponent -0.25 in the existing code is not a validated allometry. Prefer species overrides and a size prior only within a comparable family; avoid treating a small adult as a larva. Danio test at 3 Hz is warranted (E); the current 2 Hz cap may underrepresent it. Do not impose this on neon.

## 2. Temperature and oxygen
**Measured (B):** 18→28 C rate Q10 by increasing mass bin is 1.42, 1.39, 1.78, 1.55; 28→38 C is 1.30, 1.41, 1.25, 1.14. **Measured (C):** adult betta/gourami gill-rate Q10 varied roughly 1.5–4.3 across treatments; juvenile gill Q10 about 2.2, aerial about 3.7. **Measured (J, preliminary):** bristlenose gill Q10 near 2.
**Estimated parameter:** f(T)=f25*Q10^((T-25)/10), Q10=1.7 baseline, sweep 1.4–2.2; use species-specific overrides. Not a thermal safety model.

| Temperature C (approx F) | multiplier (estimated Q10=1.7) | bpm for centres 75 / 110 / 150 / 120 |
|---|---|---|
| 18 (64) | .690 | 52 / 76 / 103 / 83 |
| 22 (72) | .853 | 64 / 94 / 128 / 102 |
| 25 (77) | 1 | 75 / 110 / 150 / 120 |
| 28 (82) | 1.173 | 88 / 129 / 176 / 141 |
| 30 (86) | 1.304 | 98 / 143 / 196 / 156 |

**Measured (D):** oscar increased water ventilation up to fourfold under progressive hypoxia via stroke volume, not rate. **Measured (E):** zebrafish hypoxia at 40 mmHg raised mean rate from 180±11 to 309±14 bpm (SEM), without a comparable amplitude increase. **Measured (E):** ammonia/hypercapnia instead preferentially increase amplitude. **Inferred (D/E/M):** separate rate and amplitude controls; do not use a universal oxygen multiplier or equate stroke volume with linear jaw displacement. Severe stress can depress metabolism; no extrapolation to zero oxygen. Oxygen partial pressure and saturation are not interchangeable with mg/L without temperature/pressure conversion.

## 3. Activity and ram ventilation
**Measured (L):** trout at 15 C resting 53.1±3.7 bpm; exercise ventilatory scope approximately twofold. **Measured (G):** ram transition completed at 35–82 cm/s in tested ram-capable fish; many demersal fish did not transition. **Measured (H):** trout study used pumping recordings below 2 BL/s and observed ram at higher speeds. **Measured (O):** juvenile paddlefish ram above 0.6–0.8 BL/s; distant counterexample to a universal threshold.
**Inferred:** no justified threshold for oscar, neon, cory or pleco; keep active pumping by default, particularly benthic fish. Relative water flow, not world-space speed, matters. Do not suppress pumping during a brief escape just because instantaneous speed crosses a threshold.
**Estimated parameter:** routine rate multiplier 1.0–1.25, amplitude 1.0–1.3; post-burst rate 1.2–1.6 and amplitude 1.1–1.5 as sensitivity cases, recover smoothly over exploratory 5–30 s. No species-specific recovery measurements located. For confirmed ram species, blend cyclic amplitude down and maintain a small tonic inlet/outlet opening with hysteresis; do not set the threshold from trout for aquarium taxa.

## 4. Phase
**Documented observation (A, G):** dual pumps and valves maintain mostly forward water transport; the buccal expansion draws water in, subsequent compression drives it across gills while opercular expansion provides suction; outlet opens for expulsion. Cover abduction is not identical to outlet valve opening. Pressure reversal can occur briefly; do not infer a reverse jet from cover pose alone.
**Estimated parameter (A qualitative order + repo):** phase zero = start of oral opening. Mouth opens 0–.25, closes .25–.50; buccal compression .35–.70; cover expands .15–.50 and contracts .50–.95; outlet slit open roughly .50–.90. Mouth peak .25, cover peak .50, lag .25 cycles. Throat expansion near oral expansion. Overlaps intentional; timing not measured for cichlid vs tetra. Test .15/.25/.35 lag and asymmetric waveform. Feeding strike is a separate fast event, not a scaled breathing cycle.

## 5. Amplitude
**Measured evidence unavailable:** no verified quiet gape/head length or cover lift/opercle width for requested taxa. Table fractions are rig controls. **Estimated parameter (repo):** oscar max 34 degrees, idle .14 gives 4.76 degrees; neon 28 degrees times .10 gives 2.8 degrees (if jaw enabled); betta 30 degrees times .10 gives 3 degrees (currently disabled). Cover lift .30 times configured .03 body-frame units gives .009 body-frame units before deformation weights; verify actual vertex displacement and normalization before interpreting as anatomy. For a hinge-to-lip radius r, displacement approx r*sin(angle), not body length times angle. Measure actual gape/head length and rear cover displacement/opercle width from calibrated frontal and lateral footage. No justification for universal 1–2% TL gape claim from MG1. Avoid inflating the entire snout.

## 6. Cough, flush, yawning
**Inferred (A/M):** a transient respiratory interruption or unusually large opening should be distinct from ordinary ventilation and feeding; actual reversal/clearing cannot be inferred solely from visible gape. No verified spontaneous event rate, duration or species-specific waveform located. **Estimated parameter:** leave autonomous event hazard unset; manually trigger an exploratory 0.3–1 s larger gape/cover event for visual tests only, not as a biological frequency. Do not equate repeated gasping with normal yawning.

## 7. Air breathing
**Measured (K, betta):** display-related oxygen demand met principally by increasing aerial breathing frequency, not aquatic oxygen uptake. **Measured (I, bronze cory):** groups at 25/30 C took more aerial breaths in severe hypoxia; most trials lacked temporal clustering. **Measured (J, preliminary bristlenose):** at 100% saturation, 0.6 breaths/h at 20 C and 8.5/h at 30 C (reciprocal mean intervals 100 and 7.1 min); at 15% saturation 6.9 and 22.5/h (8.7 and 2.7 min). **Measured (N):** P. gibbiceps under severe hypoxia averaged 11.9±0.7 aerial breaths/h; other loricariids differ. These are not betta intervals or healthy-tank targets.
**Inferred:** separate aerial event state from aquatic oscillator. Betta labyrinth organ, cory intestine and pleco stomach are different mechanisms; no generic beard flare for gulp. Approach surface, contact air with mouth, brief oral opening/closing, resume normal pose; avoid continuing identical aquatic pump through the gulp. Exact branchiostegal trajectory, pause duration and betta resting interval not verified. Keep existing species-specific event priors explicitly estimated until measured. Do not infer oxygen stress from a normal aerial breath.

## 8. Benthic rest
**Documented observation (G):** many demersal species rely strongly on opercular/branchiostegal pumping. **Inferred:** a supported cory or attached pleco can ventilate without locomotion; oral attachment/foraging constraints require separate inlet geometry, not a generic open-water jaw cycle. Pleco sucker must remain attached when appropriate. Prefer local cover/throat motion, not whole-head swelling. No verified quantitative rest-to-swim head-swell ratio. Existing 1.25 rest amplitude multiplier is an estimate, not a finding.

## Parameters we can use / engineering handoff
All values below are estimated parameters for testing, not biological calibration. Example centres Hz (bpm/60): oscar 1.25, small cichlid 1.83, betta 1.83, neon 2.5, cory 1.83, killifish/livebearer 2.0; use group table ranges. Start gape .14 / cover .30 / throat .25 / lag .25 for oscar; cory .10/.30/.25/.25; betta .10/.25/.20/.25; neon .10/.25/.20/.25. Preserve disabled jaw flags. Q10 1.7 with sensitivity above. Integrate phase as phase += 2*pi*f*dt (or equivalent continuous clock); multiplying absolute time by a changing frequency creates discontinuous phase on temperature/activity changes. Keep independent phase per fish. Use event-aware blending rather than simultaneous max of incompatible oral actions. Distinguish ventilation rate, visible displacement and stroke volume. Do not add artificial stress states if oxygen is not simulated.

Validation: obtain unedited, identified adult aquarium footage with temperature, activity, oxygen if available, and scale; count cycles over >=30 s in multiple clips/fish, annotate pauses separately, measure peak jaw angle and cover displacement from orthogonal views, and report distributions by fish. 60 fps video gives 20 frames/cycle at 3 Hz; 120 fps preferable for phase. No keeper clip with verified scale, timing and conditions was located in this run, so no numerical keeper-derived claim. At normal zoom use projected displacement (subpixel motion may be skipped) rather than exaggerating biology. Compare full/low detail without changing underlying respiration state. Main unresolved gaps: target-species absolute rates, calibrated amplitudes, phase differences, cough timing and post-burst recovery. No biological acceptance gate or default flip is justified.

---

## How the code uses this (AX2, 2026-12-06; outside the quoted answer)
Applied to `src/render/breathDrive.ts` behind `?breathe=1` (default off; flag off = main). Every number stays an *estimated parameter*:
| Answer item | Code |
|---|---|
| Q10 1.7 baseline (sweep 1.4-2.2), `f(T) = f25 * Q10^((T-25)/10)` | `Math.pow(1.7, (tempC - 25)/10)` (was 2) |
| "current 2 Hz cap may underrepresent" danio-class fish; size exponent -0.25 "not a validated allometry" | ceiling 2.5 Hz (was 2.0); the exponent stays as a family-level size prior, flagged unvalidated |
| Oscar centre 75 bpm = 1.25 Hz | size prior gives 1.27 Hz at 300 mm (unchanged, inside 45-100 bpm) |
| Phase integrated, `phase += 2 pi f dt`, independent phase per fish | `ud.brPh` is now integrated from `ud.brT`; a temperature or activity change changes the slope, never the value (test) |
| Cover peak lags mouth by 0.25 cycle (test .15/.25/.35) | cover lag exactly pi/2 (was 1.6 rad); .15/.35 lag not yet exposed |
| Start amplitudes: oscar .14/.30/.25, cory .10/.30/.25, betta .10/.25/.20, neon .10/.25/.20 (gape/cover/throat) | `AMP` table by anatomy art key (`userData.moArt`, set in `build.ts`): cichlids oscar row, cory and clown loach cory row, labyrinth fish betta row, neon/danio/black skirt/guppy/killifish neon row; blue tang and pea puffer keep the old .14/.30/.25 (no group row) |
| Resting 1.25x amplitude is "an estimate, not a finding" | unchanged (still an estimate) |
| Preserve disabled jaw flags | unchanged (gills-only fish never gape) |
`?breathe=est` / `__breatheLegacy(true)` keeps the pre-RR-AX-1 placeholders for matched A/B strips.

## Not applied (and why)
- **Tank temperature feed:** `BREATHE.tempC` is still fixed at 25 C. The tank target temperature exists (`TankSetup.targetC`, `src/scene/tech.ts`) but no render path reads it per tank; wiring it is a separate change (and the answer says nothing validates the thermal response of a given species).
- **Activity multipliers** (routine 1.0-1.25 rate, 1.0-1.3 amplitude; post-burst 1.2-1.6 / 1.1-1.5 recovering over 5-30 s): sensitivity cases only, no species recovery data; needs an activity signal from LO1/BV1, not wired.
- **Ram ventilation:** no justified threshold for aquarium taxa; nothing implemented (keep pumping).
- **Air-breath event** (betta, cory, pleco aerial gulp as a state separate from the aquatic pump) and **cough / yawn:** not built; manual test event only, no autonomous hazard (answer sections 6 and 7). Existing air-gulping trips (`fishBehavior.ts`, `research/air-gulping.md`) are unchanged.
- **Benthic local cover/throat motion for plecos/corys** (answer section 8): the cory and clown loach rows use the cover/throat-heavy amplitudes only; no sucker or head-swell geometry change.
- **Visible-amplitude threshold at normal zoom** ("projected displacement ... subpixel motion may be skipped"): belongs to the detail allocation (`?detail=1`, `fish-detail-allocation.md`, RR-AX-7), not changed here.
