# Panda cory timing and activity structure (RR-BV-1, answered gh#6)

Source: ChatGPT research answer, GitHub issue #6 "RR-BV-1: Panda cory timing and activity structure" (nathangoughreed-star/tanklook, opened 2026-12-06), integrated by BV2 on 2026-12-06. Request: `research/programs/requests/RR-BV-1.md`. Evidence classes are the answer's own (measured / documented observation / inferred / estimated parameter / unknown) and are kept as written. Tank sizes in US units; fish length 1.6 in (about 40 mm).

**Headline: the answer is honest and thin.** Panda-specific quantitative data do not exist in the sources it found. Nothing here replaces a species.json number with a measured one; the answer keeps the existing judgement values as the engineering baseline and gives qualitative structure plus sensitivity sweeps. It states "No numerical biological acceptance gate is established by this answer."

## Sources (A-E, URLs checked 2026-12-06)
- A. Riley et al. (2019), *Coping with strangers: how familiarity and active interactions shape group coordination in Corydoras aeneus*. https://pmc.ncbi.nlm.nih.gov/articles/PMC6774991/ (bronze cory pairs/triplets; not panda). Spot-check: the page states "47.3% of coordinated movements began with a nudge (0-2 s before onset)".
- B. Pineda, Aragao, McKenzie and Killen (2020), *Social dynamics obscure the effect of temperature on air breathing in Corydoras catfish*, J Exp Biol 223, jeb222133. https://doi.org/10.1242/jeb.222133 ; full text https://pmc.ncbi.nlm.nih.gov/articles/PMC7673363/ (bronze cory groups of 7, 12-minute observations at 77/86 deg F and 100/60/20 % oxygen saturation). Spot-check: "36 trials ... only six indicated that air-breathing events were temporally clustered".
- C. Riley et al. (2019), *The role of tactile interactions in flight responses in the Bronze Cory catfish*. https://doi.org/10.1111/eth.12935 ; abstract https://www.repository.cam.ac.uk/items/9558c81d-8c15-4ff3-99ee-012d9e7bb75c (bronze cory). Not fetched (abstract only).
- D. DSS Aquatics, *Panda Cory care & breeding guide*. https://dssaquatics.com/resources/species-profiles/corydoras-panda/ (commercial husbandry account, qualitative; 68-77 deg F). Not fetched.
- E. Personal Aquarium, *Panda Cory: care, substrate and temperature*. https://personalaquarium.com/en/fishes/Callichthyidae/Corydoras%20panda (secondary husbandry account). Not fetched.

## Findings by question
| Q | Finding | Class | Source | Range |
|---|---|---|---|---|
| 1 | Bottom foraging, group association, clustered resting | documented observation (husbandry) | D, E | qualitative |
| 1 | Cover and companions plausibly raise willingness to leave shelter | inferred | D, A | magnitude unknown; no panda group-size curve |
| 1 | Daytime rest / forage / transit fractions | unknown (measured evidence unavailable) | sources searched | unknown |
| 1 | Sensitivity envelope (not a biological estimate): rest 30-60 %, forage 25-55 %, transit 10-30 %, other remainder; scenarios 50/35/14/1 and 30/45/24/1 | estimated parameter (test scenarios) | answer | do not claim as a panda mean; no cover or group-size multiplier justified |
| 2 | Contact precedes coordinated departures (bronze) | measured, cross-species | A | 47.3 % of coordinated movements preceded by a nudge within 0-2 s |
| 2 | Rest-onset synchronisation | unknown | A measures movement, not rest | unknown |
| 2 | Rest and forage bout distributions | unknown | D, repo digest | no measured median or spread |
| 3 | Directed coordinated movement and contact (bronze) | documented observation | A | no panda speed or displacement |
| 3 | Scoot distance, speed, pivot/settle fractions | unknown | none located | unknown |
| 3 | Movement envelope | estimated parameter (repo prior) | species.json, gait.md | burst 0.15-0.4 s, coast 0.2-0.6 s, pause 0.1-0.6 s, peak 4 BL/s |
| 4 | Sand probing with barbels and mouth | documented observation | D, E | qualitative |
| 4 | Snout-in duration, expulsion rate, swept area | unknown | none quantified | unknown |
| 4 | Forage bout prior | estimated parameter (repo) | species.json | 12-28 s per patch visit, not per mouthful |
| 5 | Hypoxia increases air breathing (bronze) | measured | B | 100/60/20 % saturation; direction robust |
| 5 | Temperature effect weaker, socially mediated (bronze) | measured | B | 77 vs 86 deg F; not a panda calibration |
| 5 | Temporal clustering uncommon (bronze) | measured | B | 6 of 36 trials; not a per-trip probability |
| 5 | Occasional surface trips in panda | documented observation | E | interval, speed, duration unknown |
| 5 | Air-event hazard | estimated parameter (repo) | species.json | 5 per hour per fish; sweep 1-10 per hour; not measured |
| 6 | Nudging during escape goes with later cohesion and longer flight; threat-first fish more likely to initiate contact (bronze) | documented observation, experimental | C | direction only; numbers not verified |
| 6 | Panda scatter distance, freeze and regroup timing | unknown | none located | unknown |
| 6 | Escape prior | estimated parameter (repo) | species.json | freeze 3-9 s; run 6 (answer says verify units before reuse) |
| 7 | Clustered rest in panda husbandry | documented observation | D | fraction of rest unknown |
| 7 | Directed tactile contact in moving and resting recipients (bronze) | measured behaviour category | A | not a contact-occupancy measurement |

## Modelling guidance given
- States by purpose, not speed: resting, foraging (barbel/mouth search even when stationary), transit, other (air, social, escape).
- Keep 3-14 s rest and 12-28 s forage as engineering baseline only; separate a short pause from a genuine prolonged rest; try a 30-120 s long-rest mixture as an exploratory sensitivity case (not measured). Allow asynchronous departures with local neighbour influence; never use 47.3 % as the probability of copying a resting fish.
- Scoot: 4 BL/s on a 1.6 in fish = 6.4 in/s; constant peak over a whole burst covers 0.6-1.6 BL (an upper bound, not observed). Measure integrated displacement; do not force every pulse to end in a turn.
- Sifting: a patch visit of alternating probe, oral processing, short reposition and occasional visible sediment release; no sand puff per mouth cycle. Track unique swept area per minute separately from path length.
- Air trips: independent stochastic event timing with a refractory period and optional local following, not a shared periodic clock. At 5 per hour the mean interval is 12 min; for six fish a 2-minute window holds one trip on average and P(no trip) is 37 % (Poisson), so a 2-minute clip with no air trip is not a failure. Trip length follows path length: illustrative 12 in ascent at 4 BL/s average is 1.875 s a leg, 3.75 s round trip plus turn and gulp (kinematic scenario, not measured). Do not use air trips alone as an oxygen diagnostic or warm the tank to bronze-study levels.
- Startle: freeze or directed escape to reachable cover, local propagation, gradual regrouping; no obligatory simultaneous scatter; no spontaneous fright rate justified.
- Contact rest: gentle adjacency, variable headings, independent departure; contact is not interpenetration; no percentage justified.

## Usable parameters (the answer's own list: all estimated, inherited from the repo)
```json
{"speedBL":4,"clock":{"burst":[0.15,0.4],"glide":[0.2,0.6],"pause":[0.1,0.6],"explosive":true},"rest":[3,14],"mind":{"forage":{"kind":"sift","time":[12,28]},"airPerHour":5}}
```
Merge fields, do not replace the mind object. Sweeps (test inputs, not confidence intervals): airPerHour 1/5/10; peak speed 2/4 BL/s; short-rest baseline vs long-rest mixture 30-120 s; independent vs local social influence.

## Validation advice
20-60 minute observations over several seeds; compare state occupancy, bout survival curves, displacement per scoot, contact-rest fraction, group departure lag, surface-trip counts and regroup time after a controlled disturbance. Two-minute clips show posture and motion, not rare-event calibration. Real calibration needs continuous unedited footage of identified panda groups with known temperature, oxygen, tank size, feeding and lighting; panda-specific quantitative data remain the evidence gap.

## What the sim used from this (BV2, flag `?bhair`, default OFF)
- Air-trip timing: the old drive filled at a steady rate per fish, so a fish's trips were near-periodic (mean right, spacing too regular). With `?bhair` each air cycle draws its own interval: 20 % refractory plus an exponential remainder, mean interval unchanged (5 per hour). `?bhair=<n>` sets the per-hour rate for the 1/5/10 sweep. Independent per fish, no shared clock. Test: `test/behaviorAirFlag.test.ts`.
- Not used (no evidence, kept at baseline): rest and forage durations, scoot numbers, startle numbers, rest synchrony, contact-rest share, long-rest mixture (exploratory only, not built), sand-puff rate.
- The 3-4.8 BL/s routine scoot question (BV1 trace) stays a decision for Nathan: the answer gives no panda displacement or speed, only that 4 BL/s is an unverified prior.
